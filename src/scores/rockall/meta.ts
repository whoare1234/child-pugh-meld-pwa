import { lazy } from 'react';
import type { GuidelineRef, ScoreMeta } from '../../core/types';

export const ROCKALL_GUIDELINES: GuidelineRef[] = [
  {
    org: 'Rockall TA 等（Gut 1996）/ 中国 ANVUGIB 指南 / ESGE / NICE',
    title: '急性上消化道出血临床 Rockall 与完整 Rockall 再出血及病死率风险评分',
    year: '2021',
    version: '临床段(0~7) + 完整版(0~11)',
    formulaNotes: [
      '临床段（0~7 分）：年龄（<60→0，60~79→1，≥80→2）+ 休克（无休克→0，SBP≥100 且 HR≥100→1，SBP<100→2）+ 伴发疾病（无→0，心衰/缺血性心脏病等→2，肾衰/肝衰/广泛转移癌→3）。',
      '内镜段（0~4 分，可选）：内镜诊断（Mallory-Weiss/无病灶且无 SRH→0，消化性溃疡等其他诊断→1，上消化道恶性肿瘤→2）+ 近期出血征象 SRH（无或仅黑色基底→0，上消化道积血/附着血凝块/可见血管/活动性喷血→2）。',
      '风险分层（完整 Rockall 0~11 分）：0~2 分低危、3~4 分中危、≥5 分高危（再出血与死亡风险显著升高）。',
    ],
    caveats: [
      '伴发疾病为互斥单选：存在肾衰/肝衰/广泛转移癌直接计 3 分，不可与心衰/缺血性心脏病（2 分）叠加重复计分。',
      '临床 Rockall（内镜前）用于早期风险预警，但筛选可安全门诊出院的极低危患者首选 GBS（≤1 分），而非单独依赖临床 Rockall。',
      '须同时勾选“内镜诊断”与“出血征象(SRH)”后方可输出内镜后完整 Rockall 评分。',
      '本工具仅供执业医师临床参考，不替代独立临床诊疗决策。',
    ],
  },
];

export const ROCKALL_META: ScoreMeta = {
  id: 'rockall',
  name: 'Rockall 评分（临床 / 完整）',
  shortName: 'Rockall',
  enName: 'Rockall Risk Score (Pre- & Post-Endoscopy)',
  keywords: [
    'rockall',
    'rk',
    '上消化道出血',
    '再出血',
    '内镜',
    '出血',
    '病死率',
    'ugib',
  ],
  specialty: 'bleeding',
  description: '上消化道出血内镜前/后双阶段再出血与病死率预测工具',
  requiredKeys: ['age', 'sbp', 'hr'],
  guidelines: ROCKALL_GUIDELINES,
  component: lazy(() => import('./View')),
};
