import { describe, expect, it } from 'vitest';
import {
  calculateMayo,
  isValidMayoSubscore,
  normalizeMayoEndoscopy,
  type MayoSubscore,
} from './logic';

describe('溃疡性结肠炎改良 Mayo / Partial Mayo 评分纯函数测试', () => {
  it('Partial Mayo（mes === null，0~9 分）各临界值精确分层', () => {
    // <= 1 临床缓解 (low)
    const r0 = calculateMayo({ stool: 0, blood: 0, pga: 0, mes: null });
    expect(r0.mode).toBe('partial');
    expect(r0.maxScore).toBe(9);
    expect(r0.totalScore).toBe(0);
    expect(r0.riskLevel).toBe('low');
    expect(r0.gradeLabel).toBe('临床缓解');
    expect(r0.summary.shortLine).toContain('Partial Mayo 0分/9分');

    const r1 = calculateMayo({ stool: 1, blood: 0, pga: 0, mes: null });
    expect(r1.totalScore).toBe(1);
    expect(r1.riskLevel).toBe('low');

    // 2~4 轻度活动 (moderate)
    const r2 = calculateMayo({ stool: 1, blood: 1, pga: 0, mes: null });
    expect(r2.totalScore).toBe(2);
    expect(r2.riskLevel).toBe('moderate');
    expect(r2.gradeLabel).toBe('轻度活动');

    const r4 = calculateMayo({ stool: 2, blood: 1, pga: 1, mes: null });
    expect(r4.totalScore).toBe(4);
    expect(r4.riskLevel).toBe('moderate');

    // 5~6 中度活动 (high)
    const r5 = calculateMayo({ stool: 2, blood: 2, pga: 1, mes: null });
    expect(r5.totalScore).toBe(5);
    expect(r5.riskLevel).toBe('high');
    expect(r5.gradeLabel).toBe('中度活动');

    const r6 = calculateMayo({ stool: 2, blood: 2, pga: 2, mes: null });
    expect(r6.totalScore).toBe(6);
    expect(r6.riskLevel).toBe('high');

    // 7~9 重度活动 (critical)
    const r7 = calculateMayo({ stool: 3, blood: 2, pga: 2, mes: null });
    expect(r7.totalScore).toBe(7);
    expect(r7.riskLevel).toBe('critical');
    expect(r7.gradeLabel).toBe('重度活动');

    const r9 = calculateMayo({ stool: 3, blood: 3, pga: 3, mes: null });
    expect(r9.totalScore).toBe(9);
    expect(r9.riskLevel).toBe('critical');
  });

  it('完整 Mayo（0~12 分）严格执行“总分<=2 且 4 项单项均<=1 才算临床缓解”规则', () => {
    // total=0, max=0 -> 临床缓解
    const rem0 = calculateMayo({ stool: 0, blood: 0, pga: 0, mes: 0 });
    expect(rem0.mode).toBe('full');
    expect(rem0.maxScore).toBe(12);
    expect(rem0.totalScore).toBe(0);
    expect(rem0.riskLevel).toBe('low');
    expect(rem0.gradeLabel).toBe('临床缓解');
    expect(rem0.subscoreDisqualifiedRemission).toBe(false);
    expect(rem0.endoscopicNote).toContain('MES 0');

    // total=2, 各单项均 <= 1 (1+0+0+1) -> 临床缓解
    const rem2 = calculateMayo({ stool: 1, blood: 0, pga: 0, mes: 1 });
    expect(rem2.totalScore).toBe(2);
    expect(rem2.maxSubscore).toBe(1);
    expect(rem2.riskLevel).toBe('low');
    expect(rem2.gradeLabel).toBe('临床缓解');
    expect(rem2.subscoreDisqualifiedRemission).toBe(false);

    // 关键陷阱：total=2，但存在单项 2 分（例如 MES=2 或 便血=2）-> 必须判为轻度活动！
    const fakeRemMes = calculateMayo({ stool: 0, blood: 0, pga: 0, mes: 2 });
    expect(fakeRemMes.totalScore).toBe(2);
    expect(fakeRemMes.maxSubscore).toBe(2);
    expect(fakeRemMes.riskLevel).toBe('moderate');
    expect(fakeRemMes.gradeLabel).toBe('轻度活动');
    expect(fakeRemMes.subscoreDisqualifiedRemission).toBe(true);
    expect(fakeRemMes.summary.fullLine).toContain('不达临床缓解标准');

    const fakeRemBlood = calculateMayo({ stool: 0, blood: 2, pga: 0, mes: 0 });
    expect(fakeRemBlood.totalScore).toBe(2);
    expect(fakeRemBlood.riskLevel).toBe('moderate');
    expect(fakeRemBlood.gradeLabel).toBe('轻度活动');
    expect(fakeRemBlood.subscoreDisqualifiedRemission).toBe(true);
  });

  it('完整 Mayo 轻/中/重度活动临界值与 SummaryFragment', () => {
    // 3~5 轻度活动
    const mild3 = calculateMayo({ stool: 1, blood: 1, pga: 0, mes: 1 });
    expect(mild3.totalScore).toBe(3);
    expect(mild3.riskLevel).toBe('moderate');

    const mild5 = calculateMayo({ stool: 2, blood: 1, pga: 1, mes: 1 });
    expect(mild5.totalScore).toBe(5);
    expect(mild5.riskLevel).toBe('moderate');

    // 6~10 中度活动
    const mod6 = calculateMayo({ stool: 2, blood: 1, pga: 1, mes: 2 });
    expect(mod6.totalScore).toBe(6);
    expect(mod6.riskLevel).toBe('high');
    expect(mod6.gradeLabel).toBe('中度活动');

    const mod10 = calculateMayo({ stool: 3, blood: 2, pga: 2, mes: 3 });
    expect(mod10.totalScore).toBe(10);
    expect(mod10.riskLevel).toBe('high');

    // 11~12 重度活动
    const sev11 = calculateMayo({ stool: 3, blood: 3, pga: 2, mes: 3 });
    expect(sev11.totalScore).toBe(11);
    expect(sev11.riskLevel).toBe('critical');
    expect(sev11.gradeLabel).toBe('重度活动');
    expect(sev11.summary.shortLine).toBe('改良Mayo 11分/12分（重度活动，MES 3分）');
    expect(sev11.summary.fullLine).toContain('内镜MES 3分');

    const sev12 = calculateMayo({ stool: 3, blood: 3, pga: 3, mes: 3 });
    expect(sev12.totalScore).toBe(12);
    expect(sev12.riskLevel).toBe('critical');
  });

  it('辅助函数与脏输入防御', () => {
    expect(isValidMayoSubscore(0)).toBe(true);
    expect(isValidMayoSubscore(3)).toBe(true);
    expect(isValidMayoSubscore(4)).toBe(false);
    expect(isValidMayoSubscore(-1)).toBe(false);
    expect(isValidMayoSubscore(1.5)).toBe(false);
    expect(isValidMayoSubscore(NaN)).toBe(false);

    expect(normalizeMayoEndoscopy('')).toBeNull();
    expect(normalizeMayoEndoscopy(null)).toBeNull();
    expect(normalizeMayoEndoscopy(undefined)).toBeNull();
    expect(normalizeMayoEndoscopy(2)).toBe(2);

    const invalid = calculateMayo({
      stool: 5 as MayoSubscore,
      blood: 0,
      pga: 0,
      mes: 0,
    });
    expect(invalid.complete).toBe(false);
    expect(invalid.riskLevel).toBe('neutral');
    expect(invalid.summary.complete).toBe(false);
  });
});
