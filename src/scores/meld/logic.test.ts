import { describe, expect, it } from 'vitest';
import { INITIAL_PATIENT_STATE } from '../../core/patientStore';
import {
  calculateMeld,
  evaluateMeld,
  evaluateMeldFromPatient,
  getMeldMortality3Month,
} from './logic';

describe('MELD / MELD-Na / OPTN 2023 MELD 3.0 评分模块', () => {
  it('PT 延长模式明确拒绝计算并提示切换 INR', () => {
    const evalRes = evaluateMeld({
      tbil: 34.2,
      tbilUnit: 'umol/L',
      coagulationMode: 'pt_prolong',
      inr: 1.5,
      cr: 100,
      crUnit: 'umol/L',
    });

    expect(evalRes.valid).toBe(false);
    expect(evalRes.reason).toBe('PT_PROLONG_MODE_UNSUPPORTED');
    expect(evalRes.message).toContain('INR');
    expect(evalRes.summary.complete).toBe(false);
    expect(evalRes.summary.riskLevel).toBe('neutral');
  });

  it('缺失或非法输入（空、0、负数、NaN）安全返回无效诊断', () => {
    expect(
      evaluateMeld({ tbil: '', inr: '1.2', cr: '88.4' }).reason
    ).toBe('MISSING_OR_INVALID_TBIL');
    expect(
      evaluateMeld({ tbil: '0', inr: '1.2', cr: '88.4' }).reason
    ).toBe('MISSING_OR_INVALID_TBIL');
    expect(
      evaluateMeld({ tbil: '20', inr: '-1', cr: '88.4' }).reason
    ).toBe('MISSING_OR_INVALID_INR');
    expect(
      evaluateMeld({ tbil: '20', inr: '1.2', cr: 'abc' }).reason
    ).toBe('MISSING_OR_INVALID_CR');
    expect(
      calculateMeld({ tbil: '20', inr: '1.2', cr: '0' })
    ).toBeNull();
  });

  it('经典 UNOS MELD：低于 1.0 按 1.0 截断，Cr 超过 4.0 按 4.0 截断，总分截断 [6, 40]', () => {
    // 全部低于下限 -> MELD = round(6.43) = 6
    const floorRes = calculateMeld({
      tbil: 0.4,
      tbilUnit: 'mg/dL',
      inr: 0.8,
      cr: 0.5,
      crUnit: 'mg/dL',
    });
    expect(floorRes?.meld).toBe(6);
    expect(floorRes?.meldNa).toBe(6);
    expect(floorRes?.normalizedInputs.tbilMgDl).toBe(1.0);
    expect(floorRes?.normalizedInputs.inr).toBe(1.0);
    expect(floorRes?.normalizedInputs.crMgDlClassic).toBe(1.0);

    // Cr 超过 4.0 mg/dL 按 4.0 截断
    const cr4 = calculateMeld({
      tbil: 2.0,
      tbilUnit: 'mg/dL',
      inr: 1.5,
      cr: 4.0,
      crUnit: 'mg/dL',
    });
    const cr8 = calculateMeld({
      tbil: 2.0,
      tbilUnit: 'mg/dL',
      inr: 1.5,
      cr: 8.0,
      crUnit: 'mg/dL',
    });
    expect(cr8?.meld).toBe(cr4?.meld);
    expect(cr8?.normalizedInputs.crMgDlClassic).toBe(4.0);

    // 极端高值上限截断 40
    const capRes = calculateMeld({
      tbil: 50,
      tbilUnit: 'mg/dL',
      inr: 6.0,
      cr: 5.0,
      crUnit: 'mg/dL',
      na: 120,
      alb: 1.0,
      albUnit: 'g/dL',
      sex: 'female',
    });
    expect(capRes?.meld).toBe(40);
    expect(capRes?.meldNa).toBe(40);
    expect(capRes?.meld3).toBe(40);
  });

  it('UNOS MELD-Na：MELD <= 11 等于 MELD；MELD > 11 按 Na 截断 [125, 137] 计算', () => {
    // MELD <= 11（如 9 分），即使低钠 125 仍等于 MELD
    const lowMeld = calculateMeld({
      tbil: 1.5,
      tbilUnit: 'mg/dL',
      inr: 1.1,
      cr: 1.0,
      crUnit: 'mg/dL',
      na: 125,
    });
    expect(lowMeld?.meld).toBe(9);
    expect(lowMeld?.meldNa).toBe(9);

    // MELD > 11（TBil 3.0, INR 1.8, Cr 1.5 -> raw=3.78*ln(3)+11.2*ln(1.8)+9.57*ln(1.5)+6.43 = 21.05 -> 21）
    // Na=130 -> 21 + 1.32*7 - 0.033*21*7 = 21 + 9.24 - 4.851 = 25.389 -> 25
    const highMeld = calculateMeld({
      tbil: 3.0,
      tbilUnit: 'mg/dL',
      inr: 1.8,
      cr: 1.5,
      crUnit: 'mg/dL',
      na: 130,
    });
    expect(highMeld?.meld).toBe(21);
    expect(highMeld?.meldNa).toBe(25);

    // Na < 125 按 125 截断；Na > 137 按 137 截断
    const na118 = calculateMeld({
      tbil: 3.0,
      tbilUnit: 'mg/dL',
      inr: 1.8,
      cr: 1.5,
      crUnit: 'mg/dL',
      na: 118,
    });
    const na125 = calculateMeld({
      tbil: 3.0,
      tbilUnit: 'mg/dL',
      inr: 1.8,
      cr: 1.5,
      crUnit: 'mg/dL',
      na: 125,
    });
    expect(na118?.meldNa).toBe(na125?.meldNa);

    const na145 = calculateMeld({
      tbil: 3.0,
      tbilUnit: 'mg/dL',
      inr: 1.8,
      cr: 1.5,
      crUnit: 'mg/dL',
      na: 145,
    });
    expect(na145?.meldNa).toBe(21);

    // 显式非法 Na 时，meldNa 与 meld3 为 null，但不阻断经典 MELD
    const invalidNa = calculateMeld({
      tbil: 3.0,
      tbilUnit: 'mg/dL',
      inr: 1.8,
      cr: 1.5,
      crUnit: 'mg/dL',
      na: '-5',
      alb: '30',
      albUnit: 'g/L',
    });
    expect(invalidNa?.meld).toBe(21);
    expect(invalidNa?.meldNa).toBeNull();
    expect(invalidNa?.meld3).toBeNull();
  });

  it('OPTN 2023 MELD 3.0：手算 Golden Case、性别差异、白蛋白截断 [1.5, 3.5] 与 SI/US 单位等价', () => {
    // 基线全正常：男性 6 分，女性 6 + 1.33 = 7.33 -> 7 分
    const baseMale = calculateMeld({
      tbil: 17.1,
      tbilUnit: 'umol/L',
      inr: 1.0,
      cr: 88.4,
      crUnit: 'umol/L',
      na: 137,
      alb: 35,
      albUnit: 'g/L',
      sex: 'male',
    });
    expect(baseMale?.meld3).toBe(6);

    const baseFemale = calculateMeld({
      tbil: 1.0,
      tbilUnit: 'mg/dL',
      inr: 1.0,
      cr: 1.0,
      crUnit: 'mg/dL',
      na: 137,
      alb: 3.5,
      albUnit: 'g/dL',
      sex: 'female',
    });
    expect(baseFemale?.meld3).toBe(7);

    // Golden Case（女性，TBil 3.0 mg/dL = 51.3 umol/L, INR 1.8, Cr 1.5 mg/dL = 132.6 umol/L, Na 130, Alb 2.5 g/dL = 25 g/L）
    // 理论值：27.20186 -> 27
    const goldenUs = calculateMeld({
      tbil: 3.0,
      tbilUnit: 'mg/dL',
      inr: 1.8,
      cr: 1.5,
      crUnit: 'mg/dL',
      na: 130,
      alb: 2.5,
      albUnit: 'g/dL',
      sex: 'female',
    });
    const goldenSi = calculateMeld({
      tbil: 51.3,
      tbilUnit: 'umol/L',
      inr: 1.8,
      cr: 132.6,
      crUnit: 'umol/L',
      na: 130,
      alb: 25,
      albUnit: 'g/L',
      sex: 'female',
    });
    expect(goldenUs?.meld3).toBe(27);
    expect(goldenSi?.meld3).toBe(27);
    expect(goldenUs?.meld).toBe(goldenSi?.meld);
    expect(goldenUs?.meldNa).toBe(goldenSi?.meldNa);

    // 白蛋白截断：[1.5, 3.5] g/dL（即 [15, 35] g/L）
    const albLow1 = calculateMeld({
      tbil: 2.0,
      tbilUnit: 'mg/dL',
      inr: 1.5,
      cr: 1.2,
      crUnit: 'mg/dL',
      na: 132,
      alb: 10,
      albUnit: 'g/L',
      sex: 'male',
    });
    const albLow2 = calculateMeld({
      tbil: 2.0,
      tbilUnit: 'mg/dL',
      inr: 1.5,
      cr: 1.2,
      crUnit: 'mg/dL',
      na: 132,
      alb: 15,
      albUnit: 'g/L',
      sex: 'male',
    });
    expect(albLow1?.meld3).toBe(albLow2?.meld3);
    expect(albLow1?.normalizedInputs.albGDl).toBe(1.5);

    const albHigh1 = calculateMeld({
      tbil: 2.0,
      tbilUnit: 'mg/dL',
      inr: 1.5,
      cr: 1.2,
      crUnit: 'mg/dL',
      na: 132,
      alb: 48,
      albUnit: 'g/L',
      sex: 'male',
    });
    const albHigh2 = calculateMeld({
      tbil: 2.0,
      tbilUnit: 'mg/dL',
      inr: 1.5,
      cr: 1.2,
      crUnit: 'mg/dL',
      na: 132,
      alb: 35,
      albUnit: 'g/L',
      sex: 'male',
    });
    expect(albHigh1?.meld3).toBe(albHigh2?.meld3);
    expect(albHigh1?.normalizedInputs.albGDl).toBe(3.5);

    // 未录入白蛋白时 meld3 为 null
    const noAlb = calculateMeld({
      tbil: 2.0,
      tbilUnit: 'mg/dL',
      inr: 1.5,
      cr: 1.2,
      crUnit: 'mg/dL',
      na: 132,
    });
    expect(noAlb?.meld3).toBeNull();
  });

  it('透析规则：经典 MELD 强制 Cr=4.0 mg/dL，MELD 3.0 强制 Cr=3.0 mg/dL（即使未填 Cr 也支持计算）', () => {
    const dialysisEmptyCr = calculateMeld({
      tbil: 2.0,
      tbilUnit: 'mg/dL',
      inr: 1.4,
      cr: '',
      na: 135,
      alb: 30,
      albUnit: 'g/L',
      sex: 'male',
      dialysis: true,
    });
    const explicitCrClassic = calculateMeld({
      tbil: 2.0,
      tbilUnit: 'mg/dL',
      inr: 1.4,
      cr: 4.0,
      crUnit: 'mg/dL',
      na: 135,
      alb: 30,
      albUnit: 'g/L',
      sex: 'male',
      dialysis: false,
    });
    const explicitCr3 = calculateMeld({
      tbil: 2.0,
      tbilUnit: 'mg/dL',
      inr: 1.4,
      cr: 3.0,
      crUnit: 'mg/dL',
      na: 135,
      alb: 30,
      albUnit: 'g/L',
      sex: 'male',
      dialysis: false,
    });

    expect(dialysisEmptyCr).not.toBeNull();
    expect(dialysisEmptyCr?.normalizedInputs.crMgDlClassic).toBe(4.0);
    expect(dialysisEmptyCr?.normalizedInputs.crMgDlMeld3).toBe(3.0);
    expect(dialysisEmptyCr?.meld).toBe(explicitCrClassic?.meld);
    expect(dialysisEmptyCr?.meld3).toBe(explicitCr3?.meld3);
    expect(dialysisEmptyCr?.summary.fullLine).toContain('近7天透析');
  });

  it('3 个月参考病死率分层及 SummaryFragment 输出准确', () => {
    expect(getMeldMortality3Month(9).mortalityRate3Month).toBe('约1.9%');
    expect(getMeldMortality3Month(10).mortalityRate3Month).toBe('约6.0%');
    expect(getMeldMortality3Month(19).mortalityRate3Month).toBe('约6.0%');
    expect(getMeldMortality3Month(20).mortalityRate3Month).toBe('约19.6%');
    expect(getMeldMortality3Month(29).mortalityRate3Month).toBe('约19.6%');
    expect(getMeldMortality3Month(30).mortalityRate3Month).toBe('约52.6%');
    expect(getMeldMortality3Month(39).mortalityRate3Month).toBe('约52.6%');
    expect(getMeldMortality3Month(40).mortalityRate3Month).toBe('约71.3%');

    const evalFromPatient = evaluateMeldFromPatient({
      ...INITIAL_PATIENT_STATE,
      tbil: '42',
      tbilUnit: 'umol/L',
      inr: '1.6',
      cr: '110',
      crUnit: 'umol/L',
      na: '133',
      alb: '31',
      albUnit: 'g/L',
      sex: 'male',
    });
    expect(evalFromPatient.valid).toBe(true);
    if (evalFromPatient.valid) {
      expect(evalFromPatient.summary.fullLine).toMatch(
        /^MELD \d+分（MELD-Na \d+分，MELD 3\.0 \d+分，3个月参考病死率约.+）。$/
      );
      expect(evalFromPatient.summary.shortLine).toContain('MELD 3.0');
    }
  });
});
