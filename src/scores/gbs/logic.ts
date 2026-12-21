import type {
  HbUnit,
  RiskLevel,
  Sex,
  SummaryFragment,
  UreaUnit,
} from '../../core/types';
import {
  convertHb,
  convertUrea,
  formatDecimal,
  parseValidNumber,
  type NumericInput,
} from '../../core/units';

export interface GbsInput {
  urea: NumericInput;
  ureaUnit: UreaUnit;
  hb: NumericInput;
  hbUnit: HbUnit;
  sex: Sex;
  sbp: NumericInput;
  hr: NumericInput;
  melena: boolean;
  syncope: boolean;
  liverDisease: boolean;
  heartFailure: boolean;
}

export interface GbsBreakdown {
  ureaPoints: number | null;
  hbPoints: number | null;
  sbpPoints: number | null;
  hrPoints: number | null;
  melenaPoints: number;
  syncopePoints: number;
  liverDiseasePoints: number;
  heartFailurePoints: number;
}

export interface GbsResult {
  /** 当前已累计总分（0~23 分，缺项时为已有项累计值） */
  score: number;
  /** 必要数值项（尿素、Hb、SBP、HR）是否已全部有效录入 */
  complete: boolean;
  /** 缺失的必要指标名称列表 */
  missingFields: string[];
  /** 分项得分明细 */
  breakdown: GbsBreakdown;
  /** 换算后的标准值（供 UI 核对与展示） */
  ureaMmol: number | null;
  hbGL: number | null;
  sbpValue: number | null;
  hrValue: number | null;
  /** 风险等级 */
  riskLevel: RiskLevel;
  /** 风险分层中文标签 */
  riskLabel: string;
  /** 临床管理参考建议 */
  clinicalAdvice: string;
  /** 特殊提示（如未填完整但累计分已 ≥6，或伴肝病/静脉曲张风险警示） */
  warnings: string[];
  /** 标准化病历摘要片段 */
  summary: SummaryFragment;
}

/**
 * 计算尿素单项分值（按 Urea mmol/L 判分）
 * <6.5 → 0；6.5~<8.0 → 2；8.0~<10.0 → 3；10.0~<25.0 → 4；>=25.0 → 6
 */
export function scoreGbsUrea(
  value: NumericInput,
  unit: UreaUnit
): { points: number | null; ureaMmol: number | null } {
  const raw = parseValidNumber(value);
  if (raw === null) return { points: null, ureaMmol: null };
  const ureaMmol = unit === 'mmol/L' ? raw : convertUrea(raw, 'mg/dL', 'mmol/L');
  if (ureaMmol === null) return { points: null, ureaMmol: null };

  if (ureaMmol < 6.5) return { points: 0, ureaMmol };
  if (ureaMmol < 8.0) return { points: 2, ureaMmol };
  if (ureaMmol < 10.0) return { points: 3, ureaMmol };
  if (ureaMmol < 25.0) return { points: 4, ureaMmol };
  return { points: 6, ureaMmol };
}

/**
 * 计算血红蛋白单项分值（转为 g/L 按性别判分）
 * 男：>=130 → 0；120~<130 → 1；100~<120 → 3；<100 → 6
 * 女：>=120 → 0；100~<120 → 1；<100 → 6
 */
export function scoreGbsHb(
  value: NumericInput,
  unit: HbUnit,
  sex: Sex
): { points: number | null; hbGL: number | null } {
  const raw = parseValidNumber(value);
  if (raw === null) return { points: null, hbGL: null };
  const hbGL = unit === 'g/L' ? raw : convertHb(raw, 'g/dL', 'g/L');
  if (hbGL === null) return { points: null, hbGL: null };

  if (sex === 'male') {
    if (hbGL >= 130) return { points: 0, hbGL };
    if (hbGL >= 120) return { points: 1, hbGL };
    if (hbGL >= 100) return { points: 3, hbGL };
    return { points: 6, hbGL };
  }

  if (hbGL >= 120) return { points: 0, hbGL };
  if (hbGL >= 100) return { points: 1, hbGL };
  return { points: 6, hbGL };
}

/**
 * 计算收缩压单项分值（mmHg）
 * >=110 → 0；100~109 → 1；90~99 → 2；<90 → 3
 */
export function scoreGbsSbp(
  value: NumericInput
): { points: number | null; sbpValue: number | null } {
  const sbpValue = parseValidNumber(value);
  if (sbpValue === null) return { points: null, sbpValue: null };

  if (sbpValue >= 110) return { points: 0, sbpValue };
  if (sbpValue >= 100) return { points: 1, sbpValue };
  if (sbpValue >= 90) return { points: 2, sbpValue };
  return { points: 3, sbpValue };
}

/**
 * 计算心率单项分值（次/分）
 * >=100 → 1；<100 → 0
 */
export function scoreGbsHr(
  value: NumericInput
): { points: number | null; hrValue: number | null } {
  const hrValue = parseValidNumber(value);
  if (hrValue === null) return { points: null, hrValue: null };

  return { points: hrValue >= 100 ? 1 : 0, hrValue };
}

/**
 * 计算 Glasgow-Blatchford 出血评分（GBS，0~23 分）
 */
export function calculateGbs(input: GbsInput): GbsResult {
  const ureaRes = scoreGbsUrea(input.urea, input.ureaUnit);
  const hbRes = scoreGbsHb(input.hb, input.hbUnit, input.sex);
  const sbpRes = scoreGbsSbp(input.sbp);
  const hrRes = scoreGbsHr(input.hr);

  const missingFields: string[] = [];
  if (ureaRes.points === null) missingFields.push('尿素(Urea/BUN)');
  if (hbRes.points === null) missingFields.push('血红蛋白(Hb)');
  if (sbpRes.points === null) missingFields.push('收缩压(SBP)');
  if (hrRes.points === null) missingFields.push('心率(HR)');

  const melenaPoints = input.melena ? 1 : 0;
  const syncopePoints = input.syncope ? 2 : 0;
  const liverDiseasePoints = input.liverDisease ? 2 : 0;
  const heartFailurePoints = input.heartFailure ? 2 : 0;

  const breakdown: GbsBreakdown = {
    ureaPoints: ureaRes.points,
    hbPoints: hbRes.points,
    sbpPoints: sbpRes.points,
    hrPoints: hrRes.points,
    melenaPoints,
    syncopePoints,
    liverDiseasePoints,
    heartFailurePoints,
  };

  const score =
    (ureaRes.points ?? 0) +
    (hbRes.points ?? 0) +
    (sbpRes.points ?? 0) +
    (hrRes.points ?? 0) +
    melenaPoints +
    syncopePoints +
    liverDiseasePoints +
    heartFailurePoints;

  const complete = missingFields.length === 0;
  const warnings: string[] = [];

  let riskLevel: RiskLevel;
  let riskLabel: string;
  let clinicalAdvice: string;

  if (!complete) {
    riskLevel = 'neutral';
    riskLabel = '待补全指标';
    clinicalAdvice = `已累计 ${score} 分，请补全${missingFields.join('、')}后完成风险分层`;
    if (score >= 6) {
      warnings.push(
        `当前已录入项累计已达 ${score} 分（≥6分），即提示高危干预风险，请尽快补全余项并启动住院/内镜评估。`
      );
    }
  } else if (score <= 1) {
    riskLevel = 'low';
    riskLabel = '极低危';
    clinicalAdvice =
      'ESGE 2021 建议可考虑门诊随访与择期内镜（若伴肝硬化/疑似静脉曲张出血风险仍应住院评估）';
    warnings.push(
      '注意：若怀疑肝硬化食管胃底静脉曲张出血、抗凝状态或缺乏门诊随访条件，即使 GBS 0~1 分仍建议留院评估。'
    );
  } else if (score <= 5) {
    riskLevel = 'moderate';
    riskLabel = '中危';
    clinicalAdvice = '建议住院进一步评估并安排内镜检查';
  } else {
    riskLevel = score >= 12 ? 'critical' : 'high';
    riskLabel = '高危';
    clinicalAdvice = '需临床干预（输血/内镜止血/手术）风险高，建议住院严密监护并尽早内镜评估';
  }

  if (input.liverDisease) {
    warnings.push(
      '患者伴肝脏疾病，须警惕食管胃底静脉曲张破裂出血可能，建议同步评估肝功能与门脉高压处理策略。'
    );
  }

  // 构建标准化病历摘要
  const detailParts: string[] = [];
  if (ureaRes.ureaMmol !== null) {
    if (input.ureaUnit === 'mg/dL') {
      const bunRaw = parseValidNumber(input.urea);
      detailParts.push(
        `BUN ${formatDecimal(bunRaw!, 1)}mg/dL(折合Urea ${formatDecimal(ureaRes.ureaMmol, 1)}mmol/L)`
      );
    } else {
      detailParts.push(`Urea ${formatDecimal(ureaRes.ureaMmol, 1)}mmol/L`);
    }
  }
  if (hbRes.hbGL !== null) {
    detailParts.push(`Hb ${Math.round(hbRes.hbGL)}g/L`);
  }
  if (sbpRes.sbpValue !== null) {
    detailParts.push(`SBP ${Math.round(sbpRes.sbpValue)}mmHg`);
  }
  if (hrRes.hrValue !== null) {
    detailParts.push(`HR ${Math.round(hrRes.hrValue)}次/分`);
  }

  const qualLabels: string[] = [];
  if (input.melena) qualLabels.push('黑便');
  if (input.syncope) qualLabels.push('晕厥');
  if (input.liverDisease) qualLabels.push('肝脏疾病');
  if (input.heartFailure) qualLabels.push('心力衰竭');
  if (qualLabels.length > 0) {
    detailParts.push(`伴${qualLabels.join('、')}`);
  }

  const shortLine = complete
    ? `GBS ${score}分（${riskLabel}）`
    : `GBS 已累计${score}分（待补全${missingFields.join('/')}）`;

  const fullLine = complete
    ? `上消化道出血GBS评分：${score}分（${riskLabel}，${clinicalAdvice}；${detailParts.join('、')}）。`
    : `上消化道出血GBS评分：已累计${score}分（尚缺${missingFields.join('、')}，${detailParts.length > 0 ? detailParts.join('、') : '暂无数值项'}）。`;

  return {
    score,
    complete,
    missingFields,
    breakdown,
    ureaMmol: ureaRes.ureaMmol,
    hbGL: hbRes.hbGL,
    sbpValue: sbpRes.sbpValue,
    hrValue: hrRes.hrValue,
    riskLevel,
    riskLabel,
    clinicalAdvice,
    warnings,
    summary: {
      scoreId: 'gbs',
      shortLabel: 'GBS',
      shortLine,
      fullLine,
      complete,
      riskLevel,
    },
  };
}
