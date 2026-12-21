import { lazy } from 'react';
import type { GuidelineRef, ScoreMeta } from '../../core/types';

export const MELD_GUIDELINES: GuidelineRef[] = [
  {
    org: 'OPTN / UNOS',
    title: 'Policy 9: Allocation of Livers and Liver-Intestines (MELD 3.0 Implementation)',
    year: '2023',
    version: 'OPTN 2023',
    formulaNotes: [
      '经典 UNOS MELD = 3.78×ln(TBil) + 11.2×ln(INR) + 9.57×ln(Cr) + 6.43；TBil(mg/dL)、INR、Cr(mg/dL) 下限截断 1.0，Cr 上限截断 4.0（近7天透析≥2次或24h CVVHD强制 4.0），四舍五入截断 [6, 40]。',
      'UNOS MELD-Na：MELD > 11 时纳入血钠（截断 [125, 137] mmol/L）校正：MELD + 1.32×(137-Na) - 0.033×MELD×(137-Na)，四舍五入截断 [6, 40]；MELD ≤ 11 时等于 MELD。',
      'OPTN 2023 MELD 3.0：纳入性别（女性 +1.33）与血清白蛋白（截断 [1.5, 3.5] g/dL），Cr 上限截断为 3.0 mg/dL（透析强制 3.0），含 Na×ln(TBil) 与 Alb×ln(Cr) 交互项，结果四舍五入截断 [6, 40]。',
    ],
    caveats: [
      '仅支持 INR 计算：MELD 系列公式严格依赖 INR，若当前处于 PT 延长秒数模式，须切换为 INR 并录入有效值。',
      '透析截断差异：勾选“近 7 天透析 ≥2 次或 24h CVVHD”后，经典 MELD 肌酐强制取 4.0 mg/dL，而 OPTN 2023 MELD 3.0 肌酐强制取 3.0 mg/dL。',
      '抗凝药与急性诱因干扰：华法林等抗凝药物会引起 INR 假性升高；可逆性急性肾损伤（AKI）、感染或急性出血期间评分可能一过性偏高，需动态复评。',
      '白蛋白与性别校正：当同时录入血清白蛋白（Alb）时自动输出 MELD 3.0，有助于消除传统 MELD 对女性及低蛋白血症患者的低估。',
    ],
  },
  {
    org: 'Kim WR et al. (Gastroenterology)',
    title: 'MELD 3.0: The Model for End-Stage Liver Disease Updated for the Modern Era',
    year: '2021',
    caveats: [
      'MELD 3.0 已被 OPTN/UNOS 自 2023 年 7 月起正式采纳为成人肝移植等待队列分配核心模型。',
    ],
  },
  {
    org: 'Kamath PS / Wiesner RH (Hepatology)',
    title: 'A Model to Predict Survival in Patients With End-Stage Liver Disease',
    year: '2001/2003',
    caveats: [
      '3 个月参考病死率（≤9 约1.9%，10~19 约6.0%，20~29 约19.6%，30~39 约52.6%，≥40 约71.3%）源自经典队列，临床决策应结合病因治疗与并发症控制综合判断。',
    ],
  },
];

export const meldMeta: ScoreMeta = {
  id: 'meld',
  name: 'MELD / MELD-Na / MELD 3.0',
  shortName: 'MELD 3.0',
  enName: 'Model for End-Stage Liver Disease (MELD / MELD-Na / OPTN 2023 MELD 3.0)',
  keywords: ['meld', 'meld-na', 'meld3', 'meld 3.0', 'optn', 'unos', 'zhongmoqi', '终末期肝病', '肝移植', '病死率', '肌酐', '血钠'],
  specialty: 'liver',
  description: '同步计算经典 UNOS MELD、MELD-Na 与 OPTN 2023 MELD 3.0，评估终末期肝病 3 个月病死率与移植优先级。',
  requiredKeys: ['tbil', 'inr', 'cr', 'na', 'alb', 'sex', 'dialysis', 'coagulationMode'],
  guidelines: MELD_GUIDELINES,
  component: lazy(() => import('./View')),
};

export default meldMeta;
