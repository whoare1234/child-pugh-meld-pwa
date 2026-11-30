/**
 * 医学肝功能与终末期肝病评分核心纯函数模块
 * 包含：
 * 1. Child-Pugh 肝功能分级评分（常规肝病 & PBC/PSC 胆汁淤积模式，支持数值与分值档位双向同步）
 * 2. UNOS MELD & MELD-Na 评分及 3 个月病死率参考分层
 * 3. 常用肝病检验指标单位换算（TBil、Alb、Cr）
 * 4. 病程记录临床摘要文本格式化
 */

// ==================== 基础类型定义 ====================

/** Child-Pugh 单项指标分值档位（1、2、3 分） */
export type ChildPughPoints = 1 | 2 | 3;

/** Child-Pugh 分级（A、B、C 级） */
export type ChildPughGrade = 'A' | 'B' | 'C';

/** 分级对应的前端语义主题色 */
export type PrognosisThemeColor = 'emerald' | 'amber' | 'rose';

/** 总胆红素 (TBil) 单位 */
export type TbilUnit = 'umol/L' | 'mg/dL';

/** 血清白蛋白 (Alb) 单位 */
export type AlbUnit = 'g/L' | 'g/dL';

/** 凝血功能评估模式：INR 或 PT 延长秒数 */
export type CoagulationMode = 'inr' | 'pt_prolong';

/** 血肌酐 (Cr) 单位 */
export type CrUnit = 'umol/L' | 'mg/dL';

/** 数值输入类型（允许数字、字符串、null 或 undefined，内部进行安全解析） */
export type NumericInput = number | string | null | undefined;

// ==================== 医学常量定义 ====================

/** 总胆红素换算系数：1 mg/dL = 17.1 μmol/L */
export const TBIL_UMOL_PER_MG_DL = 17.1;

/** 血清白蛋白换算系数：1 g/dL = 10 g/L */
export const ALB_GL_PER_G_DL = 10;

/** 血肌酐换算系数：1 mg/dL = 88.4 μmol/L */
export const CR_UMOL_PER_MG_DL = 88.4;

/** UNOS MELD-Na 默认血钠参考值（mmol/L） */
export const DEFAULT_NA_MMOL_L = 137;

/** UNOS MELD-Na 血钠截断下限（mmol/L） */
export const MELD_NA_MIN = 125;

/** UNOS MELD-Na 血钠截断上限（mmol/L） */
export const MELD_NA_MAX = 137;

/** UNOS MELD 实验室参数下限截断值（TBil mg/dL, INR, Cr mg/dL 均 < 1.0 按 1.0 计） */
export const MELD_LAB_MIN = 1.0;

/** UNOS MELD 血肌酐上限截断值（4.0 mg/dL） */
export const MELD_CR_MAX_MG_DL = 4.0;

/** 肝性脑病分值档位临床描述 */
export const ENCEPHALOPATHY_OPTIONS: ReadonlyArray<{
  points: ChildPughPoints;
  label: string;
  description: string;
}> = [
  { points: 1, label: '无', description: '无肝性脑病' },
  { points: 2, label: '1~2期', description: '轻度意识改变、扑翼样震颤' },
  { points: 3, label: '3~4期', description: '嗜睡、昏迷' },
];

/** 腹水分值档位临床描述 */
export const ASCITES_OPTIONS: ReadonlyArray<{
  points: ChildPughPoints;
  label: string;
  description: string;
}> = [
  { points: 1, label: '无', description: '无腹水' },
  { points: 2, label: '轻度', description: '轻度（或利尿剂可控制）' },
  { points: 3, label: '中~重度', description: '中~重度（或利尿剂难控制）' },
];

// ==================== 单位显示与换算函数 ====================

/**
 * 获取总胆红素前端展示单位文本
 */
export function formatTbilUnitLabel(unit: TbilUnit): string {
  return unit === 'umol/L' ? 'μmol/L' : 'mg/dL';
}

/**
 * 获取血肌酐前端展示单位文本
 */
export function formatCrUnitLabel(unit: CrUnit): string {
  return unit === 'umol/L' ? 'μmol/L' : 'mg/dL';
}

/**
 * 安全解析用户输入为有限数值
 * 边界校验：
 * - 对 null、undefined、空字符串、纯空白字符串返回 null
 * - 对 NaN、Infinity、-Infinity 返回 null
 * - 对负数（< 0）返回 null
 * - 当 allowZero 为 false 时，0 也视为无效输入（返回 null）
 */
export function parseValidNumber(
  input: NumericInput,
  options: { allowZero?: boolean } = {}
): number | null {
  const { allowZero = true } = options;

  if (input === null || input === undefined) {
    return null;
  }

  let parsed: number;
  if (typeof input === 'number') {
    parsed = input;
  } else if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed === '') {
      return null;
    }
    parsed = Number(trimmed);
  } else {
    return null;
  }

  // 排除 NaN、正负无穷大以及负数
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }

  // 部分生理指标（如 INR、血肌酐、血钠）不允许为 0
  if (!allowZero && parsed === 0) {
    return null;
  }

  return parsed;
}

/**
 * 总胆红素 (TBil) 单位换算：1 mg/dL = 17.1 μmol/L
 * 若输入无效（NaN、负数、空值）返回 null
 */
export function convertTbil(
  value: NumericInput,
  fromUnit: TbilUnit,
  toUnit: TbilUnit
): number | null {
  const numeric = parseValidNumber(value, { allowZero: true });
  if (numeric === null) {
    return null;
  }
  if (fromUnit === toUnit) {
    return numeric;
  }
  return fromUnit === 'mg/dL'
    ? numeric * TBIL_UMOL_PER_MG_DL
    : numeric / TBIL_UMOL_PER_MG_DL;
}

/**
 * 血清白蛋白 (Alb) 单位换算：1 g/dL = 10 g/L
 * 若输入无效（NaN、负数、空值）返回 null
 */
export function convertAlb(
  value: NumericInput,
  fromUnit: AlbUnit,
  toUnit: AlbUnit
): number | null {
  const numeric = parseValidNumber(value, { allowZero: true });
  if (numeric === null) {
    return null;
  }
  if (fromUnit === toUnit) {
    return numeric;
  }
  return fromUnit === 'g/dL'
    ? numeric * ALB_GL_PER_G_DL
    : numeric / ALB_GL_PER_G_DL;
}

/**
 * 血肌酐 (Cr) 单位换算：1 mg/dL = 88.4 μmol/L
 * 若输入无效（NaN、负数、0 或空值）返回 null
 */
export function convertCr(
  value: NumericInput,
  fromUnit: CrUnit,
  toUnit: CrUnit
): number | null {
  // 血肌酐生理上恒大于 0，避免 0 值参与后续对数运算或产生误判
  const numeric = parseValidNumber(value, { allowZero: false });
  if (numeric === null) {
    return null;
  }
  if (fromUnit === toUnit) {
    return numeric;
  }
  return fromUnit === 'mg/dL'
    ? numeric * CR_UMOL_PER_MG_DL
    : numeric / CR_UMOL_PER_MG_DL;
}

// ==================== Child-Pugh 单项分值判定函数 ====================

/**
 * 根据总胆红素数值判定 Child-Pugh 分值档位（1 | 2 | 3）
 * 边界说明：
 * - 非法输入（NaN、负数、空值）返回 null，调用方不应覆盖当前手动档位
 * - 直接按所选单位的临床界值判断，避免单位换算舍入误差导致临界点漂移
 * - 常规肝病 (cholestatic = false):
 *   - umol/L: < 34 => 1; [34, 51] => 2; > 51 => 3
 *   - mg/dL:  < 2.0 => 1; [2.0, 3.0] => 2; > 3.0 => 3
 * - 胆汁淤积性肝病 PBC/PSC (cholestatic = true):
 *   - umol/L: < 68 => 1; [68, 170] => 2; > 170 => 3
 *   - mg/dL:  < 4.0 => 1; [4.0, 10.0] => 2; > 10.0 => 3
 */
export function scoreTbil(
  value: NumericInput,
  unit: TbilUnit = 'umol/L',
  cholestatic = false
): ChildPughPoints | null {
  const numeric = parseValidNumber(value, { allowZero: true });
  if (numeric === null) {
    return null;
  }

  const [lowMax, midMax] = cholestatic
    ? unit === 'umol/L'
      ? [68, 170]
      : [4.0, 10.0]
    : unit === 'umol/L'
      ? [34, 51]
      : [2.0, 3.0];

  if (numeric < lowMax) return 1;
  if (numeric <= midMax) return 2;
  return 3;
}

/**
 * 根据血清白蛋白数值判定 Child-Pugh 分值档位（1 | 2 | 3）
 * 边界说明：
 * - 非法输入（NaN、负数、空值）返回 null
 * - g/L:  > 35 => 1; [28, 35] => 2; < 28 => 3
 * - g/dL: > 3.5 => 1; [2.8, 3.5] => 2; < 2.8 => 3
 */
export function scoreAlb(
  value: NumericInput,
  unit: AlbUnit = 'g/L'
): ChildPughPoints | null {
  const numeric = parseValidNumber(value, { allowZero: true });
  if (numeric === null) {
    return null;
  }

  const [lowMin, highMin] = unit === 'g/L' ? [28, 35] : [2.8, 3.5];

  if (numeric > highMin) return 1;
  if (numeric >= lowMin) return 2;
  return 3;
}

/**
 * 根据凝血功能数值判定 Child-Pugh 分值档位（1 | 2 | 3）
 * 边界说明：
 * - INR 模式：输入必须 > 0；< 1.7 => 1; [1.7, 2.3] => 2; > 2.3 => 3
 * - PT 延长秒数模式：输入 >= 0（0秒延长属正常）；< 4 => 1; [4, 6] => 2; > 6 => 3
 * - 非法输入（NaN、负数、空值，或 INR <= 0）返回 null
 */
export function scoreCoagulation(
  value: NumericInput,
  mode: CoagulationMode = 'inr'
): ChildPughPoints | null {
  // INR 不能为 0；PT 延长秒数允许为 0
  const allowZero = mode === 'pt_prolong';
  const numeric = parseValidNumber(value, { allowZero });
  if (numeric === null) {
    return null;
  }

  const [lowMax, midMax] = mode === 'inr' ? [1.7, 2.3] : [4, 6];

  if (numeric < lowMax) return 1;
  if (numeric <= midMax) return 2;
  return 3;
}

// ==================== 双向同步辅助函数 ====================

/** 双向同步结果 */
export interface BidirectionalSyncResult {
  /** 同步后的分值档位（数值无效时保留原档位） */
  points: ChildPughPoints;
  /** 同步后的有效数值（手动切换档位且原数值与新档位冲突时置为 null） */
  numericValue: number | null;
  /** 是否发生了自动档位判定 */
  matchedByNumeric: boolean;
}

/**
 * 正向同步：用户输入具体化验数值时，自动判定档位
 * - 若输入有效，则以自动判定档位更新 points，并返回解析后的 numericValue
 * - 若输入无效（空值、NaN、负数等），则保持 currentPoints 不被覆盖，numericValue 为 null
 */
export function syncScoreFromNumericInput(
  rawValue: NumericInput,
  currentPoints: ChildPughPoints,
  evaluator: (val: NumericInput) => ChildPughPoints | null,
  options: { allowZero?: boolean } = {}
): BidirectionalSyncResult {
  const numericValue = parseValidNumber(rawValue, options);
  const evaluated = evaluator(rawValue);

  if (numericValue === null || evaluated === null) {
    return {
      points: currentPoints,
      numericValue: null,
      matchedByNumeric: false,
    };
  }

  return {
    points: evaluated,
    numericValue,
    matchedByNumeric: true,
  };
}

/**
 * 反向同步：用户直接点击分值档位（1 | 2 | 3）时，同步数值状态
 * - 若当前已有化验数值且其判定档位与用户点击档位一致，则保留该数值，避免误清空
 * - 若当前数值判定档位与用户点击的档位冲突（或当前无数值），则清空 numericValue（返回 null），
 *   确保病历摘要文本不会出现“数值与分值矛盾”的临床错误
 */
export function syncInputFromScoreClick(
  selectedPoints: ChildPughPoints,
  currentRawValue: NumericInput,
  evaluator: (val: NumericInput) => ChildPughPoints | null,
  options: { allowZero?: boolean } = {}
): BidirectionalSyncResult {
  const numericValue = parseValidNumber(currentRawValue, options);
  const evaluated = evaluator(currentRawValue);

  if (numericValue !== null && evaluated === selectedPoints) {
    return {
      points: selectedPoints,
      numericValue,
      matchedByNumeric: true,
    };
  }

  return {
    points: selectedPoints,
    numericValue: null,
    matchedByNumeric: false,
  };
}

/** TBil 双向同步：根据输入数值同步 TBil 分值 */
export function syncTbilScoreFromInput(
  rawValue: NumericInput,
  currentPoints: ChildPughPoints,
  unit: TbilUnit = 'umol/L',
  cholestatic = false
): BidirectionalSyncResult {
  return syncScoreFromNumericInput(
    rawValue,
    currentPoints,
    (v) => scoreTbil(v, unit, cholestatic),
    { allowZero: true }
  );
}

/** TBil 双向同步：点击分值档位时同步 TBil 数值 */
export function syncTbilInputFromScore(
  selectedPoints: ChildPughPoints,
  currentRawValue: NumericInput,
  unit: TbilUnit = 'umol/L',
  cholestatic = false
): BidirectionalSyncResult {
  return syncInputFromScoreClick(
    selectedPoints,
    currentRawValue,
    (v) => scoreTbil(v, unit, cholestatic),
    { allowZero: true }
  );
}

/** Alb 双向同步：根据输入数值同步 Alb 分值 */
export function syncAlbScoreFromInput(
  rawValue: NumericInput,
  currentPoints: ChildPughPoints,
  unit: AlbUnit = 'g/L'
): BidirectionalSyncResult {
  return syncScoreFromNumericInput(
    rawValue,
    currentPoints,
    (v) => scoreAlb(v, unit),
    { allowZero: true }
  );
}

/** Alb 双向同步：点击分值档位时同步 Alb 数值 */
export function syncAlbInputFromScore(
  selectedPoints: ChildPughPoints,
  currentRawValue: NumericInput,
  unit: AlbUnit = 'g/L'
): BidirectionalSyncResult {
  return syncInputFromScoreClick(
    selectedPoints,
    currentRawValue,
    (v) => scoreAlb(v, unit),
    { allowZero: true }
  );
}

/** 凝血功能双向同步：根据输入数值同步凝血分值 */
export function syncCoagulationScoreFromInput(
  rawValue: NumericInput,
  currentPoints: ChildPughPoints,
  mode: CoagulationMode = 'inr'
): BidirectionalSyncResult {
  return syncScoreFromNumericInput(
    rawValue,
    currentPoints,
    (v) => scoreCoagulation(v, mode),
    { allowZero: mode === 'pt_prolong' }
  );
}

/** 凝血功能双向同步：点击分值档位时同步凝血数值 */
export function syncCoagulationInputFromScore(
  selectedPoints: ChildPughPoints,
  currentRawValue: NumericInput,
  mode: CoagulationMode = 'inr'
): BidirectionalSyncResult {
  return syncInputFromScoreClick(
    selectedPoints,
    currentRawValue,
    (v) => scoreCoagulation(v, mode),
    { allowZero: mode === 'pt_prolong' }
  );
}

// ==================== Child-Pugh 总分与分级计算 ====================

/** Child-Pugh 评分输入参数 */
export interface ChildPughInput {
  /** 肝性脑病分值（1 | 2 | 3） */
  encephalopathy: ChildPughPoints;
  /** 腹水分值（1 | 2 | 3） */
  ascites: ChildPughPoints;
  /** 总胆红素分值（1 | 2 | 3），若传入有效 tbilValue 且 autoSyncFromValues=true 可自动重算 */
  tbilPoints: ChildPughPoints;
  /** 血清白蛋白分值（1 | 2 | 3） */
  albPoints: ChildPughPoints;
  /** 凝血功能分值（1 | 2 | 3） */
  coagulationPoints: ChildPughPoints;
}

/** Child-Pugh 分级与预后结果 */
export interface ChildPughPrognosis {
  /** 总分（5 ~ 15） */
  totalScore: number;
  /** 分级（'A' | 'B' | 'C'） */
  grade: ChildPughGrade;
  /** 分级中文标签（如 'A 级'） */
  gradeLabel: string;
  /** 肝功能评估 */
  liverFunction: string;
  /** 手术耐受性评估 */
  surgeryTolerance: string;
  /** 1 年存活率参考 */
  survivalRate1Year: string;
  /** 2 年存活率参考 */
  survivalRate2Year: string;
  /** 预后综合描述 */
  prognosisSummary: string;
  /** UI 语义主题色 */
  themeColor: PrognosisThemeColor;
  /** 各项分值明细 */
  breakdown: {
    encephalopathy: ChildPughPoints;
    ascites: ChildPughPoints;
    tbil: ChildPughPoints;
    alb: ChildPughPoints;
    coagulation: ChildPughPoints;
  };
}

/**
 * 根据总分（5 ~ 15 分）获取 Child-Pugh 分级与临床预后信息
 * 边界校验：若 totalScore 非法或不在 [5, 15] 区间内，抛出明确错误
 */
export function getChildPughClassification(
  totalScore: number
): Omit<ChildPughPrognosis, 'totalScore' | 'breakdown'> {
  if (!Number.isInteger(totalScore) || totalScore < 5 || totalScore > 15) {
    throw new RangeError(
      `Child-Pugh 总分必须为 5~15 之间的整数，当前值: ${totalScore}`
    );
  }

  if (totalScore <= 6) {
    return {
      grade: 'A',
      gradeLabel: 'A 级',
      liverFunction: '肝功能良好',
      surgeryTolerance: '手术耐受性好',
      survivalRate1Year: '约 100%',
      survivalRate2Year: '约 85%',
      prognosisSummary: '1年存活率约 100%，2年约 85%',
      themeColor: 'emerald',
    };
  }

  if (totalScore <= 9) {
    return {
      grade: 'B',
      gradeLabel: 'B 级',
      liverFunction: '肝功能轻中度受损',
      surgeryTolerance: '术前需保肝改善',
      survivalRate1Year: '约 80%',
      survivalRate2Year: '约 60%',
      prognosisSummary: '1年存活率约 80%，2年约 60%',
      themeColor: 'amber',
    };
  }

  return {
    grade: 'C',
    gradeLabel: 'C 级',
    liverFunction: '肝功能严重受损',
    surgeryTolerance: '手术禁忌',
    survivalRate1Year: '约 45%',
    survivalRate2Year: '约 35%',
    prognosisSummary: '1年存活率约 45%，2年约 35%',
    themeColor: 'rose',
  };
}

/**
 * 计算 Child-Pugh 总分、分级及预后评估
 */
export function calculateChildPugh(input: ChildPughInput): ChildPughPrognosis {
  const totalScore =
    input.encephalopathy +
    input.ascites +
    input.tbilPoints +
    input.albPoints +
    input.coagulationPoints;

  const classification = getChildPughClassification(totalScore);

  return {
    totalScore,
    ...classification,
    breakdown: {
      encephalopathy: input.encephalopathy,
      ascites: input.ascites,
      tbil: input.tbilPoints,
      alb: input.albPoints,
      coagulation: input.coagulationPoints,
    },
  };
}

// ==================== MELD / MELD-Na 评分计算 ====================

/** MELD 病死率分层信息（Kamath / Wiesner 经典分层） */
export interface MeldMortalityInfo {
  /** 分数区间描述 */
  scoreRange: string;
  /** 3 个月预期病死率 */
  mortalityRate3Month: string;
  /** 风险等级 */
  riskLevel: 'low' | 'moderate' | 'high' | 'very_high' | 'critical';
}

/** MELD 无法计算时的错误原因枚举 */
export type MeldInvalidReason =
  | 'PT_PROLONG_MODE_UNSUPPORTED'
  | 'MISSING_OR_INVALID_TBIL'
  | 'MISSING_OR_INVALID_INR'
  | 'MISSING_OR_INVALID_CR';

/** MELD 计算输入参数 */
export interface MeldInput {
  /** 总胆红素数值 */
  tbilValue: NumericInput;
  /** 总胆红素单位（默认 'umol/L'） */
  tbilUnit?: TbilUnit;
  /** 凝血评估模式（仅 'inr' 支持 MELD 计算；'pt_prolong' 时将明确拒绝计算） */
  coagulationMode?: CoagulationMode;
  /** INR 数值 */
  inrValue: NumericInput;
  /** 血肌酐数值 */
  crValue: NumericInput;
  /** 血肌酐单位（默认 'umol/L'） */
  crUnit?: CrUnit;
  /** 血钠数值（单位 mmol/L，不传或 null 时默认 137） */
  naValue?: NumericInput;
}

/** MELD 计算有效结果 */
export interface MeldResult {
  /** 标准 UNOS MELD 分数（四舍五入整数） */
  meld: number;
  /** MELD-Na 分数（若传入显式非法血钠值如 NaN/负数，则为 null） */
  meldNa: number | null;
  /** 参与计算时截断后的标准化指标（mg/dL 与 mmol/L） */
  normalizedInputs: {
    tbilMgDl: number;
    inr: number;
    crMgDl: number;
    naMmolL: number | null;
  };
  /** 基于 MELD 的 3 个月病死率参考 */
  mortality: MeldMortalityInfo;
  /** 基于 MELD-Na 的 3 个月病死率参考（若 meldNa 为 null 则为 null） */
  meldNaMortality: MeldMortalityInfo | null;
}

/** 带诊断信息的 MELD 评估结果 */
export type MeldEvaluation =
  | {
      valid: true;
      result: MeldResult;
      reason: null;
      message: null;
    }
  | {
      valid: false;
      result: null;
      reason: MeldInvalidReason;
      message: string;
    };

/**
 * 获取 MELD / MELD-Na 分数对应的 3 个月病死率参考区间（Kamath / Wiesner 分层）
 * - <= 9:   约 1.9%
 * - 10~19:  约 6.0%
 * - 20~29:  约 19.6%
 * - 30~39:  约 52.6%
 * - >= 40:  约 71.3%
 */
export function getMeldMortality3Month(score: number): MeldMortalityInfo {
  if (score <= 9) {
    return {
      scoreRange: '≤ 9 分',
      mortalityRate3Month: '约 1.9%',
      riskLevel: 'low',
    };
  }
  if (score <= 19) {
    return {
      scoreRange: '10 ~ 19 分',
      mortalityRate3Month: '约 6.0%',
      riskLevel: 'moderate',
    };
  }
  if (score <= 29) {
    return {
      scoreRange: '20 ~ 29 分',
      mortalityRate3Month: '约 19.6%',
      riskLevel: 'high',
    };
  }
  if (score <= 39) {
    return {
      scoreRange: '30 ~ 39 分',
      mortalityRate3Month: '约 52.6%',
      riskLevel: 'very_high',
    };
  }
  return {
    scoreRange: '≥ 40 分',
    mortalityRate3Month: '约 71.3%',
    riskLevel: 'critical',
  };
}

/**
 * 评估 MELD 与 MELD-Na（返回完整诊断信息，供 UI 明确提示缺失项或模式不兼容）
 * 边界校验：
 * 1. 若 coagulationMode === 'pt_prolong'，MELD 必须基于 INR，禁止使用假值计算，直接返回 invalid
 * 2. TBil、INR、Cr 任一缺失、为 NaN、负数或 <= 0 时，返回明确缺失提示
 * 3. TBil(mg/dL)、INR、Cr(mg/dL) 低于 1.0 时按 1.0 截断；Cr(mg/dL) 高于 4.0 时按 4.0 截断
 * 4. 血钠 Na：未填写（undefined / null / ''）时默认 137；若显式填入 NaN 或 <= 0，则 meldNa 返回 null 而不静默截断
 *    当 MELD > 11 时，Na 截断在 [125, 137] 区间参与 MELD-Na 计算；MELD <= 11 时 MELD-Na = MELD
 */
export function evaluateMeld(input: MeldInput): MeldEvaluation {
  const mode = input.coagulationMode ?? 'inr';
  if (mode === 'pt_prolong') {
    return {
      valid: false,
      result: null,
      reason: 'PT_PROLONG_MODE_UNSUPPORTED',
      message: '当前为 PT 延长秒数模式，MELD 评分需切换至 INR 并输入有效值',
    };
  }

  // 检验 TBil（MELD 对数计算需严格 > 0）
  const tbilRaw = parseValidNumber(input.tbilValue, { allowZero: false });
  if (tbilRaw === null) {
    return {
      valid: false,
      result: null,
      reason: 'MISSING_OR_INVALID_TBIL',
      message: '缺少有效的总胆红素 (TBil) 数值，无法计算 MELD 评分',
    };
  }
  const tbilUnit = input.tbilUnit ?? 'umol/L';
  const tbilMgDlRaw = convertTbil(tbilRaw, tbilUnit, 'mg/dL');
  if (tbilMgDlRaw === null) {
    return {
      valid: false,
      result: null,
      reason: 'MISSING_OR_INVALID_TBIL',
      message: '缺少有效的总胆红素 (TBil) 数值，无法计算 MELD 评分',
    };
  }

  // 检验 INR（需 > 0）
  const inrRaw = parseValidNumber(input.inrValue, { allowZero: false });
  if (inrRaw === null) {
    return {
      valid: false,
      result: null,
      reason: 'MISSING_OR_INVALID_INR',
      message: '缺少有效的 INR 数值，无法计算 MELD 评分',
    };
  }

  // 检验 Cr（需 > 0）
  const crUnit = input.crUnit ?? 'umol/L';
  const crMgDlRaw = convertCr(input.crValue, crUnit, 'mg/dL');
  if (crMgDlRaw === null) {
    return {
      valid: false,
      result: null,
      reason: 'MISSING_OR_INVALID_CR',
      message: '缺少有效的血肌酐 (Cr) 数值，无法计算 MELD 评分',
    };
  }

  // UNOS 截断规则：任何 < 1.0 的值按 1.0 计；Cr 上限截断为 4.0 mg/dL
  const tbilClamped = Math.max(MELD_LAB_MIN, tbilMgDlRaw);
  const inrClamped = Math.max(MELD_LAB_MIN, inrRaw);
  const crClamped = Math.min(
    MELD_CR_MAX_MG_DL,
    Math.max(MELD_LAB_MIN, crMgDlRaw)
  );

  const rawMeld =
    3.78 * Math.log(tbilClamped) +
    11.2 * Math.log(inrClamped) +
    9.57 * Math.log(crClamped) +
    6.43;
  const meld = Math.round(rawMeld);

  // 血钠处理：未填或空字符串默认使用 137；若用户显式输入非法值（NaN / <= 0）则不计算 MELD-Na
  let naClamped: number | null = null;
  let meldNa: number | null = null;

  const isNaEmpty =
    input.naValue === undefined ||
    input.naValue === null ||
    (typeof input.naValue === 'string' && input.naValue.trim() === '');

  if (isNaEmpty) {
    naClamped = DEFAULT_NA_MMOL_L;
  } else {
    const parsedNa = parseValidNumber(input.naValue, { allowZero: false });
    if (parsedNa !== null) {
      naClamped = Math.min(MELD_NA_MAX, Math.max(MELD_NA_MIN, parsedNa));
    }
  }

  if (naClamped !== null) {
    if (meld <= 11) {
      meldNa = meld;
    } else {
      const diff = DEFAULT_NA_MMOL_L - naClamped;
      meldNa = Math.round(meld + 1.32 * diff - 0.033 * meld * diff);
    }
  }

  const mortality = getMeldMortality3Month(meld);
  const meldNaMortality =
    meldNa !== null ? getMeldMortality3Month(meldNa) : null;

  return {
    valid: true,
    result: {
      meld,
      meldNa,
      normalizedInputs: {
        tbilMgDl: tbilClamped,
        inr: inrClamped,
        crMgDl: crClamped,
        naMmolL: naClamped,
      },
      mortality,
      meldNaMortality,
    },
    reason: null,
    message: null,
  };
}

/**
 * 计算 MELD / MELD-Na 评分（便捷纯函数版）
 * 当模式为 'pt_prolong' 或 TBil/INR/Cr 缺失/无效时，明确返回 null
 */
export function calculateMeld(input: MeldInput): MeldResult | null {
  const evaluation = evaluateMeld(input);
  return evaluation.valid ? evaluation.result : null;
}

// ==================== 病历文本格式化函数 ====================

/** 病历文本格式化输入参数 */
export interface ClinicalSummaryInput {
  /** Child-Pugh 各指标分值 */
  encephalopathy: ChildPughPoints;
  ascites: ChildPughPoints;
  tbilPoints: ChildPughPoints;
  albPoints: ChildPughPoints;
  coagulationPoints: ChildPughPoints;
  /** 可选具体化验数值（若有效则随单位一并输出，否则仅输出档位如 TBil(2分)） */
  tbilValue?: NumericInput;
  tbilUnit?: TbilUnit;
  albValue?: NumericInput;
  albUnit?: AlbUnit;
  coagulationMode?: CoagulationMode;
  coagulationValue?: NumericInput;
  /** 可选 MELD 相关输入（若提供有效 Cr 且处于 INR 模式且 TBil/INR 有效，则附加 MELD 文本） */
  crValue?: NumericInput;
  crUnit?: CrUnit;
  naValue?: NumericInput;
}

/**
 * 生成结构化中文病程记录文本
 * 示例：
 * - 含具体化验值：
 *   `Child-Pugh评分：8分（B级），肝性脑病1分、腹水2分、TBil 42.0μmol/L(2分)、Alb 31.0g/L(2分)、INR 1.40(1分)。`
 * - 仅选分值档位：
 *   `Child-Pugh评分：8分（B级），肝性脑病1分、腹水2分、TBil(2分)、Alb(2分)、INR(1分)。`
 * - 若填写了 Cr 且 MELD 有效：
 *   附加 `MELD评分：14分。`（若 MELD-Na 与 MELD 不同，附加 `（MELD-Na：16分）`）
 */
export function formatClinicalSummary(input: ClinicalSummaryInput): string {
  const cp = calculateChildPugh({
    encephalopathy: input.encephalopathy,
    ascites: input.ascites,
    tbilPoints: input.tbilPoints,
    albPoints: input.albPoints,
    coagulationPoints: input.coagulationPoints,
  });

  const tbilUnit = input.tbilUnit ?? 'umol/L';
  const albUnit = input.albUnit ?? 'g/L';
  const coagMode = input.coagulationMode ?? 'inr';

  const tbilNumeric = parseValidNumber(input.tbilValue, { allowZero: true });
  const albNumeric = parseValidNumber(input.albValue, { allowZero: true });
  const coagNumeric = parseValidNumber(input.coagulationValue, {
    allowZero: coagMode === 'pt_prolong',
  });

  const tbilText =
    tbilNumeric !== null
      ? `TBil ${tbilUnit === 'umol/L' ? tbilNumeric.toFixed(1) : tbilNumeric.toFixed(2)}${formatTbilUnitLabel(tbilUnit)}(${input.tbilPoints}分)`
      : `TBil(${input.tbilPoints}分)`;

  const albText =
    albNumeric !== null
      ? `Alb ${albNumeric.toFixed(1)}${albUnit}(${input.albPoints}分)`
      : `Alb(${input.albPoints}分)`;

  const coagText =
    coagNumeric !== null
      ? coagMode === 'inr'
        ? `INR ${coagNumeric.toFixed(2)}(${input.coagulationPoints}分)`
        : `PT延长 ${coagNumeric.toFixed(1)}s(${input.coagulationPoints}分)`
      : coagMode === 'inr'
        ? `INR(${input.coagulationPoints}分)`
        : `PT延长(${input.coagulationPoints}分)`;

  const cpSummary = `Child-Pugh评分：${cp.totalScore}分（${cp.grade}级），肝性脑病${input.encephalopathy}分、腹水${input.ascites}分、${tbilText}、${albText}、${coagText}。`;

  const meldResult = calculateMeld({
    tbilValue: input.tbilValue,
    tbilUnit,
    coagulationMode: coagMode,
    inrValue: coagMode === 'inr' ? input.coagulationValue : null,
    crValue: input.crValue,
    crUnit: input.crUnit ?? 'umol/L',
    naValue: input.naValue,
  });

  if (!meldResult) {
    return cpSummary;
  }

  const meldNaDiffText =
    meldResult.meldNa !== null && meldResult.meldNa !== meldResult.meld
      ? `（MELD-Na：${meldResult.meldNa}分）`
      : '';

  return `${cpSummary}MELD评分：${meldResult.meld}分${meldNaDiffText}。`;
}
