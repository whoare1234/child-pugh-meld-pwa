import { Check, Copy } from 'lucide-react';
import type {
  ChildPughPrognosis,
  MeldEvaluation,
  PrognosisThemeColor,
} from '../utils/medicalCalculators';

interface BottomResultBarProps {
  prognosis: ChildPughPrognosis;
  meldEvaluation: MeldEvaluation;
  copied: boolean;
  toastMessage: string | null;
  onCopySummary: () => void;
}

interface ThemeStyleTokens {
  container: string;
  badge: string;
  scoreText: string;
  subText: string;
  tag: string;
  button: string;
}

const THEME_STYLES: Record<PrognosisThemeColor, ThemeStyleTokens> = {
  emerald: {
    container:
      'border-emerald-200/90 bg-emerald-50/95 shadow-[0_-8px_24px_-6px_rgba(16,185,129,0.16)]',
    badge: 'bg-emerald-600 text-white',
    scoreText: 'text-emerald-950',
    subText: 'text-emerald-900/80',
    tag: 'bg-emerald-100/90 text-emerald-800 border-emerald-200',
    button:
      'bg-emerald-700 text-white hover:bg-emerald-800 active:bg-emerald-900',
  },
  amber: {
    container:
      'border-amber-200/90 bg-amber-50/95 shadow-[0_-8px_24px_-6px_rgba(245,158,11,0.18)]',
    badge: 'bg-amber-600 text-white',
    scoreText: 'text-amber-950',
    subText: 'text-amber-900/85',
    tag: 'bg-amber-100/90 text-amber-900 border-amber-200',
    button: 'bg-amber-700 text-white hover:bg-amber-800 active:bg-amber-900',
  },
  rose: {
    container:
      'border-rose-200/90 bg-rose-50/95 shadow-[0_-8px_24px_-6px_rgba(244,63,94,0.18)]',
    badge: 'bg-rose-600 text-white',
    scoreText: 'text-rose-950',
    subText: 'text-rose-900/85',
    tag: 'bg-rose-100/90 text-rose-900 border-rose-200',
    button: 'bg-rose-700 text-white hover:bg-rose-800 active:bg-rose-900',
  },
};

/**
 * 实时悬浮结果吸底栏：
 * 固定在底部居中（max-w-lg），随 A/B/C 分级动态平滑切换主题色，并提供一键复制病历文本
 */
export function BottomResultBar({
  prognosis,
  meldEvaluation,
  copied,
  toastMessage,
  onCopySummary,
}: BottomResultBarProps) {
  const styles = THEME_STYLES[prognosis.themeColor];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40">
      {/* 复制反馈 Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto mb-2.5 flex w-fit max-w-[90vw] items-center gap-1.5 rounded-full bg-slate-900/95 px-3.5 py-1.5 text-xs font-medium text-white shadow-lg"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="mx-auto max-w-lg">
        <div
          className={`pointer-events-auto rounded-t-2xl border-x border-t px-4 pt-3 backdrop-blur-md transition-colors duration-300 pb-safe ${styles.container}`}
        >
          {/* 第一行：总分、A/B/C 分级徽章、手术提示与复制按钮 */}
          <div className="flex items-center justify-between gap-3 pb-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-baseline gap-1">
                  <span
                    className={`text-2xl font-extrabold leading-none tabular-nums transition-colors duration-300 ${styles.scoreText}`}
                  >
                    {prognosis.totalScore}
                  </span>
                  <span
                    className={`text-xs font-semibold transition-colors duration-300 ${styles.subText}`}
                  >
                    / 15 分
                  </span>
                </div>

                <span
                  className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-bold transition-colors duration-300 ${styles.badge}`}
                >
                  {prognosis.gradeLabel}
                </span>

                <span
                  className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold transition-colors duration-300 ${styles.tag}`}
                >
                  {prognosis.surgeryTolerance}
                </span>
              </div>

              <div
                className={`mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-medium transition-colors duration-300 ${styles.subText}`}
              >
                <span>{prognosis.liverFunction}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  1年存活 {prognosis.survivalRate1Year} / 2年{' '}
                  {prognosis.survivalRate2Year}
                </span>
                {meldEvaluation.valid && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold tabular-nums">
                      MELD {meldEvaluation.result.meld}
                      {meldEvaluation.result.meldNa !== null &&
                      meldEvaluation.result.meldNa !== meldEvaluation.result.meld
                        ? ` (Na ${meldEvaluation.result.meldNa})`
                        : ''}
                    </span>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onCopySummary}
              className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-sm transition-all active:scale-[0.97] ${styles.button}`}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>已复制</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>复制病历</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
