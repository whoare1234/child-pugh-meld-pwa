import type { ChildPughPoints } from '../utils/medicalCalculators';

export interface ClinicalOptionItem {
  points: ChildPughPoints;
  label: string;
  description: string;
}

interface ClinicalOptionCardProps {
  title: string;
  subtitle?: string;
  value: ChildPughPoints;
  options: ReadonlyArray<ClinicalOptionItem>;
  onChange: (points: ChildPughPoints) => void;
}

/**
 * 临床定性分档卡片（肝性脑病、腹水）：单手拇指友好的 3 档大按钮选择
 */
export function ClinicalOptionCard({
  title,
  subtitle,
  value,
  options,
  onChange,
}: ClinicalOptionCardProps) {
  return (
    <section
      className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm"
      aria-label={title}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {subtitle && (
            <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>
          )}
        </div>
        <span className="inline-flex shrink-0 items-center rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-teal-700">
          {value} 分
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {options.map((option) => {
          const isSelected = value === option.points;
          return (
            <button
              key={option.points}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(option.points)}
              className={`flex min-h-[68px] flex-col items-start justify-between rounded-xl border p-2.5 text-left transition-all active:scale-[0.98] ${
                isSelected
                  ? 'border-teal-600 bg-teal-50/90 text-teal-950 ring-1 ring-teal-600/30'
                  : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100/70'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="text-xs font-bold">{option.label}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                    isSelected
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {option.points}分
                </span>
              </div>
              <span
                className={`mt-1.5 text-[11px] leading-snug ${
                  isSelected ? 'text-teal-800' : 'text-slate-500'
                }`}
              >
                {option.description}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
