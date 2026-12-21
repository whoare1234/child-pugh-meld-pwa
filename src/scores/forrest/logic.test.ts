import { describe, expect, it } from 'vitest';
import {
  evaluateForrest,
  FORREST_GRADE_LIST,
  type ForrestGrade,
  type ForrestGradeInput,
} from './logic';

describe('Forrest 消化性溃疡内镜出血分级纯函数测试', () => {
  it('覆盖全部 6 个标准分级（Ia / Ib / IIa / IIb / IIc / III）', () => {
    expect(FORREST_GRADE_LIST.map((s) => s.grade)).toEqual([
      'Ia',
      'Ib',
      'IIa',
      'IIb',
      'IIc',
      'III',
    ]);
  });

  it('高危分级 Ia / Ib / IIa 风险等级与治疗策略正确', () => {
    const ia = evaluateForrest('Ia');
    expect(ia.complete).toBe(true);
    expect(ia.riskLevel).toBe('critical');
    expect(ia.rebleedingRate).toContain('55%~90%');
    expect(ia.clinicalAdvice).toContain('内镜下止血');
    expect(ia.clinicalAdvice).toContain('静脉大剂量 PPI');

    const ib = evaluateForrest('Ib');
    expect(ib.complete).toBe(true);
    expect(ib.riskLevel).toBe('critical');
    expect(ib.clinicalAdvice).toContain('内镜下止血');

    const iia = evaluateForrest('IIa');
    expect(iia.complete).toBe(true);
    expect(iia.riskLevel).toBe('high');
    expect(iia.rebleedingRate).toContain('43%');
    expect(iia.summary.shortLine).toContain('Forrest IIa级（高危');
    expect(iia.summary.fullLine).toContain('裸露血管');
  });

  it('中高危分级 IIb 风险等级与再出血率正确', () => {
    const iib = evaluateForrest('IIb');
    expect(iib.complete).toBe(true);
    expect(iib.riskLevel).toBe('moderate');
    expect(iib.rebleedingRate).toContain('22%');
    expect(iib.summary.fullLine).toContain('附着血凝块');
  });

  it('低危分级 IIc / III 风险等级与再出血率正确', () => {
    const iic = evaluateForrest('IIc');
    expect(iic.complete).toBe(true);
    expect(iic.riskLevel).toBe('low');
    expect(iic.rebleedingRate).toContain('7%~10%');

    const iii = evaluateForrest('III');
    expect(iii.complete).toBe(true);
    expect(iii.riskLevel).toBe('low');
    expect(iii.rebleedingRate).toContain('3%~5%');
    expect(iii.clinicalAdvice).toContain('口服 PPI');
  });

  it('未选择或非法输入安全返回 neutral 且 complete=false', () => {
    const badInputs: ForrestGradeInput[] = [
      '',
      null,
      undefined,
      'IV' as ForrestGrade,
    ];
    for (const bad of badInputs) {
      const res = evaluateForrest(bad);
      expect(res.complete).toBe(false);
      expect(res.grade).toBeNull();
      expect(res.riskLevel).toBe('neutral');
      expect(res.summary.complete).toBe(false);
    }
  });
});
