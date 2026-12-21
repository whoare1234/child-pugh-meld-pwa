import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  ChevronDown,
  ShieldAlert,
} from 'lucide-react';
import type { GuidelineRef } from '../../core/types';

export interface GuidelineCardProps {
  /** 指南出处数组（可直接传入 ScoreMeta.guidelines） */
  guidelines?: GuidelineRef[];
  /** 单条指南出处（与 guidelines 二选一或合并展示） */
  guideline?: GuidelineRef;
  /** 折叠栏标题，默认「临床依据与警示」 */
  title?: string;
  /** 是否默认展开，默认 false（收起） */
  defaultOpen?: boolean;
  /** 外层附加样式 */
  className?: string;
}

export const GuidelineCard: React.FC<GuidelineCardProps> = ({
  guidelines,
  guideline,
  title = '临床依据与警示',
  defaultOpen = false,
  className = '',
}) => {
  const [open, setOpen] = useState(defaultOpen);

  const refs = useMemo<GuidelineRef[]>(() => {
    const list: GuidelineRef[] = [];
    if (guideline) list.push(guideline);
    if (guidelines && guidelines.length > 0) list.push(...guidelines);
    return list;
  }, [guideline, guidelines]);

  const caveats = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const ref of refs) {
      for (const item of ref.caveats ?? []) {
        const trimmed = item.trim();
        if (trimmed && !seen.has(trimmed)) {
          seen.add(trimmed);
          result.push(trimmed);
        }
      }
    }
    return result;
  }, [refs]);

  const formulaNotes = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const ref of refs) {
      for (const item of ref.formulaNotes ?? []) {
        const trimmed = item.trim();
        if (trimmed && !seen.has(trimmed)) {
          seen.add(trimmed);
          result.push(trimmed);
        }
      }
    }
    return result;
  }, [refs]);

  if (refs.length === 0) return null;

  return (
    <section
      className={`overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex min-h-[48px] w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
      >
        <div className="flex min-w-0 items-center gap-2">
          <ShieldAlert
            className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
            {title}
          </span>
          {caveats.length > 0 && (
            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
              {caveats.length} 条警示
            </span>
          )}
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 dark:text-slate-500 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="space-y-3.5 border-t border-slate-100 px-4 py-3.5 dark:border-slate-800">
          {/* ① 高危警示黄条 */}
          {caveats.length > 0 && (
            <div className="rounded-xl border border-amber-200/90 bg-amber-50/90 p-3 dark:border-amber-800/60 dark:bg-amber-950/35">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
                <AlertTriangle
                  className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <span>临床高危警示与注意事项</span>
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-amber-900/90 dark:text-amber-100/90">
                {caveats.map((caveat, index) => (
                  <li key={index} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                    <span>{caveat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ② 公式与截断说明 */}
          {formulaNotes.length > 0 && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-3 dark:border-slate-700/80 dark:bg-slate-800/60">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                <Calculator
                  className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400"
                  aria-hidden="true"
                />
                <span>计算公式与截断规则</span>
              </div>
              <ul className="space-y-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {formulaNotes.map((note, index) => (
                  <li key={index} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-teal-500" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ③ 指南出处与年份 */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              <BookOpen
                className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
              <span>循证指南与文献出处</span>
            </div>
            <div className="space-y-2">
              {refs.map((ref, index) => (
                <div
                  key={`${ref.org}-${ref.year}-${index}`}
                  className="rounded-xl border border-slate-100 bg-slate-50/50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {ref.org}
                    </span>
                    <span className="tabular-nums rounded bg-slate-200/80 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                      {ref.year}
                    </span>
                    {ref.version && (
                      <span className="rounded bg-cyan-50 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300">
                        {ref.version}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                    {ref.title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
