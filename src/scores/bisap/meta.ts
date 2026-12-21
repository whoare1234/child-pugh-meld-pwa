import { lazy } from 'react';
import type { GuidelineRef, ScoreMeta } from '../../core/types';

export const BISAP_GUIDELINES: GuidelineRef[] = [
  {
    org: 'Wu BU et al. (Gut)',
    title: 'The early prediction of mortality in acute pancreatitis: a large population-based study',
    year: '2008',
    version: 'BISAP (入院 24h 床旁评分)',
    formulaNotes: [
      '共 5 项，每项 1 分，总分 0~5 分：B(BUN > 25 mg/dL 或 Urea > 8.9 mmol/L)、I(意识障碍)、S(SIRS ≥ 2 项)、A(年龄 > 60 岁)、P(胸腔积液)。',
      '0~2 分属低危（参考住院病死率 < 2%）；≥ 3 分属高危（重症急性胰腺炎及住院病死率显著升高）。',
    ],
    caveats: [
      '仅适用于急性胰腺炎入院 24 小时内的早期床旁初筛，不能替代持续 48 小时器官衰竭监测（需联合改良 Marshall 评分）。',
      '国内生化单多采用血尿素 Urea (mmol/L)，欧美公式采用尿素氮 BUN (mg/dL)，两者换算关系为 1 mmol/L = 2.801 mg/dL，本工具已按当前单位精确判分避免边界漂移。',
      '基础慢性肾功能不全或合并消化道出血、严重脱水患者可能出现 BUN 假性/非胰腺炎相关升高，判读时需结合基线值。',
    ],
  },
  {
    org: '中华医学会消化病学分会胰腺疾病学组 / ACG',
    title: '中国急性胰腺炎诊治指南 & ACG 急性胰腺炎临床指南',
    year: '2021 / 2024',
    caveats: [
      'BISAP ≥ 3 分虽高度提示重症风险，但低分（0~2 分）并不能完全排除迟发性胰腺坏死或继发感染，发病 48~72 小时仍需动态复评。',
    ],
  },
];

export const bisapMeta: ScoreMeta = {
  id: 'bisap',
  name: 'BISAP 急性胰腺炎评分',
  shortName: 'BISAP',
  enName: 'Bedside Index for Severity in Acute Pancreatitis',
  keywords: ['bisap', 'yxy', 'jxyxy', '急性胰腺炎', '胰腺炎', '床旁严重度', 'sirs', 'bun'],
  specialty: 'pancreas',
  description: '急性胰腺炎入院 24h 床旁严重度与住院病死率快速初筛（0~5 分）',
  requiredKeys: ['urea', 'age'],
  guidelines: BISAP_GUIDELINES,
  component: lazy(() => import('./View')),
};
