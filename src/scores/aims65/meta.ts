import { lazy } from 'react';
import type { GuidelineRef, ScoreMeta } from '../../core/types';

export const AIMS65_GUIDELINES: GuidelineRef[] = [
  {
    org: 'Saltzman JR 等（Gastrointest Endosc 2011）/ ACG 2021 / ESGE 2021',
    title: '急性上消化道出血 AIMS65 院内病死率风险评分',
    year: '2021',
    version: 'Saltzman 2011 / ACG 2021',
    formulaNotes: [
      'A（Albumin）：血清白蛋白 < 30 g/L（等价 < 3.0 g/dL）计 1 分。',
      'I（INR）：国际标准化比值 > 1.5 计 1 分。',
      'M（Mental status）：意识改变（GCS < 14、定向力障碍、嗜睡、昏睡或昏迷）计 1 分。',
      'S（Systolic BP）：收缩压 ≤ 90 mmHg 计 1 分。',
      '65（Age）：年龄 ≥ 65 岁计 1 分；总分 0~5 分，0~1 分低危，≥2 分高危（院内病死率陡增）。',
    ],
    caveats: [
      '严禁用于筛选低危门诊出院患者！AIMS65 旨在预测院内病死率与 ICU 需求，门诊安全分流请使用 Glasgow-Blatchford 评分（GBS ≤ 1）。',
      '使用华法林等口服抗凝药可人为拉高 INR，导致 AIMS65 分值高估，须结合用药史审慎判读。',
      '白蛋白单位需区分 g/L（<30）与 g/dL（<3.0），防止相差 10 倍误录。',
      '本工具仅供执业医师临床参考，不替代独立临床诊疗决策。',
    ],
  },
];

export const AIMS65_META: ScoreMeta = {
  id: 'aims65',
  name: 'AIMS65 评分',
  shortName: 'AIMS65',
  enName: 'AIMS65 Mortality Risk Score',
  keywords: [
    'aims65',
    'aims',
    '上消化道出血',
    '出血',
    '病死率',
    '死亡风险',
    'ugib',
  ],
  specialty: 'bleeding',
  description: '极简 5 项上消化道出血院内病死率预警评分（复用 Alb/INR/SBP/年龄）',
  requiredKeys: ['alb', 'inr', 'sbp', 'age'],
  guidelines: AIMS65_GUIDELINES,
  component: lazy(() => import('./View')),
};
