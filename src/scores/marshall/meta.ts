import { lazy } from 'react';
import type { GuidelineRef, ScoreMeta } from '../../core/types';

export const MARSHALL_GUIDELINES: GuidelineRef[] = [
  {
    org: '2012 修订版亚特兰大分类国际工作组 (Banks PA et al., Gut)',
    title: 'Classification of acute pancreatitis—2012: revision of the Atlanta classification and definitions by international consensus',
    year: '2013',
    version: 'Revised Atlanta 2012',
    formulaNotes: [
      '呼吸系统（PaO₂/FiO₂）：>400→0分、301~400→1分、201~300→2分、101~200→3分、≤100→4分。',
      '肾脏系统（Cr）：μmol/L 按 <134/134~169/170~310/311~439/>439 对应 0~4 分；mg/dL 按 <1.4/1.4~1.8/1.9~3.6/3.6~4.9/>4.9 对应 0~4 分。',
      '心血管系统：SBP≥90→0分；SBP<90 补液有反应→1分；补液无反应→2分；合并 pH<7.3→3分；合并 pH<7.2→4分。',
      '任一系统 ≥ 2 分即判定为器官衰竭；持续 <48h 为中重症急性胰腺炎（MSAP），持续 ≥48h 为重症急性胰腺炎（SAP）。',
    ],
    caveats: [
      '【高危陷阱】基础慢性肾脏病（CKD）患者不可直接套用绝对肌酐界值！应依据其较基线肾功能恶化幅度综合判定是否合并急性肾损伤/肾衰竭。',
      'FiO₂ 支持小数（0.21~1.0）或百分比（21~100%）自动识别，请避免将吸氧流量（L/min）直接当作 FiO₂ 填入。',
      '心血管评估中的血压与酸中毒判定不应在未充分液体复苏或使用血管活性药掩盖下孤立判读；未行血气分析时呼吸系统默认计 0 分，但存在发绀、呼吸窘迫或 SpO₂ 下降者必须完善动脉血气。',
    ],
  },
];

export const marshallMeta: ScoreMeta = {
  id: 'marshall',
  name: '改良 Marshall 器官功能评分',
  shortName: '改良 Marshall',
  enName: 'Modified Marshall Scoring System for Organ Dysfunction',
  keywords: ['marshall', 'glmarshall', '亚特兰大', '器官衰竭', 'sap', 'msap', '急性胰腺炎', '氧合指数'],
  specialty: 'pancreas',
  description: '2012 修订版亚特兰大标准：判定急性胰腺炎器官衰竭（任一系统 ≥2 分）及 MSAP/SAP 分型',
  requiredKeys: ['cr', 'pao2', 'fio2'],
  guidelines: MARSHALL_GUIDELINES,
  component: lazy(() => import('./View')),
};
