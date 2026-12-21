import { describe, expect, it } from 'vitest';
import { INITIAL_PATIENT_STATE } from '../../core/patientStore';
import {
  WEST_HAVEN_GUIDE,
  evaluateChildPugh,
  evaluateChildPughFromPatient,
  mapChildPughRiskLevel,
  scoreTbil,
  syncTbilInputFromScore,
  syncTbilScoreFromInput,
} from './logic';
import { CHILD_PUGH_GUIDELINES } from './meta';

describe('Child-Pugh 模块逻辑与摘要', () => {
  it('导出完整的 West-Haven 0~4 期临床表现速查常量', () => {
    expect(WEST_HAVEN_GUIDE).toHaveLength(5);
    expect(WEST_HAVEN_GUIDE.map((s) => s.stage)).toEqual([
      '0期',
      '1期',
      '2期',
      '3期',
      '4期',
    ]);
    expect(WEST_HAVEN_GUIDE.map((s) => s.points)).toEqual([1, 2, 2, 3, 3]);
  });

  it('正确映射 A/B/C 分级至统一 RiskLevel（low / moderate / high）', () => {
    expect(mapChildPughRiskLevel('A')).toBe('low');
    expect(mapChildPughRiskLevel('B')).toBe('moderate');
    expect(mapChildPughRiskLevel('C')).toBe('high');

    const gradeA = evaluateChildPugh({
      encephalopathy: 1,
      ascites: 1,
      tbilPoints: 1,
      albPoints: 1,
      coagulationPoints: 2,
    });
    expect(gradeA.totalScore).toBe(6);
    expect(gradeA.grade).toBe('A');
    expect(gradeA.riskLevel).toBe('low');

    const gradeB = evaluateChildPugh({
      encephalopathy: 1,
      ascites: 2,
      tbilPoints: 2,
      albPoints: 2,
      coagulationPoints: 1,
    });
    expect(gradeB.totalScore).toBe(8);
    expect(gradeB.grade).toBe('B');
    expect(gradeB.riskLevel).toBe('moderate');

    const gradeC = evaluateChildPugh({
      encephalopathy: 2,
      ascites: 2,
      tbilPoints: 2,
      albPoints: 2,
      coagulationPoints: 2,
    });
    expect(gradeC.totalScore).toBe(10);
    expect(gradeC.grade).toBe('C');
    expect(gradeC.riskLevel).toBe('high');
  });

  it('正确区分常规模式与 PBC/PSC 胆汁淤积模式的 TBil 界值（双单位）', () => {
    // 常规模式：60 umol/L -> 3 分；PBC/PSC 模式：< 68 -> 1 分
    expect(scoreTbil(60, 'umol/L', false)).toBe(3);
    expect(scoreTbil(60, 'umol/L', true)).toBe(1);
    expect(scoreTbil(68, 'umol/L', true)).toBe(2);
    expect(scoreTbil(170, 'umol/L', true)).toBe(2);
    expect(scoreTbil(170.1, 'umol/L', true)).toBe(3);

    // mg/dL 单位
    expect(scoreTbil(3.5, 'mg/dL', false)).toBe(3);
    expect(scoreTbil(3.5, 'mg/dL', true)).toBe(1);
    expect(scoreTbil(4.0, 'mg/dL', true)).toBe(2);
    expect(scoreTbil(10.0, 'mg/dL', true)).toBe(2);
    expect(scoreTbil(10.1, 'mg/dL', true)).toBe(3);
  });

  it('支持共享化验池数值自动同步分值，并支持反向点击档位清除冲突数值', () => {
    const res = evaluateChildPughFromPatient({
      ...INITIAL_PATIENT_STATE,
      tbil: '42',
      tbilUnit: 'umol/L',
      alb: '31',
      albUnit: 'g/L',
      inr: '1.8',
      coagulationMode: 'inr',
      cpEncephalopathy: 1,
      cpAscites: 2,
      // 即使原有手动档位滞后，也会由有效化验值自动同步
      cpTbilPoints: 1,
      cpAlbPoints: 1,
      cpCoagPoints: 1,
    });

    expect(res.breakdown).toEqual({
      encephalopathy: 1,
      ascites: 2,
      tbil: 2,
      alb: 2,
      coagulation: 2,
    });
    expect(res.totalScore).toBe(9);
    expect(res.grade).toBe('B');
    expect(res.syncedFromLabs).toEqual({
      tbil: true,
      alb: true,
      coagulation: true,
    });

    // 双向同步测试
    const forward = syncTbilScoreFromInput('42', 1, 'umol/L', false);
    expect(forward.points).toBe(2);
    expect(forward.matchedByNumeric).toBe(true);

    const reverseConflict = syncTbilInputFromScore(3, '42', 'umol/L', false);
    expect(reverseConflict.points).toBe(3);
    expect(reverseConflict.numericValue).toBeNull();

    const reverseMatch = syncTbilInputFromScore(2, '42', 'umol/L', false);
    expect(reverseMatch.points).toBe(2);
    expect(reverseMatch.numericValue).toBe(42);
  });

  it('生成不含 1/2 年历史存活率的标准化 SummaryFragment', () => {
    const res = evaluateChildPugh({
      encephalopathy: 1,
      ascites: 2,
      tbilPoints: 2,
      albPoints: 2,
      coagulationPoints: 1,
      tbilValue: '42',
      tbilUnit: 'umol/L',
      albValue: '31',
      albUnit: 'g/L',
      coagulationMode: 'inr',
      coagulationValue: '1.4',
      cholestatic: false,
    });

    expect(res.summary.scoreId).toBe('child-pugh');
    expect(res.summary.complete).toBe(true);
    expect(res.summary.riskLevel).toBe('moderate');
    expect(res.summary.shortLine).toBe('Child-Pugh 8分（B级）');
    expect(res.summary.fullLine).toContain('Child-Pugh评分：8分（B级');
    expect(res.summary.fullLine).toContain('TBil 42.0μmol/L(2分)');
    expect(res.summary.fullLine).toContain('Alb 31.0g/L(2分)');
    expect(res.summary.fullLine).toContain('INR 1.40(1分)');
    expect(res.summary.fullLine).not.toContain('存活率');

    // PBC/PSC 模式与 PT 延长模式
    const pbcRes = evaluateChildPugh({
      encephalopathy: 1,
      ascites: 1,
      tbilPoints: 1,
      albPoints: 1,
      coagulationPoints: 2,
      tbilValue: '80',
      tbilUnit: 'umol/L',
      coagulationMode: 'pt_prolong',
      coagulationValue: '5',
      cholestatic: true,
    });
    expect(pbcRes.summary.shortLine).toContain('PBC/PSC标准');
    expect(pbcRes.summary.fullLine).toContain('PT延长 5.0s(2分)');
  });

  it('指南元数据包含华法林抗凝药警示与 PBC/PSC 说明', () => {
    const allCaveats = CHILD_PUGH_GUIDELINES.flatMap((g) => g.caveats).join('\n');
    expect(allCaveats).toContain('华法林');
    expect(allCaveats).toContain('PBC');
    expect(allCaveats).toContain('PSC');
  });
});
