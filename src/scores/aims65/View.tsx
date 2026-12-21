import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, CircleDashed, Info } from 'lucide-react';
import {
  GuidelineCard,
  LabInputField,
  OptionScoreCard,
  ResultStickyBar,
  RISK_VISUAL_MAP,
  type ScoreOption,
} from '../../components/primitives';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import type { AlbUnit } from '../../core/types';
import { getPlausibilityWarning } from '../../core/units';
import { calculateAims65 } from './logic';
import { AIMS65_GUIDELINES } from './meta';

export interface Aims65ViewProps {
  embedded?: boolean;
}

const ALB_UNITS = [
  { value: 'g/L', label: 'g/L' },
  { value: 'g/dL', label: 'g/dL' },
];

const MENTAL_OPTIONS: ScoreOption<boolean>[] = [
  {
    value: false,
    label: '意识清醒',
    desc: 'GCS 14~15，定向力正常',
    pointsLabel: '0 分',
  },
  {
    value: true,
    label: '意识改变',
    desc: 'GCS <14、定向力障碍、嗜睡、昏睡或昏迷',
    pointsLabel: '+1 分',
  },
];

export const Aims65View: React.FC<Aims65ViewProps> = ({ embedded = false }) => {
  const patient = usePatientState();
  const { dispatch, patchPatient, prefs } = usePatientActions();

  const result = useMemo(
    () =>
      calculateAims65({
        alb: patient.alb,
        albUnit: patient.albUnit,
        inr: patient.inr,
        coagulationMode: patient.coagulationMode,
        alteredMental: patient.aimsAlteredMental,
        sbp: patient.sbp,
        age: patient.age,
      }),
    [
      patient.alb,
      patient.albUnit,
      patient.inr,
      patient.coagulationMode,
      patient.aimsAlteredMental,
      patient.sbp,
      patient.age,
    ]
  );

  const visual = RISK_VISUAL_MAP[result.riskLevel];
  const RiskIcon = visual.Icon;
  const albWarning = getPlausibilityWarning('alb', patient.alb, patient.albUnit);
  const inrWarning = getPlausibilityWarning('inr', patient.inr);
  const ageWarning = getPlausibilityWarning('age', patient.age);
  const bedPrefix = patient.bedLabel.trim() ? `[${patient.bedLabel.trim()}] ` : '';

  const criteriaChips = [
    { label: 'Alb <30 g/L', hit: result.breakdown.albHit },
    { label: 'INR >1.5', hit: result.breakdown.inrHit },
    { label: 'SBP ≤90 mmHg', hit: result.breakdown.sbpHit },
    { label: '年龄 ≥65 岁', hit: result.breakdown.ageHit },
  ];

  if (embedded) {
    return (
      <section className="space-y-3 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-sm dark:border-slate-700/80 dark:bg-slate-900/90">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              AIMS65 评分
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              院内病死率预警 · 0~5 分
              {result.complete ? ` · 参考病死率 ${result.mortalityRef}` : ''}
            </p>
          </div>
          <div
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold ${visual.pillBg}`}
          >
            <RiskIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="tabular-nums">{result.score} / 5 分</span>
            <span>· {result.riskLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {criteriaChips.map((chip) => (
            <span
              key={chip.label}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-medium ${
                chip.hit === true
                  ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-200'
                  : chip.hit === false
                    ? 'border-emerald-200/80 bg-emerald-50/70 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {chip.hit === null ? (
                <CircleDashed className="h-3 w-3 shrink-0" />
              ) : (
                <CheckCircle2 className="h-3 w-3 shrink-0" />
              )}
              {chip.label}
              {chip.hit === true ? ' (+1)' : chip.hit === false ? ' (0)' : ' (待填)'}
            </span>
          ))}
        </div>

        <OptionScoreCard<boolean>
          title="M · 意识状态"
          badge={patient.aimsAlteredMental ? '+1 分' : '0 分'}
          columns={2}
          options={MENTAL_OPTIONS}
          value={patient.aimsAlteredMental}
          onChange={(aimsAlteredMental) => patchPatient({ aimsAlteredMental })}
        />

        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            <strong>临床警示：</strong>
            AIMS65 不可用于筛选低危门诊出院患者（门诊安全分流请使用 GBS ≤ 1）。
          </span>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-3.5 pb-28">
      <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/95 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <span>
          <strong>重要提示：</strong>
          AIMS65 仅用于预测上消化道出血院内病死率，
          <strong>不可用于筛选低危门诊出院患者</strong>（门诊分流请使用 GBS）。
        </span>
      </div>

      <div className="space-y-3">
        <LabInputField
          label="A · 血清白蛋白 (Alb)"
          sublabel="<30 g/L（<3.0 g/dL）计 +1 分"
          value={patient.alb}
          onChange={(val) => patchPatient({ alb: val })}
          units={ALB_UNITS}
          unit={patient.albUnit}
          onUnitChange={(u) => dispatch({ type: 'SET_ALB_UNIT', unit: u as AlbUnit })}
          placeholder={patient.albUnit === 'g/L' ? '如 28' : '如 2.8'}
          synced={patient.alb.trim() !== ''}
          warning={albWarning}
          rightBadge={
            result.breakdown.albHit === null
              ? '必填'
              : result.breakdown.albHit
                ? '+1 分'
                : '0 分'
          }
        />

        <LabInputField
          label="I · 凝血功能 (INR)"
          sublabel="INR > 1.5（严格大于 1.5）计 +1 分"
          value={patient.inr}
          onChange={(val) => patchPatient({ inr: val })}
          placeholder="如 1.65"
          synced={patient.inr.trim() !== ''}
          warning={inrWarning}
          rightBadge={
            result.breakdown.inrHit === null
              ? '必填'
              : result.breakdown.inrHit
                ? '+1 分'
                : '0 分'
          }
        />

        <OptionScoreCard<boolean>
          title="M · 意识改变"
          subtitle="GCS < 14、定向力障碍、嗜睡、昏睡或昏迷"
          badge={patient.aimsAlteredMental ? '+1 分' : '0 分'}
          columns={2}
          options={MENTAL_OPTIONS}
          value={patient.aimsAlteredMental}
          onChange={(aimsAlteredMental) => patchPatient({ aimsAlteredMental })}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <LabInputField
            label="S · 收缩压 (SBP)"
            sublabel="≤ 90 mmHg 计 +1 分"
            value={patient.sbp}
            onChange={(val) => patchPatient({ sbp: val })}
            unit="mmHg"
            placeholder="如 88"
            synced={patient.sbp.trim() !== ''}
            rightBadge={
              result.breakdown.sbpHit === null
                ? '必填'
                : result.breakdown.sbpHit
                  ? '+1 分'
                  : '0 分'
            }
          />

          <LabInputField
            label="65 · 年龄"
            sublabel="≥ 65 岁计 +1 分"
            value={patient.age}
            onChange={(val) => patchPatient({ age: val })}
            unit="岁"
            placeholder="如 72"
            synced={patient.age.trim() !== ''}
            warning={ageWarning}
            rightBadge={
              result.breakdown.ageHit === null
                ? '必填'
                : result.breakdown.ageHit
                  ? '+1 分'
                  : '0 分'
            }
          />
        </div>
      </div>

      {!result.complete && (
        <div className="flex items-start gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <span>
            当前已累计 <strong className="tabular-nums">{result.score}</strong>{' '}
            分，请补全 <strong>{result.missingFields.join('、')}</strong>{' '}
            以完成风险分层。
          </span>
        </div>
      )}

      {result.warnings.slice(1).map((warn, idx) => (
        <div
          key={idx}
          className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{warn}</span>
        </div>
      ))}

      <GuidelineCard guidelines={AIMS65_GUIDELINES} />

      <ResultStickyBar
        riskLevel={result.riskLevel}
        primaryScore={result.score}
        primaryUnit="分"
        gradeLabel={result.complete ? `AIMS65 ${result.riskLabel}` : '待补全指标'}
        subtitle={result.clinicalAdvice}
        badges={[
          {
            label: '参考院内病死率',
            value: result.mortalityRef,
            riskLevel: result.riskLevel,
          },
        ]}
        onCopyFull={() => `${bedPrefix}${result.summary.fullLine}`}
        onCopyShort={() => `${bedPrefix}${result.summary.shortLine}`}
        copyDisabled={!result.complete}
        hapticsEnabled={prefs.hapticsEnabled}
      />
    </div>
  );
};

export default Aims65View;
