import type { CrUnit, RiskLevel, SummaryFragment } from '../../core/types';
import {
  formatDecimal,
  normalizeFio2,
  parseValidNumber,
  type NumericInput,
} from '../../core/units';

/** 改良 Marshall 单系统分值（0~4 分） */
export type MarshallPoints = 0 | 1 | 2 | 3 | 4;

/** 心血管系统状态分档 */
export type MarshallCvState =
  | 'sbp_ge_90'
  | 'fluid_resp'
  | 'fluid_non_resp'
  | 'ph_lt_7_3'
  | 'ph_lt_7_2';

export const MARSHALL_CV_OPTIONS: ReadonlyArray<{
  value: MarshallCvState;
  points: MarshallPoints;
  label: string;
  desc: string;
}> = [
  { value: 'sbp_ge_90', points: 0, label: 'SBP ≥ 90 mmHg', desc: '血流动力学稳定' },
  {
    value: 'fluid_resp',
    points: 1,
    label: 'SBP < 90，补液有反应',
    desc: '经液体复苏后血压恢复',
  },
  {
    value: 'fluid_non_resp',
    points: 2,
    label: 'SBP < 90，补液无反应',
    desc: '液体复苏无效，提示心血管衰竭',
  },
  {
    value: 'ph_lt_7_3',
    points: 3,
    label: 'SBP < 90 且 pH < 7.3',
    desc: '低血压合并明显酸中毒',
  },
  {
    value: 'ph_lt_7_2',
    points: 4,
    label: 'SBP < 90 且 pH < 7.2',
    desc: '低血压合并严重酸中毒',
  },
];

export interface MarshallInput {
  /** 动脉氧分压 PaO2 (mmHg) */
  pao2?: NumericInput;
  /** 吸入氧浓度 FiO2（支持 0.21~1.0 小数或 21~100 百分比） */
  fio2?: NumericInput;
  /** 可选：直接提供氧合指数 PaO2/FiO2 (mmHg) */
  ratio?: NumericInput;
  /** 血肌酐数值 */
  cr: NumericInput;
  /** 血肌酐单位（按所选单位直判防漂移） */
  crUnit: CrUnit;
  /** 心血管系统状态 */
  cvState: MarshallCvState;
}

export interface MarshallRespiratoryBreakdown {
  points: MarshallPoints;
  evaluated: boolean;
  ratio: number | null;
  normalizedFio2: number | null;
  fio2WasPercent: boolean;
  fio2Invalid: boolean;
  note: string;
}

export interface MarshallRenalBreakdown {
  points: MarshallPoints;
  evaluated: boolean;
  value: number | null;
  unit: CrUnit;
  note: string;
}

export interface MarshallCvBreakdown {
  points: MarshallPoints;
  state: MarshallCvState;
  label: string;
}

export interface MarshallResult {
  /** 三系统总分（0~12 分） */
  totalScore: number;
  /** 单系统最高分（0~4 分） */
  maxSystemScore: MarshallPoints;
  /** 是否存在器官衰竭（任一系统 ≥ 2 分） */
  hasOrganFailure: boolean;
  /** 是否存在多器官衰竭（≥ 2 个系统 ≥ 2 分） */
  multiOrganFailure: boolean;
  /** 存在器官衰竭的系统名称列表 */
  failedSystems: string[];
  /** 是否已完成有效评估 */
  complete: boolean;
  /** 缺失建议补充项 */
  missingFields: string[];
  /** 风险等级 */
  riskLevel: RiskLevel;
  /** 临床分级标签 */
  gradeLabel: string;
  /** 2012 修订版亚特兰大持续时间分型提示 */
  atlantaTimingNote: string;
  /** 各系统明细 */
  respiratory: MarshallRespiratoryBreakdown;
  renal: MarshallRenalBreakdown;
  cv: MarshallCvBreakdown;
  /** 标准化病历摘要片段 */
  summary: SummaryFragment;
}

/** 呼吸系统：依据氧合指数 PaO2/FiO2 判分（0~4） */
export function scoreMarshallRatio(ratio: number): MarshallPoints {
  if (ratio > 400) return 0;
  if (ratio > 300) return 1;
  if (ratio > 200) return 2;
  if (ratio > 100) return 3;
  return 4;
}

/**
 * 呼吸系统评估：支持 PaO2 + FiO2（经 normalizeFio2 防止小数/百分比差 100 倍陷阱）或直接 ratio
 * 未填呼吸数据时默认计 0 分并标明未评估呼吸氧合
 */
export function evaluateMarshallRespiratory(
  pao2?: NumericInput,
  fio2?: NumericInput,
  directRatio?: NumericInput
): MarshallRespiratoryBreakdown {
  const parsedPao2 = parseValidNumber(pao2);
  const fio2Norm = normalizeFio2(fio2);

  // 若用户输入了非法 FiO2（例如 5 或 150），优先标明异常，避免静默误算
  if (fio2Norm.invalid) {
    return {
      points: 0,
      evaluated: false,
      ratio: null,
      normalizedFio2: null,
      fio2WasPercent: false,
      fio2Invalid: true,
      note: 'FiO₂ 数值超出合理范围（应为 0.21~1.0 或 21~100%），暂按未评估处理',
    };
  }

  if (parsedPao2 !== null && fio2Norm.value !== null) {
    const ratio = Math.round(parsedPao2 / fio2Norm.value);
    const points = scoreMarshallRatio(ratio);
    return {
      points,
      evaluated: true,
      ratio,
      normalizedFio2: fio2Norm.value,
      fio2WasPercent: fio2Norm.wasPercent,
      fio2Invalid: false,
      note: `PaO₂/FiO₂ ${ratio} mmHg`,
    };
  }

  const parsedRatio = parseValidNumber(directRatio);
  if (parsedRatio !== null) {
    const ratio = Math.round(parsedRatio);
    const points = scoreMarshallRatio(parsedRatio);
    return {
      points,
      evaluated: true,
      ratio,
      normalizedFio2: null,
      fio2WasPercent: false,
      fio2Invalid: false,
      note: `PaO₂/FiO₂ ${ratio} mmHg`,
    };
  }

  return {
    points: 0,
    evaluated: false,
    ratio: null,
    normalizedFio2: fio2Norm.value,
    fio2WasPercent: fio2Norm.wasPercent,
    fio2Invalid: false,
    note: '未评估呼吸氧合（默认计 0 分）',
  };
}

/**
 * 肾脏系统：按所选单位直判 Cr，防换算边界漂移
 * - umol/L: <134→0, 134~169→1, 170~310→2, 311~439→3, >439→4
 * - mg/dL:  <1.4→0, 1.4~1.8→1, 1.9~3.6→2, 3.6~4.9→3, >4.9→4
 * （注：原 2012 修订版亚特兰大表格 mg/dL 在 3.6 存在印刷重叠，此处 <=3.6 归 2 分、>3.6~4.9 归 3 分，两者均已满足 ≥2 分肾衰竭标准）
 */
export function evaluateMarshallRenal(
  cr: NumericInput,
  unit: CrUnit
): MarshallRenalBreakdown {
  const val = parseValidNumber(cr);
  if (val === null) {
    return {
      points: 0,
      evaluated: false,
      value: null,
      unit,
      note: '未填写血肌酐',
    };
  }

  let points: MarshallPoints;
  if (unit === 'umol/L') {
    if (val < 134) points = 0;
    else if (val < 170) points = 1;
    else if (val <= 310) points = 2;
    else if (val <= 439) points = 3;
    else points = 4;
  } else {
    if (val < 1.4) points = 0;
    else if (val < 1.9) points = 1;
    else if (val <= 3.6) points = 2;
    else if (val <= 4.9) points = 3;
    else points = 4;
  }

  const unitDisplay = unit === 'umol/L' ? 'μmol/L' : 'mg/dL';
  const formattedVal =
    unit === 'umol/L' ? formatDecimal(val, 1) : formatDecimal(val, 2);

  return {
    points,
    evaluated: true,
    value: val,
    unit,
    note: `Cr ${formattedVal} ${unitDisplay}`,
  };
}

/** 心血管系统判分（0~4） */
export function evaluateMarshallCv(state: MarshallCvState): MarshallCvBreakdown {
  const matched =
    MARSHALL_CV_OPTIONS.find((item) => item.value === state) ??
    MARSHALL_CV_OPTIONS[0];
  return {
    points: matched.points,
    state: matched.value,
    label: matched.label,
  };
}

/** 辅助提示：共享池 SBP < 90 mmHg 时提醒核对心血管分档 */
export function isSbpHypotensive(sbp: NumericInput): boolean {
  const num = parseValidNumber(sbp);
  return num !== null && num < 90;
}

const ATLANTA_TIMING_GUIDANCE =
  '持续 <48h 为中重症急性胰腺炎（MSAP），持续 ≥48h 为重症急性胰腺炎（SAP）。';

/**
 * 计算改良 Marshall 器官功能评分（2012 修订版亚特兰大标准）
 */
export function calculateMarshall(input: MarshallInput): MarshallResult {
  const respiratory = evaluateMarshallRespiratory(
    input.pao2,
    input.fio2,
    input.ratio
  );
  const renal = evaluateMarshallRenal(input.cr, input.crUnit);
  const cv = evaluateMarshallCv(input.cvState);

  const totalScore = respiratory.points + renal.points + cv.points;
  const maxSystemScore = Math.max(
    respiratory.points,
    renal.points,
    cv.points
  ) as MarshallPoints;

  const failedSystems: string[] = [];
  if (respiratory.points >= 2) failedSystems.push('呼吸系统');
  if (renal.points >= 2) failedSystems.push('肾脏系统');
  if (cv.points >= 2) failedSystems.push('心血管系统');

  const hasOrganFailure = failedSystems.length > 0;
  const multiOrganFailure = failedSystems.length >= 2;

  const missingFields: string[] = [];
  if (!renal.evaluated) {
    missingFields.push('血肌酐');
  }

  // 填写了血肌酐，或即使血肌酐未回报但呼吸/心血管已满足器官衰竭(≥2分)时，均可输出有效临床结论
  const complete = (renal.evaluated || hasOrganFailure) && !respiratory.fio2Invalid;

  let riskLevel: RiskLevel;
  let gradeLabel: string;
  let atlantaTimingNote: string;

  if (!complete) {
    riskLevel = 'neutral';
    gradeLabel = respiratory.fio2Invalid ? 'FiO₂ 数值异常' : '待补录血肌酐';
    atlantaTimingNote = respiratory.fio2Invalid
      ? '请核对 FiO₂ 输入（0.21~1.0 或 21~100%）。'
      : `请补录血肌酐完成器官功能评估（未行血气时呼吸默认计 0 分）。${ATLANTA_TIMING_GUIDANCE}`;
  } else if (multiOrganFailure || maxSystemScore >= 3) {
    riskLevel = 'critical';
    gradeLabel = multiOrganFailure
      ? `多器官衰竭（${failedSystems.join('、')}）`
      : `重度器官衰竭（${failedSystems.join('、')}）`;
    atlantaTimingNote = `存在器官衰竭（任一系统 ≥ 2 分）：${ATLANTA_TIMING_GUIDANCE}`;
  } else if (hasOrganFailure) {
    riskLevel = 'high';
    gradeLabel = `器官衰竭（${failedSystems.join('、')}）`;
    atlantaTimingNote = `存在器官衰竭（任一系统 ≥ 2 分）：${ATLANTA_TIMING_GUIDANCE}`;
  } else if (totalScore >= 1) {
    riskLevel = 'moderate';
    gradeLabel = '轻度脏器受累（未达衰竭）';
    atlantaTimingNote = `当前各系统均 < 2 分，暂未达器官衰竭标准；若后续恶化至 ≥ 2 分，${ATLANTA_TIMING_GUIDANCE}`;
  } else {
    riskLevel = 'low';
    gradeLabel = '无器官衰竭';
    atlantaTimingNote = `当前无器官衰竭依据；如出现任一系统 ≥ 2 分，${ATLANTA_TIMING_GUIDANCE}`;
  }

  const shortLine = complete
    ? hasOrganFailure
      ? `改良Marshall 总分${totalScore}分（器官衰竭：${failedSystems.join('、')}）`
      : `改良Marshall 总分${totalScore}分（${gradeLabel}）`
    : `改良Marshall 待补全`;

  const failureConclusion = hasOrganFailure
    ? `存在器官衰竭（受累：${failedSystems.join('、')}）；${ATLANTA_TIMING_GUIDANCE}`
    : '无器官衰竭（各系统均 <2 分）。';

  const fullLine = complete
    ? `改良Marshall器官功能评分：总分${totalScore}分（呼吸${respiratory.points}分[${respiratory.note}]、肾脏${renal.points}分[${renal.note}]、心血管${cv.points}分[${cv.label}]），${failureConclusion}`
    : `改良Marshall器官功能评分：待补全（${respiratory.fio2Invalid ? 'FiO₂ 数值异常' : `缺${missingFields.join('、')}`}）。`;

  const summary: SummaryFragment = {
    scoreId: 'marshall',
    shortLabel: '改良 Marshall',
    shortLine,
    fullLine,
    complete,
    riskLevel,
  };

  return {
    totalScore,
    maxSystemScore,
    hasOrganFailure,
    multiOrganFailure,
    failedSystems,
    complete,
    missingFields,
    riskLevel,
    gradeLabel,
    atlantaTimingNote,
    respiratory,
    renal,
    cv,
    summary,
  };
}
