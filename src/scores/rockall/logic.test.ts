import { describe, expect, it } from 'vitest';
import {
  calculateRockall,
  scoreRockallAge,
  scoreRockallComorbidity,
  scoreRockallDiagnosis,
  scoreRockallShock,
  scoreRockallSrh,
  type RockallInput,
} from './logic';

const BASE_INPUT: RockallInput = {
  age: '45',
  sbp: '120',
  hr: '80',
  comorbidity: 'none',
  diagnosis: 'unset',
  srh: 'unset',
};

describe('Rockall 评分（临床 0~7 + 完整 0~11）纯函数测试', () => {
  describe('各分项临界值校验', () => {
    it('年龄分项：<60→0，60~79→1，>=80→2', () => {
      expect(scoreRockallAge(59)).toBe(0);
      expect(scoreRockallAge(60)).toBe(1);
      expect(scoreRockallAge(79)).toBe(1);
      expect(scoreRockallAge(80)).toBe(2);
      expect(scoreRockallAge(95)).toBe(2);
    });

    it('休克分项：无休克→0，心动过速→1，低血压→2', () => {
      expect(scoreRockallShock(100, 99)).toBe(0);
      expect(scoreRockallShock(120, 80)).toBe(0);
      expect(scoreRockallShock(100, 100)).toBe(1);
      expect(scoreRockallShock(115, 110)).toBe(1);
      // 低血压优先：SBP < 100 无论 HR 高低均计 2 分
      expect(scoreRockallShock(99, 70)).toBe(2);
      expect(scoreRockallShock(85, 125)).toBe(2);
    });

    it('伴发疾病互斥单选防重复加分', () => {
      expect(scoreRockallComorbidity('none')).toBe(0);
      expect(scoreRockallComorbidity('major')).toBe(2);
      expect(scoreRockallComorbidity('severe')).toBe(3);
    });

    it('内镜诊断与 SRH 得分', () => {
      expect(scoreRockallDiagnosis('unset')).toBeNull();
      expect(scoreRockallDiagnosis('mw_no_srh')).toBe(0);
      expect(scoreRockallDiagnosis('other')).toBe(1);
      expect(scoreRockallDiagnosis('malignancy')).toBe(2);

      expect(scoreRockallSrh('unset')).toBeNull();
      expect(scoreRockallSrh('none_dark')).toBe(0);
      expect(scoreRockallSrh('high_risk')).toBe(2);
    });
  });

  describe('脏输入与缺项边界', () => {
    it('临床项缺失或脏输入时 clinicalComplete=false 且不输出 fullScore', () => {
      const res = calculateRockall({
        ...BASE_INPUT,
        age: '',
        sbp: '-90',
        hr: 'NaN',
        comorbidity: 'major',
        diagnosis: 'other',
        srh: 'high_risk',
      });
      expect(res.clinicalComplete).toBe(false);
      expect(res.missingClinicalFields).toEqual(['年龄', '收缩压(SBP)', '心率(HR)']);
      expect(res.clinicalScore).toBe(2); // 仅累计已选共病 2 分
      expect(res.fullScore).toBeNull();
      expect(res.riskLevel).toBe('neutral');
      expect(res.summary.complete).toBe(false);
    });

    it('仅选了一项内镜指标时 fullScore 保持 null 并给出明确提示', () => {
      const resOnlyDiag = calculateRockall({
        ...BASE_INPUT,
        diagnosis: 'other',
        srh: 'unset',
      });
      expect(resOnlyDiag.clinicalComplete).toBe(true);
      expect(resOnlyDiag.endoscopyComplete).toBe(false);
      expect(resOnlyDiag.fullScore).toBeNull();
      expect(resOnlyDiag.endoscopyHint).toContain('同时选择');

      const resOnlySrh = calculateRockall({
        ...BASE_INPUT,
        diagnosis: 'unset',
        srh: 'high_risk',
      });
      expect(resOnlySrh.endoscopyComplete).toBe(false);
      expect(resOnlySrh.fullScore).toBeNull();
      expect(resOnlySrh.endoscopyHint).toContain('同时选择');
    });
  });

  describe('Golden Cases：临床 Rockall 与完整 Rockall', () => {
    it('Golden Case 1：0 分临床与完整低危', () => {
      const res = calculateRockall({
        ...BASE_INPUT,
        diagnosis: 'mw_no_srh',
        srh: 'none_dark',
      });
      expect(res.clinicalScore).toBe(0);
      expect(res.fullScore).toBe(0);
      expect(res.clinicalRiskLevel).toBe('low');
      expect(res.fullRiskLevel).toBe('low');
      expect(res.summary.complete).toBe(true);
      expect(res.summary.shortLine).toContain('完整Rockall 0分（低危');
    });

    it('Golden Case 2：临床 Rockall 4 分（中危）→ 消化性溃疡伴裸露血管后完整 Rockall 7 分（高危）', () => {
      // 年龄 68 (1) + 心动过速 HR 108/SBP 110 (1) + 心衰共病 (2) = 临床 4 分
      const preRes = calculateRockall({
        age: '68',
        sbp: '110',
        hr: '108',
        comorbidity: 'major',
        diagnosis: 'unset',
        srh: 'unset',
      });
      expect(preRes.clinicalComplete).toBe(true);
      expect(preRes.clinicalScore).toBe(4);
      expect(preRes.clinicalRiskLevel).toBe('moderate');
      expect(preRes.clinicalRiskLabel).toBe('中危');
      expect(preRes.fullScore).toBeNull();
      expect(preRes.summary.shortLine).toBe('临床Rockall 4分（中危）');

      // 补全内镜：消化性溃疡 (1) + 可见血管 (2) -> 完整 7 分（高危）
      const postRes = calculateRockall({
        age: '68',
        sbp: '110',
        hr: '108',
        comorbidity: 'major',
        diagnosis: 'other',
        srh: 'high_risk',
      });
      expect(postRes.clinicalScore).toBe(4);
      expect(postRes.fullScore).toBe(7);
      expect(postRes.fullRiskLevel).toBe('high');
      expect(postRes.fullRiskLabel).toBe('高危');
      expect(postRes.riskLevel).toBe('high');
      expect(postRes.summary.fullLine).toContain('临床Rockall 4分（中危）');
      expect(postRes.summary.fullLine).toContain('完整Rockall 7分（高危');
    });

    it('Golden Case 3：完整 Rockall 临界分层（2 低危 / 3~4 中危 / 5 高危 / 11 满分）', () => {
      // 2 分低危
      const r2 = calculateRockall({
        age: '65', // 1
        sbp: '120',
        hr: '80', // 0
        comorbidity: 'none', // 0
        diagnosis: 'other', // 1
        srh: 'none_dark', // 0
      });
      expect(r2.fullScore).toBe(2);
      expect(r2.fullRiskLevel).toBe('low');

      // 3 分中危
      const r3 = calculateRockall({
        age: '65', // 1
        sbp: '120',
        hr: '105', // 1
        comorbidity: 'none', // 0
        diagnosis: 'other', // 1
        srh: 'none_dark', // 0
      });
      expect(r3.fullScore).toBe(3);
      expect(r3.fullRiskLevel).toBe('moderate');

      // 5 分高危
      const r5 = calculateRockall({
        age: '65', // 1
        sbp: '120',
        hr: '105', // 1
        comorbidity: 'none', // 0
        diagnosis: 'other', // 1
        srh: 'high_risk', // 2
      });
      expect(r5.fullScore).toBe(5);
      expect(r5.fullRiskLevel).toBe('high');

      // 满分 11 分（临床 7 + 内镜 4）
      const rMax = calculateRockall({
        age: '85', // 2
        sbp: '82',
        hr: '125', // 2
        comorbidity: 'severe', // 3
        diagnosis: 'malignancy', // 2
        srh: 'high_risk', // 2
      });
      expect(rMax.clinicalScore).toBe(7);
      expect(rMax.fullScore).toBe(11);
      expect(rMax.fullRiskLevel).toBe('critical');
    });
  });
});
