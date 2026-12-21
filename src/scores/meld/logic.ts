import type {
  AlbUnit,
  CoagulationMode,
  CrUnit,
  RiskLevel,
  Sex,
  SummaryFragment,
  TbilUnit,
} from '../../core/types';
import type { PatientState } from '../../core/patientStore';
import {
  ALB_GL_PER_G_DL,
  CR_UMOL_PER_MG_DL,
  TBIL_UMOL_PER_MG_DL,
  parseValidNumber,
  type NumericInput,
} from '../../core/units';

/** MELD / MELD-Na / MELD 3.0 通用边界常量 */
export const MELD_SCORE_MIN = 6;
export const MELD_SCORE_MAX = 40;
export const MELD_LAB_MIN = 1.0;
export const MELD_CR_MAX_CLASSIC = 4.0;
export const MELD3_CR_MAX = 3.0;
export const MELD_NA_MIN = 125;
export const MELD_NA_MAX = 137;
export const MELD_NA_DEFAULT = 137;
export const MELD3_ALB_MIN_G_DL = 1.5;
export const MELD3_ALB_MAX_G_DL = 3.5;

/** 3 个月病死率参考信息（Kamath / Wiesner 经典分层） */
export interface MeldMortalityInfo {
  scoreRange: string;
  /** 紧凑展示文案，如 '约6.0%' */
  mortalityRate3Month: string;
  riskLevel: RiskLevel;
}

/** MELD 无法计算时的错误原因 */
export type MeldInvalidReason =
  | 'PT_PROLONG_MODE_UNSUPPORTED'
  | 'MISSING_OR_INVALID_TBIL'
  | 'MISSING_OR_INVALID_INR'
  | 'MISSING_OR_INVALID_CR';

/** MELD / MELD-Na / MELD 3.0 计算输入 */
export interface MeldInput {
  tbil: NumericInput;
  tbilUnit?: TbilUnit;
  coagulationMode?: CoagulationMode;
  inr: NumericInput;
  cr: NumericInput;
  crUnit?: CrUnit;
  /** 血钠（mmol/L），空值时默认 137 */
  na?: NumericInput;
  /** 血清白蛋白（提供有效值时自动计算 OPTN 2023 MELD 3.0） */
  alb?: NumericInput;
  albUnit?: AlbUnit;
  /** 性别（用于 MELD 3.0，女性 +1.33） */
  sex?: Sex;
  /** 近 7 天透析 ≥2 次或 24h CVVHD（经典 MELD 强制 Cr=4.0，MELD 3.0 强制 Cr=3.0） */
  dialysis?: boolean;
}

/** MELD 有效计算结果 */
export interface MeldResult {
  /** 经典 UNOS MELD（四舍五入后截断 [6, 40]） */
  meld: number;
  /** UNOS MELD-Na（当显式填入非法血钠值时为 null，否则截断 [6, 40]） */
  meldNa: number | null;
  /** OPTN 2023 MELD 3.0（当 TBil/INR/Cr(或透析)/Na/Alb 均有效时自动计算，截断 [6, 40]） */
  meld3: number | null;
  /** 是否开启透析规则 */
  dialysis: boolean;
  /** 性别 */
  sex: Sex;
  /** 参与计算时标准化并截断后的实验室指标 */
  normalizedInputs: {
    tbilMgDl: number;
    inr: number;
    crMgDlClassic: number;
    crMgDlMeld3: number;
    naMmolL: number | null;
    albGDl: number | null;
  };
  /** 基于经典 MELD 的 3 个月病死率参考 */
  mortality: MeldMortalityInfo;
  /** 基于 MELD-Na 的 3 个月病死率参考 */
  meldNaMortality: MeldMortalityInfo | null;
  /** 基于 MELD 3.0 的 3 个月病死率参考 */
  meld3Mortality: MeldMortalityInfo | null;
  /** 用于驱动 UI 风险色与主展示的优先分值（MELD 3.0 > MELD-Na > MELD） */
  primaryScore: number;
  primaryLabel: 'MELD 3.0' | 'MELD-Na' | 'MELD';
  primaryMortality: MeldMortalityInfo;
  riskLevel: RiskLevel;
  /** 标准化病历摘要 */
  summary: SummaryFragment;
}

/** 带诊断信息的 MELD 评估结果 */
export type MeldEvaluation =
  | {
      valid: true;
      result: MeldResult;
      reason: null;
      message: null;
      summary: SummaryFragment;
    }
  | {
      valid: false;
      result: null;
      reason: MeldInvalidReason;
      message: string;
      summary: SummaryFragment;
    };

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function isEmptyInput(input: NumericInput): boolean {
  return (
    input === undefined ||
    input === null ||
    (typeof input === 'string' && input.trim() === '')
  );
}

/**
 * 获取 MELD 分数对应的 3 个月参考病死率分层（Kamath / Wiesner）
 * - ≤ 9：约1.9% (low)
 * - 10~19：约6.0% (moderate)
 * - 20~29：约19.6% (high)
 * - 30~39：约52.6% (critical)
 * - ≥ 40：约71.3% (critical)
 */
export function getMeldMortality3Month(score: number): MeldMortalityInfo {
  if (score <= 9) {
    return {
      scoreRange: '≤ 9 分',
      mortalityRate3Month: '约1.9%',
      riskLevel: 'low',
    };
  }
  if (score <= 19) {
    return {
      scoreRange: '10 ~ 19 分',
      mortalityRate3Month: '约6.0%',
      riskLevel: 'moderate',
    };
  }
  if (score <= 29) {
    return {
      scoreRange: '20 ~ 29 分',
      mortalityRate3Month: '约19.6%',
      riskLevel: 'high',
    };
  }
  if (score <= 39) {
    return {
      scoreRange: '30 ~ 39 分',
      mortalityRate3Month: '约52.6%',
      riskLevel: 'critical',
    };
  }
  return {
    scoreRange: '≥ 40 分',
    mortalityRate3Month: '约71.3%',
    riskLevel: 'critical',
  };
}

function buildIncompleteSummary(message: string): SummaryFragment {
  return {
    scoreId: 'meld',
    shortLabel: 'MELD',
    shortLine: 'MELD 待完善',
    fullLine: message,
    complete: false,
    riskLevel: 'neutral',
  };
}

/**
 * 综合评估 UNOS MELD、UNOS MELD-Na 与 OPTN 2023 MELD 3.0
 */
export function evaluateMeld(input: MeldInput): MeldEvaluation {
  const mode: CoagulationMode = input.coagulationMode ?? 'inr';
  if (mode === 'pt_prolong') {
    const message = '当前为 PT 延长秒数模式，MELD 评分需切换至 INR 模式并录入有效值。';
    return {
      valid: false,
      result: null,
      reason: 'PT_PROLONG_MODE_UNSUPPORTED',
      message,
      summary: buildIncompleteSummary(message),
    };
  }

  // 1. 校验 TBil（对数运算要求严格 > 0）
  const tbilRaw = parseValidNumber(input.tbil, { allowZero: false });
  if (tbilRaw === null) {
    const message = '缺少有效的总胆红素（TBil）数值，无法计算 MELD 评分。';
    return {
      valid: false,
      result: null,
      reason: 'MISSING_OR_INVALID_TBIL',
      message,
      summary: buildIncompleteSummary(message),
    };
  }
  const tbilUnit: TbilUnit = input.tbilUnit ?? 'umol/L';
  const tbilMgDlRaw =
    tbilUnit === 'mg/dL' ? tbilRaw : tbilRaw / TBIL_UMOL_PER_MG_DL;

  // 2. 校验 INR（严格 > 0）
  const inrRaw = parseValidNumber(input.inr, { allowZero: false });
  if (inrRaw === null) {
    const message = '缺少有效的凝血 INR 数值，无法计算 MELD 评分。';
    return {
      valid: false,
      result: null,
      reason: 'MISSING_OR_INVALID_INR',
      message,
      summary: buildIncompleteSummary(message),
    };
  }

  // 3. 校验 Cr（若开启近 7 天透析，强制截断上限；否则必须提供有效 Cr > 0）
  const dialysis = Boolean(input.dialysis);
  const crUnit: CrUnit = input.crUnit ?? 'umol/L';
  let crMgDlClassic: number;
  let crMgDlMeld3: number;

  if (dialysis) {
    crMgDlClassic = MELD_CR_MAX_CLASSIC;
    crMgDlMeld3 = MELD3_CR_MAX;
  } else {
    const crRaw = parseValidNumber(input.cr, { allowZero: false });
    if (crRaw === null) {
      const message = '缺少有效的血肌酐（Cr）数值，无法计算 MELD 评分。';
      return {
        valid: false,
        result: null,
        reason: 'MISSING_OR_INVALID_CR',
        message,
        summary: buildIncompleteSummary(message),
      };
    }
    const crMgDlRaw = crUnit === 'mg/dL' ? crRaw : crRaw / CR_UMOL_PER_MG_DL;
    crMgDlClassic = clamp(crMgDlRaw, MELD_LAB_MIN, MELD_CR_MAX_CLASSIC);
    crMgDlMeld3 = clamp(crMgDlRaw, MELD_LAB_MIN, MELD3_CR_MAX);
  }

  // 4. 经典 UNOS MELD 计算
  const tbilClamped = Math.max(MELD_LAB_MIN, tbilMgDlRaw);
  const inrClamped = Math.max(MELD_LAB_MIN, inrRaw);

  const rawMeld =
    3.78 * Math.log(tbilClamped) +
    11.2 * Math.log(inrClamped) +
    9.57 * Math.log(crMgDlClassic) +
    6.43;
  const meld = clamp(Math.round(rawMeld), MELD_SCORE_MIN, MELD_SCORE_MAX);

  // 5. 血钠与 UNOS MELD-Na 计算
  let naClamped: number | null = null;
  if (isEmptyInput(input.na)) {
    naClamped = MELD_NA_DEFAULT;
  } else {
    const parsedNa = parseValidNumber(input.na, { allowZero: false });
    if (parsedNa !== null) {
      naClamped = clamp(parsedNa, MELD_NA_MIN, MELD_NA_MAX);
    }
  }

  let meldNa: number | null = null;
  if (naClamped !== null) {
    if (meld <= 11) {
      meldNa = meld;
    } else {
      const naDiff = MELD_NA_MAX - naClamped;
      const rawMeldNa = meld + 1.32 * naDiff - 0.033 * meld * naDiff;
      meldNa = clamp(Math.round(rawMeldNa), MELD_SCORE_MIN, MELD_SCORE_MAX);
    }
  }

  // 6. OPTN 2023 MELD 3.0 计算（当 TBil/INR/Cr(或透析)/Na/Alb 均有效时自动计算）
  const sex: Sex = input.sex ?? 'male';
  const albUnit: AlbUnit = input.albUnit ?? 'g/L';
  const albRaw = parseValidNumber(input.alb, { allowZero: false });
  let albClampedGDl: number | null = null;
  let meld3: number | null = null;

  if (albRaw !== null && naClamped !== null) {
    const albGDlRaw = albUnit === 'g/dL' ? albRaw : albRaw / ALB_GL_PER_G_DL;
    albClampedGDl = clamp(albGDlRaw, MELD3_ALB_MIN_G_DL, MELD3_ALB_MAX_G_DL);

    const femaleTerm = sex === 'female' ? 1 : 0;
    const naDiff = MELD_NA_MAX - naClamped;
    const albDiff = MELD3_ALB_MAX_G_DL - albClampedGDl;
    const lnTbil = Math.log(tbilClamped);
    const lnInr = Math.log(inrClamped);
    const lnCr = Math.log(crMgDlMeld3);

    const rawMeld3 =
      1.33 * femaleTerm +
      4.56 * lnTbil +
      0.82 * naDiff -
      0.24 * naDiff * lnTbil +
      9.09 * lnInr +
      11.14 * lnCr +
      1.85 * albDiff -
      1.83 * albDiff * lnCr +
      6;

    meld3 = clamp(Math.round(rawMeld3), MELD_SCORE_MIN, MELD_SCORE_MAX);
  }

  // 7. 病死率参考与主风险分层
  const mortality = getMeldMortality3Month(meld);
  const meldNaMortality = meldNa !== null ? getMeldMortality3Month(meldNa) : null;
  const meld3Mortality = meld3 !== null ? getMeldMortality3Month(meld3) : null;

  let primaryScore = meld;
  let primaryLabel: 'MELD 3.0' | 'MELD-Na' | 'MELD' = 'MELD';
  let primaryMortality = mortality;

  if (meld3 !== null && meld3Mortality !== null) {
    primaryScore = meld3;
    primaryLabel = 'MELD 3.0';
    primaryMortality = meld3Mortality;
  } else if (meldNa !== null && meldNaMortality !== null) {
    primaryScore = meldNa;
    primaryLabel = 'MELD-Na';
    primaryMortality = meldNaMortality;
  }

  const riskLevel = primaryMortality.riskLevel;

  // 8. 病历摘要（shortLine 与 fullLine）
  const shortParts = [`MELD ${meld}分`];
  if (meldNa !== null) shortParts.push(`MELD-Na ${meldNa}分`);
  if (meld3 !== null) shortParts.push(`MELD 3.0 ${meld3}分`);
  const shortLine = shortParts.join(' / ');

  const detailParts: string[] = [];
  if (meldNa !== null) detailParts.push(`MELD-Na ${meldNa}分`);
  if (meld3 !== null) detailParts.push(`MELD 3.0 ${meld3}分`);
  if (dialysis) detailParts.push('近7天透析');
  detailParts.push(`3个月参考病死率${primaryMortality.mortalityRate3Month}`);

  const fullLine = `MELD ${meld}分（${detailParts.join('，')}）。`;

  const summary: SummaryFragment = {
    scoreId: 'meld',
    shortLabel: 'MELD',
    shortLine,
    fullLine,
    complete: true,
    riskLevel,
  };

  return {
    valid: true,
    result: {
      meld,
      meldNa,
      meld3,
      dialysis,
      sex,
      normalizedInputs: {
        tbilMgDl: tbilClamped,
        inr: inrClamped,
        crMgDlClassic,
        crMgDlMeld3,
        naMmolL: naClamped,
        albGDl: albClampedGDl,
      },
      mortality,
      meldNaMortality,
      meld3Mortality,
      primaryScore,
      primaryLabel,
      primaryMortality,
      riskLevel,
      summary,
    },
    reason: null,
    message: null,
    summary,
  };
}

/** 便捷纯函数：返回有效 MeldResult 或 null */
export function calculateMeld(input: MeldInput): MeldResult | null {
  const evaluation = evaluateMeld(input);
  return evaluation.valid ? evaluation.result : null;
}

/** 从共享患者状态池直接评估 MELD / MELD-Na / MELD 3.0 */
export function evaluateMeldFromPatient(state: PatientState): MeldEvaluation {
  return evaluateMeld({
    tbil: state.tbil,
    tbilUnit: state.tbilUnit,
    coagulationMode: state.coagulationMode,
    inr: state.inr,
    cr: state.cr,
    crUnit: state.crUnit,
    na: state.na,
    alb: state.alb,
    albUnit: state.albUnit,
    sex: state.sex,
    dialysis: state.dialysis,
  });
}
