import React, { useMemo } from 'react';
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import {
  GuidelineCard,
  LabInputField,
  RISK_VISUAL_MAP,
  ResultStickyBar,
} from '../../components/primitives';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import { getPlausibilityWarning } from '../../core/units';
import { evaluateFib4FromPatient } from './logic';
import { FIB4_GUIDELINES } from './meta';

export interface Fib4ViewProps {
  embedded?: boolean;
}

export const Fib4View: React.FC<Fib4ViewProps> = ({ embedded = false }) => {
  const state = usePatientState();
  const { patchPatient, prefs } = usePatientActions();

  const evaluation = useMemo(() => evaluateFib4FromPatient(state), [state]);
  const riskLevel = evaluation.valid ? evaluation.result.riskLevel : 'neutral';
  const visual = RISK_VISUAL_MAP[riskLevel];
  const RiskIcon = visual.Icon;

  const ageWarning = getPlausibilityWarning('age', state.age);
  const pltWarning = getPlausibilityWarning('plt', state.plt);
  const bedPrefix = state.bedLabel.trim() ? `[${state.bedLabel.trim()}] ` : '';

  const renderResultCard = () => {
    if (!evaluation.valid) {
      return (
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />
            <div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                FIB-4 肝纤维化指数
              </div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {evaluation.message}
              </p>
            </div>
          </div>
        </div>
      );
    }

    const { result } = evaluation;
    const lowLabel = `< ${result.cutoffs.lowMax.toFixed(2)}`;
    const midLabel = `${result.cutoffs.lowMax.toFixed(2)} ~ ${result.cutoffs.highMin.toFixed(2)}`;
    const highLabel = `> ${result.cutoffs.highMin.toFixed(2)}`;

    return (
      <div className="space-y-2.5">
        <div
          className={`rounded-2xl border p-3.5 transition-colors ${visual.barBg} ${visual.border}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <RiskIcon className={`h-5 w-5 shrink-0 ${visual.accentText}`} />
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    FIB-4 指数
                  </span>
                  <span className={`tabular-nums text-xl font-extrabold ${visual.accentText}`}>
                    {result.scoreText}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {result.recommendation}
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${visual.pillBg}`}
            >
              {result.categoryShortLabel}
            </span>
          </div>

          {/* 3 段分层标尺（随年龄 ≥65 岁自动调整低危界值） */}
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            <div
              className={`rounded-xl border px-2 py-1.5 text-center ${
                result.category === 'low'
                  ? 'border-emerald-500 bg-emerald-100 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-900/70 dark:text-emerald-100'
                  : 'border-slate-200/80 bg-white/70 text-slate-500 dark:border-slate-700/70 dark:bg-slate-900/50 dark:text-slate-400'
              }`}
            >
              <div className="text-xs font-bold">低危</div>
              <div className="tabular-nums mt-0.5 text-[11px]">{lowLabel}</div>
            </div>

            <div
              className={`rounded-xl border px-2 py-1.5 text-center ${
                result.category === 'indeterminate'
                  ? 'border-amber-500 bg-amber-100 text-amber-900 dark:border-amber-400 dark:bg-amber-900/70 dark:text-amber-100'
                  : 'border-slate-200/80 bg-white/70 text-slate-500 dark:border-slate-700/70 dark:bg-slate-900/50 dark:text-slate-400'
              }`}
            >
              <div className="text-xs font-bold">灰区</div>
              <div className="tabular-nums mt-0.5 text-[11px]">{midLabel}</div>
            </div>

            <div
              className={`rounded-xl border px-2 py-1.5 text-center ${
                result.category === 'high'
                  ? 'border-rose-500 bg-rose-100 text-rose-900 dark:border-rose-400 dark:bg-rose-900/70 dark:text-rose-100'
                  : 'border-slate-200/80 bg-white/70 text-slate-500 dark:border-slate-700/70 dark:bg-slate-900/50 dark:text-slate-400'
              }`}
            >
              <div className="text-xs font-bold">高危</div>
              <div className="tabular-nums mt-0.5 text-[11px]">{highLabel}</div>
            </div>
          </div>

          {result.cutoffs.ageAdjusted && (
            <div className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-sky-100/80 px-2.5 py-1.5 text-[11px] font-medium text-sky-900 dark:bg-sky-950/70 dark:text-sky-200">
              <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>年龄 ≥ 65 岁：已按 AASLD/EASL 指南将低危界值自动上调至 2.00。</span>
            </div>
          )}
        </div>

        {/* 特殊临床警示（<35 岁 / 急性转氨酶暴发） */}
        {result.warnings.length > 0 && (
          <div className="space-y-1.5">
            {result.warnings.map((warn, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded-2xl border border-amber-300/90 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{warn}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={embedded ? 'space-y-3' : 'space-y-3.5 pb-32'}>
      {renderResultCard()}

      {!embedded && (
        <>
          <LabInputField
            label="年龄"
            sublabel="≥65 岁低危界值自动上调至 2.00；<35 岁准确度下降"
            value={state.age}
            onChange={(val) => patchPatient({ age: val })}
            unit="岁"
            placeholder="如 56"
            synced={Boolean(state.age.trim())}
            warning={ageWarning}
          />

          <LabInputField
            label="天冬氨酸氨基转移酶（AST）"
            sublabel="急性转氨酶暴发期严禁使用 FIB-4"
            value={state.ast}
            onChange={(val) => patchPatient({ ast: val })}
            unit="U/L"
            placeholder="如 48"
            synced={Boolean(state.ast.trim())}
          />

          <LabInputField
            label="丙氨酸氨基转移酶（ALT）"
            sublabel="公式分母开平方 √ALT"
            value={state.alt}
            onChange={(val) => patchPatient({ alt: val })}
            unit="U/L"
            placeholder="如 42"
            synced={Boolean(state.alt.trim())}
          />

          <LabInputField
            label="血小板计数（PLT）"
            sublabel="单位 ×10⁹/L（如 150，切勿录为绝对数）"
            value={state.plt}
            onChange={(val) => patchPatient({ plt: val })}
            unit="×10⁹/L"
            placeholder="如 165"
            synced={Boolean(state.plt.trim())}
            warning={pltWarning}
          />

          <div className="flex items-start gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/80 px-3 py-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            <span>
              临床提醒：急性肝炎/药物性肝损转氨酶暴发期禁用；年龄 &lt; 35 岁诊断准确度下降。
            </span>
          </div>

          <GuidelineCard guidelines={FIB4_GUIDELINES} />

          <ResultStickyBar
            riskLevel={riskLevel}
            primaryScore={evaluation.valid ? evaluation.result.scoreText : '--'}
            gradeLabel={
              evaluation.valid
                ? `${evaluation.result.categoryLabel}${evaluation.result.cutoffs.ageAdjusted ? ' (≥65岁界值)' : ''}`
                : '待完善年龄/AST/ALT/PLT'
            }
            subtitle={
              evaluation.valid
                ? evaluation.result.recommendation
                : evaluation.message
            }
            copyDisabled={!evaluation.valid}
            onCopyFull={() =>
              evaluation.valid ? `${bedPrefix}${evaluation.summary.fullLine}` : undefined
            }
            onCopyShort={() =>
              evaluation.valid ? `${bedPrefix}${evaluation.summary.shortLine}` : undefined
            }
            hapticsEnabled={prefs.hapticsEnabled}
          />
        </>
      )}
    </div>
  );
};

export default Fib4View;
