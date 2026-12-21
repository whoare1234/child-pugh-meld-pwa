import React, { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Info,
} from 'lucide-react';
import type { RiskLevel } from '../../core/types';
import { copyTextToClipboard } from '../../core/clipboard';
import { triggerHaptic } from '../../platform/native';

export interface ResultStickyBadge {
  label: string;
  value?: string;
  riskLevel?: RiskLevel;
}

export interface ResultStickyItem {
  id: string;
  label: string;
  valueText: string;
  riskLevel: RiskLevel;
  detail?: string;
}

export type CopyHandler = () => string | void | Promise<string | void>;

export interface ResultStickyBarProps {
  /** 风险等级（驱动配色、图标与中文分级词三重编码） */
  riskLevel: RiskLevel;
  /** 单评分模式：主分值展示（如 8、-2.45、Ia、--） */
  primaryScore?: string | number;
  /** 单评分模式：主分值单位（如 分、级） */
  primaryUnit?: string;
  /** 单评分模式：中文分级词（如 Child-Pugh B 级、中危） */
  gradeLabel?: string;
  /** 单评分模式：副标题/临床建议摘要 */
  subtitle?: string;
  /** 单评分模式：附加紧凑徽标列表（如 MELD-Na / MELD 3.0） */
  badges?: Array<string | ResultStickyBadge>;
  /** 多评分联评模式：横向紧凑评分结果项（提供时切换为联评模式，点击可向上展开详情） */
  items?: ResultStickyItem[];
  /** 完整病程复制回调：若返回 string 则自动写入剪贴板并弹 Toast；若返回 void 则仅弹成功提示 */
  onCopyFull?: CopyHandler;
  /** 交班极简复制回调：提供时显示「完整 / 极简」切换胶囊 */
  onCopyShort?: CopyHandler;
  /** 禁用复制按钮（如必要指标尚未填全） */
  copyDisabled?: boolean;
  /** 复制按钮自定义文案，默认「复制病历」 */
  copyLabel?: string;
  /** 向上展开详情面板的自定义补充内容（单评分或联评均可用） */
  detailContent?: React.ReactNode;
  /** 是否触发触觉反馈，默认 true */
  hapticsEnabled?: boolean;
}

interface RiskVisual {
  defaultLabel: string;
  Icon: React.ComponentType<{ className?: string }>;
  barBg: string;
  border: string;
  accentText: string;
  pillBg: string;
  buttonBg: string;
  dotBg: string;
}

export const RISK_VISUAL_MAP: Record<RiskLevel, RiskVisual> = {
  low: {
    defaultLabel: '低危',
    Icon: CheckCircle2,
    barBg: 'bg-emerald-50/95 dark:bg-emerald-950/90',
    border: 'border-emerald-200/90 dark:border-emerald-800/80',
    accentText: 'text-emerald-800 dark:text-emerald-200',
    pillBg: 'bg-emerald-100 text-emerald-800 border-emerald-200/80 dark:bg-emerald-900/70 dark:text-emerald-200 dark:border-emerald-700/70',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950',
    dotBg: 'bg-emerald-500',
  },
  moderate: {
    defaultLabel: '中危',
    Icon: AlertTriangle,
    barBg: 'bg-amber-50/95 dark:bg-amber-950/90',
    border: 'border-amber-200/90 dark:border-amber-800/80',
    accentText: 'text-amber-900 dark:text-amber-200',
    pillBg: 'bg-amber-100 text-amber-900 border-amber-200/80 dark:bg-amber-900/70 dark:text-amber-200 dark:border-amber-700/70',
    buttonBg: 'bg-amber-600 hover:bg-amber-700 text-white dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-slate-950',
    dotBg: 'bg-amber-500',
  },
  high: {
    defaultLabel: '高危',
    Icon: AlertOctagon,
    barBg: 'bg-rose-50/95 dark:bg-rose-950/90',
    border: 'border-rose-200/90 dark:border-rose-800/80',
    accentText: 'text-rose-900 dark:text-rose-200',
    pillBg: 'bg-rose-100 text-rose-800 border-rose-200/80 dark:bg-rose-900/70 dark:text-rose-200 dark:border-rose-700/70',
    buttonBg: 'bg-rose-600 hover:bg-rose-700 text-white dark:bg-rose-500 dark:hover:bg-rose-400 dark:text-slate-950',
    dotBg: 'bg-rose-500',
  },
  critical: {
    defaultLabel: '危重',
    Icon: AlertOctagon,
    barBg: 'bg-rose-100/95 dark:bg-rose-950/95',
    border: 'border-rose-300 dark:border-rose-700',
    accentText: 'text-rose-950 dark:text-rose-100',
    pillBg: 'bg-rose-200/80 text-rose-900 border-rose-300 dark:bg-rose-900 dark:text-rose-100 dark:border-rose-600',
    buttonBg: 'bg-rose-700 hover:bg-rose-800 text-white dark:bg-rose-500 dark:hover:bg-rose-400 dark:text-slate-950',
    dotBg: 'bg-rose-600',
  },
  neutral: {
    defaultLabel: '待评估',
    Icon: Info,
    barBg: 'bg-white/95 dark:bg-slate-900/95',
    border: 'border-slate-200/90 dark:border-slate-800',
    accentText: 'text-slate-800 dark:text-slate-100',
    pillBg: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    buttonBg: 'bg-slate-800 hover:bg-slate-900 text-white dark:bg-slate-200 dark:hover:bg-white dark:text-slate-900',
    dotBg: 'bg-slate-400',
  },
};

export const ResultStickyBar: React.FC<ResultStickyBarProps> = ({
  riskLevel,
  primaryScore,
  primaryUnit,
  gradeLabel,
  subtitle,
  badges,
  items,
  onCopyFull,
  onCopyShort,
  copyDisabled = false,
  copyLabel = '复制病历',
  detailContent,
  hapticsEnabled = true,
}) => {
  const [copyMode, setCopyMode] = useState<'full' | 'short'>('full');
  const [expanded, setExpanded] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const visual = RISK_VISUAL_MAP[riskLevel];
  const RiskIcon = visual.Icon;
  const isMultiMode = Boolean(items && items.length > 0);
  const canToggleCopyMode = Boolean(onCopyFull && onCopyShort);
  const hasCopyAction = Boolean(onCopyFull || onCopyShort);
  const canExpand = Boolean(
    (isMultiMode && items && items.some((it) => Boolean(it.detail))) ||
      isMultiMode ||
      detailContent ||
      (subtitle && subtitle.length > 26)
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2200);
  };

  const handleCopy = async () => {
    if (copyDisabled || !hasCopyAction) return;
    void triggerHaptic(hapticsEnabled);

    const activeMode: 'full' | 'short' =
      copyMode === 'short' && onCopyShort
        ? 'short'
        : onCopyFull
          ? 'full'
          : 'short';
    const handler = activeMode === 'short' ? onCopyShort : onCopyFull;
    if (!handler) return;

    try {
      const output = await handler();
      if (typeof output === 'string') {
        const ok = await copyTextToClipboard(output);
        if (!ok) {
          showToast('复制失败，请手动长按复制');
          return;
        }
      }
      showToast(
        canToggleCopyMode
          ? activeMode === 'short'
            ? '已复制交班极简摘要'
            : '已复制完整病程摘要'
          : '已复制到剪贴板'
      );
    } catch {
      showToast('复制失败，请稍后重试');
    }
  };

  const toggleCopyMode = () => {
    void triggerHaptic(hapticsEnabled);
    setCopyMode((prev) => (prev === 'full' ? 'short' : 'full'));
  };

  const toggleExpanded = () => {
    if (!canExpand) return;
    void triggerHaptic(hapticsEnabled);
    setExpanded((prev) => !prev);
  };

  return (
    <>
      {/* 展开详情时的半透明背景遮罩 */}
      {expanded && (
        <div
          aria-hidden="true"
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-20 bg-slate-950/30 backdrop-blur-[1px] transition-opacity"
        />
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 pointer-events-none">
        <div className="mx-auto max-w-lg px-3 pb-safe">
          {/* 复制成功 Toast 提示 */}
          {toastMsg && (
            <div
              role="status"
              aria-live="polite"
              className="mb-2 flex justify-center pointer-events-none"
            >
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/95 px-3.5 py-2 text-xs font-semibold text-white shadow-lg dark:bg-slate-100 dark:text-slate-900">
                <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" aria-hidden="true" />
                <span>{toastMsg}</span>
              </div>
            </div>
          )}

          {/* 吸底主卡片 */}
          <div
            className={`pointer-events-auto mb-2 overflow-hidden rounded-2xl border shadow-lg backdrop-blur-md transition-colors duration-200 ${visual.barBg} ${visual.border}`}
          >
            {/* 向上展开的详情面板 */}
            {expanded && (
              <div className="max-h-[50dvh] overflow-y-auto border-b border-black/10 px-3.5 py-3 dark:border-white/10">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-wide text-slate-700 dark:text-slate-200">
                    {isMultiMode ? '联评结果详情' : '评估结果详情'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-500 hover:bg-black/5 dark:text-slate-400 dark:hover:bg-white/10"
                  >
                    收起
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {isMultiMode && items && (
                  <div className="space-y-2">
                    {items.map((item) => {
                      const itemVisual = RISK_VISUAL_MAP[item.riskLevel];
                      const ItemIcon = itemVisual.Icon;
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-200/80 bg-white/85 p-2.5 dark:border-slate-700/70 dark:bg-slate-900/75"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                              <ItemIcon className={`h-3.5 w-3.5 shrink-0 ${itemVisual.accentText}`} />
                              <span>{item.label}</span>
                            </div>
                            <span
                              className={`tabular-nums rounded-full border px-2 py-0.5 text-[11px] font-semibold ${itemVisual.pillBg}`}
                            >
                              {item.valueText}
                            </span>
                          </div>
                          {item.detail && (
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                              {item.detail}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {!isMultiMode && subtitle && (
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {subtitle}
                  </p>
                )}

                {detailContent && <div className="mt-2">{detailContent}</div>}
              </div>
            )}

            {/* 主体内容区 */}
            <div className="px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2.5">
                {/* 左侧结果摘要区（可点击展开详情） */}
                <button
                  type="button"
                  onClick={toggleExpanded}
                  disabled={!canExpand}
                  className={`min-w-0 flex-1 text-left ${
                    canExpand ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  {isMultiMode && items ? (
                    /* 多评分联评模式：横向紧凑徽章 */
                    <div>
                      <div className="mb-1.5 flex items-center gap-1.5">
                        <RiskIcon className={`h-4 w-4 shrink-0 ${visual.accentText}`} />
                        <span className={`text-xs font-bold ${visual.accentText}`}>
                          {gradeLabel || `综合风险 · ${visual.defaultLabel}`}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {expanded ? '收起' : '点按展开'}
                          {expanded ? (
                            <ChevronDown className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <ChevronUp className="h-3 w-3" aria-hidden="true" />
                          )}
                        </span>
                      </div>
                      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                        {items.map((item) => {
                          const itemVisual = RISK_VISUAL_MAP[item.riskLevel];
                          return (
                            <span
                              key={item.id}
                              className={`tabular-nums inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold ${itemVisual.pillBg}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${itemVisual.dotBg}`}
                                aria-hidden="true"
                              />
                              <span>{item.label}</span>
                              <span>{item.valueText}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* 单评分模式 */
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className={`inline-flex items-center gap-1 ${visual.accentText}`}>
                          <RiskIcon className="h-4 w-4 shrink-0 self-center" />
                          {primaryScore !== undefined && primaryScore !== '' && (
                            <span className="tabular-nums text-2xl font-extrabold leading-none tracking-tight">
                              {primaryScore}
                            </span>
                          )}
                          {primaryUnit && (
                            <span className="text-xs font-semibold">{primaryUnit}</span>
                          )}
                        </span>

                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-bold leading-tight ${visual.pillBg}`}
                        >
                          {gradeLabel || visual.defaultLabel}
                        </span>

                        {canExpand && (
                          <span className="inline-flex items-center text-slate-500 dark:text-slate-400">
                            {expanded ? (
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </span>
                        )}
                      </div>

                      {subtitle && (
                        <p className="mt-1 truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                          {subtitle}
                        </p>
                      )}

                      {badges && badges.length > 0 && (
                        <div className="no-scrollbar mt-1.5 flex items-center gap-1.5 overflow-x-auto">
                          {badges.map((b, idx) => {
                            if (typeof b === 'string') {
                              return (
                                <span
                                  key={`${b}-${idx}`}
                                  className="tabular-nums shrink-0 rounded-md border border-black/10 bg-white/75 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200"
                                >
                                  {b}
                                </span>
                              );
                            }
                            const bVisual = b.riskLevel ? RISK_VISUAL_MAP[b.riskLevel] : null;
                            return (
                              <span
                                key={`${b.label}-${idx}`}
                                className={`tabular-nums shrink-0 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${
                                  bVisual
                                    ? bVisual.pillBg
                                    : 'border-black/10 bg-white/75 text-slate-700 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200'
                                }`}
                              >
                                {b.label}
                                {b.value ? ` ${b.value}` : ''}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </button>

                {/* 右侧复制操作区 */}
                {hasCopyAction && (
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {canToggleCopyMode && (
                      <button
                        type="button"
                        onClick={toggleCopyMode}
                        className="inline-flex min-h-[26px] items-center rounded-full border border-black/10 bg-white/75 px-2 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-white dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200"
                        title="切换完整病程 / 交班极简格式"
                      >
                        {copyMode === 'full' ? '完整病程 ⇄' : '交班极简 ⇄'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={copyDisabled}
                      onClick={() => {
                        void handleCopy();
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-sm transition-all active:scale-[0.97] ${
                        copyDisabled
                          ? 'cursor-not-allowed bg-slate-200 text-slate-400 shadow-none dark:bg-slate-800 dark:text-slate-500'
                          : visual.buttonBg
                      }`}
                    >
                      <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{copyLabel}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
