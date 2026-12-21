import type {
  AlbUnit,
  RiskLevel,
  SummaryFragment,
  TbilUnit,
} from '../../core/types';
import type { PatientState } from '../../core/patientStore';
import {
  ALB_GL_PER_G_DL,
  TBIL_UMOL_PER_MG_DL,
  formatDecimal,
  parseValidNumber,
  type NumericInput,
} from '../../core/units';

/** 经典 ALBI 分级 */
export type AlbiGrade = '1' | '2' | '3';

/** 改良 mALBI 分级（将 2 级细分为 2a / 2b） */
export type ModifiedAlbiGrade = '1' | '2a' | '2b' | '3';

/** ALBI 无效输入原因 */
export type AlbiInvalidReason =
  | 'MISSING_OR_INVALID_TBIL'
  | 'MISSING_OR_INVALID_ALB';

/** ALBI 计算输入 */
export interface AlbiInput {
  tbil: NumericInput;
  tbilUnit?: TbilUnit;
  alb: NumericInput;
  albUnit?: AlbUnit;
}

/** ALBI 有效计算结果 */
export interface AlbiResult {
  /** 原始计算分值 */
  score: number;
  /** 保留 2 位小数展示字符串 */
  scoreText: string;
  /** 经典 ALBI 分级（1 | 2 | 3） */
  albiGrade: AlbiGrade;
  /** 改良 mALBI 分级（1 | 2a | 2b | 3） */
  mAlbiGrade: ModifiedAlbiGrade;
  /** 分级标签 */
  gradeLabel: string;
  /** 临床解读 */
  interpretation: string;
  /** 统一风险等级 */
  riskLevel: RiskLevel;
  /** 归一化后的 SI 指标（TBil μmol/L, Alb g/L） */
  normalizedInputs: {
    tbilUmolL: number;
    albGL: number;
  };
  /** 标准化病历摘要 */
  summary: SummaryFragment;
}

/** 带诊断信息的 ALBI 评估结果 */
export type AlbiEvaluation =
  | {
      valid: true;
      result: AlbiResult;
      reason: null;
      message: null;
      summary: SummaryFragment;
    }
  | {
      valid: false;
      result: null;
      reason: AlbiInvalidReason;
      message: string;
      summary: SummaryFragment;
    };

/** 根据 ALBI 分值判定 mALBI 分级与风险语义 */
export function classifyAlbiScore(score: number): {
  albiGrade: AlbiGrade;
  mAlbiGrade: ModifiedAlbiGrade;
  gradeLabel: string;
  interpretation: string;
  riskLevel: RiskLevel;
} {
  if (score <= -2.6) {
    return {
      albiGrade: '1',
      mAlbiGrade: '1',
      gradeLabel: 'Grade 1（1级）',
      interpretation: '肝储备功能良好',
      riskLevel: 'low',
    };
  }
  if (score <= -2.27) {
    return {
      albiGrade: '2',
      mAlbiGrade: '2a',
      gradeLabel: 'Grade 2a（mALBI 2a级）',
      interpretation: '肝储备功能轻中度受损',
      riskLevel: 'moderate',
    };
  }
  if (score <= -1.39) {
    return {
      albiGrade: '2',
      mAlbiGrade: '2b',
      gradeLabel: 'Grade 2b（mALBI 2b级）',
      interpretation: '肝储备功能中重度受损',
      riskLevel: 'high',
    };
  }
  return {
    albiGrade: '3',
    mAlbiGrade: '3',
    gradeLabel: 'Grade 3（3级）',
    interpretation: '肝储备功能严重受损',
    riskLevel: 'critical',
  };
}

function buildIncompleteSummary(message: string): SummaryFragment {
  return {
    scoreId: 'albi',
    shortLabel: 'ALBI',
    shortLine: 'ALBI 待完善',
    fullLine: message,
    complete: false,
    riskLevel: 'neutral',
  };
}

/**
 * 计算 ALBI 评分与改良 mALBI（1 / 2a / 2b / 3）分级
 * 公式：score = 0.66 × log10(TBil μmol/L) - 0.085 × Alb (g/L)
 */
export function evaluateAlbi(input: AlbiInput): AlbiEvaluation {
  const tbilRaw = parseValidNumber(input.tbil, { allowZero: false });
  if (tbilRaw === null) {
    const message = '缺少有效的总胆红素（TBil > 0），无法计算 ALBI 评分。';
    return {
      valid: false,
      result: null,
      reason: 'MISSING_OR_INVALID_TBIL',
      message,
      summary: buildIncompleteSummary(message),
    };
  }

  const albRaw = parseValidNumber(input.alb, { allowZero: false });
  if (albRaw === null) {
    const message = '缺少有效的血清白蛋白（Alb > 0），无法计算 ALBI 评分。';
    return {
      valid: false,
      result: null,
      reason: 'MISSING_OR_INVALID_ALB',
      message,
      summary: buildIncompleteSummary(message),
    };
  }

  const tbilUnit: TbilUnit = input.tbilUnit ?? 'umol/L';
  const albUnit: AlbUnit = input.albUnit ?? 'g/L';

  const tbilUmolL =
    tbilUnit === 'mg/dL' ? tbilRaw * TBIL_UMOL_PER_MG_DL : tbilRaw;
  const albGL = albUnit === 'g/dL' ? albRaw * ALB_GL_PER_G_DL : albRaw;

  const score = 0.66 * Math.log10(tbilUmolL) - 0.085 * albGL;
  const formattedRaw = formatDecimal(score, 2);
  const scoreText = formattedRaw === '-0.00' ? '0.00' : formattedRaw;
  const classification = classifyAlbiScore(score);

  const tbilDisplay =
    tbilUnit === 'umol/L'
      ? `${tbilRaw.toFixed(1)}μmol/L`
      : `${tbilRaw.toFixed(2)}mg/dL`;
  const albDisplay = `${albRaw.toFixed(1)}${albUnit}`;

  const shortLine = `ALBI ${scoreText}（${classification.mAlbiGrade}级）`;
  const fullLine = `ALBI评分：${scoreText}（${classification.gradeLabel}，${classification.interpretation}），TBil ${tbilDisplay}、Alb ${albDisplay}。`;

  const summary: SummaryFragment = {
    scoreId: 'albi',
    shortLabel: 'ALBI',
    shortLine,
    fullLine,
    complete: true,
    riskLevel: classification.riskLevel,
  };

  return {
    valid: true,
    result: {
      score,
      scoreText,
      ...classification,
      normalizedInputs: {
        tbilUmolL,
        albGL,
      },
      summary,
    },
    reason: null,
    message: null,
    summary,
  };
}

/** 便捷纯函数：返回有效 AlbiResult 或 null */
export function calculateAlbi(input: AlbiInput): AlbiResult | null {
  const evaluation = evaluateAlbi(input);
  return evaluation.valid ? evaluation.result : null;
}

/** 从共享患者状态池直接评估 ALBI / mALBI */
export function evaluateAlbiFromPatient(state: PatientState): AlbiEvaluation {
  return evaluateAlbi({
    tbil: state.tbil,
    tbilUnit: state.tbilUnit,
    alb: state.alb,
    albUnit: state.albUnit,
  });
}
