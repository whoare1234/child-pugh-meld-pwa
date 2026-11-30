import { RotateCcw } from 'lucide-react';

interface HeaderToolbarProps {
  cholestatic: boolean;
  onToggleCholestatic: () => void;
  onReset: () => void;
}

/**
 * 顶部粘性工具栏：包含应用标题、PBC/PSC 胆汁淤积模式开关与全局重置按钮
 */
export function HeaderToolbar({
  cholestatic,
  onToggleCholestatic,
  onReset,
}: HeaderToolbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-lg px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              Child-Pugh 肝功能评分
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              联合 MELD / MELD-Na 临床评估
            </p>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 active:bg-slate-200"
            aria-label="重置所有输入"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
            <span>重置</span>
          </button>
        </div>

        {/* PBC/PSC 胆汁淤积模式切换条 */}
        <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-800">
                PBC/PSC 胆汁淤积模式
              </span>
              {cholestatic && (
                <span className="inline-flex items-center rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                  已启用
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] leading-tight text-slate-500">
              {cholestatic
                ? '总胆红素采用胆汁淤积界值（<68 / 68~170 / >170 μmol/L）'
                : '常规肝病界值；原发性胆汁性胆管炎/硬化性胆管炎请开启'}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={cholestatic}
            aria-label="切换 PBC/PSC 胆汁淤积模式"
            onClick={onToggleCholestatic}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 ${
              cholestatic ? 'bg-teal-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition-transform duration-200 ${
                cholestatic ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
