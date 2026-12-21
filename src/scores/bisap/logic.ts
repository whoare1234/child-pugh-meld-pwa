import type { RiskLevel, SummaryFragment, UreaUnit } from '../../core/types';
import { formatDecimal, parseValidNumber, type NumericInput } from '../../core/units';

/** BISAP 评分临界值常量 */
export const BISAP_BUN_THRESHOLD_MG_DL = 25;
export const BISAP_UREA_THRESHOLD_MMOL_L = 8.9;
export const BISAP_AGE_THRESHOLD = 60;
export const BISAP_SIRS_THRESHOLD = 2;

/** SIRS 4 项快速判定条目 */
export interface BisapSirsCriteria {
  /** 体温 > 38℃ 或 < 36℃ */
  temp: boolean;
  /** 心率 > 90 次/分 */
  hr: boolean;
  /** 呼吸 > 20 次/分 或 PaCO2 < 32 mmHg */
  resp: boolean;
  /** WBC > 12×10⁹/L 或 < 4×10⁹/L 或杆状核 > 10% */
  wbc: boolean;
}

export const BISAP_SIRS_ITEMS: ReadonlyArray<{
  key: keyof BisapSirsCriteria;
  label: string;
  desc: string;
}> = [
  { key: 'temp', label: '体温异常', desc: '> 38℃ 或 < 36℃' },
  { key: 'hr', label: '心率增快', desc: '> 90 次/分' },
  { key: 'resp', label: '呼吸增快', desc: '> 20 次/分 或 PaCO₂ < 32 mmHg' },
  { key: 'wbc', label: '白细胞异常', desc: '> 12 或 < 4×10⁹/L，或杆状核 > 10%' },
];

export interface BisapInput {
  /** 血尿素 (mmol/L) 或尿素氮 BUN (mg/dL) */
  urea: NumericInput;
  /** 当前输入单位（按当前单位精确阈值判分，避免换算舍入漂移） */
  ureaUnit: UreaUnit;
  /** 意识障碍（GCS < 15 / 嗜睡 / 定向力障碍 / 昏迷） */
  impairedMental: boolean;
  /** SIRS 4 项勾选状态 */
  sirs: BisapSirsCriteria;
  /** 年龄（岁） */
  age: NumericInput;
  /** 胸腔积液（影像学证实） */
  pleuralEffusion: boolean;
}

export interface BisapItemBreakdown {
  bun: {
    points: 0 | 1;
    valid: boolean;
    value: number | null;
    unit: UreaUnit;
    thresholdLabel: string;
  };
  impairedMental: {
    points: 0 | 1;
    active: boolean;
  };
  sirs: {
    points: 0 | 1;
    count: number;
    met: boolean;
  };
  age: {
    points: 0 | 1;
    valid: boolean;
    value: number | null;
  };
  pleuralEffusion: {
    points: 0 | 1;
    active: boolean;
  };
}

export interface BisapResult {
  /** 总分（0~5 分） */
  score: number;
  /** 是否已填齐必须数值项（血尿素与年龄） */
  complete: boolean;
  /** 缺失的必填项列表 */
  missingFields: string[];
  /** 风险分层等级 */
  riskLevel: RiskLevel;
  /** 分层中文标签 */
  gradeLabel: string;
  /** 参考住院病死率说明 */
  mortalityRef: string;
  /** 临床解读与建议 */
  clinicalNote: string;
  /** 5 项分值明细 */
  items: BisapItemBreakdown;
  /** 标准化病历摘要片段 */
  summary: SummaryFragment;
}

/** 统计 SIRS 命中项数（0~4） */
export function countSirsCriteria(sirs: BisapSirsCriteria): number {
  let count = 0;
  if (sirs.temp) count += 1;
  if (sirs.hr) count += 1;
  if (sirs.resp) count += 1;
  if (sirs.wbc) count += 1;
  return count;
}

/** 辅助判断共享池心率是否满足 SIRS 心率 > 90 次/分标准 */
export function isHrSirsPositive(hr: NumericInput): boolean {
  const num = parseValidNumber(hr);
  return num !== null && num > 90;
}

/** 按当前单位精确判分 BUN / Urea（防换算边界漂移） */
export function scoreBisapBun(
  urea: NumericInput,
  unit: UreaUnit
): { points: 0 | 1; valid: boolean; value: number | null } {
  const num = parseValidNumber(urea);
  if (num === null) {
    return { points: 0, valid: false, value: null };
  }
  const threshold =
    unit === 'mg/dL' ? BISAP_BUN_THRESHOLD_MG_DL : BISAP_UREA_THRESHOLD_MMOL_L;
  return {
    points: num > threshold ? 1 : 0,
    valid: true,
    value: num,
  };
}

/** 年龄 > 60 岁计 1 分 */
export function scoreBisapAge(
  age: NumericInput
): { points: 0 | 1; valid: boolean; value: number | null } {
  const num = parseValidNumber(age);
  if (num === null) {
    return { points: 0, valid: false, value: null };
  }
  return {
    points: num > BISAP_AGE_THRESHOLD ? 1 : 0,
    valid: true,
    value: num,
  };
}

/**
 * 计算急性胰腺炎入院 24h BISAP 评分（0~5 分）
 * - B: BUN > 25 mg/dL 或 Urea > 8.9 mmol/L (+1)
 * - I: 意识障碍 (+1)
 * - S: SIRS ≥ 2 项 (+1)
 * - A: 年龄 > 60 岁 (+1)
 * - P: 胸腔积液 (+1)
 */
export function calculateBisap(input: BisapInput): BisapResult {
  const bunEval = scoreBisapBun(input.urea, input.ureaUnit);
  const ageEval = scoreBisapAge(input.age);
  const sirsCount = countSirsCriteria(input.sirs);
  const sirsPoints: 0 | 1 = sirsCount >= BISAP_SIRS_THRESHOLD ? 1 : 0;
  const mentalPoints: 0 | 1 = input.impairedMental ? 1 : 0;
  const pleuralPoints: 0 | 1 = input.pleuralEffusion ? 1 : 0;

  const score =
    bunEval.points + mentalPoints + sirsPoints + ageEval.points + pleuralPoints;

  const missingFields: string[] = [];
  if (!bunEval.valid) {
    missingFields.push(input.ureaUnit === 'mg/dL' ? 'BUN' : '血尿素(Urea)');
  }
  if (!ageEval.valid) {
    missingFields.push('年龄');
  }

  const complete = missingFields.length === 0;

  let riskLevel: RiskLevel;
  let gradeLabel: string;
  let mortalityRef: string;
  let clinicalNote: string;

  if (!complete) {
    riskLevel = 'neutral';
    gradeLabel = '待补全指标';
    mortalityRef = `请补录${missingFields.join('、')}`;
    clinicalNote = `当前已命中 ${score} 分，补齐${missingFields.join('、')}后生成完整 BISAP 风险分层。`;
  } else if (score <= 2) {
    riskLevel = 'low';
    gradeLabel = '低危';
    mortalityRef = '参考住院病死率 < 2%';
    clinicalNote =
      '重症急性胰腺炎（SAP）及持续器官衰竭风险较低，常规补液镇痛支持治疗并在 24~48h 内动态复评。';
  } else if (score === 3) {
    riskLevel = 'high';
    gradeLabel = '高危';
    mortalityRef = '参考住院病死率约 5%~8%（≥3分显著升高）';
    clinicalNote =
      'SAP、胰腺坏死及器官衰竭风险显著升高，建议加强生命体征与脏器功能监测，联合改良 Marshall 评分评估器官衰竭。';
  } else {
    riskLevel = 'critical';
    gradeLabel = '极高危';
    mortalityRef = '参考住院病死率约 15%~25%';
    clinicalNote =
      '重症急性胰腺炎与多器官衰竭风险极高，建议严密监护或评估 ICU 收治指征，尽早联合改良 Marshall 评估脏器支持需求。';
  }

  const thresholdLabel =
    input.ureaUnit === 'mg/dL'
      ? `BUN > ${BISAP_BUN_THRESHOLD_MG_DL} mg/dL`
      : `Urea > ${BISAP_UREA_THRESHOLD_MMOL_L} mmol/L`;

  const ureaDisplay =
    bunEval.valid && bunEval.value !== null
      ? `${input.ureaUnit === 'mg/dL' ? 'BUN' : 'Urea'} ${formatDecimal(bunEval.value, 1)}${input.ureaUnit}(${bunEval.points}分)`
      : `${input.ureaUnit === 'mg/dL' ? 'BUN' : 'Urea'}(未填)`;

  const ageDisplay =
    ageEval.valid && ageEval.value !== null
      ? `年龄${Number.isInteger(ageEval.value) ? ageEval.value : formatDecimal(ageEval.value, 1)}岁(${ageEval.points}分)`
      : '年龄(未填)';

  const shortLine = complete
    ? `BISAP ${score}分（${gradeLabel}，SIRS ${sirsCount}/4项）`
    : `BISAP 待补全（当前${score}分）`;

  const fullLine = complete
    ? `BISAP评分：${score}分（${gradeLabel}，${mortalityRef}），${ureaDisplay}、意识障碍(${mentalPoints}分)、SIRS ${sirsCount}/4项(${sirsPoints}分)、${ageDisplay}、胸腔积液(${pleuralPoints}分)。`
    : `BISAP评分：待补全（缺${missingFields.join('、')}，当前已计${score}分）。`;

  const summary: SummaryFragment = {
    scoreId: 'bisap',
    shortLabel: 'BISAP',
    shortLine,
    fullLine,
    complete,
    riskLevel,
  };

  return {
    score,
    complete,
    missingFields,
    riskLevel,
    gradeLabel,
    mortalityRef,
    clinicalNote,
    items: {
      bun: {
        points: bunEval.points,
        valid: bunEval.valid,
        value: bunEval.value,
        unit: input.ureaUnit,
        thresholdLabel,
      },
      impairedMental: {
        points: mentalPoints,
        active: input.impairedMental,
      },
      sirs: {
        points: sirsPoints,
        count: sirsCount,
        met: sirsPoints === 1,
      },
      age: {
        points: ageEval.points,
        valid: ageEval.valid,
        value: ageEval.value,
      },
      pleuralEffusion: {
        points: pleuralPoints,
        active: input.pleuralEffusion,
      },
    },
    summary,
  };
}
