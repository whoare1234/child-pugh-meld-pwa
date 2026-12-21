import type { RiskLevel, SummaryFragment } from '../../core/types';

export type ForrestGrade = 'Ia' | 'Ib' | 'IIa' | 'IIb' | 'IIc' | 'III';
export type ForrestGradeInput = '' | ForrestGrade | null | undefined;

export interface ForrestGradeSpec {
  grade: ForrestGrade;
  category: '活动性出血' | '近期出血征象' | '无出血征象';
  title: string;
  endoscopicFeature: string;
  rebleedingRate: string;
  riskLevel: RiskLevel;
  riskLabel: string;
  shortRiskLabel: string;
  endoscopyNeeded: string;
  ppiStrategy: string;
  managementSuggestion: string;
}

export const FORREST_GRADE_SPECS: Record<ForrestGrade, ForrestGradeSpec> = {
  Ia: {
    grade: 'Ia',
    category: '活动性出血',
    title: 'Forrest Ia 级 · 喷射状出血',
    endoscopicFeature: '动脉喷射状活动性出血',
    rebleedingRate: '55%~90%',
    riskLevel: 'critical',
    riskLabel: '高危（活动性出血）',
    shortRiskLabel: '高危',
    endoscopyNeeded: '必须立即内镜下止血',
    ppiStrategy: '静脉大剂量 PPI（如首剂负荷后持续泵入或间断大剂量静脉抑酸 72h）',
    managementSuggestion: '须立即行内镜下止血治疗并予静脉大剂量 PPI 抑酸，严密监护',
  },
  Ib: {
    grade: 'Ib',
    category: '活动性出血',
    title: 'Forrest Ib 级 · 活动性渗血',
    endoscopicFeature: '病灶表面活动性渗血',
    rebleedingRate: '10%~27%（与 Ia 同属活动性出血高危病灶）',
    riskLevel: 'critical',
    riskLabel: '高危（活动性出血）',
    shortRiskLabel: '高危',
    endoscopyNeeded: '必须内镜下止血',
    ppiStrategy: '静脉大剂量 PPI 抑酸治疗',
    managementSuggestion: '须行内镜下止血治疗并予静脉大剂量 PPI 抑酸',
  },
  IIa: {
    grade: 'IIa',
    category: '近期出血征象',
    title: 'Forrest IIa 级 · 裸露血管',
    endoscopicFeature: '溃疡基底可见无出血裸露血管',
    rebleedingRate: '约 43%',
    riskLevel: 'high',
    riskLabel: '高危（近期出血征象）',
    shortRiskLabel: '高危',
    endoscopyNeeded: '必须内镜下止血',
    ppiStrategy: '静脉大剂量 PPI 抑酸治疗',
    managementSuggestion: '属高危再出血病灶，须行内镜下止血治疗并予静脉大剂量 PPI 抑酸',
  },
  IIb: {
    grade: 'IIb',
    category: '近期出血征象',
    title: 'Forrest IIb 级 · 附着血凝块',
    endoscopicFeature: '溃疡表面附着血凝块',
    rebleedingRate: '约 22%',
    riskLevel: 'moderate',
    riskLabel: '中高危（附着血凝块）',
    shortRiskLabel: '中高危',
    endoscopyNeeded: '评估谨慎冲洗/移除血凝块后视基底病变决定是否内镜止血',
    ppiStrategy: '静脉 PPI 抑酸治疗',
    managementSuggestion:
      '属中高危病灶，可结合内镜中心条件审慎冲洗评估基底病变并予静脉抑酸治疗',
  },
  IIc: {
    grade: 'IIc',
    category: '近期出血征象',
    title: 'Forrest IIc 级 · 黑色基底',
    endoscopicFeature: '溃疡底部平坦黑色/褐色色素基底',
    rebleedingRate: '7%~10%',
    riskLevel: 'low',
    riskLabel: '低危',
    shortRiskLabel: '低危',
    endoscopyNeeded: '通常无需内镜止血',
    ppiStrategy: '常规口服 PPI 抑酸治疗',
    managementSuggestion: '属低危再出血病灶，通常无需内镜止血，予常规口服 PPI 抑酸治疗',
  },
  III: {
    grade: 'III',
    category: '无出血征象',
    title: 'Forrest III 级 · 洁净基底',
    endoscopicFeature: '溃疡基底洁净、无出血征象',
    rebleedingRate: '3%~5%',
    riskLevel: 'low',
    riskLabel: '低危',
    shortRiskLabel: '低危',
    endoscopyNeeded: '无需内镜止血',
    ppiStrategy: '常规口服 PPI 抑酸治疗',
    managementSuggestion:
      '属低危再出血病灶，无需内镜止血，予常规口服 PPI 抑酸并结合临床评估早期进食',
  },
};

export const FORREST_GRADE_LIST: ForrestGradeSpec[] = [
  FORREST_GRADE_SPECS.Ia,
  FORREST_GRADE_SPECS.Ib,
  FORREST_GRADE_SPECS.IIa,
  FORREST_GRADE_SPECS.IIb,
  FORREST_GRADE_SPECS.IIc,
  FORREST_GRADE_SPECS.III,
];

export interface ForrestResult {
  grade: ForrestGrade | null;
  complete: boolean;
  spec: ForrestGradeSpec | null;
  riskLevel: RiskLevel;
  riskLabel: string;
  rebleedingRate: string;
  clinicalAdvice: string;
  summary: SummaryFragment;
}

function isValidForrestGrade(input: ForrestGradeInput): input is ForrestGrade {
  if (!input) return false;
  return Object.prototype.hasOwnProperty.call(FORREST_GRADE_SPECS, input);
}

/**
 * 评估消化性溃疡内镜下 Forrest 出血分级
 */
export function evaluateForrest(gradeInput: ForrestGradeInput): ForrestResult {
  if (!isValidForrestGrade(gradeInput)) {
    return {
      grade: null,
      complete: false,
      spec: null,
      riskLevel: 'neutral',
      riskLabel: '待选择内镜分级',
      rebleedingRate: '—',
      clinicalAdvice: '请根据消化内镜直视下溃疡出血表现选择 Forrest 分级（Ia~III）',
      summary: {
        scoreId: 'forrest',
        shortLabel: 'Forrest',
        shortLine: 'Forrest 未选择',
        fullLine: '内镜下消化性溃疡出血Forrest分级：尚未选择。',
        complete: false,
        riskLevel: 'neutral',
      },
    };
  }

  const spec = FORREST_GRADE_SPECS[gradeInput];
  const shortLine = `Forrest ${spec.grade}级（${spec.shortRiskLabel}，再出血率${spec.rebleedingRate}）`;
  const fullLine = `内镜下消化性溃疡出血Forrest ${spec.grade}级（${spec.endoscopicFeature}，参考再出血率${spec.rebleedingRate}，${spec.managementSuggestion}）。`;

  return {
    grade: spec.grade,
    complete: true,
    spec,
    riskLevel: spec.riskLevel,
    riskLabel: spec.riskLabel,
    rebleedingRate: spec.rebleedingRate,
    clinicalAdvice: spec.managementSuggestion,
    summary: {
      scoreId: 'forrest',
      shortLabel: 'Forrest',
      shortLine,
      fullLine,
      complete: true,
      riskLevel: spec.riskLevel,
    },
  };
}
