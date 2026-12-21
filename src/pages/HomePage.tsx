import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronRight,
  ClipboardList,
  Clock,
  Layers,
  Monitor,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { PatientBar } from '../components/primitives';
import { usePatientActions, usePatientState } from '../core/patientStore';
import { SPECIALTY_TABS, type BundleMeta, type ScoreMeta, type SpecialtyId } from '../core/types';
import { triggerHaptic } from '../platform/native';
import { BUNDLES, getBundleById, searchBundles } from '../registry/bundles';
import {
  SCORES,
  countMatchedSharedKeys,
  getScoreById,
  searchScores,
} from '../registry/scores';

export interface HomePageProps {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onNavigate: (to: string) => void;
  onOpenPatientSheet: () => void;
}

const SPECIALTY_BADGE_MAP: Record<
  SpecialtyId,
  { label: string; badgeClass: string; accentClass: string }
> = {
  liver: {
    label: '肝胆',
    badgeClass:
      'bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70',
    accentClass: 'from-teal-500/10 to-cyan-500/5 border-teal-200/80 dark:border-teal-800/60',
  },
  bleeding: {
    label: '出血',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
    accentClass: 'from-rose-500/10 to-amber-500/5 border-rose-200/80 dark:border-rose-800/60',
  },
  pancreas: {
    label: '胰腺',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    accentClass: 'from-amber-500/10 to-orange-500/5 border-amber-200/80 dark:border-amber-800/60',
  },
  ibd: {
    label: 'IBD',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70',
    accentClass: 'from-indigo-500/10 to-sky-500/5 border-indigo-200/80 dark:border-indigo-800/60',
  },
};

export const HomePage: React.FC<HomePageProps> = ({
  searchQuery,
  onSearchQueryChange,
  onNavigate,
  onOpenPatientSheet,
}) => {
  const patient = usePatientState();
  const {
    filledCount,
    prefs,
    toggleFavorite,
    cycleTheme,
    toggleFontSize,
  } = usePatientActions();

  const [activeSpecialty, setActiveSpecialty] = useState<SpecialtyId | 'all'>('all');

  const isSearching = searchQuery.trim().length > 0;

  const filteredScores = useMemo(
    () => searchScores(searchQuery, isSearching ? 'all' : activeSpecialty),
    [searchQuery, isSearching, activeSpecialty]
  );

  const matchedBundles = useMemo(
    () => (isSearching ? searchBundles(searchQuery) : BUNDLES),
    [searchQuery, isSearching]
  );

  const specialtyCounts = useMemo(() => {
    const counts: Record<SpecialtyId | 'all', number> = {
      all: SCORES.length,
      liver: 0,
      bleeding: 0,
      pancreas: 0,
      ibd: 0,
    };
    for (const s of SCORES) {
      counts[s.specialty] += 1;
    }
    return counts;
  }, []);

  /** 合并收藏评分与最近使用（兼容评分与联评记录） */
  const quickAccessItems = useMemo(() => {
    const favorites: Array<{
      key: string;
      label: string;
      to: string;
      kind: 'favorite' | 'recent';
    }> = [];
    const seen = new Set<string>();

    for (const id of prefs.favorites) {
      const score = getScoreById(id);
      if (score) {
        const key = `score:${score.id}`;
        seen.add(key);
        favorites.push({
          key,
          label: score.shortName,
          to: `/score/${score.id}`,
          kind: 'favorite',
        });
      }
    }

    const recents: Array<{
      key: string;
      label: string;
      to: string;
      kind: 'favorite' | 'recent';
    }> = [];

    for (const rawId of prefs.recentIds) {
      if (rawId.startsWith('bundle:')) {
        const bundleId = rawId.slice('bundle:'.length);
        const bundle = getBundleById(bundleId);
        if (bundle && !seen.has(rawId)) {
          seen.add(rawId);
          recents.push({
            key: rawId,
            label: bundle.shortName,
            to: `/bundle/${bundle.id}`,
            kind: 'recent',
          });
        }
      } else {
        const score = getScoreById(rawId);
        const key = `score:${rawId}`;
        if (score && !seen.has(key)) {
          seen.add(key);
          recents.push({
            key,
            label: score.shortName,
            to: `/score/${score.id}`,
            kind: 'recent',
          });
        }
      }
    }

    return [...favorites, ...recents];
  }, [prefs.favorites, prefs.recentIds]);

  const themeInfo = useMemo(() => {
    if (prefs.theme === 'dark') {
      return { Icon: Moon, label: '夜班深色模式（点按切换浅色）', short: '夜班' };
    }
    if (prefs.theme === 'light') {
      return { Icon: Sun, label: '浅色模式（点按切换跟随系统）', short: '浅色' };
    }
    return { Icon: Monitor, label: '主题跟随系统（点按切换夜班深色）', short: '跟随' };
  }, [prefs.theme]);

  const ThemeIcon = themeInfo.Icon;

  const handleOpenScore = (scoreId: string) => {
    void triggerHaptic(prefs.hapticsEnabled);
    onNavigate(`/score/${scoreId}`);
  };

  const handleOpenBundle = (bundleId: string) => {
    void triggerHaptic(prefs.hapticsEnabled);
    onNavigate(`/bundle/${bundleId}`);
  };

  const handleToggleFavorite = (e: React.MouseEvent, scoreId: string) => {
    e.stopPropagation();
    void triggerHaptic(prefs.hapticsEnabled);
    toggleFavorite(scoreId);
  };

  const renderScoreCard = (score: ScoreMeta) => {
    const isFav = prefs.favorites.includes(score.id);
    const specStyle = SPECIALTY_BADGE_MAP[score.specialty];
    const sharedHit = countMatchedSharedKeys(score, patient);

    return (
      <div
        key={score.id}
        role="button"
        tabIndex={0}
        onClick={() => handleOpenScore(score.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenScore(score.id);
          }
        }}
        className="group relative flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition-all hover:border-teal-300 hover:shadow-md active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-[15px] font-bold leading-snug text-slate-900 dark:text-slate-50">
              {score.name}
            </h3>
            <span
              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${specStyle.badgeClass}`}
            >
              {specStyle.label}
            </span>
          </div>

          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {score.description}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {sharedHit.total > 0 && (sharedHit.matched > 0 || isSearching) && (
              <span
                className={`tabular-nums inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  sharedHit.matched > 0
                    ? 'bg-cyan-50 text-cyan-800 ring-1 ring-inset ring-cyan-200/80 dark:bg-cyan-950/70 dark:text-cyan-200 dark:ring-cyan-800/70'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>
                  共享池已命中 {sharedHit.matched}/{sharedHit.total} 项
                </span>
              </span>
            )}
            <span className="truncate text-[11px] text-slate-400 dark:text-slate-500">
              {score.enName}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end justify-between self-stretch">
          <button
            type="button"
            onClick={(e) => handleToggleFavorite(e, score.id)}
            aria-label={isFav ? `取消收藏 ${score.shortName}` : `收藏 ${score.shortName}`}
            aria-pressed={isFav}
            className={`flex h-11 w-11 -mr-1.5 -mt-1.5 items-center justify-center rounded-xl transition-colors active:scale-90 ${
              isFav
                ? 'text-amber-500 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/50'
                : 'text-slate-300 hover:bg-slate-100 hover:text-slate-500 dark:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Star
              className="h-5 w-5"
              fill={isFav ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
          <ChevronRight
            className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-500 dark:text-slate-600"
            aria-hidden="true"
          />
        </div>
      </div>
    );
  };

  const renderBundleCard = (bundle: BundleMeta) => {
    const specStyle = SPECIALTY_BADGE_MAP[bundle.specialty];
    const hitCount = bundle.sharedKeys.filter((key) => {
      if (key === 'sex' || key === 'dialysis') return false;
      if (key === 'na') return patient.na.trim() !== '' && patient.na.trim() !== '137';
      const val = patient[key as keyof typeof patient];
      return typeof val === 'string' && val.trim() !== '';
    }).length;
    const numericKeyTotal = bundle.sharedKeys.filter(
      (k) => k !== 'sex' && k !== 'dialysis'
    ).length;

    return (
      <button
        key={bundle.id}
        type="button"
        onClick={() => handleOpenBundle(bundle.id)}
        className={`group flex w-full items-center gap-3 rounded-2xl border bg-gradient-to-br p-3.5 text-left shadow-sm transition-all hover:shadow-md active:scale-[0.99] dark:bg-slate-900 ${specStyle.accentClass}`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md bg-teal-600 px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-teal-500 dark:text-slate-950">
              <Layers className="h-3 w-3" aria-hidden="true" />
              联评
            </span>
            <h3 className="text-[15px] font-bold text-slate-900 dark:text-slate-50">
              {bundle.name}
            </h3>
            <span
              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${specStyle.badgeClass}`}
            >
              {bundle.scoreIds.length} 项同步
            </span>
          </div>

          <p className="mt-1 text-xs font-semibold text-teal-800 dark:text-teal-300">
            {bundle.subtitle}
          </p>
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {bundle.description}
          </p>

          {hitCount > 0 && (
            <div className="mt-2">
              <span className="tabular-nums inline-flex items-center gap-1 rounded-full bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200/80 dark:bg-cyan-950/70 dark:text-cyan-200 dark:ring-cyan-800/70">
                <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>
                  共享池已命中 {hitCount}/{numericKeyTotal} 项公共指标
                </span>
              </span>
            </div>
          )}
        </div>

        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/80 text-slate-500 shadow-sm transition-transform group-hover:translate-x-0.5 group-hover:text-teal-600 dark:bg-slate-800/80 dark:text-slate-300">
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </button>
    );
  };

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* 吸顶顶栏 + 吸顶聚合搜索框 */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 pt-safe backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/95">
        <div className="mx-auto max-w-lg px-4 pb-3 pt-2.5">
          {/* 顶栏主行 */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-cyan-600 text-white shadow-sm dark:from-teal-500 dark:to-cyan-500 dark:text-slate-950">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  GastroScore
                </h1>
                <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  消化病临床评分
                </p>
              </div>
            </div>

            {/* 工具按钮组：主题 / 字号 / 患者化验池 */}
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  void triggerHaptic(prefs.hapticsEnabled);
                  cycleTheme();
                }}
                aria-label={themeInfo.label}
                title={themeInfo.label}
                className="flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border border-slate-200/90 bg-slate-50 px-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 active:scale-95 dark:border-slate-700/80 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ThemeIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden xs:inline sm:inline">{themeInfo.short}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void triggerHaptic(prefs.hapticsEnabled);
                  toggleFontSize();
                }}
                aria-label={
                  prefs.fontSize === 'large'
                    ? '当前大字号，点按切回标准字号'
                    : '当前标准字号，点按切换大字号'
                }
                aria-pressed={prefs.fontSize === 'large'}
                className={`flex h-11 min-w-[44px] items-center justify-center rounded-xl border px-2 text-xs font-extrabold transition-colors active:scale-95 ${
                  prefs.fontSize === 'large'
                    ? 'border-teal-500 bg-teal-50 text-teal-700 dark:border-teal-400 dark:bg-teal-950/70 dark:text-teal-200'
                    : 'border-slate-200/90 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {prefs.fontSize === 'large' ? 'A+' : 'A'}
              </button>

              <button
                type="button"
                onClick={() => {
                  void triggerHaptic(prefs.hapticsEnabled);
                  onOpenPatientSheet();
                }}
                aria-label={`打开患者化验池，当前已录 ${filledCount} 项`}
                className={`relative flex h-11 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-colors active:scale-95 ${
                  filledCount > 0
                    ? 'border-cyan-300 bg-cyan-50 text-cyan-800 hover:bg-cyan-100 dark:border-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-200'
                    : 'border-slate-200/90 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">{filledCount > 0 ? filledCount : '化验池'}</span>
              </button>
            </div>
          </div>

          {/* 聚合搜索框 */}
          <div className="relative mt-2.5 flex items-center">
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="搜索评分、缩写、拼音或场景（如 GBS / 肝硬化 / 出血）"
              aria-label="搜索消化病临床评分"
              className="min-h-[44px] w-full rounded-xl border border-slate-200/90 bg-slate-100/80 py-2 pl-10 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400 dark:focus:bg-slate-800"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="清空搜索词"
                className="absolute right-1 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 页面主体 */}
      <main className="mx-auto max-w-lg space-y-4 px-4 pb-10 pt-3">
        {/* 患者共享化验池状态条（有数据或超时 >30 分钟时自动显示） */}
        <PatientBar onOpenSheet={onOpenPatientSheet} />

        {isSearching ? (
          /* 搜索结果态 */
          <section className="space-y-4" aria-label="搜索结果">
            {matchedBundles.length > 0 && (
              <div className="space-y-2">
                <h2 className="text-xs font-bold tracking-wide text-slate-500 dark:text-slate-400">
                  匹配联评组合包（{matchedBundles.length}）
                </h2>
                <div className="space-y-2.5">{matchedBundles.map(renderBundleCard)}</div>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold tracking-wide text-slate-500 dark:text-slate-400">
                  匹配临床评分（{filteredScores.length}）
                </h2>
                {filledCount > 0 && (
                  <span className="text-[11px] font-medium text-cyan-700 dark:text-cyan-300">
                    已实时比对患者共享池
                  </span>
                )}
              </div>

              {filteredScores.length > 0 ? (
                <div className="space-y-2.5">{filteredScores.map(renderScoreCard)}</div>
              ) : (
                matchedBundles.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center dark:border-slate-700 dark:bg-slate-900">
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      未找到与“{searchQuery.trim()}”匹配的评分
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      可尝试输入缩写（如 GBS、MELD、BISAP、FIB4、Mayo）或中文病症词（如 肝硬化、出血、胰腺炎）
                    </p>
                    <button
                      type="button"
                      onClick={() => onSearchQueryChange('')}
                      className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-xl bg-teal-600 px-4 text-xs font-bold text-white transition-colors hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
                    >
                      清空搜索
                    </button>
                  </div>
                )
              )}
            </div>
          </section>
        ) : (
          /* 默认首页浏览态 */
          <>
            {/* ① 收藏 & 最近使用横向胶囊 */}
            {quickAccessItems.length > 0 && (
              <section aria-label="常用收藏与最近使用">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-xs font-bold tracking-wide text-slate-500 dark:text-slate-400">
                    常用收藏 · 最近使用
                  </h2>
                </div>
                <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1">
                  {quickAccessItems.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        void triggerHaptic(prefs.hapticsEnabled);
                        onNavigate(item.to);
                      }}
                      className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3.5 text-xs font-semibold text-slate-800 shadow-sm transition-colors hover:border-teal-400 hover:bg-teal-50/50 active:scale-95 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-teal-600"
                    >
                      {item.kind === 'favorite' ? (
                        <Star
                          className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400"
                          fill="currentColor"
                          aria-hidden="true"
                        />
                      ) : (
                        <Clock
                          className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500"
                          aria-hidden="true"
                        />
                      )}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* ② 3 大联评组合包精选入口卡片 */}
            <section aria-label="临床场景联评组合包" className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold tracking-wide text-slate-500 dark:text-slate-400">
                  临床场景联评包 · 一次录入同步出分
                </h2>
                <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                  支持一键合并复制病程
                </span>
              </div>
              <div className="space-y-2.5">{BUNDLES.map(renderBundleCard)}</div>
            </section>

            {/* ③ 亚专科横向 Tab + 评分卡片列表 */}
            <section aria-label="全部临床评分" className="space-y-3">
              <div
                role="tablist"
                aria-label="消化病亚专科筛选"
                className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5"
              >
                {SPECIALTY_TABS.map((tab) => {
                  const selected = activeSpecialty === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        void triggerHaptic(prefs.hapticsEnabled);
                        setActiveSpecialty(tab.id);
                      }}
                      className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-all active:scale-95 ${
                        selected
                          ? 'border-teal-600 bg-teal-600 text-white shadow-sm dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                          : 'border-slate-200/90 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] ${
                          selected
                            ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {specialtyCounts[tab.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">{filteredScores.map(renderScoreCard)}</div>
            </section>
          </>
        )}

        {/* 底部隐私与医疗免责声明 */}
        <footer className="rounded-2xl border border-slate-200/70 bg-white/70 px-4 py-3 text-center dark:border-slate-800/70 dark:bg-slate-900/50">
          <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-teal-700 dark:text-teal-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>隐私安全与临床声明</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            100% 本地离线运算 · 零患者数据上传 · 仅供临床医务人员参考，不作为独立诊疗依据
          </p>
        </footer>
      </main>
    </div>
  );
};
