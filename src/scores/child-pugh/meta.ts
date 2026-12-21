import { lazy } from 'react';
import type { GuidelineRef, ScoreMeta } from '../../core/types';

export const CHILD_PUGH_GUIDELINES: GuidelineRef[] = [
  {
    org: '中华医学会肝病学分会',
    title: '肝硬化诊治指南（更新版）',
    year: '2019/2023',
    formulaNotes: [
      '由肝性脑病、腹水、总胆红素（TBil）、血清白蛋白（Alb）及凝血功能（INR 或 PT 延长）5 项指标组成，每项 1~3 分，总分 5~15 分。',
      '分级标准：A 级 5~6 分（代偿期/肝功能良好），B 级 7~9 分（显著功能受损），C 级 10~15 分（失代偿期/手术禁忌）。',
      'PBC/PSC 胆汁淤积模式总胆红素界值：<68 μmol/L (<4.0 mg/dL) 计 1 分，68~170 μmol/L (4.0~10.0 mg/dL) 计 2 分，>170 μmol/L (>10.0 mg/dL) 计 3 分。',
    ],
    caveats: [
      '抗凝药干扰警示：正在使用华法林等维生素 K 拮抗剂或直接口服抗凝药（DOAC）的患者，INR / PT 升高并非肝合成功能衰竭所致，Child-Pugh 评分可能被显著高估。',
      'PBC/PSC 胆汁淤积界值说明：原发性胆汁性胆管炎（PBC）与原发性硬化性胆管炎（PSC）患者应开启“PBC/PSC 胆汁淤积模式”，采用宽松胆红素界值以防过度分级。',
      '治疗与主观因素干扰：输注人血白蛋白、利尿剂或乳果糖治疗会影响瞬时指标；腹水与肝性脑病分期需结合床旁体征及 West-Haven 标准核实。',
      '现代预后评估提示：早期文献中的 1/2 年历史生存率已不反映现代抗病毒与综合管理水平，肝移植排序及短期死亡风险评估应结合 MELD / MELD 3.0。',
    ],
  },
  {
    org: 'AASLD',
    title: 'AASLD Practice Guidance on Risk Stratification and Management of Portal Hypertension and Cirrhosis',
    year: '2024',
    caveats: [
      'Child-Pugh 评分适用于慢性肝病与肝硬化基线严重度评估及外科手术耐受性初筛，不适用于急性肝衰竭。',
    ],
  },
  {
    org: 'EASL',
    title: 'EASL Clinical Practice Guidelines for the Management of Patients with Decompensated Cirrhosis',
    year: '2018',
    caveats: [
      '失代偿期肝硬化患者在伴发感染、肾损伤或低钠血症时，Child-Pugh 存在“天花板效应”，需联合 MELD-Na / MELD 3.0 评估。',
    ],
  },
];

export const childPughMeta: ScoreMeta = {
  id: 'child-pugh',
  name: 'Child-Pugh 肝功能分级',
  shortName: 'Child-Pugh',
  enName: 'Child-Turcotte-Pugh Score',
  keywords: ['child-pugh', 'ctp', 'cp', 'ganyinghua', 'gan', '肝硬化', '肝功能', '分级', '腹水', '肝性脑病', 'pbc', 'psc'],
  specialty: 'liver',
  description: '评估肝硬化肝功能储备、代偿状态与外科手术耐受性（支持 PBC/PSC 胆汁淤积模式）。',
  requiredKeys: ['tbil', 'alb', 'inr', 'ptProlong', 'cholestatic', 'coagulationMode'],
  guidelines: CHILD_PUGH_GUIDELINES,
  component: lazy(() => import('./View')),
};

export default childPughMeta;
