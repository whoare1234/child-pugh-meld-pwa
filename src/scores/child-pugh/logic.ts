import type {
  AlbUnit,
  CoagulationMode,
  RiskLevel,
  SummaryFragment,
  TbilUnit,
} from '../../core/types';
import type { PatientState } from '../../core/patientStore';
import {
  ASCITES_OPTIONS,
  ENCEPHALOPATHY_OPTIONS,
  calculateChildPugh,
  formatTbilUnitLabel,
  getChildPughClassification,
  parseValidNumber,
  scoreAlb,
  scoreCoagulation,
  scoreTbil,
  syncAlbInputFromScore,
  syncAlbScoreFromInput,
  syncCoagulationInputFromScore,
  syncCoagulationScoreFromInput,
  syncTbilInputFromScore,
  syncTbilScoreFromInput,
  type BidirectionalSyncResult,
  type ChildPughGrade,
  type ChildPughInput,
  type ChildPughPoints,
  type ChildPughPrognosis,
  type NumericInput,
} from '../../utils/medicalCalculators';

// 复用并透出原有 Child-Pugh 纯函数与双向同步工具
export {
  ASCITES_OPTIONS,
  ENCEPHALOPATHY_OPTIONS,
  calculateChildPugh,
  formatTbilUnitLabel,
  getChildPughClassification,
  scoreAlb,
  scoreCoagulation,
  scoreTbil,
  syncAlbInputFromScore,
  syncAlbScoreFromInput,
  syncCoagulationInputFromScore,
  syncCoagulationScoreFromInput,
  syncTbilInputFromScore,
  syncTbilScoreFromInput,
};
export type {
  BidirectionalSyncResult,
  ChildPughGrade,
  ChildPughInput,
  ChildPughPoints,
  ChildPughPrognosis,
  NumericInput,
};

/** West-Haven 肝性脑病分级速查条目 */
export interface WestHavenStageItem {
  /** West-Haven 分期 */
  stage: '0期' | '1期' | '2期' | '3期' | '4期';
  /** 简短名称 */
  title: string;
  /** 对应 Child-Pugh 计分 */
  points: ChildPughPoints;
  /** 核心临床表现速查 */
  manifestation: string;
  /** 神经体征/定向力特征 */
  signs: string;
}

/** West-Haven 0~4 期肝性脑病临床表现速查常量 */
export const WEST_HAVEN_GUIDE: ReadonlyArray<WestHavenStageItem> = [
  {
    stage: '0期',
    title: '无明显异常（含隐匿/轻微型 MHE）',
    points: 1,
    manifestation: '意识清楚，性格、行为与智力正常，无明显临床症状。',
    signs: '定向力正常，无扑翼样震颤（MHE 仅神经心理测试异常，Child-Pugh 计 1 分）。',
  },
  {
    stage: '1期',
    title: '轻度意识与行为改变',
    points: 2,
    manifestation: '轻度欣快或焦虑、注意力不集中、简单加减法计算障碍、昼睡夜醒。',
    signs: '时间/空间定向力基本保留，扑翼样震颤多缺如或轻微。',
  },
  {
    stage: '2期',
    title: '嗜睡与时间定向障碍',
    points: 2,
    manifestation: '嗜睡、淡漠、言语含糊、行为异常、时间定向力障碍。',
    signs: '典型扑翼样震颤（Asterixis）常呈阳性，肌张力可增高。',
  },
  {
    stage: '3期',
    title: '昏睡至半昏迷',
    points: 3,
    manifestation: '明显意识模糊、昏睡或半昏迷，但对语言或疼痛刺激仍有反应。',
    signs: '时间和空间定向力均丧失，常无法配合扑翼样震颤检查，可出现巴氏征阳性。',
  },
  {
    stage: '4期',
    title: '昏迷',
    points: 3,
    manifestation: '完全昏迷状态，呼之不应，对疼痛刺激无反应。',
    signs: '无法评估扑翼样震颤，严重者可出现去大脑强直或脑水肿征象。',
  },
];

/** Child-Pugh 评分评估输入 */
export interface ChildPughEvalInput {
  encephalopathy: ChildPughPoints;
  ascites: ChildPughPoints;
  tbilPoints: ChildPughPoints;
  albPoints: ChildPughPoints;
  coagulationPoints: ChildPughPoints;
  tbilValue?: NumericInput;
  tbilUnit?: TbilUnit;
  albValue?: NumericInput;
  albUnit?: AlbUnit;
  coagulationMode?: CoagulationMode;
  coagulationValue?: NumericInput;
  /** 是否为 PBC/PSC 胆汁淤积性肝病模式 */
  cholestatic?: boolean;
  /**
   * 当提供有效化验数值时是否自动以化验数值同步分值档位（默认 true）
   * 确保在患者共享化验池更新数值后，Child-Pugh 自动保持一致不冲突
   */
  autoResolveFromValues?: boolean;
}

/** Child-Pugh 综合评估结果（含统一 RiskLevel 与 SummaryFragment） */
export interface ChildPughEvalResult extends ChildPughPrognosis {
  riskLevel: RiskLevel;
  cholestatic: boolean;
  /** 标注各项化验档位是否由共享化验数值自动命中 */
  syncedFromLabs: {
    tbil: boolean;
    alb: boolean;
    coagulation: boolean;
  };
  summary: SummaryFragment;
}

/** 将 Child-Pugh 分级映射为统一 RiskLevel（A->low, B->moderate, C->high） */
export function mapChildPughRiskLevel(grade: ChildPughGrade): RiskLevel {
  switch (grade) {
    case 'A':
      return 'low';
    case 'B':
      return 'moderate';
    case 'C':
      return 'high';
  }
}

/**
 * 评估 Child-Pugh 肝功能分级并生成标准化病历摘要（已去除过时的 1/2 年历史存活率）
 */
export function evaluateChildPugh(input: ChildPughEvalInput): ChildPughEvalResult {
  const tbilUnit: TbilUnit = input.tbilUnit ?? 'umol/L';
  const albUnit: AlbUnit = input.albUnit ?? 'g/L';
  const coagMode: CoagulationMode = input.coagulationMode ?? 'inr';
  const cholestatic = Boolean(input.cholestatic);
  const autoResolve = input.autoResolveFromValues ?? true;

  const tbilNumeric = parseValidNumber(input.tbilValue, { allowZero: true });
  const albNumeric = parseValidNumber(input.albValue, { allowZero: true });
  const coagNumeric = parseValidNumber(input.coagulationValue, {
    allowZero: coagMode === 'pt_prolong',
  });

  const evaluatedTbil = autoResolve
    ? scoreTbil(input.tbilValue, tbilUnit, cholestatic)
    : null;
  const evaluatedAlb = autoResolve ? scoreAlb(input.albValue, albUnit) : null;
  const evaluatedCoag = autoResolve
    ? scoreCoagulation(input.coagulationValue, coagMode)
    : null;

  const effectiveTbilPoints: ChildPughPoints = evaluatedTbil ?? input.tbilPoints;
  const effectiveAlbPoints: ChildPughPoints = evaluatedAlb ?? input.albPoints;
  const effectiveCoagPoints: ChildPughPoints =
    evaluatedCoag ?? input.coagulationPoints;

  const prognosis = calculateChildPugh({
    encephalopathy: input.encephalopathy,
    ascites: input.ascites,
    tbilPoints: effectiveTbilPoints,
    albPoints: effectiveAlbPoints,
    coagulationPoints: effectiveCoagPoints,
  });

  const riskLevel = mapChildPughRiskLevel(prognosis.grade);

  const tbilText =
    tbilNumeric !== null
      ? `TBil ${tbilUnit === 'umol/L' ? tbilNumeric.toFixed(1) : tbilNumeric.toFixed(2)}${formatTbilUnitLabel(tbilUnit)}(${effectiveTbilPoints}分)`
      : `TBil(${effectiveTbilPoints}分)`;

  const albText =
    albNumeric !== null
      ? `Alb ${albNumeric.toFixed(1)}${albUnit}(${effectiveAlbPoints}分)`
      : `Alb(${effectiveAlbPoints}分)`;

  const coagText =
    coagNumeric !== null
      ? coagMode === 'inr'
        ? `INR ${coagNumeric.toFixed(2)}(${effectiveCoagPoints}分)`
        : `PT延长 ${coagNumeric.toFixed(1)}s(${effectiveCoagPoints}分)`
      : coagMode === 'inr'
        ? `INR(${effectiveCoagPoints}分)`
        : `PT延长(${effectiveCoagPoints}分)`;

  const modeTag = cholestatic ? '，PBC/PSC标准' : '';
  const shortLine = `Child-Pugh ${prognosis.totalScore}分（${prognosis.grade}级${modeTag}）`;
  const fullLine = `Child-Pugh评分：${prognosis.totalScore}分（${prognosis.grade}级${modeTag}，${prognosis.prognosisSummary}），肝性脑病${input.encephalopathy}分、腹水${input.ascites}分、${tbilText}、${albText}、${coagText}。`;

  const summary: SummaryFragment = {
    scoreId: 'child-pugh',
    shortLabel: 'Child-Pugh',
    shortLine,
    fullLine,
    complete: true,
    riskLevel,
  };

  return {
    ...prognosis,
    riskLevel,
    cholestatic,
    syncedFromLabs: {
      tbil: evaluatedTbil !== null,
      alb: evaluatedAlb !== null,
      coagulation: evaluatedCoag !== null,
    },
    summary,
  };
}

/**
 * 从共享患者状态池直接计算 Child-Pugh 评分
 */
export function evaluateChildPughFromPatient(state: PatientState): ChildPughEvalResult {
  const coagValue = state.coagulationMode === 'inr' ? state.inr : state.ptProlong;
  return evaluateChildPugh({
    encephalopathy: state.cpEncephalopathy,
    ascites: state.cpAscites,
    tbilPoints: state.cpTbilPoints,
    albPoints: state.cpAlbPoints,
    coagulationPoints: state.cpCoagPoints,
    tbilValue: state.tbil,
    tbilUnit: state.tbilUnit,
    albValue: state.alb,
    albUnit: state.albUnit,
    coagulationMode: state.coagulationMode,
    coagulationValue: coagValue,
    cholestatic: state.cholestatic,
    autoResolveFromValues: true,
  });
}
