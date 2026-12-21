import { lazy } from 'react';
import type { GuidelineRef, ScoreMeta } from '../../core/types';

export const FIB4_GUIDELINES: GuidelineRef[] = [
  {
    org: 'AASLD / EASL',
    title: 'AASLD Practice Guidance on MASLD (2023) & EASL Non-Invasive Tests Guideline (2021)',
    year: '2021/2023',
    formulaNotes: [
      '公式：FIB-4 = (年龄 × AST) / (PLT × √ALT)，PLT 单位须为 ×10⁹/L，AST/ALT 单位为 U/L。',
      '年龄 < 65 岁分层：< 1.30 低危，1.30 ~ 2.67 灰区，> 2.67 高危。',
      '年龄 ≥ 65 岁分层：低危界值自动上调至 < 2.00，2.00 ~ 2.67 灰区，> 2.67 高危，以降低高龄人群假阳性率。',
    ],
    caveats: [
      '年龄 < 35 岁准确度下降：35 岁以下人群中 FIB-4 诊断效能明显降低，不可单独用于排除进展期纤维化。',
      '急性转氨酶暴发期禁用：急性病毒性肝炎、药物性肝损伤、酒精性肝炎或自身免疫性肝炎急性活动期 AST/ALT 急剧升高，此时严禁套用 FIB-4，否则会导致严重假性高估。',
      '非肝源性血小板减少干扰：ITP、血液系统疾病或药物性血小板减少会使分值虚高；录入 PLT 时请确认单位为 ×10⁹/L（如 150，而非 150000）。',
      '一线筛查定位：灰区（1.30/2.00 ~ 2.67）及高危患者应结合瞬时弹性成像（LSM）或肝病专科进一步确诊。',
    ],
  },
  {
    org: 'Sterling RK et al. (Hepatology)',
    title: 'Development of a Simple Noninvasive Index to Predict Significant Fibrosis',
    year: '2006',
    caveats: [
      '最初源自 HIV/HCV 合并感染队列，后广泛验证于 MASLD/NAFLD、慢性乙肝及酒精性肝病一线纤维化筛查。',
    ],
  },
];

export const fib4Meta: ScoreMeta = {
  id: 'fib4',
  name: 'FIB-4 肝纤维化指数',
  shortName: 'FIB-4',
  enName: 'Fibrosis-4 Index for Liver Fibrosis',
  keywords: ['fib-4', 'fib4', 'xianweihua', 'masld', 'nafld', '肝纤维化', '脂肪肝', '血小板', '转氨酶'],
  specialty: 'liver',
  description: '基于年龄、AST、ALT 与血小板的肝纤维化一线无创初筛指数（≥65 岁低危界值自动上调至 2.00）。',
  requiredKeys: ['age', 'ast', 'alt', 'plt'],
  guidelines: FIB4_GUIDELINES,
  component: lazy(() => import('./View')),
};

export default fib4Meta;
