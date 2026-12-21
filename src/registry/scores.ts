import type { PatientState } from '../core/patientStore';
import { hasPatientData, isSharedKeyFilled } from '../core/patientStore';
import type { ScoreMeta, SharedLabKey, SpecialtyId } from '../core/types';
import { childPughMeta } from '../scores/child-pugh/meta';
import { meldMeta } from '../scores/meld/meta';
import { albiMeta } from '../scores/albi/meta';
import { fib4Meta } from '../scores/fib4/meta';
import { GBS_META } from '../scores/gbs/meta';
import { ROCKALL_META } from '../scores/rockall/meta';
import { AIMS65_META } from '../scores/aims65/meta';
import { FORREST_META } from '../scores/forrest/meta';
import { bisapMeta } from '../scores/bisap/meta';
import { marshallMeta } from '../scores/marshall/meta';
import { mayoMeta } from '../scores/mayo/meta';

/** 补充高频临床拼音首字母与别名，确保医生快捷检索稳定命中 */
const EXTRA_KEYWORDS: Record<string, string[]> = {
  'child-pugh': ['childpugh', 'gyh', 'ggn', 'ggh', 'fs', 'gxnb'],
  meld: ['meldna', 'meld30', 'zmgb', 'gyh', 'ggn', 'ggh', 'gyz'],
  albi: ['m-albi', 'gcb', 'bdb', 'dhs'],
  fib4: ['gxwh', 'zfg', 'xxb'],
  gbs: ['xhdcx', 'hb', 'ox', '黑便', '呕血'],
  rockall: ['sxhdcx', 'xhdcx', 'zcx'],
  aims65: ['sxhdcx', 'xhdcx', 'bsl'],
  forrest: ['xhxky', 'ky', 'njcx', 'xhdcx', '止血'],
  bisap: ['yxy', 'jxyxy', 'xqjy'],
  marshall: ['ytld', 'qqsj', 'yxy', 'jxyxy', 'yhzs'],
  mayo: ['kyxjcy', 'kj', 'yzxcb', 'bx', '便血'],
};

function enrichScoreMeta(meta: ScoreMeta): ScoreMeta {
  const extras = EXTRA_KEYWORDS[meta.id] ?? [];
  const merged = Array.from(new Set([...meta.keywords, ...extras]));
  return {
    ...meta,
    keywords: merged,
  };
}

/** 全部 11 项 P0 临床评分注册表（按亚专科与临床高频排序） */
export const SCORES: ScoreMeta[] = [
  // 肝胆
  enrichScoreMeta(childPughMeta),
  enrichScoreMeta(meldMeta),
  enrichScoreMeta(albiMeta),
  enrichScoreMeta(fib4Meta),
  // 消化道出血
  enrichScoreMeta(GBS_META),
  enrichScoreMeta(ROCKALL_META),
  enrichScoreMeta(AIMS65_META),
  enrichScoreMeta(FORREST_META),
  // 胰腺
  enrichScoreMeta(bisapMeta),
  enrichScoreMeta(marshallMeta),
  // IBD
  enrichScoreMeta(mayoMeta),
];

/** 按评分 ID 快速索引 */
export const SCORE_MAP: Record<string, ScoreMeta> = Object.fromEntries(
  SCORES.map((score) => [score.id, score])
);

export function getScoreById(id: string): ScoreMeta | undefined {
  return SCORE_MAP[id];
}

function normalizeToken(text: string): string {
  return text.toLowerCase().replace(/[\s\-_/.·()（）]+/g, '');
}

/**
 * 聚合搜索评分（支持中文名、英文名/缩写、拼音首字母与临床场景词）
 * 支持空格分隔多词联合检索；未输入关键词时返回该亚专科默认排序列表
 */
export function searchScores(
  query: string,
  specialty: SpecialtyId | 'all' = 'all'
): ScoreMeta[] {
  const scoped =
    specialty === 'all'
      ? SCORES
      : SCORES.filter((score) => score.specialty === specialty);

  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return scoped;

  const rawTokens = trimmed.split(/\s+/).filter(Boolean);

  const ranked = scoped
    .map((score, index) => {
      const fields = [
        score.id,
        score.shortName,
        score.name,
        score.enName,
        score.description,
        ...score.keywords,
      ];
      const lowerFields = fields.map((f) => f.toLowerCase());
      const compactFields = fields.map((f) => normalizeToken(f));

      let totalWeight = 0;
      for (const token of rawTokens) {
        const compactToken = normalizeToken(token);
        let tokenWeight = 0;

        if (
          score.id.toLowerCase() === token ||
          normalizeToken(score.id) === compactToken ||
          score.shortName.toLowerCase() === token ||
          normalizeToken(score.shortName) === compactToken
        ) {
          tokenWeight = 100;
        } else if (
          score.keywords.some(
            (kw) =>
              kw.toLowerCase() === token || normalizeToken(kw) === compactToken
          )
        ) {
          tokenWeight = 80;
        } else if (
          lowerFields.some((f) => f.startsWith(token)) ||
          (compactToken.length > 0 &&
            compactFields.some((f) => f.startsWith(compactToken)))
        ) {
          tokenWeight = 60;
        } else if (
          lowerFields.some((f) => f.includes(token)) ||
          (compactToken.length > 0 &&
            compactFields.some((f) => f.includes(compactToken)))
        ) {
          tokenWeight = 30;
        }

        if (tokenWeight === 0) {
          return null;
        }
        totalWeight += tokenWeight;
      }

      return { score, weight: totalWeight, index };
    })
    .filter(
      (entry): entry is { score: ScoreMeta; weight: number; index: number } =>
        entry !== null
    );

  ranked.sort((a, b) => b.weight - a.weight || a.index - b.index);
  return ranked.map((entry) => entry.score);
}

/** 排除纯模式/布尔开关类键，仅统计真正需由患者化验/体征池供给的数值型共享指标 */
const NON_COUNTABLE_KEYS = new Set<SharedLabKey>([
  'coagulationMode',
  'cholestatic',
  'dialysis',
  'sex',
]);

/**
 * 统计某项评分在当前患者共享化验池中已命中的指标数量（X/Y 项）
 */
export function countMatchedSharedKeys(
  meta: ScoreMeta,
  patientState: PatientState
): { matched: number; total: number } {
  const hasInr = meta.requiredKeys.includes('inr');
  const countableKeys: SharedLabKey[] = [];

  for (const key of meta.requiredKeys) {
    if (NON_COUNTABLE_KEYS.has(key)) continue;
    // Child-Pugh 同时声明 inr 与 ptProlong 时合并计为 1 个凝血指标位
    if (key === 'ptProlong' && hasInr) continue;
    countableKeys.push(key);
  }

  const total = countableKeys.length;
  if (total === 0) {
    return { matched: 0, total: 0 };
  }

  const patientActive = hasPatientData(patientState);
  let matched = 0;

  for (const key of countableKeys) {
    if (key === 'inr' && meta.requiredKeys.includes('ptProlong')) {
      const activeCoagKey =
        patientState.coagulationMode === 'pt_prolong' ? 'ptProlong' : 'inr';
      if (isSharedKeyFilled(patientState, activeCoagKey)) {
        matched += 1;
      }
      continue;
    }

    // 血钠在初始态预填默认值 137，未录入任何患者数据时不误报已命中
    if (key === 'na') {
      const naTrimmed = patientState.na.trim();
      if (naTrimmed !== '' && (patientActive || naTrimmed !== '137')) {
        matched += 1;
      }
      continue;
    }

    if (isSharedKeyFilled(patientState, key)) {
      matched += 1;
    }
  }

  return { matched, total };
}
