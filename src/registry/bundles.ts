import type { BundleMeta } from '../core/types';

/** 3 大临床场景联评组合包 */
export const BUNDLES: BundleMeta[] = [
  {
    id: 'cirrhosis',
    name: '肝硬化综合评估',
    shortName: '肝硬化联评',
    subtitle: 'Child-Pugh + MELD 3.0 + ALBI + FIB-4',
    specialty: 'liver',
    description:
      '一次录入肝功、凝血、肌酐与血小板，同步输出肝功能分级、3 个月病死率、肝储备与纤维化初筛。',
    scoreIds: ['child-pugh', 'meld', 'albi', 'fib4'],
    sharedKeys: [
      'tbil',
      'alb',
      'inr',
      'cr',
      'na',
      'ast',
      'alt',
      'plt',
      'age',
      'sex',
      'dialysis',
    ],
    keywords: [
      '肝硬化',
      '肝功',
      '肝胆',
      '肝病',
      'cirrhosis',
      'gyh',
      'ggh',
      'ggn',
      'child-pugh',
      'meld',
      'albi',
      'fib4',
      '联评',
    ],
  },
  {
    id: 'ugib',
    name: '上消化道出血急诊评估',
    shortName: '出血急诊联评',
    subtitle: 'GBS + Rockall + AIMS65 + Forrest',
    specialty: 'bleeding',
    description:
      '急诊一次录入生命体征与生化，同步完成内镜前分诊、再出血预测、院内死亡预警及内镜止血分级。',
    scoreIds: ['gbs', 'rockall', 'aims65', 'forrest'],
    sharedKeys: ['age', 'sex', 'urea', 'hb', 'sbp', 'hr', 'alb', 'inr'],
    keywords: [
      '上消化道出血',
      '消化道出血',
      '出血',
      '急诊',
      'ugib',
      'sxhdcx',
      'xhdcx',
      'gbs',
      'rockall',
      'aims65',
      'forrest',
      '呕血',
      '黑便',
      '联评',
    ],
  },
  {
    id: 'pancreatitis',
    name: '急性胰腺炎首日评估',
    shortName: '胰腺炎联评',
    subtitle: 'BISAP + 改良 Marshall',
    specialty: 'pancreas',
    description:
      '入院 24h 床旁重症初筛联合 2012 修订版亚特兰大器官衰竭判定，快速识别 MSAP / SAP。',
    scoreIds: ['bisap', 'marshall'],
    sharedKeys: ['age', 'urea', 'cr', 'sbp', 'hr', 'pao2', 'fio2'],
    keywords: [
      '急性胰腺炎',
      '胰腺炎',
      '胰腺',
      'pancreatitis',
      'jxyxy',
      'yxy',
      'bisap',
      'marshall',
      'sap',
      'msap',
      '器官衰竭',
      '联评',
    ],
  },
];

export const BUNDLE_MAP: Record<string, BundleMeta> = Object.fromEntries(
  BUNDLES.map((bundle) => [bundle.id, bundle])
);

export function getBundleById(id: string): BundleMeta | undefined {
  return BUNDLE_MAP[id];
}

/** 按关键词检索联评组合包 */
export function searchBundles(query: string): BundleMeta[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return BUNDLES;

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  return BUNDLES.filter((bundle) => {
    const haystack = [
      bundle.id,
      bundle.name,
      bundle.shortName,
      bundle.subtitle,
      bundle.description,
      ...bundle.keywords,
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}
