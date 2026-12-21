import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { triggerHaptic } from '../../platform/native';

export interface ScoreOption<T extends string | number | boolean> {
  value: T;
  label: string;
  desc?: string;
  pointsLabel?: string;
}

export interface OptionScoreCardProps<T extends string | number | boolean> {
  /** 卡片标题 */
  title: string;
  /** 辅助副标题 */
  subtitle?: string;
  /** 右侧当前得分或状态徽标 */
  badge?: string;
  /** 选项列表 */
  options: ScoreOption<T>[];
  /** 当前选中值 */
  value: T;
  /** 选项变更回调 */
  onChange: (val: T) => void;
  /** 选项列数：1 | 2 | 3，默认 1 */
  columns?: 1 | 2 | 3;
  /** 卡片底部扩展区域（如 West-Haven 速查表或 SIRS 勾选器） */
  extraContent?: React.ReactNode;
  /** 外层附加样式 */
  className?: string;
}

const GRID_CLASS: Record<1 | 2 | 3, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
};

export function OptionScoreCard<T extends string | number | boolean>({
  title,
  subtitle,
  badge,
  options,
  value,
  onChange,
  columns = 1,
  extraContent,
  className = '',
}: OptionScoreCardProps<T>): React.ReactElement {
  const handleSelect = (nextValue: T) => {
    if (nextValue === value) return;
    void triggerHaptic(true);
    onChange(nextValue);
  };

  return (
    <section
      className={`rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      {/* 标题行 */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-snug text-slate-800 dark:text-slate-100">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs leading-snug text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
        {badge && (
          <span className="tabular-nums shrink-0 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
            {badge}
          </span>
        )}
      </div>

      {/* 选项网格 */}
      <div
        role="radiogroup"
        aria-label={title}
        className={`mt-2.5 grid gap-2 ${GRID_CLASS[columns]}`}
      >
        {options.map((opt) => {
          const selected = opt.value === value;
          const isCompact = columns === 3;

          return (
            <button
              key={String(opt.value)}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => handleSelect(opt.value)}
              className={`group relative flex min-h-[44px] w-full rounded-xl border px-3 py-2.5 text-left transition-all active:scale-[0.99] ${
                isCompact ? 'flex-col items-start justify-between gap-1' : 'items-start gap-2.5'
              } ${
                selected
                  ? 'border-teal-500 bg-teal-50/90 text-teal-950 ring-1 ring-teal-500/25 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-50 dark:ring-teal-400/25'
                  : 'border-slate-200/90 bg-slate-50/60 text-slate-700 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-700/80 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800'
              }`}
            >
              {/* 色觉友好选中图标 */}
              {!isCompact && (
                <span className="mt-0.5 shrink-0" aria-hidden="true">
                  {selected ? (
                    <CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-300 group-hover:text-slate-400 dark:text-slate-600 dark:group-hover:text-slate-500" />
                  )}
                </span>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="flex items-center gap-1 text-sm font-semibold leading-snug">
                    {isCompact && selected && (
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400"
                        aria-hidden="true"
                      />
                    )}
                    <span>{opt.label}</span>
                  </span>

                  {opt.pointsLabel && (
                    <span
                      className={`tabular-nums shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                        selected
                          ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                          : 'bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {opt.pointsLabel}
                    </span>
                  )}
                </div>

                {opt.desc && (
                  <p
                    className={`mt-1 text-xs leading-relaxed ${
                      selected
                        ? 'text-teal-900/80 dark:text-teal-200/85'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {opt.desc}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* 扩展内容区 */}
      {extraContent && <div className="mt-3">{extraContent}</div>}
    </section>
  );
}
