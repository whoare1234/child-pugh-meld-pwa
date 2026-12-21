import React, { useMemo } from 'react';
import { AlertTriangle, Check, Info } from 'lucide-react';
import {
  GuidelineCard,
  LabInputField,
  OptionScoreCard,
  ResultStickyBar,
  RISK_VISUAL_MAP,
} from '../../components/primitives';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import type { HbUnit, Sex, UreaUnit } from '../../core/types';
import { formatDecimal, getPlausibilityWarning } from '../../core/units';
import { calculateGbs } from './logic';
import { GBS_GUIDELINES } from './meta';

export interface GbsViewProps {
  embedded?: boolean;
}

const UREA_UNITS = [
  { value: 'mmol/L', label: 'Urea mmol/L' },
  { value: 'mg/dL', label: 'BUN mg/dL' },
];

const HB_UNITS = [
  { value: 'g/L', label: 'g/L' },
  { value: 'g/dL', label: 'g/dL' },
];

const SEX_OPTIONS: Array<{ value: Sex; label: string; desc: string }> = [
  { value: 'male', label: '男性', desc: 'Hb <130 g/L 起计分' },
  { value: 'female', label: '女性', desc: 'Hb <120 g/L 起计分' },
];

interface QualitativeToggleItem {
  key: 'gbsMelena' | 'gbsSyncope' | 'gbsLiverDisease' | 'gbsHeartFailure';
  label: string;
  desc: string;
  points: number;
}

const QUALITATIVE_ITEMS: QualitativeToggleItem[] = [
  { key: 'gbsMelena', label: '黑便', desc: '柏油样便/黑便史', points: 1 },
  { key: 'gbsSyncope', label: '晕厥', desc: '出血相关晕厥/一过性黑矇', points: 2 },
  { key: 'gbsLiverDisease', label: '肝脏疾病', desc: '肝硬化/急慢性肝病史或体征', points: 2 },
  { key: 'gbsHeartFailure', label: '心力衰竭', desc: '心衰病史或临床表现', points: 2 },
];

export const GbsView: React.FC<GbsViewProps> = ({ embedded = false }) => {
  const patient = usePatientState();
  const { dispatch, patchPatient, prefs } = usePatientActions();

  const result = useMemo(
    () =>
      calculateGbs({
        urea: patient.urea,
        ureaUnit: patient.ureaUnit,
        hb: patient.hb,
        hbUnit: patient.hbUnit,
        sex: patient.sex,
        sbp: patient.sbp,
        hr: patient.hr,
        melena: patient.gbsMelena,
        syncope: patient.gbsSyncope,
        liverDisease: patient.gbsLiverDisease,
        heartFailure: patient.gbsHeartFailure,
      }),
    [
      patient.urea,
      patient.ureaUnit,
      patient.hb,
      patient.hbUnit,
      patient.sex,
      patient.sbp,
      patient.hr,
      patient.gbsMelena,
      patient.gbsSyncope,
      patient.gbsLiverDisease,
      patient.gbsHeartFailure,
    ]
  );

  const visual = RISK_VISUAL_MAP[result.riskLevel];
  const RiskIcon = visual.Icon;
  const hbWarning = getPlausibilityWarning('hb', patient.hb, patient.hbUnit);
  const bedPrefix = patient.bedLabel.trim() ? `[${patient.bedLabel.trim()}] ` : '';

  const qualitativeGrid = (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm dark:border-slate-700/80 dark:bg-slate-900/90">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            临床表现与既往病史
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            可多选，勾选即实时累计分值
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          +
          {result.breakdown.melenaPoints +
            result.breakdown.syncopePoints +
            result.breakdown.liverDiseasePoints +
            result.breakdown.heartFailurePoints}{' '}
          分
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {QUALITATIVE_ITEMS.map((item) => {
          const checked = patient[item.key];
          return (
            <button
              key={item.key}
              type="button"
              role="checkbox"
              aria-checked={checked}
              onClick={() => patchPatient({ [item.key]: !checked })}
              className={`flex min-h-[54px] flex-col justify-between rounded-xl border px-3 py-2 text-left transition-all active:scale-[0.99] ${
                checked
                  ? 'border-sky-500 bg-sky-50/90 text-sky-950 shadow-sm dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-100'
                  : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950'
                        : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                    }`}
                  >
                    {checked && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                  {item.label}
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                    checked
                      ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
                      : 'bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  +{item.points}
                </span>
              </div>
              <span className="mt-1 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
                {item.desc}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  if (embedded) {
    return (
      <section className="space-y-3 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-sm dark:border-slate-700/80 dark:bg-slate-900/90">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Glasgow-Blatchford (GBS)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              内镜前分诊 · 0~23 分
            </p>
          </div>
          <div
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold ${visual.pillBg}`}
          >
            <RiskIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="tabular-nums">{result.score} 分</span>
            <span>· {result.riskLabel}</span>
          </div>
        </div>

        {/* 复用共享池指标实时状态条 */}
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="rounded-lg bg-slate-100 px-2 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            尿素：
            {result.ureaMmol !== null
              ? `${formatDecimal(result.ureaMmol, 1)} mmol/L (+${result.breakdown.ureaPoints})`
              : '待填'}
          </span>
          <span className="rounded-lg bg-slate-100 px-2 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            Hb({patient.sex === 'male' ? '男' : '女'})：
            {result.hbGL !== null
              ? `${Math.round(result.hbGL)} g/L (+${result.breakdown.hbPoints})`
              : '待填'}
          </span>
          <span className="rounded-lg bg-slate-100 px-2 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            SBP：
            {result.sbpValue !== null
              ? `${Math.round(result.sbpValue)} (+${result.breakdown.sbpPoints})`
              : '待填'}
          </span>
          <span className="rounded-lg bg-slate-100 px-2 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            HR：
            {result.hrValue !== null
              ? `${Math.round(result.hrValue)} (+${result.breakdown.hrPoints})`
              : '待填'}
          </span>
        </div>

        {qualitativeGrid}

        <div
          className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${visual.barBg} ${visual.border} ${visual.accentText}`}
        >
          {result.clinicalAdvice}
        </div>

        {result.warnings.length > 0 && (
          <div className="space-y-1.5">
            {result.warnings.map((warn, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-200"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{warn}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-3.5 pb-28">
      <OptionScoreCard<Sex>
        title="患者性别"
        subtitle="GBS 血红蛋白界值按男女区分"
        columns={2}
        options={SEX_OPTIONS}
        value={patient.sex}
        onChange={(sex) => patchPatient({ sex })}
      />

      <div className="space-y-3">
        <LabInputField
          label={patient.ureaUnit === 'mmol/L' ? '血尿素 (Urea)' : '血尿素氮 (BUN)'}
          sublabel={
            patient.ureaUnit === 'mg/dL' && result.ureaMmol !== null
              ? `折合 Urea ${formatDecimal(result.ureaMmol, 1)} mmol/L（1 mmol/L = 2.801 mg/dL）`
              : '国内生化多报 Urea mmol/L，欧美多报 BUN mg/dL'
          }
          value={patient.urea}
          onChange={(val) => patchPatient({ urea: val })}
          units={UREA_UNITS}
          unit={patient.ureaUnit}
          onUnitChange={(u) =>
            dispatch({ type: 'SET_UREA_UNIT', unit: u as UreaUnit })
          }
          placeholder={patient.ureaUnit === 'mmol/L' ? '如 8.5' : '如 24.0'}
          synced={patient.urea.trim() !== ''}
          rightBadge={
            result.breakdown.ureaPoints !== null
              ? `+${result.breakdown.ureaPoints} 分`
              : '必填'
          }
        />

        <LabInputField
          label="血红蛋白 (Hb)"
          sublabel={
            patient.sex === 'male'
              ? '男：≥130(0) / 120~129(1) / 100~119(3) / <100(6) g/L'
              : '女：≥120(0) / 100~119(1) / <100(6) g/L'
          }
          value={patient.hb}
          onChange={(val) => patchPatient({ hb: val })}
          units={HB_UNITS}
          unit={patient.hbUnit}
          onUnitChange={(u) => dispatch({ type: 'SET_HB_UNIT', unit: u as HbUnit })}
          placeholder={patient.hbUnit === 'g/L' ? '如 95' : '如 9.5'}
          synced={patient.hb.trim() !== ''}
          warning={hbWarning}
          rightBadge={
            result.breakdown.hbPoints !== null
              ? `+${result.breakdown.hbPoints} 分`
              : '必填'
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <LabInputField
            label="收缩压 (SBP)"
            sublabel="≥110(0) / 100~109(1) / 90~99(2) / <90(3)"
            value={patient.sbp}
            onChange={(val) => patchPatient({ sbp: val })}
            unit="mmHg"
            placeholder="如 105"
            synced={patient.sbp.trim() !== ''}
            rightBadge={
              result.breakdown.sbpPoints !== null
                ? `+${result.breakdown.sbpPoints} 分`
                : '必填'
            }
          />

          <LabInputField
            label="心率 (HR)"
            sublabel="≥100 次/分计 +1 分"
            value={patient.hr}
            onChange={(val) => patchPatient({ hr: val })}
            unit="次/分"
            placeholder="如 108"
            synced={patient.hr.trim() !== ''}
            rightBadge={
              result.breakdown.hrPoints !== null
                ? `+${result.breakdown.hrPoints} 分`
                : '必填'
            }
          />
        </div>
      </div>

      {qualitativeGrid}

      {!result.complete && (
        <div className="flex items-start gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <span>
            当前已累计 <strong className="tabular-nums">{result.score}</strong>{' '}
            分，尚缺 <strong>{result.missingFields.join('、')}</strong>{' '}
            后可输出完整风险分层。
          </span>
        </div>
      )}

      {result.warnings.length > 0 && (
        <div className="space-y-2">
          {result.warnings.map((warn, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{warn}</span>
            </div>
          ))}
        </div>
      )}

      <GuidelineCard guidelines={GBS_GUIDELINES} />

      <ResultStickyBar
        riskLevel={result.riskLevel}
        primaryScore={result.score}
        primaryUnit="分"
        gradeLabel={result.complete ? `GBS ${result.riskLabel}` : '待补全指标'}
        subtitle={result.clinicalAdvice}
        badges={[
          result.complete
            ? { label: '满分', value: '23分', riskLevel: result.riskLevel }
            : { label: '尚缺', value: `${result.missingFields.length}项`, riskLevel: 'neutral' },
        ]}
        onCopyFull={() => `${bedPrefix}${result.summary.fullLine}`}
        onCopyShort={() => `${bedPrefix}${result.summary.shortLine}`}
        copyDisabled={!result.complete}
        hapticsEnabled={prefs.hapticsEnabled}
      />
    </div>
  );
};

export default GbsView;
