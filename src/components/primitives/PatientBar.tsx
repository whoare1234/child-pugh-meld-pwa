import React from 'react';
import {
  AlertTriangle,
  ClipboardList,
  RotateCcw,
  Undo2,
  UserPlus,
} from 'lucide-react';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import { triggerHaptic } from '../../platform/native';

export interface PatientBarProps {
  /** 点击打开批量化验单抽屉的回调 */
  onOpenSheet: () => void;
  /** 是否在暂无患者数据时也保持展示快捷入口条（默认 false） */
  alwaysShow?: boolean;
  /** 附加样式 */
  className?: string;
}

export const PatientBar: React.FC<PatientBarProps> = ({
  onOpenSheet,
  alwaysShow = false,
  className = '',
}) => {
  const patient = usePatientState();
  const {
    hasData,
    filledCount,
    isStaleSession,
    staleMinutes,
    confirmSamePatient,
    resetPatient,
    undoResetPatient,
    canUndoReset,
    prefs,
  } = usePatientActions();

  const shouldRenderBar = hasData || isStaleSession || alwaysShow;

  const handleOpenSheet = () => {
    void triggerHaptic(prefs.hapticsEnabled);
    onOpenSheet();
  };

  const handleReset = () => {
    void triggerHaptic(prefs.hapticsEnabled);
    resetPatient();
  };

  const handleConfirmSame = () => {
    void triggerHaptic(prefs.hapticsEnabled);
    confirmSamePatient();
  };

  const handleUndo = () => {
    void triggerHaptic(prefs.hapticsEnabled);
    undoResetPatient();
  };

  return (
    <>
      {shouldRenderBar && (
        <div className={`space-y-2 ${className}`}>
          {/* 超时 (>30分钟) 跨班防串病人确认条 */}
          {isStaleSession && (
            <div
              role="alert"
              className="rounded-2xl border border-amber-300/90 bg-amber-50/95 p-3 shadow-sm dark:border-amber-700/80 dark:bg-amber-950/50"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                    当前患者化验数据已超过 {staleMinutes} 分钟未更新
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-amber-800/90 dark:text-amber-200/80">
                    跨班交接请核对床号，避免将上一位患者的检验值误带入当前病人。
                  </p>
                </div>
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleConfirmSame}
                  className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-amber-300 bg-white px-3 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100/70 active:scale-[0.98] dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-900/40"
                >
                  继续沿用
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 text-xs font-bold text-white transition-colors hover:bg-amber-700 active:scale-[0.98] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                >
                  <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>清空下一位</span>
                </button>
              </div>
            </div>
          )}

          {/* 患者共享池状态条 */}
          {(hasData || alwaysShow) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-cyan-200/80 bg-cyan-50/75 px-3 py-2 shadow-sm dark:border-cyan-800/60 dark:bg-cyan-950/35">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-100 text-cyan-700 dark:bg-cyan-900/70 dark:text-cyan-300">
                  <ClipboardList className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                      {patient.bedLabel.trim() ? patient.bedLabel.trim() : '当前患者化验池'}
                    </span>
                    <span className="tabular-nums rounded-full bg-cyan-600/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-800 dark:bg-cyan-400/15 dark:text-cyan-200">
                      已录 {filledCount} 项
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    跨评分自动复用，仅保存在本次会话内存
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleOpenSheet}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-cyan-300/90 bg-white px-3 text-xs font-semibold text-cyan-800 shadow-sm transition-colors hover:bg-cyan-50 active:scale-[0.98] dark:border-cyan-700 dark:bg-slate-900 dark:text-cyan-200 dark:hover:bg-cyan-950/60"
                >
                  <ClipboardList className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>化验单</span>
                </button>
                {hasData && (
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="清空并切换下一位患者"
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-200 bg-white/90 px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>下一位</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 清空后 5 秒内「撤销」浮动提示条 */}
      {canUndoReset && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 bottom-24 z-40 pointer-events-none"
        >
          <div className="mx-auto flex max-w-lg justify-center px-4">
            <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/95 px-4 py-2 text-xs font-medium text-white shadow-xl backdrop-blur-md dark:border-slate-300/60 dark:bg-slate-100/95 dark:text-slate-900">
              <span>已切换下一位患者</span>
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-cyan-500 px-3 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-400 active:scale-95 dark:bg-teal-600 dark:text-white dark:hover:bg-teal-500"
              >
                <Undo2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>撤销</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
