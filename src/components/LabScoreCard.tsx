import type { ChildPughPoints } from '../utils/medicalCalculators';

export interface ScoreTierOption {
  points: ChildPughPoints;
  rangeLabel: string;
}

export interface UnitToggleOption<T extends string> {
  value: T;
  label: string;
}

interface LabScoreCardProps<TUnit extends string> {
  id: string;
  title: string;
  badgeText?: string;
  unit: TUnit;
  unitOptions: ReadonlyArray<UnitToggleOption<TUnit>>;
  unitDisplayLabel: string;
  inputValue: string;
  placeholder: string;
  points: ChildPughPoints;
  tierOptions: ReadonlyArray<ScoreTierOption>;
  isInputInvalid: boolean;
  invalidHint?: string;
  onUnitChange: (nextUnit: TUnit) => void;
  onInputChange: (rawValue: string) => void;
  onSelectPoints: (points: ChildPughPoints) => void;
}

/**
 * 检验指标评分卡片（TBil、Alb、凝血功能共用）：
 * 支持单位/模式切换、小数输入与 1/2/3 分档位按钮双向同步
 */
export function LabScoreCard<TUnit extends string>({
  id,
  title,
  badgeText,
  unit,
  unitOptions,
  unitDisplayLabel,
  inputValue,
  placeholder,
  points,
  tierOptions,
  isInputInvalid,
  invalidHint = '请输入有效数值',
  onUnitChange,
  onInputChange,
  onSelectPoints,
}: LabScoreCardProps<TUnit>) {
  return (
    <section
      className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm"
      aria-label={title}
    >
      {/* 卡片头部：指标名称 + 单位/模式切换器 */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label
            htmlFor={id}
            className="text-sm font-semibold text-slate-900"
          >
            {title}
          </label>
          {badgeText && (
            <span className="inline-flex items-center rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 ring-1 ring-inset ring-teal-600/20">
              {badgeText}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex rounded-lg bg-slate-100 p-0.5"
            role="group"
            aria-label={`${title} 单位或模式切换`}
          >
            {unitOptions.map((opt) => {
              const active = unit === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    if (!active) onUnitChange(opt.value);
                  }}
                  className={`min-h-[28px] rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    active
                      ? 'bg-white text-teal-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <span className="inline-flex shrink-0 items-center rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-teal-700">
            {points} 分
          </span>
        </div>
      </div>

      {/* 数值输入框 */}
      <div className="relative mb-2.5">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={isInputInvalid}
          className={`h-11 w-full rounded-xl border bg-slate-50/70 pl-3.5 pr-20 text-base font-medium tabular-nums text-slate-900 placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 ${
            isInputInvalid
              ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
              : 'border-slate-200 focus:border-teal-600 focus:ring-teal-600/20'
          }`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-500">
          {unitDisplayLabel}
        </span>
      </div>

      {isInputInvalid && (
        <p className="mb-2 text-[11px] font-medium text-rose-600" role="alert">
          {invalidHint}
        </p>
      )}

      {/* 1/2/3 分档位按钮（与输入框双向同步） */}
      <div className="grid grid-cols-3 gap-2">
        {tierOptions.map((tier) => {
          const isSelected = points === tier.points;
          return (
            <button
              key={tier.points}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectPoints(tier.points)}
              className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-all active:scale-[0.98] ${
                isSelected
                  ? 'border-teal-600 bg-teal-50/90 text-teal-950 ring-1 ring-teal-600/30'
                  : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100/70'
              }`}
            >
              <span
                className={`text-xs font-bold tabular-nums ${
                  isSelected ? 'text-teal-700' : 'text-slate-800'
                }`}
              >
                {tier.points} 分
              </span>
              <span
                className={`mt-0.5 text-[11px] font-medium tabular-nums leading-tight ${
                  isSelected ? 'text-teal-800' : 'text-slate-500'
                }`}
              >
                {tier.rangeLabel}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
