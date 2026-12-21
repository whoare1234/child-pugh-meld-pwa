import type { RiskLevel, SummaryFragment } from '../../core/types';
import { parseValidNumber, type NumericInput } from '../../core/units';

export type RockallComorbidity = 'none' | 'major' | 'severe';
export type RockallDiagnosis = 'unset' | 'mw_no_srh' | 'other' | 'malignancy';
export type RockallSrh = 'unset' | 'none_dark' | 'high_risk';

export interface RockallInput {
  age: NumericInput;
  sbp: NumericInput;
  hr: NumericInput;
  comorbidity: RockallComorbidity;
  diagnosis: RockallDiagnosis;
  srh: RockallSrh;
}

export interface RockallBreakdown {
  agePoints: number | null;
  shockPoints: number | null;
  comorbidityPoints: number;
  diagnosisPoints: number | null;
  srhPoints: number | null;
}

export interface RockallResult {
  /** 临床 Rockall 分值（0~7 分，缺失项时为当前已录入项累计值） */
  clinicalScore: number;
  /** 临床段必要指标（年龄、SBP、HR）是否已全部录入 */
  clinicalComplete: boolean;
  /** 临床段缺失项名称 */
  missingClinicalFields: string[];
  /** 完整 Rockall 分值（0~11 分，需临床段完整且内镜诊断与 SRH 均已选择） */
  fullScore: number | null;
  /** 内镜段两项是否均已选择 */
  endoscopyComplete: boolean;
  /** 若仅选择了一项内镜指标时的提示 */
  endoscopyHint: string | null;
  /** 分项得分明细 */
  breakdown: RockallBreakdown;
  /** 临床 Rockall 风险等级与标签 */
  clinicalRiskLevel: RiskLevel;
  clinicalRiskLabel: string;
  /** 完整 Rockall 风险等级与标签（未完成内镜时为 null） */
  fullRiskLevel: RiskLevel | null;
  fullRiskLabel: string | null;
  /** 当前主展示风险等级（优先完整 Rockall，其次临床 Rockall） */
  riskLevel: RiskLevel;
  /** 当前主展示风险标签 */
  riskLabel: string;
  /** 临床解读与建议 */
  clinicalAdvice: string;
  /** 标准化病历摘要片段 */
  summary: SummaryFragment;
}

export const ROCKALL_COMORBIDITY_LABELS: Record<RockallComorbidity, string> = {
  none: '无重大伴发疾病',
  major: '心衰/缺血性心脏病等重要共病',
  severe: '肾衰/肝衰/广泛转移癌',
};

export const ROCKALL_DIAGNOSIS_LABELS: Record<
  Exclude<RockallDiagnosis, 'unset'>,
  string
> = {
  mw_no_srh: 'Mallory-Weiss 撕裂/无病灶且无近期出血征象',
  other: '消化性溃疡等其他所有诊断',
  malignancy: '上消化道恶性肿瘤',
};

export const ROCKALL_SRH_LABELS: Record<Exclude<RockallSrh, 'unset'>, string> = {
  none_dark: '无出血征象或仅黑色基底',
  high_risk: '上消化道积血/附着血凝块/可见血管/活动性喷血',
};

/**
 * 年龄得分：<60 → 0；60~79 → 1；>=80 → 2
 */
export function scoreRockallAge(age: NumericInput): number | null {
  const num = parseValidNumber(age);
  if (num === null) return null;
  if (num < 60) return 0;
  if (num < 80) return 1;
  return 2;
}

/**
 * 休克状态得分：
 * SBP < 100 → 2（低血压）
 * SBP >= 100 且 HR >= 100 → 1（心动过速）
 * SBP >= 100 且 HR < 100 → 0（无休克）
 */
export function scoreRockallShock(
  sbp: NumericInput,
  hr: NumericInput
): number | null {
  const sbpNum = parseValidNumber(sbp);
  const hrNum = parseValidNumber(hr);
  if (sbpNum === null || hrNum === null) return null;
  if (sbpNum < 100) return 2;
  if (hrNum >= 100) return 1;
  return 0;
}

/** 伴发疾病得分（互斥单选，防重复加分） */
export function scoreRockallComorbidity(comorbidity: RockallComorbidity): number {
  switch (comorbidity) {
    case 'severe':
      return 3;
    case 'major':
      return 2;
    case 'none':
    default:
      return 0;
  }
}

/** 内镜诊断得分 */
export function scoreRockallDiagnosis(diagnosis: RockallDiagnosis): number | null {
  switch (diagnosis) {
    case 'mw_no_srh':
      return 0;
    case 'other':
      return 1;
    case 'malignancy':
      return 2;
    case 'unset':
    default:
      return null;
  }
}

/** 内镜近期出血征象（SRH）得分 */
export function scoreRockallSrh(srh: RockallSrh): number | null {
  switch (srh) {
    case 'none_dark':
      return 0;
    case 'high_risk':
      return 2;
    case 'unset':
    default:
      return null;
  }
}

function classifyRockallScore(
  score: number,
  isFull: boolean
): { level: RiskLevel; label: string; advice: string } {
  if (score <= 2) {
    return {
      level: 'low',
      label: '低危',
      advice: isFull
        ? '再出血及死亡风险较低，可结合临床评估常规监测与早期恢复饮食'
        : score === 0
          ? '临床 0 分属极低危，仍建议结合 GBS 与内镜评估完善风险分层'
          : '再出血及死亡风险相对较低，待内镜检查后完善完整 Rockall 分层',
    };
  }
  if (score <= 4) {
    return {
      level: 'moderate',
      label: '中危',
      advice: isFull
        ? '存在一定再出血与死亡风险，建议住院严密观察并规范抑酸/随访'
        : '提示中度再出血及死亡风险，建议住院监测并及时完成内镜评估',
    };
  }
  return {
    level: isFull && score >= 8 ? 'critical' : 'high',
    label: '高危',
    advice: isFull
      ? '提示再出血及死亡风险显著升高，建议严密监护、积极止血及多学科评估'
      : '提示高危再出血与死亡风险，建议住院严密监护并尽早安排内镜诊疗',
  };
}

/**
 * 计算临床 Rockall（0~7 分）与完整 Rockall（0~11 分）评分
 */
export function calculateRockall(input: RockallInput): RockallResult {
  const agePoints = scoreRockallAge(input.age);
  const sbpNum = parseValidNumber(input.sbp);
  const hrNum = parseValidNumber(input.hr);
  const shockPoints = scoreRockallShock(input.sbp, input.hr);
  const comorbidityPoints = scoreRockallComorbidity(input.comorbidity);
  const diagnosisPoints = scoreRockallDiagnosis(input.diagnosis);
  const srhPoints = scoreRockallSrh(input.srh);

  const missingClinicalFields: string[] = [];
  if (agePoints === null) missingClinicalFields.push('年龄');
  if (sbpNum === null) missingClinicalFields.push('收缩压(SBP)');
  if (hrNum === null) missingClinicalFields.push('心率(HR)');

  const clinicalComplete = missingClinicalFields.length === 0;
  const clinicalScore = (agePoints ?? 0) + (shockPoints ?? 0) + comorbidityPoints;

  const endoscopyComplete = diagnosisPoints !== null && srhPoints !== null;
  let endoscopyHint: string | null = null;
  if (
    (diagnosisPoints !== null && srhPoints === null) ||
    (diagnosisPoints === null && srhPoints !== null)
  ) {
    endoscopyHint = '需同时选择“内镜诊断”与“出血征象(SRH)”方可计算完整 Rockall 评分。';
  }

  const fullScore =
    clinicalComplete && endoscopyComplete
      ? clinicalScore + diagnosisPoints + srhPoints
      : null;

  const clinicalClass = clinicalComplete
    ? classifyRockallScore(clinicalScore, false)
    : {
        level: 'neutral' as RiskLevel,
        label: '待补全临床项',
        advice: `临床段已累计 ${clinicalScore} 分，请补全${missingClinicalFields.join('、')}`,
      };

  const fullClass =
    fullScore !== null ? classifyRockallScore(fullScore, true) : null;

  const riskLevel: RiskLevel = fullClass ? fullClass.level : clinicalClass.level;
  const riskLabel = fullClass ? fullClass.label : clinicalClass.label;
  const clinicalAdvice = fullClass ? fullClass.advice : clinicalClass.advice;

  let shortLine: string;
  let fullLine: string;

  if (!clinicalComplete) {
    shortLine = `临床Rockall 已累计${clinicalScore}分（待补全${missingClinicalFields.join('/')}）`;
    fullLine = `Rockall评分：临床段已累计${clinicalScore}分（尚缺${missingClinicalFields.join('、')}）。`;
  } else if (fullScore !== null && fullClass) {
    shortLine = `完整Rockall ${fullScore}分（${fullClass.label}，临床${clinicalScore}分）`;
    fullLine = `临床Rockall ${clinicalScore}分（${clinicalClass.label}）；内镜后完整Rockall ${fullScore}分（${fullClass.label}，${fullClass.advice}）。`;
  } else {
    shortLine = `临床Rockall ${clinicalScore}分（${clinicalClass.label}）`;
    fullLine = `临床Rockall评分：${clinicalScore}分（${clinicalClass.label}，${clinicalClass.advice}；内镜段未选，待内镜后补全完整Rockall评分）。`;
  }

  return {
    clinicalScore,
    clinicalComplete,
    missingClinicalFields,
    fullScore,
    endoscopyComplete,
    endoscopyHint,
    breakdown: {
      agePoints,
      shockPoints,
      comorbidityPoints,
      diagnosisPoints,
      srhPoints,
    },
    clinicalRiskLevel: clinicalClass.level,
    clinicalRiskLabel: clinicalClass.label,
    fullRiskLevel: fullClass?.level ?? null,
    fullRiskLabel: fullClass?.label ?? null,
    riskLevel,
    riskLabel,
    clinicalAdvice,
    summary: {
      scoreId: 'rockall',
      shortLabel: 'Rockall',
      shortLine,
      fullLine,
      complete: clinicalComplete,
      riskLevel,
    },
  };
}
