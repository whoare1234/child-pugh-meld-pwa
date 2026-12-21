import type { ComponentType, LazyExoticComponent } from 'react';

/** 消化病亚专科分类 */
export type SpecialtyId = 'liver' | 'bleeding' | 'pancreas' | 'ibd';

/** 统一风险等级语义 */
export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical' | 'neutral';

/** 性别 */
export type Sex = 'male' | 'female';

/** 单位类型 */
export type TbilUnit = 'umol/L' | 'mg/dL';
export type AlbUnit = 'g/L' | 'g/dL';
export type CrUnit = 'umol/L' | 'mg/dL';
export type HbUnit = 'g/L' | 'g/dL';
export type UreaUnit = 'mmol/L' | 'mg/dL';
export type CoagulationMode = 'inr' | 'pt_prolong';

/** 可共享的患者基础指标键名 */
export type SharedLabKey =
  | 'tbil'
  | 'alb'
  | 'inr'
  | 'ptProlong'
  | 'cr'
  | 'na'
  | 'ast'
  | 'alt'
  | 'plt'
  | 'hb'
  | 'urea'
  | 'sbp'
  | 'hr'
  | 'pao2'
  | 'fio2'
  | 'age'
  | 'sex'
  | 'dialysis'
  | 'cholestatic'
  | 'coagulationMode';

/** 指南与循证依据结构 */
export interface GuidelineRef {
  /** 组织或作者（如中华医学会肝病学分会、AASLD） */
  org: string;
  /** 指南或文献标题 */
  title: string;
  /** 年份 */
  year: string;
  /** 版本标记（如 OPTN 2023） */
  version?: string;
  /** 公式与截断规则说明 */
  formulaNotes?: string[];
  /** 高危临床陷阱、排除条件与特殊人群提示 */
  caveats: string[];
}

/** 标准化病历摘要片段 */
export interface SummaryFragment {
  /** 评分 ID */
  scoreId: string;
  /** 简短名称 */
  shortLabel: string;
  /** 交班极简版（单行） */
  shortLine: string;
  /** 完整病程版 */
  fullLine: string;
  /** 是否已完成有效计算 */
  complete: boolean;
  /** 当前风险等级（用于驱动吸底栏与合并排序） */
  riskLevel: RiskLevel;
}

/** 评分元数据（注册表条目） */
export interface ScoreMeta {
  id: string;
  name: string;
  shortName: string;
  enName: string;
  /** 搜索关键词：拼音首字母、缩写、别名 */
  keywords: string[];
  specialty: SpecialtyId;
  /** 一句话临床用途 */
  description: string;
  /** 依赖的共享患者指标（用于搜索提示“已命中 X/Y 项”） */
  requiredKeys: SharedLabKey[];
  /** 指南与陷阱信息 */
  guidelines: GuidelineRef[];
  /** 懒加载评分视图组件 */
  component: LazyExoticComponent<ComponentType<{ embedded?: boolean }>>;
}

/** 联评组合包元数据 */
export interface BundleMeta {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  specialty: SpecialtyId;
  description: string;
  /** 包含的评分 ID 列表（按病程输出顺序） */
  scoreIds: string[];
  /** 顶部公共去重录入区展示的指标 */
  sharedKeys: SharedLabKey[];
  keywords: string[];
}

/** 亚专科元信息 */
export interface SpecialtyMeta {
  id: SpecialtyId | 'all';
  label: string;
}

/** 风险等级对应的图标与中文词 */
export const SPECIALTY_TABS: SpecialtyMeta[] = [
  { id: 'all', label: '全部' },
  { id: 'liver', label: '肝胆' },
  { id: 'bleeding', label: '出血' },
  { id: 'pancreas', label: '胰腺' },
  { id: 'ibd', label: 'IBD' },
];
