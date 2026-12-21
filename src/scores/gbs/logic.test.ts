import { describe, expect, it } from 'vitest';
import {
  calculateGbs,
  scoreGbsHb,
  scoreGbsHr,
  scoreGbsSbp,
  scoreGbsUrea,
  type GbsInput,
} from './logic';

const BASE_LOW_RISK: GbsInput = {
  urea: '5.0',
  ureaUnit: 'mmol/L',
  hb: '135',
  hbUnit: 'g/L',
  sex: 'male',
  sbp: '120',
  hr: '80',
  melena: false,
  syncope: false,
  liverDisease: false,
  heartFailure: false,
};

describe('GBS (Glasgow-Blatchford) 评分纯函数测试', () => {
  describe('尿素单项临界值与双单位换算', () => {
    it('Urea (mmol/L) 临界值判分准确', () => {
      expect(scoreGbsUrea(6.4, 'mmol/L').points).toBe(0);
      expect(scoreGbsUrea(6.5, 'mmol/L').points).toBe(2);
      expect(scoreGbsUrea(7.9, 'mmol/L').points).toBe(2);
      expect(scoreGbsUrea(8.0, 'mmol/L').points).toBe(3);
      expect(scoreGbsUrea(9.9, 'mmol/L').points).toBe(3);
      expect(scoreGbsUrea(10.0, 'mmol/L').points).toBe(4);
      expect(scoreGbsUrea(24.9, 'mmol/L').points).toBe(4);
      expect(scoreGbsUrea(25.0, 'mmol/L').points).toBe(6);
    });

    it('BUN (mg/dL) 通过 convertUrea 等价换算至 Urea mmol/L 判分', () => {
      // 18.0 mg/dL -> 6.4 mmol/L (0分); 18.2 mg/dL -> 6.5 mmol/L (2分)
      expect(scoreGbsUrea(18.0, 'mg/dL').points).toBe(0);
      expect(scoreGbsUrea(18.2, 'mg/dL').points).toBe(2);
      // 22.4 mg/dL -> 8.0 mmol/L (3分)
      expect(scoreGbsUrea(22.4, 'mg/dL').points).toBe(3);
      // 28.0 mg/dL -> 10.0 mmol/L (4分)
      expect(scoreGbsUrea(28.0, 'mg/dL').points).toBe(4);
      // 70.1 mg/dL -> 25.0 mmol/L (6分)
      expect(scoreGbsUrea(70.1, 'mg/dL').points).toBe(6);
    });
  });

  describe('血红蛋白单项（分男女 + 双单位）', () => {
    it('男性 g/L 与 g/dL 临界值判分准确', () => {
      expect(scoreGbsHb(130, 'g/L', 'male').points).toBe(0);
      expect(scoreGbsHb(129.9, 'g/L', 'male').points).toBe(1);
      expect(scoreGbsHb(120, 'g/L', 'male').points).toBe(1);
      expect(scoreGbsHb(119.9, 'g/L', 'male').points).toBe(3);
      expect(scoreGbsHb(100, 'g/L', 'male').points).toBe(3);
      expect(scoreGbsHb(99.9, 'g/L', 'male').points).toBe(6);

      // g/dL 双单位等价
      expect(scoreGbsHb(13.0, 'g/dL', 'male').points).toBe(0);
      expect(scoreGbsHb(12.5, 'g/dL', 'male').points).toBe(1);
      expect(scoreGbsHb(11.0, 'g/dL', 'male').points).toBe(3);
      expect(scoreGbsHb(9.5, 'g/dL', 'male').points).toBe(6);
    });

    it('女性 g/L 与 g/dL 临界值判分准确', () => {
      expect(scoreGbsHb(120, 'g/L', 'female').points).toBe(0);
      expect(scoreGbsHb(119.9, 'g/L', 'female').points).toBe(1);
      expect(scoreGbsHb(100, 'g/L', 'female').points).toBe(1);
      expect(scoreGbsHb(99.9, 'g/L', 'female').points).toBe(6);

      // g/dL 双单位等价
      expect(scoreGbsHb(12.0, 'g/dL', 'female').points).toBe(0);
      expect(scoreGbsHb(10.0, 'g/dL', 'female').points).toBe(1);
      expect(scoreGbsHb(9.9, 'g/dL', 'female').points).toBe(6);
    });
  });

  describe('SBP 与 HR 临界值', () => {
    it('SBP 临界值判分准确', () => {
      expect(scoreGbsSbp(110).points).toBe(0);
      expect(scoreGbsSbp(109).points).toBe(1);
      expect(scoreGbsSbp(100).points).toBe(1);
      expect(scoreGbsSbp(99).points).toBe(2);
      expect(scoreGbsSbp(90).points).toBe(2);
      expect(scoreGbsSbp(89).points).toBe(3);
    });

    it('HR 临界值判分准确', () => {
      expect(scoreGbsHr(99).points).toBe(0);
      expect(scoreGbsHr(100).points).toBe(1);
      expect(scoreGbsHr(120).points).toBe(1);
    });
  });

  describe('脏输入与缺失项处理', () => {
    it('空串、负数、零、NaN、Infinity 均判为缺失且不崩溃', () => {
      const res = calculateGbs({
        ...BASE_LOW_RISK,
        urea: '',
        hb: '-10',
        sbp: 'abc',
        hr: NaN,
        melena: true,
        syncope: true,
      });
      expect(res.complete).toBe(false);
      expect(res.missingFields).toHaveLength(4);
      expect(res.score).toBe(3); // 仅累计黑便1 + 晕厥2
      expect(res.riskLevel).toBe('neutral');
      expect(res.summary.complete).toBe(false);
    });

    it('0 值被安全视为无效缺失，不会误判为极低危 0 分', () => {
      const res = calculateGbs({
        ...BASE_LOW_RISK,
        urea: 0,
        hb: 0,
        sbp: 0,
        hr: 0,
      });
      expect(res.complete).toBe(false);
      expect(res.riskLevel).toBe('neutral');
      expect(res.missingFields).toHaveLength(4);
    });

    it('未填全但已累计 ≥6 分时给出高危预警提示', () => {
      const res = calculateGbs({
        ...BASE_LOW_RISK,
        urea: '',
        hb: '85', // 6分
        sbp: '',
        hr: '110', // 1分
      });
      expect(res.complete).toBe(false);
      expect(res.score).toBe(7);
      expect(res.warnings.some((w) => w.includes('已达 7 分'))).toBe(true);
    });
  });

  describe('风险分层与 Golden Cases', () => {
    it('Golden Case 1：0~1 分极低危（ESGE 2021 门诊随访候选，附静脉曲张谨慎提醒）', () => {
      const res0 = calculateGbs(BASE_LOW_RISK);
      expect(res0.complete).toBe(true);
      expect(res0.score).toBe(0);
      expect(res0.riskLevel).toBe('low');
      expect(res0.riskLabel).toBe('极低危');
      expect(res0.warnings.some((w) => w.includes('静脉曲张'))).toBe(true);

      const res1 = calculateGbs({ ...BASE_LOW_RISK, melena: true });
      expect(res1.score).toBe(1);
      expect(res1.riskLevel).toBe('low');
    });

    it('Golden Case 2：2~5 分中危', () => {
      const res2 = calculateGbs({ ...BASE_LOW_RISK, urea: '7.0' }); // 2分
      expect(res2.score).toBe(2);
      expect(res2.riskLevel).toBe('moderate');
      expect(res2.riskLabel).toBe('中危');

      const res5 = calculateGbs({
        ...BASE_LOW_RISK,
        urea: '8.5', // 3分
        sbp: '105', // 1分
        melena: true, // 1分
      });
      expect(res5.score).toBe(5);
      expect(res5.riskLevel).toBe('moderate');
    });

    it('Golden Case 3：高危（9 分典型消化道出血病例）', () => {
      // Urea 11.2 (4) + Hb 115男 (3) + SBP 105 (1) + HR 108 (1) = 9
      // 或 Urea 11.2 (4) + Hb 88 (6) + SBP 96 (2) + HR 108 (1) + 黑便 (1) = 14 (critical)
      const resHigh = calculateGbs({
        ...BASE_LOW_RISK,
        urea: '11.2', // 4
        hb: '115', // 3 (男)
        sbp: '105', // 1
        hr: '108', // 1
      });
      expect(resHigh.score).toBe(9);
      expect(resHigh.riskLevel).toBe('high');
      expect(resHigh.riskLabel).toBe('高危');
      expect(resHigh.summary.shortLine).toBe('GBS 9分（高危）');
      expect(resHigh.summary.fullLine).toContain('Urea 11.2mmol/L');
      expect(resHigh.summary.fullLine).toContain('Hb 115g/L');
    });

    it('Golden Case 4：满分 23 分极限验证', () => {
      const resMax = calculateGbs({
        urea: '30', // 6
        ureaUnit: 'mmol/L',
        hb: '70', // 6
        hbUnit: 'g/L',
        sex: 'male',
        sbp: '80', // 3
        hr: '130', // 1
        melena: true, // 1
        syncope: true, // 2
        liverDisease: true, // 2
        heartFailure: true, // 2
      });
      expect(resMax.complete).toBe(true);
      expect(resMax.score).toBe(23);
      expect(resMax.riskLevel).toBe('critical');
      expect(resMax.warnings.some((w) => w.includes('肝脏疾病'))).toBe(true);
    });

    it('双单位汇总等价：BUN mg/dL + Hb g/dL 与 Urea mmol/L + Hb g/L 得分一致', () => {
      const siRes = calculateGbs({
        ...BASE_LOW_RISK,
        urea: '10.0',
        ureaUnit: 'mmol/L',
        hb: '105',
        hbUnit: 'g/L',
        sex: 'female',
        sbp: '95',
        hr: '102',
        melena: true,
      });
      const usRes = calculateGbs({
        ...BASE_LOW_RISK,
        urea: '28.0', // 28.0 / 2.801 = 10.0 mmol/L
        ureaUnit: 'mg/dL',
        hb: '10.5', // 105 g/L
        hbUnit: 'g/dL',
        sex: 'female',
        sbp: '95',
        hr: '102',
        melena: true,
      });
      expect(siRes.score).toBe(usRes.score);
      expect(siRes.score).toBe(9); // 4 + 1(女105) + 2 + 1 + 1
      expect(usRes.summary.fullLine).toContain('BUN 28.0mg/dL');
    });
  });
});
