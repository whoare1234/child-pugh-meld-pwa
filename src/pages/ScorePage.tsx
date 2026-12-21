import React, { Suspense } from 'react';
import { ArrowLeft, ClipboardList, Star } from 'lucide-react';
import { PatientBar } from '../components/primitives';
import { usePatientActions } from '../core/patientStore';
import { triggerHaptic } from '../platform/native';
import { getScoreById } from '../registry/scores';

export interface ScorePageProps {
  scoreId: string;
  onGoHome: () => void;
  onOpenPatientSheet: () => void;
}

const ScoreLoadingFallback: React.FC = () => (
  <div className="space-y-3 py-2" role="status" aria-label="正在加载评分模块">
    <div className="h-24 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/80" />
    <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/80" />
    <div className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/80" />
  </div>
);

export const ScorePage: React.FC<ScorePageProps> = ({
  scoreId,
  onGoHome,
  onOpenPatientSheet,
}) => {
  const { filledCount, prefs, toggleFavorite } = usePatientActions();
  const score = getScoreById(scoreId);

  if (!score) {
    return (
      <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 pt-safe backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
          <div className="mx-auto flex max-w-lg items-center gap-2 px-3 py-2.5">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="返回首页"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 active:scale-95 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="text-base font-bold">未找到该评分</h1>
          </div>
        </header>
        <main className="mx-auto max-w-lg px-4 py-12 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            评分标识 “{scoreId}” 不存在或已下线。
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-teal-600 px-5 text-sm font-bold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
          >
            返回 GastroScore 首页
          </button>
        </main>
      </div>
    );
  }

  const isFav = prefs.favorites.includes(score.id);
  const ScoreComponent = score.component;

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* 吸顶顶栏 */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 pt-safe backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-lg items-center gap-2 px-3 py-2">
          <button
            type="button"
            onClick={() => {
              void triggerHaptic(prefs.hapticsEnabled);
              onGoHome();
            }}
            aria-label="返回首页"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-slate-100 active:scale-95 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-bold leading-snug text-slate-900 dark:text-white">
              {score.name}
            </h1>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {score.enName}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                void triggerHaptic(prefs.hapticsEnabled);
                toggleFavorite(score.id);
              }}
              aria-label={isFav ? `取消收藏 ${score.shortName}` : `收藏 ${score.shortName}`}
              aria-pressed={isFav}
              className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors active:scale-90 ${
                isFav
                  ? 'text-amber-500 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/50'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Star
                className="h-5 w-5"
                fill={isFav ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => {
                void triggerHaptic(prefs.hapticsEnabled);
                onOpenPatientSheet();
              }}
              aria-label={`打开患者化验池，已录 ${filledCount} 项`}
              className={`flex h-11 items-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition-colors active:scale-95 ${
                filledCount > 0
                  ? 'border-cyan-300 bg-cyan-50 text-cyan-800 hover:bg-cyan-100 dark:border-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-200'
                  : 'border-slate-200/90 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{filledCount > 0 ? filledCount : '化验池'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* 主体内容（预留 pb-40 防止底部免责声明被吸底结果栏遮挡） */}
      <main className="mx-auto max-w-lg space-y-3 px-4 pb-40 pt-3">
        <PatientBar onOpenSheet={onOpenPatientSheet} />

        <Suspense fallback={<ScoreLoadingFallback />}>
          <ScoreComponent embedded={false} />
        </Suspense>

        <footer className="px-2 pt-2 text-center">
          <p className="text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
            100% 本地离线运算 · 零患者数据上传 · 仅供临床医务人员参考，不作为独立诊疗依据
          </p>
        </footer>
      </main>
    </div>
  );
};
