import type { RiskLevel, SummaryFragment } from '../../core/types';
import type { PatientState } from '../../core/patientStore';
import { formatDecimal, parseValidNumber, type NumericInput } from '../../core/units';

/** FIB-4 风险分层类型 */
export type Fib4Category = 'low' | 'indeterminate' | 'high';

/** FIB-4 无效输入原因 */
export type Fib4InvalidReason =
  | 'MISSING_OR_INVALID_AGE'
  | 'MISSING_OR_INVALID_AST'
  | 'MISSING_OR_INVALID_ALT'
  | 'MISSING_OR_INVALID_PLT';

/** FIB-4 计算输入 */
export interface Fib4Input {
  /** 年龄（岁） */
  age: NumericInput;
  /** AST（U/L） */
  ast: NumericInput;
  /** ALT（U/L） */
  alt: NumericInput;
  /** 血小板计数 PLT（×10⁹/L） */
  plt: NumericInput;
}

/** FIB-4 有效计算结果 */
export interface Fib4Result {
  /** 原始计算分值 */
  score: number;
  /** 保留 2 位小数展示文本 */
  scoreText: string;
  /** 风险分层 */
  category: Fib4Category;
  /** 简短分层标签 */
  categoryShortLabel: string;
  /** 完整分层标签 */
  categoryLabel: string;
  /** 临床处置建议 */
  recommendation: string;
  /** 统一风险等级 */
  riskLevel: RiskLevel;
  /** 当前适用的低危/高危界值（≥65 岁低危界值自动上调至 2.00） */
  cutoffs: {
    lowMax: number;
    highMin: number;
    ageAdjusted: boolean;
  };
  /** 特殊人群与临床禁忌警示（如 <35 岁准确度下降、转氨酶显著升高） */
  warnings: string[];
  /** 校验后的输入值 */
  inputs: {
    age: number;
    ast: number;
    alt: number;
    plt: number;
  };
  /** 标准化病历摘要 */
  summary: SummaryFragment;
}

/** 带诊断信息的 FIB-4 评估结果 */
export type Fib4Evaluation =
  | {
      valid: true;
      result: Fib4Result;
      reason: null;
      message: null;
      summary: SummaryFragment;
    }
  | {
      valid: false;
      result: null;
      reason: Fib4InvalidReason;
      message: string;
      summary: SummaryFragment;
    };

export const FIB4_LOW_CUTOFF_UNDER_65 = 1.3;
export const FIB4_LOW_CUTOFF_65_AND_OLDER = 2.0;
export const FIB4_HIGH_CUTOFF = 2.67;
export const FIB4_YOUNG_AGE_WARNING_THRESHOLD = 35;
export const FIB4_ACUTE_TRANSAMINASE_THRESHOLD = 200;

function buildIncompleteSummary(message: string): SummaryFragment {
  return {
    scoreId: 'fib4',
    shortLabel: 'FIB-4',
    shortLine: 'FIB-4 待完善',
    fullLine: message,
    complete: false,
    riskLevel: 'neutral',
  };
}

/**
 * 计算 FIB-4 肝纤维化无创指数
 * 公式：FIB-4 = (年龄 × AST) / (PLT × √ALT)
 * 分层：
 * - age < 65：< 1.30 低危 | 1.30~2.67 灰区 | > 2.67 高危
 * - age >= 65：< 2.00 低危（自动上调） | 2.00~2.67 灰区 | > 2.67 高危
 */
export function evaluateFib4(input: Fib4Input): Fib4Evaluation {
  const age = parseValidNumber(input.age, { allowZero: false });
  if (age === null) {
    const message = '缺少有效的年龄（> 0 岁），无法计算 FIB-4 指数。';
    return {
      valid: false,
      result: null,
      reason: 'MISSING_OR_INVALID_AGE',
      message,
      summary: buildIncompleteSummary(message),
    };
  }

  const ast = parseValidNumber(input.ast, { allowZero: false });
  if (ast === null) {
    const message = '缺少有效的 AST（> 0 U/L），无法计算 FIB-4 指数。';
    return {
      valid: false,
      result: null,
      reason: 'MISSING_OR_INVALID_AST',
      message,
      summary: buildIncompleteSummary(message),
    };
  }

  const alt = parseValidNumber(input.alt, { allowZero: false });
  if (alt === null) {
    const message = '缺少有效的 ALT（> 0 U/L），无法计算 FIB-4 指数。';
    return {
      valid: false,
      result: null,
      reason: 'MISSING_OR_INVALID_ALT',
      message,
      summary: buildIncompleteSummary(message),
    };
  }

  const plt = parseValidNumber(input.plt, { allowZero: false });
  if (plt === null) {
    const message = '缺少有效的血小板 PLT（> 0 ×10⁹/L），无法计算 FIB-4 指数。';
    return {
      valid: false,
      result: null,
      reason: 'MISSING_OR_INVALID_PLT',
      message,
      summary: buildIncompleteSummary(message),
    };
  }

  const score = (age * ast) / (plt * Math.sqrt(alt));
  const scoreText = formatDecimal(score, 2);

  const ageAdjusted = age >= 65;
  const lowMax = ageAdjusted
    ? FIB4_LOW_CUTOFF_65_AND_OLDER
    : FIB4_LOW_CUTOFF_UNDER_65;
  const highMin = FIB4_HIGH_CUTOFF;

  let category: Fib4Category;
  let categoryShortLabel: string;
  let categoryLabel: string;
  let recommendation: string;
  let riskLevel: RiskLevel;

  if (score < lowMax) {
    category = 'low';
    categoryShortLabel = '低危';
    categoryLabel = '进展期纤维化低危';
    recommendation = '进展期肝纤维化风险低，可按指南定期随访复评（如每 1~3 年）。';
    riskLevel = 'low';
  } else if (score <= highMin) {
    category = 'indeterminate';
    categoryShortLabel = '灰区';
    categoryLabel = '灰区（不确定）';
    recommendation =
      '建议进一步行二线无创评估（如瞬时弹性成像 LSM / FibroScan 或 ELF 评分）。';
    riskLevel = 'moderate';
  } else {
    category = 'high';
    categoryShortLabel = '高危';
    categoryLabel = '进展期纤维化高危';
    recommendation =
      '高度提示进展期肝纤维化（F3~F4），建议转诊肝病专科进一步评估与肝癌监测。';
    riskLevel = 'high';
  }

  const warnings: string[] = [];
  if (age < FIB4_YOUNG_AGE_WARNING_THRESHOLD) {
    warnings.push(
      '年龄 < 35 岁：FIB-4 在年轻人群中诊断准确度显著下降，不建议单独依据本指标排除或诊断肝纤维化。'
    );
  }
  if (
    ast > FIB4_ACUTE_TRANSAMINASE_THRESHOLD ||
    alt > FIB4_ACUTE_TRANSAMINASE_THRESHOLD
  ) {
    warnings.push(
      '转氨酶显著升高（AST/ALT > 200 U/L）：急性肝炎或转氨酶暴发期严禁使用 FIB-4，结果将被严重假性高估。'
    );
  }

  const ageDisplay = Number.isInteger(age) ? String(age) : age.toFixed(1);
  const astDisplay = Number.isInteger(ast) ? String(ast) : ast.toFixed(1);
  const altDisplay = Number.isInteger(alt) ? String(alt) : alt.toFixed(1);
  const pltDisplay = Number.isInteger(plt) ? String(plt) : plt.toFixed(1);

  const ageCutoffNote = ageAdjusted ? '，≥65岁低危界值2.00' : '';
  const shortLine = `FIB-4 ${scoreText}（${categoryShortLabel}）`;
  const fullLine = `FIB-4指数：${scoreText}（${categoryLabel}${ageCutoffNote}），年龄${ageDisplay}岁、AST ${astDisplay}U/L、ALT ${altDisplay}U/L、PLT ${pltDisplay}×10⁹/L。`;

  const summary: SummaryFragment = {
    scoreId: 'fib4',
    shortLabel: 'FIB-4',
    shortLine,
    fullLine,
    complete: true,
    riskLevel,
  };

  return {
    valid: true,
    result: {
      score,
      scoreText,
      category,
      categoryShortLabel,
      categoryLabel,
      recommendation,
      riskLevel,
      cutoffs: {
        lowMax,
        highMin,
        ageAdjusted,
      },
      warnings,
      inputs: {
        age,
        ast,
        alt,
        plt,
      },
      summary,
    },
    reason: null,
    message: null,
    summary,
  };
}

/** 便捷纯函数：返回有效 Fib4Result 或 null */
export function calculateFib4(input: Fib4Input): Fib4Result | null {
  const evaluation = evaluateFib4(input);
  return evaluation.valid ? evaluation.result : null;
}

/** 从共享患者状态池直接评估 FIB-4 */
export function evaluateFib4FromPatient(state: PatientState): Fib4Evaluation {
  return evaluateFib4({
    age: state.age,
    ast: state.ast,
    alt: state.alt,
    plt: state.plt,
  });
}
