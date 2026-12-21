import { describe, expect, it } from 'vitest';
import { calculateAims65, type Aims65Input } from './logic';

const BASE_ZERO: Aims65Input = {
  alb: '38',
  albUnit: 'g/L',
  inr: '1.1',
  alteredMental: false,
  sbp: '120',
  age: '50',
};

describe('AIMS65 评分（0~5 分）纯函数测试', () => {
  describe('5 项单项临界值校验（严格大于 vs 含边界）', () => {
    it('Alb < 30 g/L (< 3.0 g/dL) 判分准确（不含 30 / 3.0）', () => {
      expect(calculateAims65({ ...BASE_ZERO, alb: '30', albUnit: 'g/L' }).score).toBe(0);
      expect(calculateAims65({ ...BASE_ZERO, alb: '29.9', albUnit: 'g/L' }).score).toBe(1);
      expect(calculateAims65({ ...BASE_ZERO, alb: '3.0', albUnit: 'g/dL' }).score).toBe(0);
      expect(calculateAims65({ ...BASE_ZERO, alb: '2.9', albUnit: 'g/dL' }).score).toBe(1);
    });

    it('INR > 1.5 判分准确（不含 1.5）', () => {
      expect(calculateAims65({ ...BASE_ZERO, inr: '1.5' }).score).toBe(0);
      expect(calculateAims65({ ...BASE_ZERO, inr: '1.51' }).score).toBe(1);
    });

    it('意识改变布尔项准确加分', () => {
      expect(calculateAims65({ ...BASE_ZERO, alteredMental: true }).score).toBe(1);
    });

    it('SBP <= 90 mmHg 判分准确（含 90）', () => {
      expect(calculateAims65({ ...BASE_ZERO, sbp: '91' }).score).toBe(0);
      expect(calculateAims65({ ...BASE_ZERO, sbp: '90' }).score).toBe(1);
      expect(calculateAims65({ ...BASE_ZERO, sbp: '80' }).score).toBe(1);
    });

    it('年龄 >= 65 岁判分准确（含 65）', () => {
      expect(calculateAims65({ ...BASE_ZERO, age: '64' }).score).toBe(0);
      expect(calculateAims65({ ...BASE_ZERO, age: '65' }).score).toBe(1);
      expect(calculateAims65({ ...BASE_ZERO, age: '82' }).score).toBe(1);
    });
  });

  describe('脏输入、缺项与抗凝/PT模式提示', () => {
    it('缺失值或脏输入时 complete=false，安全累计已有分值', () => {
      const res = calculateAims65({
        alb: '',
        albUnit: 'g/L',
        inr: 'NaN',
        alteredMental: true,
        sbp: '-80',
        age: '0',
      });
      expect(res.complete).toBe(false);
      expect(res.missingFields).toEqual(['白蛋白(Alb)', 'INR', '收缩压(SBP)', '年龄']);
      expect(res.score).toBe(1);
      expect(res.riskLevel).toBe('neutral');
      expect(res.summary.complete).toBe(false);
    });

    it('PT 延长模式下缺 INR 给出切换提醒', () => {
      const res = calculateAims65({
        ...BASE_ZERO,
        inr: '',
        coagulationMode: 'pt_prolong',
      });
      expect(res.complete).toBe(false);
      expect(res.warnings.some((w) => w.includes('PT 延长'))).toBe(true);
    });

    it('始终包含不可用于门诊出院分流的安全警示，INR>1.5 时提示抗凝药干扰', () => {
      const res = calculateAims65({ ...BASE_ZERO, inr: '2.2' });
      expect(res.warnings.some((w) => w.includes('GBS'))).toBe(true);
      expect(res.warnings.some((w) => w.includes('华法林'))).toBe(true);
    });
  });

  describe('风险分层与 Golden Cases', () => {
    it('0~1 分低危', () => {
      const r0 = calculateAims65(BASE_ZERO);
      expect(r0.complete).toBe(true);
      expect(r0.score).toBe(0);
      expect(r0.riskLevel).toBe('low');
      expect(r0.riskLabel).toBe('低危');

      const r1 = calculateAims65({ ...BASE_ZERO, age: '68' });
      expect(r1.score).toBe(1);
      expect(r1.riskLevel).toBe('low');
    });

    it('Golden Case：2 分高危（Alb<30 + 年龄≥65）', () => {
      const r2 = calculateAims65({
        ...BASE_ZERO,
        alb: '27.5',
        albUnit: 'g/L',
        age: '72',
      });
      expect(r2.complete).toBe(true);
      expect(r2.score).toBe(2);
      expect(r2.riskLevel).toBe('high');
      expect(r2.riskLabel).toBe('高危');
      expect(r2.hitItems).toHaveLength(2);
      expect(r2.summary.shortLine).toBe('AIMS65 2分（高危）');
      expect(r2.summary.fullLine).toContain('Alb 27.5g/L(<30)');
      expect(r2.summary.fullLine).toContain('年龄72岁(≥65)');
    });

    it('Golden Case：满分 5 分极高危（critical）', () => {
      const r5 = calculateAims65({
        alb: '2.4',
        albUnit: 'g/dL',
        inr: '2.1',
        alteredMental: true,
        sbp: '84',
        age: '78',
      });
      expect(r5.complete).toBe(true);
      expect(r5.score).toBe(5);
      expect(r5.riskLevel).toBe('critical');
      expect(r5.albGL).toBe(24);
      expect(r5.hitItems).toHaveLength(5);
    });
  });
});
