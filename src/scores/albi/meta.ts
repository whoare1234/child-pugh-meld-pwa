import { lazy } from 'react';
import type { GuidelineRef, ScoreMeta } from '../../core/types';

export const ALBI_GUIDELINES: GuidelineRef[] = [
  {
    org: 'Johnson PJ et al. (J Clin Oncol)',
    title: 'Assessment of Liver Function in Patients With Hepatocellular Carcinoma: A New Evidence-Based Approach—The ALBI Grade',
    year: '2015',
    formulaNotes: [
      '公式（SI 单位）：ALBI = 0.66 × log₁₀(TBil μmol/L) - 0.085 × Alb (g/L)，展示保留 2 位小数。',
      'mALBI 分级界值：≤ -2.60 为 Grade 1（肝储备良好）；-2.60 ~ -2.27 为 Grade 2a（轻中度受损）；-2.27 ~ -1.39 为 Grade 2b（中重度受损）；> -1.39 为 Grade 3（严重受损）。',
    ],
    caveats: [
      '纯客观生化指标：ALBI 仅依赖 TBil 与 Alb，消除了 Child-Pugh 中腹水与肝性脑病的主观评估误差，常用于肝细胞癌（HCC）手术、TACE 及系统治疗前的肝储备细化分层。',
      '非肝实质因素干扰：溶血性黄疸、Gilbert 综合征、胆道梗阻引起的胆红素升高，或近期输注人血白蛋白、肾病综合征、严重营养不良均可干扰 ALBI 评分准确性。',
      '自动单位转换：系统自动将 mg/dL 换算为 μmol/L（×17.1）、g/dL 换算为 g/L（×10）后代入公式，要求两项数值均严格 > 0。',
    ],
  },
  {
    org: 'Hiraoka A et al. (Liver Cancer)',
    title: 'Validation and Potential of Albumin-Bilirubin Grade and Prognostication (Modified ALBI 2a/2b)',
    year: '2017/2019',
    version: 'mALBI',
    caveats: [
      'mALBI 将原 ALBI Grade 2 以 -2.27 为界细分为 2a（接近 ICG-R15 <30%）与 2b，可更精准区分肝癌局部及系统治疗耐受人群。',
    ],
  },
];

export const albiMeta: ScoreMeta = {
  id: 'albi',
  name: 'ALBI / mALBI 肝储备评分',
  shortName: 'ALBI',
  enName: 'Albumin-Bilirubin Grade (ALBI & mALBI 2a/2b)',
  keywords: ['albi', 'malbi', '2a', '2b', 'ganai', 'hcc', '白蛋白', '胆红素', '肝储备', '肝癌'],
  specialty: 'liver',
  description: '仅基于 TBil 与 Alb 的纯客观肝储备功能评估，含 mALBI 2a/2b 精细分层（尤其适用于 HCC）。',
  requiredKeys: ['tbil', 'alb'],
  guidelines: ALBI_GUIDELINES,
  component: lazy(() => import('./View')),
};

export default albiMeta;
