import { lazy } from 'react';
import type { GuidelineRef, ScoreMeta } from '../../core/types';

export const MAYO_GUIDELINES: GuidelineRef[] = [
  {
    org: 'Schroeder KW et al. (NEJM) / 中华医学会消化病学分会 IBD 学组',
    title: '中国溃疡性结肠炎诊治指南（2023 年·西安） & Mayo Scoring System for Ulcerative Colitis',
    year: '2023',
    version: 'Modified Mayo / Partial Mayo',
    formulaNotes: [
      '完整改良 Mayo（0~12 分）：排便次数(0~3) + 便血(0~3) + 内镜表现 MES(0~3) + 医师总体评价 PGA(0~3)。',
      '完整 Mayo 临床缓解严格要求：总分 ≤ 2 分且所有 4 个单项分值均 ≤ 1 分（总分 = 2 分但存在单项 2 分者归类为轻度活动）。',
      '完整 Mayo 活动度分级：3~5 轻度活动、6~10 中度活动、11~12 重度活动。',
      'Partial Mayo（未行内镜时，0~9 分）：≤1 临床缓解、2~4 轻度活动、5~6 中度活动、7~9 重度活动。',
    ],
    caveats: [
      '切勿忽略“单项均 ≤ 1 分”的缓解前提：例如仅便血 2 分或内镜 MES 2 分（总分 2 分），仍属于活动期而非临床缓解。',
      '疑似急性重症溃疡性结肠炎（ASUC，血便 ≥ 6 次/日伴发热、心动过速、贫血或 ESR/CRP 显著升高）应优先采用改良 Truelove-Witts 标准评估住院及静脉激素指征，并警惕全结肠镜穿孔风险。',
      '活动期评估前需排除艰难梭菌（C. difficile）、巨细胞病毒（CMV）等机会性感染导致的症状加重。',
    ],
  },
];

export const mayoMeta: ScoreMeta = {
  id: 'mayo',
  name: '溃疡性结肠炎改良 Mayo 评分',
  shortName: '改良 Mayo',
  enName: 'Modified Mayo Score & Partial Mayo Score for Ulcerative Colitis',
  keywords: ['mayo', 'partial mayo', 'uc', 'ibd', 'mes', '溃疡性结肠炎', '溃结', '炎症性肠病', '内镜'],
  specialty: 'ibd',
  description: '溃疡性结肠炎疾病活动度评估，未行内镜时自动切换为 Partial Mayo（0~9 分）',
  requiredKeys: [],
  guidelines: MAYO_GUIDELINES,
  component: lazy(() => import('./View')),
};
