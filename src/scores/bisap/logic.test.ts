import { describe, expect, it } from 'vitest';
import {
  calculateBisap,
  countSirsCriteria,
  isHrSirsPositive,
  scoreBisapAge,
  scoreBisapBun,
  type BisapInput,
} from './logic';

const emptySirs = { temp: false, hr: false, resp: false, wbc: false };

function makeInput(overrides: Partial<BisapInput> = {}): BisapInput {
  return {
    urea: '6.0',
    ureaUnit: 'mmol/L',
    impairedMental: false,
    sirs: { ...emptySirs },
    age: '45',
    pleuralEffusion: false,
    ...overrides,
  };
}

describe('BISAP 急性胰腺炎严重度评分纯函数测试', () => {
  it('BUN / Urea 双单位临界值精确判分（防换算漂移）', () => {
    // mg/dL 阈值: > 25
    expect(scoreBisapBun(25, 'mg/dL')).toEqual({ points: 0, valid: true, value: 25 });
    expect(scoreBisapBun('25.0', 'mg/dL')).toEqual({ points: 0, valid: true, value: 25 });
    expect(scoreBisapBun(25.1, 'mg/dL')).toEqual({ points: 1, valid: true, value: 25.1 });

    // mmol/L 阈值: > 8.9
    expect(scoreBisapBun(8.9, 'mmol/L')).toEqual({ points: 0, valid: true, value: 8.9 });
    expect(scoreBisapBun('8.9', 'mmol/L')).toEqual({ points: 0, valid: true, value: 8.9 });
    expect(scoreBisapBun(9.0, 'mmol/L')).toEqual({ points: 1, valid: true, value: 9 });
    expect(scoreBisapBun(8.91, 'mmol/L')).toEqual({ points: 1, valid: true, value: 8.91 });
  });

  it('年龄临界值精确判分（>60 岁 +1）', () => {
    expect(scoreBisapAge(60)).toEqual({ points: 0, valid: true, value: 60 });
    expect(scoreBisapAge(61)).toEqual({ points: 1, valid: true, value: 61 });
    expect(scoreBisapAge('60.5')).toEqual({ points: 1, valid: true, value: 60.5 });
  });

  it('SIRS 4 项统计与 ≥2 项自动计 1 分', () => {
    expect(countSirsCriteria({ temp: false, hr: false, resp: false, wbc: false })).toBe(0);
    expect(countSirsCriteria({ temp: true, hr: false, resp: false, wbc: false })).toBe(1);
    expect(countSirsCriteria({ temp: true, hr: true, resp: false, wbc: false })).toBe(2);
    expect(countSirsCriteria({ temp: true, hr: true, resp: true, wbc: true })).toBe(4);

    const res1 = calculateBisap(
      makeInput({ sirs: { temp: true, hr: false, resp: false, wbc: false } })
    );
    expect(res1.items.sirs.count).toBe(1);
    expect(res1.items.sirs.points).toBe(0);

    const res2 = calculateBisap(
      makeInput({ sirs: { temp: true, hr: true, resp: false, wbc: false } })
    );
    expect(res2.items.sirs.count).toBe(2);
    expect(res2.items.sirs.points).toBe(1);
    expect(res2.score).toBe(1);
  });

  it('心率联动辅助判断（HR > 90）', () => {
    expect(isHrSirsPositive(90)).toBe(false);
    expect(isHrSirsPositive(91)).toBe(true);
    expect(isHrSirsPositive('')).toBe(false);
    expect(isHrSirsPositive(-10)).toBe(false);
  });

  it('Golden Cases：覆盖 0~5 分各风险分层与 SummaryFragment', () => {
    // 0 分：低危
    const r0 = calculateBisap(makeInput());
    expect(r0.complete).toBe(true);
    expect(r0.score).toBe(0);
    expect(r0.riskLevel).toBe('low');
    expect(r0.mortalityRef).toContain('< 2%');
    expect(r0.summary.complete).toBe(true);
    expect(r0.summary.shortLine).toContain('BISAP 0分');
    expect(r0.summary.fullLine).toContain('Urea 6.0mmol/L(0分)');

    // 2 分：仍属低危上限
    const r2 = calculateBisap(
      makeInput({
        urea: '9.5',
        ureaUnit: 'mmol/L',
        age: '65',
      })
    );
    expect(r2.score).toBe(2);
    expect(r2.riskLevel).toBe('low');

    // 3 分：高危（SAP 风险显著升高）
    const r3 = calculateBisap(
      makeInput({
        urea: '28',
        ureaUnit: 'mg/dL',
        age: '68',
        sirs: { temp: true, hr: true, resp: true, wbc: false },
      })
    );
    expect(r3.score).toBe(3);
    expect(r3.riskLevel).toBe('high');
    expect(r3.gradeLabel).toBe('高危');
    expect(r3.summary.fullLine).toContain('BUN 28.0mg/dL(1分)');
    expect(r3.summary.fullLine).toContain('SIRS 3/4项(1分)');

    // 5 分：极高危
    const r5 = calculateBisap(
      makeInput({
        urea: '14.2',
        ureaUnit: 'mmol/L',
        age: '76',
        impairedMental: true,
        pleuralEffusion: true,
        sirs: { temp: true, hr: true, resp: true, wbc: true },
      })
    );
    expect(r5.score).toBe(5);
    expect(r5.riskLevel).toBe('critical');
    expect(r5.gradeLabel).toBe('极高危');
    expect(r5.summary.riskLevel).toBe('critical');
  });

  it('脏输入与缺失字段安全降级（不抛错、不误判低危）', () => {
    const dirty = calculateBisap(
      makeInput({
        urea: 'abc',
        age: -5,
        pleuralEffusion: true,
      })
    );
    expect(dirty.complete).toBe(false);
    expect(dirty.riskLevel).toBe('neutral');
    expect(dirty.missingFields).toEqual(['血尿素(Urea)', '年龄']);
    expect(dirty.score).toBe(1);
    expect(dirty.summary.complete).toBe(false);
    expect(dirty.summary.riskLevel).toBe('neutral');

    const zeroVals = calculateBisap(makeInput({ urea: 0, age: NaN }));
    expect(zeroVals.complete).toBe(false);
    expect(zeroVals.items.bun.valid).toBe(false);
    expect(zeroVals.items.age.valid).toBe(false);

    const infVal = calculateBisap(makeInput({ urea: Infinity, age: ' ' }));
    expect(infVal.complete).toBe(false);
    expect(infVal.items.bun.valid).toBe(false);
    expect(infVal.items.age.valid).toBe(false);
  });
});
