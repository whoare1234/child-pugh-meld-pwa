import { describe, expect, it } from 'vitest';
import {
  calculateMarshall,
  evaluateMarshallCv,
  evaluateMarshallRenal,
  evaluateMarshallRespiratory,
  isSbpHypotensive,
  scoreMarshallRatio,
} from './logic';

describe('改良 Marshall 器官功能评分纯函数测试', () => {
  it('呼吸系统氧合指数临界值精确判分（0~4）', () => {
    expect(scoreMarshallRatio(401)).toBe(0);
    expect(scoreMarshallRatio(400)).toBe(1);
    expect(scoreMarshallRatio(301)).toBe(1);
    expect(scoreMarshallRatio(300)).toBe(2);
    expect(scoreMarshallRatio(201)).toBe(2);
    expect(scoreMarshallRatio(200)).toBe(3);
    expect(scoreMarshallRatio(101)).toBe(3);
    expect(scoreMarshallRatio(100)).toBe(4);
    expect(scoreMarshallRatio(60)).toBe(4);
  });

  it('呼吸系统支持 FiO2 小数/百分比自动归一化与直接 ratio，并拦截非法 FiO2', () => {
    // 小数 0.4 -> 80/0.4 = 200 -> 3 分
    const dec = evaluateMarshallRespiratory(80, 0.4);
    expect(dec.evaluated).toBe(true);
    expect(dec.ratio).toBe(200);
    expect(dec.points).toBe(3);
    expect(dec.fio2WasPercent).toBe(false);

    // 百分比 40 -> 自动按 0.40 折算，避免差 100 倍陷阱
    const pct = evaluateMarshallRespiratory('80', '40');
    expect(pct.evaluated).toBe(true);
    expect(pct.ratio).toBe(200);
    expect(pct.points).toBe(3);
    expect(pct.fio2WasPercent).toBe(true);

    // 直接传入 ratio
    const direct = evaluateMarshallRespiratory(undefined, undefined, 280);
    expect(direct.evaluated).toBe(true);
    expect(direct.points).toBe(2);
    expect(direct.ratio).toBe(280);

    // 未填呼吸数据：默认计 0 分并标明未评估呼吸氧合
    const empty = evaluateMarshallRespiratory('', '');
    expect(empty.evaluated).toBe(false);
    expect(empty.points).toBe(0);
    expect(empty.note).toContain('未评估呼吸氧合');

    // 非法 FiO2 (如 5 或 150)
    const invalid = evaluateMarshallRespiratory(90, 5);
    expect(invalid.fio2Invalid).toBe(true);
    expect(invalid.evaluated).toBe(false);
  });

  it('肾脏系统 Cr 双单位直判临界值（防换算漂移）', () => {
    // umol/L: <134→0, 134~169→1, 170~310→2, 311~439→3, >439→4
    expect(evaluateMarshallRenal(133, 'umol/L').points).toBe(0);
    expect(evaluateMarshallRenal(134, 'umol/L').points).toBe(1);
    expect(evaluateMarshallRenal(169, 'umol/L').points).toBe(1);
    expect(evaluateMarshallRenal(170, 'umol/L').points).toBe(2);
    expect(evaluateMarshallRenal(310, 'umol/L').points).toBe(2);
    expect(evaluateMarshallRenal(311, 'umol/L').points).toBe(3);
    expect(evaluateMarshallRenal(439, 'umol/L').points).toBe(3);
    expect(evaluateMarshallRenal(440, 'umol/L').points).toBe(4);

    // mg/dL: <1.4→0, 1.4~1.8→1, 1.9~3.6→2, 3.6~4.9→3, >4.9→4
    expect(evaluateMarshallRenal(1.3, 'mg/dL').points).toBe(0);
    expect(evaluateMarshallRenal(1.4, 'mg/dL').points).toBe(1);
    expect(evaluateMarshallRenal(1.8, 'mg/dL').points).toBe(1);
    expect(evaluateMarshallRenal(1.9, 'mg/dL').points).toBe(2);
    expect(evaluateMarshallRenal(3.6, 'mg/dL').points).toBe(2);
    expect(evaluateMarshallRenal(3.7, 'mg/dL').points).toBe(3);
    expect(evaluateMarshallRenal(4.9, 'mg/dL').points).toBe(3);
    expect(evaluateMarshallRenal(5.0, 'mg/dL').points).toBe(4);
  });

  it('心血管系统 5 档精确判分与 SBP 低血压提示辅助', () => {
    expect(evaluateMarshallCv('sbp_ge_90').points).toBe(0);
    expect(evaluateMarshallCv('fluid_resp').points).toBe(1);
    expect(evaluateMarshallCv('fluid_non_resp').points).toBe(2);
    expect(evaluateMarshallCv('ph_lt_7_3').points).toBe(3);
    expect(evaluateMarshallCv('ph_lt_7_2').points).toBe(4);

    expect(isSbpHypotensive(89)).toBe(true);
    expect(isSbpHypotensive(90)).toBe(false);
    expect(isSbpHypotensive('')).toBe(false);
  });

  it('Golden Cases：无衰竭 / 单器官衰竭 / 多器官衰竭及 MSAP/SAP 提示', () => {
    // 1. 仅填 Cr=90 umol/L，未做血气，SBP>=90 -> 0 分，无器官衰竭
    const normal = calculateMarshall({
      cr: '90',
      crUnit: 'umol/L',
      cvState: 'sbp_ge_90',
    });
    expect(normal.complete).toBe(true);
    expect(normal.totalScore).toBe(0);
    expect(normal.hasOrganFailure).toBe(false);
    expect(normal.failedSystems).toEqual([]);
    expect(normal.riskLevel).toBe('low');
    expect(normal.respiratory.evaluated).toBe(false);
    expect(normal.summary.fullLine).toContain('未评估呼吸氧合');
    expect(normal.summary.fullLine).toContain('无器官衰竭');

    // 2. 单系统 1 分（轻度受累，未达衰竭）
    const mild = calculateMarshall({
      pao2: '75',
      fio2: '0.21', // ratio = 357 -> 1
      cr: '150', // 1
      crUnit: 'umol/L',
      cvState: 'fluid_resp', // 1
    });
    expect(mild.totalScore).toBe(3);
    expect(mild.hasOrganFailure).toBe(false);
    expect(mild.riskLevel).toBe('moderate');

    // 3. 单器官衰竭（肾脏 2 分）
    const singleFail = calculateMarshall({
      cr: '210',
      crUnit: 'umol/L',
      cvState: 'sbp_ge_90',
    });
    expect(singleFail.totalScore).toBe(2);
    expect(singleFail.hasOrganFailure).toBe(true);
    expect(singleFail.multiOrganFailure).toBe(false);
    expect(singleFail.failedSystems).toEqual(['肾脏系统']);
    expect(singleFail.riskLevel).toBe('high');
    expect(singleFail.atlantaTimingNote).toContain('MSAP');
    expect(singleFail.atlantaTimingNote).toContain('SAP');
    expect(singleFail.summary.fullLine).toContain('持续 <48h 为中重症急性胰腺炎（MSAP）');
    expect(singleFail.summary.fullLine).toContain('持续 ≥48h 为重症急性胰腺炎（SAP）');

    // 4. 多器官衰竭（呼吸 3 分 + 肾脏 3 分 + 心血管 2 分）
    const multiFail = calculateMarshall({
      pao2: '60',
      fio2: '40', // 40% -> 0.4 -> ratio=150 -> 3
      cr: '3.8', // 3
      crUnit: 'mg/dL',
      cvState: 'fluid_non_resp', // 2
    });
    expect(multiFail.totalScore).toBe(8);
    expect(multiFail.hasOrganFailure).toBe(true);
    expect(multiFail.multiOrganFailure).toBe(true);
    expect(multiFail.failedSystems).toEqual(['呼吸系统', '肾脏系统', '心血管系统']);
    expect(multiFail.riskLevel).toBe('critical');
  });

  it('脏输入与缺失血肌酐安全处理', () => {
    const empty = calculateMarshall({
      cr: '',
      crUnit: 'umol/L',
      cvState: 'sbp_ge_90',
    });
    expect(empty.complete).toBe(false);
    expect(empty.riskLevel).toBe('neutral');
    expect(empty.summary.complete).toBe(false);

    // 非法 Cr（负数/字符串）
    const dirtyCr = calculateMarshall({
      cr: '-20',
      crUnit: 'umol/L',
      cvState: 'sbp_ge_90',
    });
    expect(dirtyCr.renal.evaluated).toBe(false);
    expect(dirtyCr.complete).toBe(false);

    // 非法 FiO2 会将 complete 置为 false 并提醒
    const dirtyFio2 = calculateMarshall({
      pao2: '80',
      fio2: '15',
      cr: '100',
      crUnit: 'umol/L',
      cvState: 'sbp_ge_90',
    });
    expect(dirtyFio2.respiratory.fio2Invalid).toBe(true);
    expect(dirtyFio2.complete).toBe(false);
    expect(dirtyFio2.riskLevel).toBe('neutral');
  });
});
