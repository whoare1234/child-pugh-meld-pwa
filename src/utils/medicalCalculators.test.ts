import { describe, expect, it } from 'vitest';
import {
  ALB_GL_PER_G_DL,
  CR_UMOL_PER_MG_DL,
  DEFAULT_NA_MMOL_L,
  TBIL_UMOL_PER_MG_DL,
  calculateChildPugh,
  calculateMeld,
  convertAlb,
  convertCr,
  convertTbil,
  evaluateMeld,
  formatClinicalSummary,
  formatCrUnitLabel,
  formatTbilUnitLabel,
  getChildPughClassification,
  getMeldMortality3Month,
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
} from './medicalCalculators';

describe('数值校验与单位换算', () => {
  it('parseValidNumber 应安全过滤 NaN、无穷大、负数、空值及按需过滤 0', () => {
    expect(parseValidNumber(0)).toBe(0);
    expect(parseValidNumber(0, { allowZero: false })).toBeNull();
    expect(parseValidNumber(' 42.5 ')).toBe(42.5);
    expect(parseValidNumber('')).toBeNull();
    expect(parseValidNumber('   ')).toBeNull();
    expect(parseValidNumber('abc')).toBeNull();
    expect(parseValidNumber(null)).toBeNull();
    expect(parseValidNumber(undefined)).toBeNull();
    expect(parseValidNumber(Number.NaN)).toBeNull();
    expect(parseValidNumber(Number.POSITIVE_INFINITY)).toBeNull();
    expect(parseValidNumber(Number.NEGATIVE_INFINITY)).toBeNull();
    expect(parseValidNumber(-0.1)).toBeNull();
  });

  it('TBil 单位换算（1 mg/dL = 17.1 μmol/L）与展示标签', () => {
    expect(TBIL_UMOL_PER_MG_DL).toBe(17.1);
    expect(formatTbilUnitLabel('umol/L')).toBe('μmol/L');
    expect(formatTbilUnitLabel('mg/dL')).toBe('mg/dL');

    expect(convertTbil(2, 'mg/dL', 'umol/L')).toBeCloseTo(34.2, 6);
    expect(convertTbil(34.2, 'umol/L', 'mg/dL')).toBeCloseTo(2.0, 6);
    expect(convertTbil(50, 'umol/L', 'umol/L')).toBe(50);
    expect(convertTbil(-1, 'umol/L', 'mg/dL')).toBeNull();
    expect(convertTbil('', 'umol/L', 'mg/dL')).toBeNull();
  });

  it('Alb 单位换算（1 g/dL = 10 g/L）', () => {
    expect(ALB_GL_PER_G_DL).toBe(10);
    expect(convertAlb(3.5, 'g/dL', 'g/L')).toBeCloseTo(35, 6);
    expect(convertAlb(28, 'g/L', 'g/dL')).toBeCloseTo(2.8, 6);
    expect(convertAlb(31, 'g/L', 'g/L')).toBe(31);
    expect(convertAlb(Number.NaN, 'g/L', 'g/dL')).toBeNull();
  });

  it('Cr 单位换算（1 mg/dL = 88.4 μmol/L）', () => {
    expect(CR_UMOL_PER_MG_DL).toBe(88.4);
    expect(formatCrUnitLabel('umol/L')).toBe('μmol/L');
    expect(formatCrUnitLabel('mg/dL')).toBe('mg/dL');

    expect(convertCr(1, 'mg/dL', 'umol/L')).toBeCloseTo(88.4, 6);
    expect(convertCr(88.4, 'umol/L', 'mg/dL')).toBeCloseTo(1.0, 6);
    expect(convertCr(0, 'umol/L', 'mg/dL')).toBeNull();
    expect(convertCr(-88.4, 'umol/L', 'mg/dL')).toBeNull();
  });
});

describe('Child-Pugh 单项化验判定与临界点测试', () => {
  it('TBil 常规肝病标准（umol/L 与 mg/dL 边界）', () => {
    // umol/L: <34 => 1; 34~51 => 2; >51 => 3
    expect(scoreTbil(0, 'umol/L', false)).toBe(1);
    expect(scoreTbil(33.99, 'umol/L', false)).toBe(1);
    expect(scoreTbil(34, 'umol/L', false)).toBe(2);
    expect(scoreTbil(51, 'umol/L', false)).toBe(2);
    expect(scoreTbil(51.01, 'umol/L', false)).toBe(3);

    // mg/dL: <2.0 => 1; 2.0~3.0 => 2; >3.0 => 3
    expect(scoreTbil(1.99, 'mg/dL', false)).toBe(1);
    expect(scoreTbil(2.0, 'mg/dL', false)).toBe(2);
    expect(scoreTbil(3.0, 'mg/dL', false)).toBe(2);
    expect(scoreTbil(3.01, 'mg/dL', false)).toBe(3);
  });

  it('TBil 胆汁淤积性肝病 PBC/PSC 模式（umol/L 与 mg/dL 边界）', () => {
    // umol/L: <68 => 1; 68~170 => 2; >170 => 3
    expect(scoreTbil(67.9, 'umol/L', true)).toBe(1);
    expect(scoreTbil(68, 'umol/L', true)).toBe(2);
    expect(scoreTbil(170, 'umol/L', true)).toBe(2);
    expect(scoreTbil(170.1, 'umol/L', true)).toBe(3);

    // mg/dL: <4.0 => 1; 4.0~10.0 => 2; >10.0 => 3
    expect(scoreTbil(3.99, 'mg/dL', true)).toBe(1);
    expect(scoreTbil(4.0, 'mg/dL', true)).toBe(2);
    expect(scoreTbil(10.0, 'mg/dL', true)).toBe(2);
    expect(scoreTbil(10.01, 'mg/dL', true)).toBe(3);
  });

  it('Alb 白蛋白判定边界（g/L 与 g/dL）', () => {
    // g/L: >35 => 1; 28~35 => 2; <28 => 3
    expect(scoreAlb(35.1, 'g/L')).toBe(1);
    expect(scoreAlb(35, 'g/L')).toBe(2);
    expect(scoreAlb(28, 'g/L')).toBe(2);
    expect(scoreAlb(27.9, 'g/L')).toBe(3);

    // g/dL: >3.5 => 1; 2.8~3.5 => 2; <2.8 => 3
    expect(scoreAlb(3.51, 'g/dL')).toBe(1);
    expect(scoreAlb(3.5, 'g/dL')).toBe(2);
    expect(scoreAlb(2.8, 'g/dL')).toBe(2);
    expect(scoreAlb(2.79, 'g/dL')).toBe(3);
  });

  it('凝血功能判定边界（INR 与 PT 延长秒数模式）', () => {
    // INR: <1.7 => 1; 1.7~2.3 => 2; >2.3 => 3
    expect(scoreCoagulation(1.69, 'inr')).toBe(1);
    expect(scoreCoagulation(1.7, 'inr')).toBe(2);
    expect(scoreCoagulation(2.3, 'inr')).toBe(2);
    expect(scoreCoagulation(2.31, 'inr')).toBe(3);
    expect(scoreCoagulation(0, 'inr')).toBeNull();

    // PT 延长秒数: <4 => 1; 4~6 => 2; >6 => 3
    expect(scoreCoagulation(0, 'pt_prolong')).toBe(1);
    expect(scoreCoagulation(3.99, 'pt_prolong')).toBe(1);
    expect(scoreCoagulation(4, 'pt_prolong')).toBe(2);
    expect(scoreCoagulation(6, 'pt_prolong')).toBe(2);
    expect(scoreCoagulation(6.01, 'pt_prolong')).toBe(3);
  });

  it('无效输入应安全返回 null', () => {
    expect(scoreTbil('', 'umol/L')).toBeNull();
    expect(scoreTbil(-10, 'umol/L')).toBeNull();
    expect(scoreTbil(Number.NaN, 'mg/dL')).toBeNull();
    expect(scoreAlb(null, 'g/L')).toBeNull();
    expect(scoreAlb(-5, 'g/L')).toBeNull();
    expect(scoreCoagulation(undefined, 'inr')).toBeNull();
    expect(scoreCoagulation(-2, 'pt_prolong')).toBeNull();
  });
});

describe('Child-Pugh 双向同步辅助函数', () => {
  it('输入有效化验值时自动更新档位，输入无效值时保留原档位不覆盖', () => {
    const validSync = syncTbilScoreFromInput('42', 1, 'umol/L', false);
    expect(validSync).toEqual({
      points: 2,
      numericValue: 42,
      matchedByNumeric: true,
    });

    const invalidSync = syncTbilScoreFromInput('-5', 3, 'umol/L', false);
    expect(invalidSync).toEqual({
      points: 3,
      numericValue: null,
      matchedByNumeric: false,
    });

    const emptyAlbSync = syncAlbScoreFromInput('', 2, 'g/L');
    expect(emptyAlbSync).toEqual({
      points: 2,
      numericValue: null,
      matchedByNumeric: false,
    });

    const inrZeroSync = syncCoagulationScoreFromInput('0', 2, 'inr');
    expect(inrZeroSync).toEqual({
      points: 2,
      numericValue: null,
      matchedByNumeric: false,
    });

    const ptZeroSync = syncCoagulationScoreFromInput('0', 2, 'pt_prolong');
    expect(ptZeroSync).toEqual({
      points: 1,
      numericValue: 0,
      matchedByNumeric: true,
    });
  });

  it('点击分值档位时，若与原数值冲突则清空数值，若一致则保留', () => {
    // 42 umol/L 为 2 分，点击 2 分应保留 42
    expect(syncTbilInputFromScore(2, '42', 'umol/L', false)).toEqual({
      points: 2,
      numericValue: 42,
      matchedByNumeric: true,
    });

    // 42 umol/L 为 2 分，手动点击 3 分应清空数值避免病历文本自相矛盾
    expect(syncTbilInputFromScore(3, '42', 'umol/L', false)).toEqual({
      points: 3,
      numericValue: null,
      matchedByNumeric: false,
    });

    expect(syncAlbInputFromScore(1, '31', 'g/L')).toEqual({
      points: 1,
      numericValue: null,
      matchedByNumeric: false,
    });

    expect(syncCoagulationInputFromScore(2, '1.9', 'inr')).toEqual({
      points: 2,
      numericValue: 1.9,
      matchedByNumeric: true,
    });
  });
});

describe('Child-Pugh 总分、A/B/C 分级与预后', () => {
  it('5~6 分为 A 级 (emerald)', () => {
    const a5 = calculateChildPugh({
      encephalopathy: 1,
      ascites: 1,
      tbilPoints: 1,
      albPoints: 1,
      coagulationPoints: 1,
    });
    expect(a5.totalScore).toBe(5);
    expect(a5.grade).toBe('A');
    expect(a5.themeColor).toBe('emerald');
    expect(a5.liverFunction).toBe('肝功能良好');
    expect(a5.surgeryTolerance).toBe('手术耐受性好');
    expect(a5.prognosisSummary).toContain('100%');
    expect(a5.prognosisSummary).toContain('85%');

    expect(getChildPughClassification(6).grade).toBe('A');
  });

  it('7~9 分为 B 级 (amber)', () => {
    const b7 = getChildPughClassification(7);
    expect(b7.grade).toBe('B');
    expect(b7.themeColor).toBe('amber');
    expect(b7.liverFunction).toBe('肝功能轻中度受损');
    expect(b7.surgeryTolerance).toBe('术前需保肝改善');
    expect(b7.prognosisSummary).toContain('80%');
    expect(b7.prognosisSummary).toContain('60%');

    expect(getChildPughClassification(9).grade).toBe('B');
  });

  it('10~15 分为 C 级 (rose)', () => {
    const c10 = getChildPughClassification(10);
    expect(c10.grade).toBe('C');
    expect(c10.themeColor).toBe('rose');
    expect(c10.liverFunction).toBe('肝功能严重受损');
    expect(c10.surgeryTolerance).toBe('手术禁忌');
    expect(c10.prognosisSummary).toContain('45%');
    expect(c10.prognosisSummary).toContain('35%');

    const c15 = calculateChildPugh({
      encephalopathy: 3,
      ascites: 3,
      tbilPoints: 3,
      albPoints: 3,
      coagulationPoints: 3,
    });
    expect(c15.totalScore).toBe(15);
    expect(c15.grade).toBe('C');
  });

  it('超出 5~15 区间或非整数总分应抛出 RangeError', () => {
    expect(() => getChildPughClassification(4)).toThrow(RangeError);
    expect(() => getChildPughClassification(16)).toThrow(RangeError);
    expect(() => getChildPughClassification(7.5)).toThrow(RangeError);
  });
});

describe('MELD / MELD-Na 评分与边界校验', () => {
  it('标准 UNOS MELD 计算精度与默认 Na=137', () => {
    // TBil = 34.2 umol/L (2.0 mg/dL), INR = 1.5, Cr = 88.4 umol/L (1.0 mg/dL)
    // 3.78 * ln(2) + 11.2 * ln(1.5) + 9.57 * ln(1) + 6.43
    // = 2.620097 + 4.541209 + 0 + 6.43 = 13.5913 -> round = 14
    const res = calculateMeld({
      tbilValue: 34.2,
      tbilUnit: 'umol/L',
      inrValue: 1.5,
      crValue: 88.4,
      crUnit: 'umol/L',
    });

    expect(res).not.toBeNull();
    expect(res?.meld).toBe(14);
    expect(res?.meldNa).toBe(14);
    expect(res?.normalizedInputs.naMmolL).toBe(DEFAULT_NA_MMOL_L);
    expect(res?.mortality.mortalityRate3Month).toBe('约 6.0%');
  });

  it('参数 < 1.0 mg/dL（或 INR < 1.0）应按 1.0 截断，最小得分为 6', () => {
    // TBil = 10 umol/L (~0.58 mg/dL), INR = 0.85, Cr = 50 umol/L (~0.57 mg/dL)
    // 均截断为 1.0，ln(1)=0 => 6.43 => round = 6
    const res = calculateMeld({
      tbilValue: 10,
      tbilUnit: 'umol/L',
      inrValue: 0.85,
      crValue: 50,
      crUnit: 'umol/L',
      naValue: 120, // MELD <= 11 时 MELD-Na 仍等于 MELD
    });

    expect(res).not.toBeNull();
    expect(res?.normalizedInputs).toEqual({
      tbilMgDl: 1.0,
      inr: 1.0,
      crMgDl: 1.0,
      naMmolL: 125,
    });
    expect(res?.meld).toBe(6);
    expect(res?.meldNa).toBe(6);
    expect(res?.mortality.mortalityRate3Month).toBe('约 1.9%');
  });

  it('Cr > 4.0 mg/dL 应截断为 4.0 mg/dL', () => {
    const resCapped = calculateMeld({
      tbilValue: 2.0,
      tbilUnit: 'mg/dL',
      inrValue: 1.5,
      crValue: 500, // ~5.656 mg/dL -> 截断为 4.0
      crUnit: 'umol/L',
    });
    const resExact4 = calculateMeld({
      tbilValue: 2.0,
      tbilUnit: 'mg/dL',
      inrValue: 1.5,
      crValue: 4.0,
      crUnit: 'mg/dL',
    });

    expect(resCapped?.normalizedInputs.crMgDl).toBe(4.0);
    expect(resCapped?.meld).toBe(resExact4?.meld);
  });

  it('MELD > 11 时 MELD-Na 应按 125~137 截断血钠并套用公式', () => {
    // MELD = 14, Na = 120 (截断为 125):
    // 14 + 1.32*(137-125) - 0.033*14*(137-125) = 14 + 15.84 - 5.544 = 24.296 => 24
    const resLowNa = calculateMeld({
      tbilValue: 2.0,
      tbilUnit: 'mg/dL',
      inrValue: 1.5,
      crValue: 1.0,
      crUnit: 'mg/dL',
      naValue: 120,
    });
    expect(resLowNa?.meld).toBe(14);
    expect(resLowNa?.normalizedInputs.naMmolL).toBe(125);
    expect(resLowNa?.meldNa).toBe(24);
    expect(resLowNa?.meldNaMortality?.mortalityRate3Month).toBe('约 19.6%');

    // Na = 145 (截断为 137): MELD-Na = 14
    const resHighNa = calculateMeld({
      tbilValue: 2.0,
      tbilUnit: 'mg/dL',
      inrValue: 1.5,
      crValue: 1.0,
      crUnit: 'mg/dL',
      naValue: 145,
    });
    expect(resHighNa?.normalizedInputs.naMmolL).toBe(137);
    expect(resHighNa?.meldNa).toBe(14);

    // 非法血钠（NaN 或 <= 0）仅置 meldNa 为 null，不静默截断为 125
    const resInvalidNa = calculateMeld({
      tbilValue: 2.0,
      tbilUnit: 'mg/dL',
      inrValue: 1.5,
      crValue: 1.0,
      crUnit: 'mg/dL',
      naValue: -10,
    });
    expect(resInvalidNa?.meld).toBe(14);
    expect(resInvalidNa?.meldNa).toBeNull();
  });

  it('3 个月病死率参考分层（<=9, 10~19, 20~29, 30~39, >=40）', () => {
    expect(getMeldMortality3Month(6).mortalityRate3Month).toBe('约 1.9%');
    expect(getMeldMortality3Month(9).mortalityRate3Month).toBe('约 1.9%');
    expect(getMeldMortality3Month(10).mortalityRate3Month).toBe('约 6.0%');
    expect(getMeldMortality3Month(19).mortalityRate3Month).toBe('约 6.0%');
    expect(getMeldMortality3Month(20).mortalityRate3Month).toBe('约 19.6%');
    expect(getMeldMortality3Month(29).mortalityRate3Month).toBe('约 19.6%');
    expect(getMeldMortality3Month(30).mortalityRate3Month).toBe('约 52.6%');
    expect(getMeldMortality3Month(39).mortalityRate3Month).toBe('约 52.6%');
    expect(getMeldMortality3Month(40).mortalityRate3Month).toBe('约 71.3%');
    expect(getMeldMortality3Month(45).mortalityRate3Month).toBe('约 71.3%');
  });

  it('PT 延长模式或缺少有效 TBil/INR/Cr 时，必须明确拒绝计算并返回 null/诊断原因', () => {
    const ptEval = evaluateMeld({
      coagulationMode: 'pt_prolong',
      tbilValue: 42,
      inrValue: 1.4,
      crValue: 88.4,
    });
    expect(ptEval.valid).toBe(false);
    expect(ptEval.reason).toBe('PT_PROLONG_MODE_UNSUPPORTED');
    expect(
      calculateMeld({
        coagulationMode: 'pt_prolong',
        tbilValue: 42,
        inrValue: 1.4,
        crValue: 88.4,
      })
    ).toBeNull();

    const missingCr = evaluateMeld({
      tbilValue: 42,
      inrValue: 1.4,
      crValue: '',
    });
    expect(missingCr.valid).toBe(false);
    expect(missingCr.reason).toBe('MISSING_OR_INVALID_CR');

    const missingTbil = evaluateMeld({
      tbilValue: null,
      inrValue: 1.4,
      crValue: 88.4,
    });
    expect(missingTbil.valid).toBe(false);
    expect(missingTbil.reason).toBe('MISSING_OR_INVALID_TBIL');

    const invalidInr = evaluateMeld({
      tbilValue: 42,
      inrValue: 0,
      crValue: 88.4,
    });
    expect(invalidInr.valid).toBe(false);
    expect(invalidInr.reason).toBe('MISSING_OR_INVALID_INR');
  });
});

describe('formatClinicalSummary 病历文本生成', () => {
  it('包含完整化验数值时应生成标准病程记录文本（不含 Cr 时不输出 MELD）', () => {
    const text = formatClinicalSummary({
      encephalopathy: 1,
      ascites: 2,
      tbilPoints: 2,
      albPoints: 2,
      coagulationPoints: 1,
      tbilValue: 42,
      tbilUnit: 'umol/L',
      albValue: 31,
      albUnit: 'g/L',
      coagulationMode: 'inr',
      coagulationValue: 1.4,
    });

    expect(text).toBe(
      'Child-Pugh评分：8分（B级），肝性脑病1分、腹水2分、TBil 42.0μmol/L(2分)、Alb 31.0g/L(2分)、INR 1.40(1分)。'
    );
  });

  it('仅点击分值档位而无具体化验值时，输出简洁档位格式', () => {
    const text = formatClinicalSummary({
      encephalopathy: 1,
      ascites: 2,
      tbilPoints: 2,
      albPoints: 2,
      coagulationPoints: 1,
    });

    expect(text).toBe(
      'Child-Pugh评分：8分（B级），肝性脑病1分、腹水2分、TBil(2分)、Alb(2分)、INR(1分)。'
    );
  });

  it('填写 Cr 且 MELD 有效时附加 MELD 评分；若 MELD-Na 与 MELD 不同则一并附注', () => {
    const textSameNa = formatClinicalSummary({
      encephalopathy: 1,
      ascites: 2,
      tbilPoints: 2,
      albPoints: 2,
      coagulationPoints: 1,
      tbilValue: 34.2,
      tbilUnit: 'umol/L',
      albValue: 31,
      albUnit: 'g/L',
      coagulationMode: 'inr',
      coagulationValue: 1.5,
      crValue: 88.4,
      crUnit: 'umol/L',
      naValue: 137,
    });

    expect(textSameNa).toBe(
      'Child-Pugh评分：8分（B级），肝性脑病1分、腹水2分、TBil 34.2μmol/L(2分)、Alb 31.0g/L(2分)、INR 1.50(1分)。MELD评分：14分。'
    );

    const textDiffNa = formatClinicalSummary({
      encephalopathy: 1,
      ascites: 2,
      tbilPoints: 2,
      albPoints: 2,
      coagulationPoints: 1,
      tbilValue: 34.2,
      tbilUnit: 'umol/L',
      albValue: 31,
      albUnit: 'g/L',
      coagulationMode: 'inr',
      coagulationValue: 1.5,
      crValue: 88.4,
      crUnit: 'umol/L',
      naValue: 125,
    });

    expect(textDiffNa).toContain('MELD评分：14分（MELD-Na：24分）。');
  });

  it('PT 延长模式下即使填写了 Cr 也不得附加 MELD 评分', () => {
    const text = formatClinicalSummary({
      encephalopathy: 1,
      ascites: 1,
      tbilPoints: 2,
      albPoints: 2,
      coagulationPoints: 2,
      tbilValue: 40,
      tbilUnit: 'umol/L',
      albValue: 30,
      albUnit: 'g/L',
      coagulationMode: 'pt_prolong',
      coagulationValue: 5,
      crValue: 100,
      crUnit: 'umol/L',
    });

    expect(text).toBe(
      'Child-Pugh评分：8分（B级），肝性脑病1分、腹水1分、TBil 40.0μmol/L(2分)、Alb 30.0g/L(2分)、PT延长 5.0s(2分)。'
    );
    expect(text).not.toContain('MELD');
  });
});
