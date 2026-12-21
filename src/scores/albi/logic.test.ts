import { describe, expect, it } from 'vitest';
import { INITIAL_PATIENT_STATE } from '../../core/patientStore';
import {
  calculateAlbi,
  classifyAlbiScore,
  evaluateAlbi,
  evaluateAlbiFromPatient,
} from './logic';

describe('ALBI / mALBI 2a/2b 评分模块', () => {
  it('按公式 0.66*log10(TBil umol/L) - 0.085*Alb(g/L) 精确计算且双单位等价', () => {
    // TBil = 17.1 umol/L (1.0 mg/dL), Alb = 40 g/L (4.0 g/dL)
    // 0.66 * log10(17.1) - 0.085 * 40 = 0.66 * 1.232996 - 3.4 = -2.5862 -> Grade 2a
    const siRes = calculateAlbi({
      tbil: 17.1,
      tbilUnit: 'umol/L',
      alb: 40,
      albUnit: 'g/L',
    });
    const usRes = calculateAlbi({
      tbil: 1.0,
      tbilUnit: 'mg/dL',
      alb: 4.0,
      albUnit: 'g/dL',
    });

    expect(siRes).not.toBeNull();
    expect(usRes).not.toBeNull();
    expect(siRes!.score).toBeCloseTo(-2.5862, 4);
    expect(siRes!.scoreText).toBe('-2.59');
    expect(usRes!.score).toBeCloseTo(siRes!.score, 6);
    expect(siRes!.mAlbiGrade).toBe('2a');
    expect(siRes!.riskLevel).toBe('moderate');
  });

  it('严格遵循 mALBI 全部 4 级临界值（-2.60 / -2.27 / -1.39）', () => {
    expect(classifyAlbiScore(-2.6).mAlbiGrade).toBe('1');
    expect(classifyAlbiScore(-2.6).riskLevel).toBe('low');

    expect(classifyAlbiScore(-2.599).mAlbiGrade).toBe('2a');
    expect(classifyAlbiScore(-2.599).riskLevel).toBe('moderate');

    expect(classifyAlbiScore(-2.27).mAlbiGrade).toBe('2a');
    expect(classifyAlbiScore(-2.27).riskLevel).toBe('moderate');

    expect(classifyAlbiScore(-2.269).mAlbiGrade).toBe('2b');
    expect(classifyAlbiScore(-2.269).riskLevel).toBe('high');

    expect(classifyAlbiScore(-1.39).mAlbiGrade).toBe('2b');
    expect(classifyAlbiScore(-1.39).riskLevel).toBe('high');

    expect(classifyAlbiScore(-1.389).mAlbiGrade).toBe('3');
    expect(classifyAlbiScore(-1.389).riskLevel).toBe('critical');
  });

  it('典型临床 Golden Case 覆盖 Grade 1、2a、2b、3', () => {
    // Grade 1: TBil 12 umol/L, Alb 42 g/L -> 0.66*1.0792 - 3.57 = -2.86
    const g1 = calculateAlbi({ tbil: 12, alb: 42 });
    expect(g1?.mAlbiGrade).toBe('1');
    expect(g1?.scoreText).toBe('-2.86');
    expect(g1?.riskLevel).toBe('low');

    // Grade 2a: TBil 20 umol/L, Alb 38 g/L -> 0.66*1.3010 - 3.23 = -2.37
    const g2a = calculateAlbi({ tbil: 20, alb: 38 });
    expect(g2a?.mAlbiGrade).toBe('2a');
    expect(g2a?.scoreText).toBe('-2.37');
    expect(g2a?.riskLevel).toBe('moderate');

    // Grade 2b: TBil 45 umol/L, Alb 30 g/L -> 0.66*1.6532 - 2.55 = -1.46
    const g2b = calculateAlbi({ tbil: 45, alb: 30 });
    expect(g2b?.mAlbiGrade).toBe('2b');
    expect(g2b?.scoreText).toBe('-1.46');
    expect(g2b?.riskLevel).toBe('high');

    // Grade 3: TBil 120 umol/L, Alb 24 g/L -> 0.66*2.0792 - 2.04 = -0.67
    const g3 = calculateAlbi({ tbil: 120, alb: 24 });
    expect(g3?.mAlbiGrade).toBe('3');
    expect(g3?.scoreText).toBe('-0.67');
    expect(g3?.riskLevel).toBe('critical');
  });

  it('拒绝 0、负数、空值及非法字符串输入', () => {
    expect(evaluateAlbi({ tbil: 0, alb: 35 }).reason).toBe('MISSING_OR_INVALID_TBIL');
    expect(evaluateAlbi({ tbil: -10, alb: 35 }).reason).toBe('MISSING_OR_INVALID_TBIL');
    expect(evaluateAlbi({ tbil: 20, alb: 0 }).reason).toBe('MISSING_OR_INVALID_ALB');
    expect(evaluateAlbi({ tbil: 20, alb: '' }).reason).toBe('MISSING_OR_INVALID_ALB');
    expect(evaluateAlbi({ tbil: 'NaN', alb: '35' }).valid).toBe(false);
  });

  it('从患者共享池计算并生成标准化 SummaryFragment', () => {
    const evalRes = evaluateAlbiFromPatient({
      ...INITIAL_PATIENT_STATE,
      tbil: '34.2',
      tbilUnit: 'umol/L',
      alb: '38',
      albUnit: 'g/L',
    });
    expect(evalRes.valid).toBe(true);
    if (evalRes.valid) {
      expect(evalRes.summary.scoreId).toBe('albi');
      expect(evalRes.summary.complete).toBe(true);
      expect(evalRes.summary.shortLine).toContain('ALBI');
      expect(evalRes.summary.fullLine).toContain('TBil 34.2μmol/L');
      expect(evalRes.summary.fullLine).toContain('Alb 38.0g/L');
    }
  });
});
