import type { RiskLevel, SummaryFragment } from '../../core/types';

/** Mayo 单项分值（0~3 分） */
export type MayoSubscore = 0 | 1 | 2 | 3;

/** 内镜 MES 评分（null 表示未行内镜，自动降级为 Partial Mayo） */
export type MayoEndoscopyScore = MayoSubscore | null;

/** 评分模式 */
export type MayoMode = 'full' | 'partial';

export interface MayoInput {
  /** 排便次数 (0~3) */
  stool: MayoSubscore;
  /** 便血 (0~3) */
  blood: MayoSubscore;
  /** 医师总体评价 PGA (0~3) */
  pga: MayoSubscore;
  /** 内镜表现 MES (null | 0 | 1 | 2 | 3)；null 时自动输出 Partial Mayo */
  mes: MayoEndoscopyScore;
}

export const MAYO_STOOL_OPTIONS: ReadonlyArray<{
  value: MayoSubscore;
  label: string;
  desc: string;
}> = [
  { value: 0, label: '正常', desc: '正常排便次数' },
  { value: 1, label: '多 1~2 次/日', desc: '比正常多 1~2 次/日' },
  { value: 2, label: '多 3~4 次/日', desc: '比正常多 3~4 次/日' },
  { value: 3, label: '多 ≥ 5 次/日', desc: '比正常多 5 次/日及以上' },
];

export const MAYO_BLOOD_OPTIONS: ReadonlyArray<{
  value: MayoSubscore;
  label: string;
  desc: string;
}> = [
  { value: 0, label: '无便血', desc: '未见肉眼便血' },
  { value: 1, label: '少于半数带血丝', desc: '不到一半排便中带血丝' },
  { value: 2, label: '多数明显血便', desc: '大多数排便中见明显血便' },
  { value: 3, label: '纯血便为主', desc: '主要排出纯血便' },
];

export const MAYO_PGA_OPTIONS: ReadonlyArray<{
  value: MayoSubscore;
  label: string;
  desc: string;
}> = [
  { value: 0, label: '正常', desc: '症状及体征均正常' },
  { value: 1, label: '轻度活动', desc: '轻度疾病活动' },
  { value: 2, label: '中度活动', desc: '中度疾病活动' },
  { value: 3, label: '重度活动', desc: '重度疾病活动' },
];

export const MAYO_MES_OPTIONS: ReadonlyArray<{
  value: '' | MayoSubscore;
  label: string;
  desc: string;
}> = [
  { value: '', label: '未行内镜', desc: '自动切换为 Partial Mayo（0~9 分）' },
  { value: 0, label: 'MES 0', desc: '正常或非活动性病变（内镜缓解）' },
  { value: 1, label: 'MES 1', desc: '轻度：红斑、血管纹理减少、轻度脆性' },
  { value: 2, label: 'MES 2', desc: '中度：明显红斑、血管纹理消失、脆性增加、糜烂' },
  { value: 3, label: 'MES 3', desc: '重度：自发性出血、溃疡形成' },
];

export interface MayoResult {
  /** full (0~12) 或 partial (0~9) */
  mode: MayoMode;
  /** 当前总分 */
  totalScore: number;
  /** 满分上限（12 或 9） */
  maxScore: 12 | 9;
  /** Partial Mayo 分数（始终计算，0~9） */
  partialScore: number;
  /** 单项最高分 */
  maxSubscore: MayoSubscore;
  /** 是否触发“总分=2 但存在单项 2 分，不满足临床缓解”规则 */
  subscoreDisqualifiedRemission: boolean;
  /** 是否输入有效 */
  complete: boolean;
  /** 风险等级 */
  riskLevel: RiskLevel;
  /** 疾病活动度分级标签 */
  gradeLabel: string;
  /** 内镜黏膜愈合提示（仅 full 模式） */
  endoscopicNote: string | null;
  /** 临床解读 */
  clinicalNote: string;
  /** 标准化病历摘要片段 */
  summary: SummaryFragment;
}

/** 校验单项分值是否为合法 0|1|2|3 整数 */
export function isValidMayoSubscore(value: unknown): value is MayoSubscore {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

/** 将 UI 存储态的 mayoEndoscopy ('' | 0 | 1 | 2 | 3) 转为逻辑态 (null | 0 | 1 | 2 | 3) */
export function normalizeMayoEndoscopy(
  value: '' | MayoSubscore | null | undefined
): MayoEndoscopyScore {
  if (value === '' || value === null || value === undefined) return null;
  return isValidMayoSubscore(value) ? value : null;
}

/**
 * 计算溃疡性结肠炎改良 Mayo 评分（含 Partial Mayo 自动切换）
 * - Partial Mayo（mes === null，0~9 分）：<=1 缓解、2~4 轻度、5~6 中度、7~9 重度
 * - 完整 Mayo（mes !== null，0~12 分）：
 *   - 临床缓解：必须同时满足 total <= 2 且 4 项单项均 <= 1
 *   - 轻度活动：3~5 分，或 total === 2 但存在单项 2 分
 *   - 中度活动：6~10 分
 *   - 重度活动：11~12 分
 */
export function calculateMayo(input: MayoInput): MayoResult {
  const mesValid = input.mes === null || isValidMayoSubscore(input.mes);
  const coreValid =
    isValidMayoSubscore(input.stool) &&
    isValidMayoSubscore(input.blood) &&
    isValidMayoSubscore(input.pga);

  if (!coreValid || !mesValid) {
    return {
      mode: input.mes === null ? 'partial' : 'full',
      totalScore: 0,
      maxScore: input.mes === null ? 9 : 12,
      partialScore: 0,
      maxSubscore: 0,
      subscoreDisqualifiedRemission: false,
      complete: false,
      riskLevel: 'neutral',
      gradeLabel: '输入无效',
      endoscopicNote: null,
      clinicalNote: '各项子评分必须为 0~3 的整数（内镜项可为空表示未行内镜）。',
      summary: {
        scoreId: 'mayo',
        shortLabel: '改良 Mayo',
        shortLine: '改良Mayo 输入无效',
        fullLine: '溃疡性结肠炎改良Mayo评分：输入无效，请核对各单项分值。',
        complete: false,
        riskLevel: 'neutral',
      },
    };
  }

  const partialScore = input.stool + input.blood + input.pga;
  const mesScore = input.mes;
  const isPartial = mesScore === null;
  const mode: MayoMode = isPartial ? 'partial' : 'full';
  const maxScore: 9 | 12 = isPartial ? 9 : 12;
  const totalScore = mesScore === null ? partialScore : partialScore + mesScore;
  const maxSubscore = Math.max(
    input.stool,
    input.blood,
    input.pga,
    mesScore === null ? 0 : mesScore
  ) as MayoSubscore;

  let riskLevel: RiskLevel;
  let gradeLabel: string;
  let clinicalNote: string;
  let subscoreDisqualifiedRemission = false;
  let endoscopicNote: string | null = null;

  if (mesScore === null) {
    if (partialScore <= 1) {
      riskLevel = 'low';
      gradeLabel = '临床缓解';
      clinicalNote = 'Partial Mayo ≤ 1 分提示临床缓解；如需确认黏膜愈合建议择期行内镜 MES 评估。';
    } else if (partialScore <= 4) {
      riskLevel = 'moderate';
      gradeLabel = '轻度活动';
      clinicalNote = 'Partial Mayo 2~4 分提示轻度活动期，建议结合粪钙卫蛋白/CRP 评估并优化 5-ASA 治疗。';
    } else if (partialScore <= 6) {
      riskLevel = 'high';
      gradeLabel = '中度活动';
      clinicalNote = 'Partial Mayo 5~6 分提示中度活动期，建议结合内镜及炎症指标评估升级治疗方案。';
    } else {
      riskLevel = 'critical';
      gradeLabel = '重度活动';
      clinicalNote = 'Partial Mayo 7~9 分提示重度活动期，需警惕急性重症溃疡性结肠炎（ASUC），注意排查感染并评估住院静脉激素/挽救治疗。';
    }
  } else {
    const mes = mesScore;
    if (mes === 0) {
      endoscopicNote = 'MES 0 分：达内镜缓解（完全黏膜愈合）。';
    } else if (mes === 1) {
      endoscopicNote = 'MES 1 分：达内镜改善，但远期复发风险高于 MES 0。';
    } else if (mes === 2) {
      endoscopicNote = 'MES 2 分：中度内镜下活动性炎症（伴糜烂/血管纹理消失）。';
    } else {
      endoscopicNote = 'MES 3 分：重度内镜下活动性炎症（自发性出血/溃疡）。';
    }

    if (totalScore <= 2 && maxSubscore <= 1) {
      riskLevel = 'low';
      gradeLabel = '临床缓解';
      clinicalNote = '总分 ≤ 2 分且所有单项均 ≤ 1 分，达到临床缓解标准。';
    } else if (totalScore <= 5) {
      riskLevel = 'moderate';
      gradeLabel = '轻度活动';
      if (totalScore === 2 && maxSubscore > 1) {
        subscoreDisqualifiedRemission = true;
        clinicalNote =
          '虽总分为 2 分，但存在单项达 2 分，不符合“总分 ≤2 且无单项 >1”的临床缓解标准，归类为轻度活动。';
      } else {
        clinicalNote = '完整 Mayo 3~5 分提示轻度活动期，建议规范维持/局部联合口服治疗并随访复评。';
      }
    } else if (totalScore <= 10) {
      riskLevel = 'high';
      gradeLabel = '中度活动';
      clinicalNote = '完整 Mayo 6~10 分提示中度活动期，需评估激素诱导缓解、免疫调节剂或生物制剂/小分子药物治疗。';
    } else {
      riskLevel = 'critical';
      gradeLabel = '重度活动';
      clinicalNote = '完整 Mayo 11~12 分提示重度活动期，高度警惕急性重症溃疡性结肠炎（ASUC），建议住院严密评估并结合 Truelove-Witts 标准决策。';
    }
  }

  const shortLabel = isPartial ? 'Partial Mayo' : '改良 Mayo';
  const shortLine = isPartial
    ? `Partial Mayo ${totalScore}分/9分（${gradeLabel}，未行内镜）`
    : `改良Mayo ${totalScore}分/12分（${gradeLabel}，MES ${input.mes}分）`;

  const disqualificationSuffix = subscoreDisqualifiedRemission
    ? '（注：虽总分2分，但存在单项2分，不达临床缓解标准）'
    : '';

  const fullLine = isPartial
    ? `溃疡性结肠炎Partial Mayo评分：${totalScore}分/9分（${gradeLabel}，未行内镜），排便次数${input.stool}分、便血${input.blood}分、医师总体评价${input.pga}分。`
    : `溃疡性结肠炎改良Mayo评分：${totalScore}分/12分（${gradeLabel}${disqualificationSuffix}），排便次数${input.stool}分、便血${input.blood}分、内镜MES ${input.mes}分、医师总体评价${input.pga}分。`;

  const summary: SummaryFragment = {
    scoreId: 'mayo',
    shortLabel,
    shortLine,
    fullLine,
    complete: true,
    riskLevel,
  };

  return {
    mode,
    totalScore,
    maxScore,
    partialScore,
    maxSubscore,
    subscoreDisqualifiedRemission,
    complete: true,
    riskLevel,
    gradeLabel,
    endoscopicNote,
    clinicalNote,
    summary,
  };
}
