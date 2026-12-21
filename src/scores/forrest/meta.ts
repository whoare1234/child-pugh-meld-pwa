import { lazy } from 'react';
import type { GuidelineRef, ScoreMeta } from '../../core/types';

export const FORREST_GUIDELINES: GuidelineRef[] = [
  {
    org: 'Forrest JA 等（Lancet 1974）/ ESGE 2021 / ACG 2021 / 中国 ANVUGIB 指南',
    title: '消化性溃疡内镜下出血 Forrest 分级与止血/抑酸策略',
    year: '2021',
    version: 'ESGE 2021 / ACG 2021',
    formulaNotes: [
      '高危病灶（Ia 喷射状出血 55%~90%、Ib 活动性渗血、IIa 裸露血管 ~43%）：须行内镜下止血治疗 + 静脉大剂量 PPI 抑酸。',
      '中高危病灶（IIb 附着血凝块 ~22%）：可审慎冲洗/清除血凝块明确基底病变后决定是否内镜止血，并予静脉 PPI 抑酸。',
      '低危病灶（IIc 黑色基底 7%~10%、III 洁净基底 3%~5%）：通常无需内镜止血，予常规口服 PPI 抑酸治疗。',
    ],
    caveats: [
      '仅适用于非静脉曲张性消化性溃疡出血！严禁套用于食管胃底静脉曲张破裂出血或上消化道恶性肿瘤出血。',
      'IIb 级附着血凝块移除操作可能诱发活动性出血，须在内镜止血器械准备完备前提下由有经验的内镜医师实施。',
      '再出血率数据为未予内镜治疗时的经典自然史参考区间，临床决策须结合溃疡大小、部位及全身血流动力学状态综合评估。',
      '本工具仅供执业医师临床参考，不替代独立临床诊疗决策。',
    ],
  },
];

export const FORREST_META: ScoreMeta = {
  id: 'forrest',
  name: 'Forrest 内镜出血分级',
  shortName: 'Forrest',
  enName: 'Forrest Classification for Peptic Ulcer Bleeding',
  keywords: [
    'forrest',
    '溃疡',
    '消化性溃疡',
    '内镜',
    '出血',
    'ia',
    'ib',
    'iia',
    'iib',
    'iic',
    'iii',
    'ppi',
    'ugib',
  ],
  specialty: 'bleeding',
  description: '消化性溃疡内镜下再出血风险分级及内镜止血/PPI 决策参考',
  requiredKeys: [],
  guidelines: FORREST_GUIDELINES,
  component: lazy(() => import('./View')),
};
