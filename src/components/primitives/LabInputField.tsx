import React, { useId } from 'react';
import { AlertTriangle, Link2, X } from 'lucide-react';
import { triggerHaptic } from '../../platform/native';

export interface LabUnitOption {
  value: string;
  label: string;
}

export interface LabInputFieldProps {
  /** 指标主标签（如「总胆红素 (TBil)」） */
  label: string;
  /** 辅助说明或参考区间 */
  sublabel?: string;
  /** 当前字符串输入值 */
  value: string;
  /** 值变更回调 */
  onChange: (val: string) => void;
  /** 固定单一单位（未传 units 时显示在输入框右侧） */
  unit?: string;
  /** 可切换的单位列表（提供时渲染分段切换器） */
  units?: LabUnitOption[];
  /** 单位切换回调 */
  onUnitChange?: (unit: string) => void;
  /** 输入占位提示 */
  placeholder?: string;
  /** 是否已从患者化验共享池同步（显示青色「已同步」徽标） */
  synced?: boolean;
  /** 数量级防呆提醒（温和琥珀色提示条，不阻断计算） */
  warning?: string | null;
  /** 右侧分值或状态徽标（如「+2 分」） */
  rightBadge?: string;
  /** 标题行右侧额外快捷操作（如 PT/INR 模式切换按钮） */
  extraAction?: React.ReactNode;
  /** 移动端软键盘类型，默认 decimal */
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  /** 移动端回车键提示，默认 next */
  enterKeyHint?: React.InputHTMLAttributes<HTMLInputElement>['enterKeyHint'];
  /** 禁用输入 */
  disabled?: boolean;
  /** 自定义输入框 id */
  id?: string;
  /** 外层容器附加样式 */
  className?: string;
}

export const LabInputField: React.FC<LabInputFieldProps> = ({
  label,
  sublabel,
  value,
  onChange,
  unit,
  units,
  onUnitChange,
  placeholder = '请输入数值',
  synced = false,
  warning,
  rightBadge,
  extraAction,
  inputMode = 'decimal',
  enterKeyHint = 'next',
  disabled = false,
  id,
  className = '',
}) => {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hasValue = value.trim().length > 0;
  const hasWarning = Boolean(warning && warning.trim().length > 0);
  const showUnitSwitcher = Boolean(units && units.length > 0);

  const handleClear = () => {
    void triggerHaptic(true);
    onChange('');
  };

  const handleUnitClick = (nextUnit: string) => {
    if (nextUnit === unit) return;
    void triggerHaptic(true);
    onUnitChange?.(nextUnit);
  };

  return (
    <div
      className={`rounded-2xl border bg-white p-3.5 shadow-sm transition-colors dark:bg-slate-900 ${
        hasWarning
          ? 'border-amber-300/90 dark:border-amber-700/70'
          : 'border-slate-200/90 dark:border-slate-800'
      } ${className}`}
    >
      {/* 标题行 */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <label
              htmlFor={inputId}
              className="text-sm font-semibold leading-snug text-slate-800 dark:text-slate-100"
            >
              {label}
            </label>
            {synced && (
              <span className="inline-flex items-center gap-1 rounded-full border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-[11px] font-medium leading-none text-cyan-700 dark:border-cyan-800/70 dark:bg-cyan-950/60 dark:text-cyan-300">
                <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                已同步
              </span>
            )}
          </div>
          {sublabel && (
            <p className="mt-0.5 text-xs leading-snug text-slate-500 dark:text-slate-400">
              {sublabel}
            </p>
          )}
        </div>

        {(rightBadge || extraAction) && (
          <div className="flex shrink-0 items-center gap-1.5">
            {rightBadge && (
              <span className="tabular-nums inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                {rightBadge}
              </span>
            )}
            {extraAction}
          </div>
        )}
      </div>

      {/* 输入行 */}
      <div className="mt-2.5 flex items-center gap-2">
        <div className="relative flex min-w-0 flex-1 items-center">
          <input
            id={inputId}
            type="text"
            inputMode={inputMode}
            enterKeyHint={enterKeyHint}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            disabled={disabled}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            aria-invalid={hasWarning ? 'true' : undefined}
            className={`tabular-nums min-h-[44px] w-full rounded-xl border bg-slate-50/80 px-3.5 py-2 text-base font-medium text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800 ${
              hasValue && !disabled ? 'pr-11' : 'pr-3.5'
            } ${
              hasWarning
                ? 'border-amber-300 focus:border-amber-500 focus:ring-amber-500/20 dark:border-amber-700 dark:focus:border-amber-400'
                : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20 dark:border-slate-700 dark:focus:border-teal-400'
            } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
          />
          {hasValue && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              aria-label={`清除${label}`}
              className="absolute right-1 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 active:scale-95 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* 多单位分段切换器（触控热区 ≥44px） */}
        {showUnitSwitcher && units ? (
          <div
            role="group"
            aria-label={`${label}单位切换`}
            className="inline-flex shrink-0 items-center rounded-xl border border-slate-200/80 bg-slate-100 p-0.5 dark:border-slate-700/80 dark:bg-slate-800"
          >
            {units.map((u) => {
              const active = u.value === unit;
              return (
                <button
                  key={u.value}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleUnitClick(u.value)}
                  aria-pressed={active}
                  className={`min-h-[40px] rounded-[10px] px-2.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                    active
                      ? 'bg-white text-teal-700 shadow-sm dark:bg-slate-700 dark:text-teal-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                >
                  {u.label}
                </button>
              );
            })}
          </div>
        ) : unit ? (
          <span className="inline-flex min-h-[44px] shrink-0 items-center rounded-xl border border-slate-200/70 bg-slate-50 px-3 text-xs font-semibold text-slate-600 dark:border-slate-700/70 dark:bg-slate-800/80 dark:text-slate-300">
            {unit}
          </span>
        ) : null}
      </div>

      {/* 数量级防呆软校验提示条 */}
      {hasWarning && (
        <div
          role="status"
          className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-200/90 bg-amber-50/90 px-3 py-2 text-xs leading-relaxed text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <AlertTriangle
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <span>{warning}</span>
        </div>
      )}
    </div>
  );
};
