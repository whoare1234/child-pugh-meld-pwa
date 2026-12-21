import { describe, expect, it } from 'vitest';
import {
  convertAlb,
  convertCr,
  convertHb,
  convertTbil,
  convertUrea,
  getPlausibilityWarning,
  normalizeFio2,
  parseValidNumber,
} from './units';

describe('units 统一单位换算与防呆校验', () => {
  it('parseValidNumber 正确过滤非法值', () => {
    expect(parseValidNumber('')).toBeNull();
    expect(parseValidNumber('   ')).toBeNull();
    expect(parseValidNumber(null)).toBeNull();
    expect(parseValidNumber(undefined)).toBeNull();
    expect(parseValidNumber(NaN)).toBeNull();
    expect(parseValidNumber(Infinity)).toBeNull();
    expect(parseValidNumber(-5)).toBeNull();
    expect(parseValidNumber(0)).toBeNull();
    expect(parseValidNumber(0, { allowZero: true })).toBe(0);
    expect(parseValidNumber('34.5')).toBe(34.5);
  });

  it('TBil / Alb / Cr / Hb / Urea 单位互转准确', () => {
    expect(convertTbil(2, 'mg/dL', 'umol/L')).toBe(34.2);
    expect(convertTbil(34.2, 'umol/L', 'mg/dL')).toBe(2);
    expect(convertAlb(3.5, 'g/dL', 'g/L')).toBe(35);
    expect(convertAlb(35, 'g/L', 'g/dL')).toBe(3.5);
    expect(convertCr(1, 'mg/dL', 'umol/L')).toBe(88.4);
    expect(convertCr(88.4, 'umol/L', 'mg/dL')).toBe(1);
    expect(convertHb(120, 'g/L', 'g/dL')).toBe(12);
    expect(convertHb(12, 'g/dL', 'g/L')).toBe(120);
    expect(convertUrea(8.9, 'mmol/L', 'mg/dL')).toBeCloseTo(24.9, 1);
    expect(convertUrea(25, 'mg/dL', 'mmol/L')).toBeCloseTo(8.9, 1);
  });

  it('normalizeFio2 识别小数与百分比并拒绝异常值', () => {
    expect(normalizeFio2(0.4)).toEqual({
      value: 0.4,
      wasPercent: false,
      invalid: false,
    });
    expect(normalizeFio2(40)).toEqual({
      value: 0.4,
      wasPercent: true,
      invalid: false,
    });
    expect(normalizeFio2(5)).toEqual({
      value: null,
      wasPercent: false,
      invalid: true,
    });
    expect(normalizeFio2(120).invalid).toBe(true);
  });

  it('getPlausibilityWarning 给出合理防呆提示', () => {
    expect(getPlausibilityWarning('alb', 3.5, 'g/L')).toContain('g/dL');
    expect(getPlausibilityWarning('alb', 35, 'g/L')).toBeNull();
    expect(getPlausibilityWarning('hb', 10, 'g/L')).toContain('g/dL');
    expect(getPlausibilityWarning('plt', 150000)).toContain('绝对计数');
    expect(getPlausibilityWarning('cr', 1.2, 'umol/L')).toContain('mg/dL');
    expect(getPlausibilityWarning('fio2', 40)).toContain('百分比');
    expect(getPlausibilityWarning('na', 137)).toBeNull();
    expect(getPlausibilityWarning('na', 80)).toContain('100~180');
  });
});
