import type { AlbUnit, CrUnit, HbUnit, TbilUnit, UreaUnit } from './types';

/** 临床化验常用换算系数（单一真相源） */
export const TBIL_UMOL_PER_MG_DL = 17.1;
export const ALB_GL_PER_G_DL = 10;
export const CR_UMOL_PER_MG_DL = 88.4;
/** 1 mmol/L 尿素(Urea) 等价于 2.801 mg/dL 尿素氮(BUN) */
export const UREA_MMOL_TO_BUN_MG_DL = 2.801;
export const HB_GL_PER_G_DL = 10;

export type NumericInput = number | string | null | undefined;

/**
 * 解析用户输入为有限数值
 * 边界校验：空串、null、undefined、NaN、Infinity、负数一律返回 null
 */
export function parseValidNumber(
  input: NumericInput,
  options: { allowZero?: boolean; allowNegative?: boolean } = {}
): number | null {
  const { allowZero = false, allowNegative = false } = options;
  if (input === null || input === undefined) return null;
  if (typeof input === 'string' && input.trim() === '') return null;
  const num = typeof input === 'number' ? input : Number(String(input).trim());
  if (!Number.isFinite(num)) return null;
  if (!allowNegative && num < 0) return null;
  if (!allowZero && num === 0) return null;
  return num;
}

function roundTo(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((val + Number.EPSILON) * factor) / factor;
}

export function formatDecimal(val: number, decimals: number): string {
  return roundTo(val, decimals).toFixed(decimals);
}

export function convertTbil(
  value: NumericInput,
  from: TbilUnit,
  to: TbilUnit
): number | null {
  const num = parseValidNumber(value, { allowZero: true });
  if (num === null) return null;
  if (from === to) return num;
  return from === 'mg/dL'
    ? roundTo(num * TBIL_UMOL_PER_MG_DL, 1)
    : roundTo(num / TBIL_UMOL_PER_MG_DL, 2);
}

export function convertAlb(
  value: NumericInput,
  from: AlbUnit,
  to: AlbUnit
): number | null {
  const num = parseValidNumber(value, { allowZero: true });
  if (num === null) return null;
  if (from === to) return num;
  return from === 'g/dL'
    ? roundTo(num * ALB_GL_PER_G_DL, 1)
    : roundTo(num / ALB_GL_PER_G_DL, 2);
}

export function convertCr(
  value: NumericInput,
  from: CrUnit,
  to: CrUnit
): number | null {
  const num = parseValidNumber(value, { allowZero: true });
  if (num === null) return null;
  if (from === to) return num;
  return from === 'mg/dL'
    ? roundTo(num * CR_UMOL_PER_MG_DL, 1)
    : roundTo(num / CR_UMOL_PER_MG_DL, 2);
}

export function convertHb(
  value: NumericInput,
  from: HbUnit,
  to: HbUnit
): number | null {
  const num = parseValidNumber(value, { allowZero: true });
  if (num === null) return null;
  if (from === to) return num;
  return from === 'g/dL'
    ? roundTo(num * HB_GL_PER_G_DL, 1)
    : roundTo(num / HB_GL_PER_G_DL, 1);
}

/**
 * 尿素(Urea mmol/L) ↔ 尿素氮(BUN mg/dL) 换算
 * 陷阱提示：国内生化单常用 Urea mmol/L，欧美公式常用 BUN mg/dL（1 mmol/L = 2.801 mg/dL）
 */
export function convertUrea(
  value: NumericInput,
  from: UreaUnit,
  to: UreaUnit
): number | null {
  const num = parseValidNumber(value, { allowZero: true });
  if (num === null) return null;
  if (from === to) return num;
  return from === 'mmol/L'
    ? roundTo(num * UREA_MMOL_TO_BUN_MG_DL, 1)
    : roundTo(num / UREA_MMOL_TO_BUN_MG_DL, 1);
}

/**
 * 将 FiO2 安全归一化为小数形式 [0.21, 1.0]
 * 若用户按百分比录入（如 40 表示 40%），自动识别为 0.40 并标记 wasPercent=true 供 UI 温和提醒
 */
export function normalizeFio2(input: NumericInput): {
  value: number | null;
  wasPercent: boolean;
  invalid: boolean;
} {
  const num = parseValidNumber(input);
  if (num === null) return { value: null, wasPercent: false, invalid: false };
  if (num >= 0.2 && num <= 1.0) {
    return { value: num, wasPercent: false, invalid: false };
  }
  if (num >= 20 && num <= 100) {
    return { value: roundTo(num / 100, 3), wasPercent: true, invalid: false };
  }
  return { value: null, wasPercent: false, invalid: true };
}

/**
 * 数量级防呆软校验：不阻断计算，仅提醒用户核对单位是否相差 10/100/1000 倍
 */
export function getPlausibilityWarning(
  key: string,
  input: NumericInput,
  unit?: string
): string | null {
  const num = parseValidNumber(input, { allowZero: true });
  if (num === null) return null;

  switch (key) {
    case 'alb':
      if (unit === 'g/L' && num > 0 && num < 15) {
        return '白蛋白单位为 g/L，数值偏小（<15），请确认是否误按 g/dL 录入。';
      }
      if (unit === 'g/dL' && num > 10) {
        return '白蛋白单位为 g/dL，数值偏大（>10），请确认是否误按 g/L 录入。';
      }
      break;
    case 'hb':
      if (unit === 'g/L' && num > 0 && num < 25) {
        return '血红蛋白单位为 g/L，数值偏小（<25），请确认是否误按 g/dL 录入。';
      }
      if (unit === 'g/dL' && num > 30) {
        return '血红蛋白单位为 g/dL，数值偏大（>30），请确认是否误按 g/L 录入。';
      }
      break;
    case 'plt':
      if (num > 2000) {
        return '血小板单位为 ×10⁹/L（如 150），请确认是否误录了绝对计数。';
      }
      break;
    case 'cr':
      if (unit === 'umol/L' && num > 0 && num < 15) {
        return '肌酐单位为 μmol/L，数值偏小（<15），请确认是否误按 mg/dL 录入。';
      }
      if (unit === 'mg/dL' && num > 25) {
        return '肌酐单位为 mg/dL，数值偏大（>25），请确认是否误按 μmol/L 录入。';
      }
      break;
    case 'na':
      if (num < 100 || num > 180) {
        return '血钠通常位于 100~180 mmol/L 之间，请核对输入数值。';
      }
      break;
    case 'inr':
      if (num > 15) {
        return 'INR 数值异常偏高（>15），请核对是否误录为 PT 秒数。';
      }
      break;
    case 'fio2':
      if (num > 1 && num < 20) {
        return 'FiO₂ 应为 0.21~1.0（小数）或 21~100（百分比），请核对输入。';
      }
      if (num >= 20 && num <= 100) {
        return `已按百分比 ${num}% 自动折算为 FiO₂=${roundTo(num / 100, 2)} 参与计算。`;
      }
      break;
    case 'age':
      if (num > 120) {
        return '年龄数值异常（>120 岁），请核对。';
      }
      break;
    default:
      break;
  }

  return null;
}
