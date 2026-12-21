import React, { useMemo } from 'react';
import { Info } from 'lucide-react';
import {
  GuidelineCard,
  LabInputField,
  RISK_VISUAL_MAP,
  ResultStickyBar,
} from '../../components/primitives';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import type { AlbUnit, TbilUnit } from '../../core/types';
import { getPlausibilityWarning } from '../../core/units';
import { evaluateAlbiFromPatient, type ModifiedAlbiGrade } from './logic';
import { ALBI_GUIDELINES } from './meta';

export interface AlbiViewProps {
  embedded?: boolean;
}

const TBIL_UNITS: { value: TbilUnit; label: string }[] = [
  { value: 'umol/L', label: 'μmol/L' },
  { value: 'mg/dL', label: 'mg/dL' },
];

const ALB_UNITS: { value: AlbUnit; label: string }[] = [
  { value: 'g/L', label: 'g/L' },
  { value: 'g/dL', label: 'g/dL' },
];

const MALBI_SEGMENTS: ReadonlyArray<{
  grade: ModifiedAlbiGrade;
  label: string;
  range: string;
  activeClass: string;
}> = [
  {
    grade: '1',
    label: '1级',
    range: '≤ -2.60',
    activeClass: 'border-emerald-500 bg-emerald-100 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-900/70 dark:text-emerald-100',
  },
  {
    grade: '2a',
    label: '2a级',
    range: '-2.60~-2.27',
    activeClass: 'border-amber-500 bg-amber-100 text-amber-900 dark:border-amber-400 dark:bg-amber-900/70 dark:text-amber-100',
  },
  {
    grade: '2b',
    label: '2b级',
    range: '-2.27~-1.39',
    activeClass: 'border-rose-500 bg-rose-100 text-rose-900 dark:border-rose-400 dark:bg-rose-900/70 dark:text-rose-100',
  },
  {
    grade: '3',
    label: '3级',
    range: '> -1.39',
    activeClass: 'border-rose-700 bg-rose-200 text-rose-950 dark:border-rose-500 dark:bg-rose-950 dark:text-rose-100',
  },
];

export const AlbiView: React.FC<AlbiViewProps> = ({ embedded = false }) => {
  const state = usePatientState();
  const { dispatch, patchPatient, prefs } = usePatientActions();

  const evaluation = useMemo(() => evaluateAlbiFromPatient(state), [state]);
  const riskLevel = evaluation.valid ? evaluation.result.riskLevel : 'neutral';
  const visual = RISK_VISUAL_MAP[riskLevel];
  const RiskIcon = visual.Icon;

  const tbilWarning = getPlausibilityWarning('tbil', state.tbil, state.tbilUnit);
  const albWarning = getPlausibilityWarning('alb', state.alb, state.albUnit);
  const bedPrefix = state.bedLabel.trim() ? `[${state.bedLabel.trim()}] ` : '';

  const renderResultCard = () => {
    if (!evaluation.valid) {
      return (
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />
            <div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                ALBI / mALBI 肝储备评分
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
    return (
      <div
        className={`rounded-2xl border p-3.5 transition-colors ${visual.barBg} ${visual.border}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <RiskIcon className={`h-5 w-5 shrink-0 ${visual.accentText}`} />
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  ALBI / mALBI
                </span>
                <span className={`tabular-nums text-xl font-extrabold ${visual.accentText}`}>
                  {result.scoreText}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {result.interpretation}
              </p>
            </div>
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${visual.pillBg}`}
          >
            {result.gradeLabel}
          </span>
        </div>

        {/* mALBI 4 档可视化标尺 */}
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {MALBI_SEGMENTS.map((seg) => {
            const active = seg.grade === result.mAlbiGrade;
            return (
              <div
                key={seg.grade}
                className={`rounded-xl border px-1.5 py-1.5 text-center transition-all ${
                  active
                    ? `${seg.activeClass} ring-1 ring-black/10`
                    : 'border-slate-200/80 bg-white/70 text-slate-500 dark:border-slate-700/70 dark:bg-slate-900/50 dark:text-slate-400'
                }`}
              >
                <div className="text-xs font-bold">{seg.label}</div>
                <div className="tabular-nums mt-0.5 text-[10px] opacity-85">
                  {seg.range}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
          <span className="tabular-nums rounded-md bg-white/75 px-2 py-0.5 dark:bg-slate-900/60">
            SI 换算：TBil {result.normalizedInputs.tbilUmolL.toFixed(1)} μmol/L
          </span>
          <span className="tabular-nums rounded-md bg-white/75 px-2 py-0.5 dark:bg-slate-900/60">
            Alb {result.normalizedInputs.albGL.toFixed(1)} g/L
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className={embedded ? 'space-y-3' : 'space-y-3.5 pb-32'}>
      {renderResultCard()}

      {!embedded && (
        <>
          <LabInputField
            label="总胆红素（TBil）"
            sublabel="自动换算为 SI 单位 μmol/L 计算（须 > 0）"
            value={state.tbil}
            onChange={(val) => patchPatient({ tbil: val })}
            unit={state.tbilUnit}
            units={TBIL_UNITS}
            onUnitChange={(u) =>
              dispatch({ type: 'SET_TBIL_UNIT', unit: u as TbilUnit })
            }
            placeholder={state.tbilUnit === 'umol/L' ? '如 24.5' : '如 1.43'}
            synced={Boolean(state.tbil.trim())}
            warning={tbilWarning}
          />

          <LabInputField
            label="血清白蛋白（Alb）"
            sublabel="自动换算为 SI 单位 g/L 计算（须 > 0）"
            value={state.alb}
            onChange={(val) => patchPatient({ alb: val })}
            unit={state.albUnit}
            units={ALB_UNITS}
            onUnitChange={(u) =>
              dispatch({ type: 'SET_ALB_UNIT', unit: u as AlbUnit })
            }
            placeholder={state.albUnit === 'g/L' ? '如 38.0' : '如 3.8'}
            synced={Boolean(state.alb.trim())}
            warning={albWarning}
          />

          <GuidelineCard guidelines={ALBI_GUIDELINES} />

          <ResultStickyBar
            riskLevel={riskLevel}
            primaryScore={evaluation.valid ? evaluation.result.scoreText : '--'}
            gradeLabel={
              evaluation.valid ? evaluation.result.gradeLabel : '待完善 TBil 与 Alb'
            }
            subtitle={
              evaluation.valid
                ? `${evaluation.result.interpretation} · ${evaluation.summary.fullLine}`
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

export default AlbiView;
