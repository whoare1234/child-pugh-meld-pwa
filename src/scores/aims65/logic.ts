import type {
  AlbUnit,
  CoagulationMode,
  RiskLevel,
  SummaryFragment,
} from '../../core/types';
import {
  convertAlb,
  formatDecimal,
  parseValidNumber,
  type NumericInput,
} from '../../core/units';

export interface Aims65Input {
  alb: NumericInput;
  albUnit: AlbUnit;
  inr: NumericInput;
  /** 可选：提示当前共享池处于 PT 延长模式且未录 INR */
  coagulationMode?: CoagulationMode;
  alteredMental: boolean;
  sbp: NumericInput;
  age: NumericInput;
}

export interface Aims65Breakdown {
  albHit: boolean | null;
  inrHit: boolean | null;
  alteredMentalHit: boolean;
  sbpHit: boolean | null;
  ageHit: boolean | null;
}

export interface Aims65Result {
  /** 当前已累计分值（0~5 分） */
  score: number;
  /** 4 项必要数值（Alb、INR、SBP、年龄）是否全部有效录入 */
  complete: boolean;
  /** 缺失的必要指标名称 */
  missingFields: string[];
  /** 分项命中明细 */
  breakdown: Aims65Breakdown;
  /** 已命中的高危条目文本列表 */
  hitItems: string[];
  /** 换算后的白蛋白 g/L（供核对） */
  albGL: number | null;
  /** 风险等级 */
  riskLevel: RiskLevel;
  /** 风险分层标签 */
  riskLabel: string;
  /** 参考院内病死率区间（Saltzman 2011 队列参考） */
  mortalityRef: string;
  /** 临床解读与建议 */
  clinicalAdvice: string;
  /** 临床警示 */
  warnings: string[];
  /** 标准化病历摘要片段 */
  summary: SummaryFragment;
}

const AIMS65_MORTALITY_BY_SCORE: Record<number, string> = {
  0: '约 0.3%',
  1: '约 1.2%',
  2: '约 5.3%',
  3: '约 10.3%',
  4: '约 16.5%',
  5: '约 24.5%',
};

/**
 * 计算 AIMS65 上消化道出血院内病死率预警评分（0~5 分）
 * - Alb < 30 g/L (< 3.0 g/dL): +1
 * - INR > 1.5: +1
 * - 意识改变 (Altered mental status): +1
 * - SBP <= 90 mmHg: +1
 * - 年龄 >= 65 岁: +1
 */
export function calculateAims65(input: Aims65Input): Aims65Result {
  const albRaw = parseValidNumber(input.alb);
  const inrNum = parseValidNumber(input.inr);
  const sbpNum = parseValidNumber(input.sbp);
  const ageNum = parseValidNumber(input.age);

  const albGL =
    albRaw === null
      ? null
      : input.albUnit === 'g/L'
        ? albRaw
        : convertAlb(albRaw, 'g/dL', 'g/L');

  // 按当前单位直判防浮点/舍入漂移
  const albHit =
    albRaw === null
      ? null
      : input.albUnit === 'g/dL'
        ? albRaw < 3.0
        : albRaw < 30;
  const inrHit = inrNum === null ? null : inrNum > 1.5;
  const alteredMentalHit = Boolean(input.alteredMental);
  const sbpHit = sbpNum === null ? null : sbpNum <= 90;
  const ageHit = ageNum === null ? null : ageNum >= 65;

  const missingFields: string[] = [];
  if (albHit === null) missingFields.push('白蛋白(Alb)');
  if (inrHit === null) missingFields.push('INR');
  if (sbpHit === null) missingFields.push('收缩压(SBP)');
  if (ageHit === null) missingFields.push('年龄');

  const hitItems: string[] = [];
  if (albHit) {
    hitItems.push(
      input.albUnit === 'g/dL'
        ? `Alb ${formatDecimal(albRaw!, 1)}g/dL(<3.0)`
        : `Alb ${formatDecimal(albRaw!, 1)}g/L(<30)`
    );
  }
  if (inrHit) {
    hitItems.push(`INR ${formatDecimal(inrNum!, 2)}(>1.5)`);
  }
  if (alteredMentalHit) {
    hitItems.push('意识改变');
  }
  if (sbpHit) {
    hitItems.push(`SBP ${Math.round(sbpNum!)}mmHg(≤90)`);
  }
  if (ageHit) {
    hitItems.push(`年龄${Math.round(ageNum!)}岁(≥65)`);
  }

  const score =
    (albHit ? 1 : 0) +
    (inrHit ? 1 : 0) +
    (alteredMentalHit ? 1 : 0) +
    (sbpHit ? 1 : 0) +
    (ageHit ? 1 : 0);

  const complete = missingFields.length === 0;
  const warnings: string[] = [
    '不可用于筛选低危门诊出院患者（门诊安全分流请使用 GBS ≤ 1）。',
  ];

  if (input.coagulationMode === 'pt_prolong' && inrNum === null) {
    warnings.push(
      '当前凝血录入模式为 PT 延长秒数，AIMS65 必须使用 INR（>1.5）判分，请补充 INR 数值。'
    );
  }
  if (inrHit) {
    warnings.push(
      '若患者正在使用华法林等抗凝药物，INR 升高可能高估院内病死率风险，请结合临床判断。'
    );
  }

  let riskLevel: RiskLevel;
  let riskLabel: string;
  let mortalityRef: string;
  let clinicalAdvice: string;

  if (!complete) {
    riskLevel = 'neutral';
    riskLabel = '待补全指标';
    mortalityRef = '待补全';
    clinicalAdvice = `已累计 ${score} 分，请补全${missingFields.join('、')}后完成评估`;
    if (score >= 2) {
      warnings.push(
        `当前已命中 ${score} 项（≥2分），提示院内病死率风险已显著升高，请尽快补全余项并加强监护。`
      );
    }
  } else if (score <= 1) {
    riskLevel = 'low';
    riskLabel = '低危';
    mortalityRef = AIMS65_MORTALITY_BY_SCORE[score] ?? '较低';
    clinicalAdvice =
      '院内病死率风险相对较低，但不可单独作为门诊出院依据（出院分流请使用 GBS）';
  } else {
    riskLevel = score >= 4 ? 'critical' : 'high';
    riskLabel = '高危';
    mortalityRef = AIMS65_MORTALITY_BY_SCORE[score] ?? '显著升高';
    clinicalAdvice =
      '院内病死率陡增，建议加强监护、积极液体复苏及尽早多学科/内镜评估';
  }

  const hitSummaryText =
    hitItems.length > 0 ? `含${hitItems.join('、')}` : '无阳性高危项';

  const shortLine = complete
    ? `AIMS65 ${score}分（${riskLabel}）`
    : `AIMS65 已累计${score}分（待补全${missingFields.join('/')}）`;

  const fullLine = complete
    ? `AIMS65评分：${score}分（${riskLabel}，${hitSummaryText}，参考院内病死率${mortalityRef}，${clinicalAdvice}）。`
    : `AIMS65评分：已累计${score}分（尚缺${missingFields.join('、')}，${hitSummaryText}）。`;

  return {
    score,
    complete,
    missingFields,
    breakdown: {
      albHit,
      inrHit,
      alteredMentalHit,
      sbpHit,
      ageHit,
    },
    hitItems,
    albGL,
    riskLevel,
    riskLabel,
    mortalityRef,
    clinicalAdvice,
    warnings,
    summary: {
      scoreId: 'aims65',
      shortLabel: 'AIMS65',
      shortLine,
      fullLine,
      complete,
      riskLevel,
    },
  };
}
