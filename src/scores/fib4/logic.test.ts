import { describe, expect, it } from 'vitest';
import { INITIAL_PATIENT_STATE } from '../../core/patientStore';
import {
  calculateFib4,
  evaluateFib4,
  evaluateFib4FromPatient,
} from './logic';
import { FIB4_GUIDELINES } from './meta';

describe('FIB-4 肝纤维化指数模块', () => {
  it('按公式 (age * ast) / (plt * sqrt(alt)) 精确计算', () => {
    // age=50, ast=40, alt=36 (sqrt=6), plt=200 => 2000 / 1200 = 1.6667
    const res = calculateFib4({ age: 50, ast: 40, alt: 36, plt: 200 });
    expect(res).not.toBeNull();
    expect(res!.score).toBeCloseTo(1.6667, 4);
    expect(res!.scoreText).toBe('1.67');
    expect(res!.category).toBe('indeterminate');
    expect(res!.riskLevel).toBe('moderate');
    expect(res!.cutoffs.ageAdjusted).toBe(false);
    expect(res!.cutoffs.lowMax).toBe(1.3);
  });

  it('年龄 < 65 岁采用 <1.30 低危 / 1.30~2.67 灰区 / >2.67 高危分层', () => {
    // 低危：< 1.30（age=40, ast=30, alt=36, plt=200 => 1200/1200 = 1.00）
    const low = calculateFib4({ age: 40, ast: 30, alt: 36, plt: 200 });
    expect(low?.category).toBe('low');
    expect(low?.riskLevel).toBe('low');

    // 边界 1.30：age=65? 不，用 age=52, ast=30, alt=36, plt=200 => 1560/1200 = 1.30 -> 灰区
    const at130 = calculateFib4({ age: 52, ast: 30, alt: 36, plt: 200 });
    expect(at130?.score).toBeCloseTo(1.3, 6);
    expect(at130?.category).toBe('indeterminate');
    expect(at130?.riskLevel).toBe('moderate');

    // 边界 2.67：age=60, ast=89, alt=100(sqrt=10), plt=200 => 5340/2000 = 2.67 -> 灰区
    const at267 = calculateFib4({ age: 60, ast: 89, alt: 100, plt: 200 });
    expect(at267?.score).toBeCloseTo(2.67, 6);
    expect(at267?.category).toBe('indeterminate');

    // 高危：> 2.67（age=60, ast=90, alt=100, plt=200 => 2.70）
    const high = calculateFib4({ age: 60, ast: 90, alt: 100, plt: 200 });
    expect(high?.category).toBe('high');
    expect(high?.riskLevel).toBe('high');
  });

  it('年龄 >= 65 岁时低危界值自动上调至 < 2.00', () => {
    // 同样的 FIB-4 ≈ 1.80：64 岁为灰区，65 岁为低危！
    // age=64, ast=45, alt=64(sqrt=8), plt=200 => 2880/1600 = 1.80
    const age64 = calculateFib4({ age: 64, ast: 45, alt: 64, plt: 200 });
    expect(age64?.score).toBeCloseTo(1.8, 6);
    expect(age64?.cutoffs.ageAdjusted).toBe(false);
    expect(age64?.category).toBe('indeterminate');

    // age=65, ast=50, alt=100(sqrt=10), plt=180 => 3250/1800 = 1.8056 < 2.00 -> 低危
    const age65Low = calculateFib4({ age: 65, ast: 50, alt: 100, plt: 180 });
    expect(age65Low?.score).toBeLessThan(2.0);
    expect(age65Low?.score).toBeGreaterThan(1.3);
    expect(age65Low?.cutoffs.ageAdjusted).toBe(true);
    expect(age65Low?.cutoffs.lowMax).toBe(2.0);
    expect(age65Low?.category).toBe('low');
    expect(age65Low?.riskLevel).toBe('low');
    expect(age65Low?.summary.fullLine).toContain('≥65岁低危界值2.00');

    // age=65, score = 2.00 精确边界 -> 灰区（65 * 40 / (130 * 10) = 2600/1300 = 2.00）
    const age65At200 = calculateFib4({ age: 65, ast: 40, alt: 100, plt: 130 });
    expect(age65At200?.score).toBeCloseTo(2.0, 6);
    expect(age65At200?.category).toBe('indeterminate');

    // age=70, score > 2.67 -> 高危
    const age70High = calculateFib4({ age: 70, ast: 80, alt: 100, plt: 150 });
    expect(age70High?.category).toBe('high');
    expect(age70High?.riskLevel).toBe('high');
  });

  it('触发 <35 岁准确度下降警示与急性转氨酶暴发期警示', () => {
    const young = calculateFib4({ age: 28, ast: 30, alt: 36, plt: 220 });
    expect(young?.warnings.some((w) => w.includes('35'))).toBe(true);

    const flare = calculateFib4({ age: 45, ast: 320, alt: 410, plt: 180 });
    expect(flare?.warnings.some((w) => w.includes('转氨酶'))).toBe(true);

    const allCaveats = FIB4_GUIDELINES.flatMap((g) => g.caveats).join('\n');
    expect(allCaveats).toContain('35 岁');
    expect(allCaveats).toContain('急性');
  });

  it('缺失、0、负数或 NaN 输入安全拒绝', () => {
    expect(evaluateFib4({ age: '', ast: 30, alt: 30, plt: 200 }).reason).toBe(
      'MISSING_OR_INVALID_AGE'
    );
    expect(evaluateFib4({ age: 50, ast: 0, alt: 30, plt: 200 }).reason).toBe(
      'MISSING_OR_INVALID_AST'
    );
    expect(evaluateFib4({ age: 50, ast: 30, alt: -5, plt: 200 }).reason).toBe(
      'MISSING_OR_INVALID_ALT'
    );
    expect(evaluateFib4({ age: 50, ast: 30, alt: 30, plt: 'abc' }).reason).toBe(
      'MISSING_OR_INVALID_PLT'
    );
  });

  it('从患者共享池计算并生成标准化 SummaryFragment', () => {
    const evalRes = evaluateFib4FromPatient({
      ...INITIAL_PATIENT_STATE,
      age: '58',
      ast: '62',
      alt: '48',
      plt: '140',
    });
    expect(evalRes.valid).toBe(true);
    if (evalRes.valid) {
      expect(evalRes.summary.scoreId).toBe('fib4');
      expect(evalRes.summary.complete).toBe(true);
      expect(evalRes.summary.shortLine).toMatch(/^FIB-4 \d+\.\d{2}（.+）$/);
      expect(evalRes.summary.fullLine).toContain('PLT 140×10⁹/L');
    }
  });
});
