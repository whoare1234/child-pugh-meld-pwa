import { lazy } from 'react';
import type { GuidelineRef, ScoreMeta } from '../../core/types';

export const GBS_GUIDELINES: GuidelineRef[] = [
  {
    org: 'Blatchford O 等（Lancet）/ ESGE 2021 / ACG 2021 / 中国 ANVUGIB 指南',
    title: '上消化道出血 Glasgow-Blatchford 评分（GBS）内镜前风险分层',
    year: '2021',
    version: 'ESGE 2021 / ACG 2021',
    formulaNotes: [
      '尿素（统一换算为 Urea mmol/L，1 mmol/L = 2.801 mg/dL BUN）：<6.5 计 0 分；6.5~<8.0 计 2 分；8.0~<10.0 计 3 分；10.0~<25.0 计 4 分；≥25.0 计 6 分。',
      '血红蛋白（转为 g/L 按性别判分）：男 ≥130→0、120~<130→1、100~<120→3、<100→6；女 ≥120→0、100~<120→1、<100→6。',
      '收缩压（mmHg）：≥110→0、100~109→1、90~99→2、<90→3；心率 ≥100 次/分 +1 分。',
      '临床表现与病史：黑便 +1 分、晕厥 +2 分、肝脏疾病 +2 分、心力衰竭 +2 分，总分 0~23 分。',
      '分层标准：0~1 分极低危（ESGE 2021 可考虑门诊随访）；2~5 分中危；≥6 分高危（输血/内镜止血等临床干预风险显著升高）。',
    ],
    caveats: [
      '尿素与 BUN 单位陷阱：国内生化报告多为 Urea（mmol/L），欧美文献多为 BUN（mg/dL），两者换算系数为 2.801，请务必核对化验单单位。',
      '肝硬化及疑似静脉曲张出血患者：即使 GBS 分值不高也不应贸然门诊出院，须留院评估并按门脉高压出血流程管理。',
      '既有慢性肾脏病（CKD）患者基础尿素偏高，可能人为抬高 GBS 分值，请结合基线肾功能综合判读。',
      '本工具仅供执业医师临床参考，不替代独立临床诊疗决策。',
    ],
  },
];

export const GBS_META: ScoreMeta = {
  id: 'gbs',
  name: 'Glasgow-Blatchford 评分 (GBS)',
  shortName: 'GBS',
  enName: 'Glasgow-Blatchford Bleeding Score',
  keywords: [
    'gbs',
    'blatchford',
    'glasgow',
    '上消化道出血',
    '出血',
    '内镜前',
    '分诊',
    'ugib',
    'sxhdcx',
  ],
  specialty: 'bleeding',
  description: '上消化道出血内镜前急诊分诊核心工具（0~1 分极低危可评估门诊）',
  requiredKeys: ['urea', 'hb', 'sex', 'sbp', 'hr'],
  guidelines: GBS_GUIDELINES,
  component: lazy(() => import('./View')),
};
