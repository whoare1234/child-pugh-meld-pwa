import React, { useMemo } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRightLeft,
  Info,
} from 'lucide-react';
import {
  GuidelineCard,
  LabInputField,
  OptionScoreCard,
  RISK_VISUAL_MAP,
  ResultStickyBar,
} from '../../components/primitives';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import type { AlbUnit, CrUnit, Sex, TbilUnit } from '../../core/types';
import { getPlausibilityWarning } from '../../core/units';
import { triggerHaptic } from '../../platform/native';
import { evaluateMeldFromPatient } from './logic';
import { MELD_GUIDELINES } from './meta';

export interface MeldViewProps {
  embedded?: boolean;
}

const TBIL_UNITS: { value: TbilUnit; label: string }[] = [
  { value: 'umol/L', label: 'μmol/L' },
  { value: 'mg/dL', label: 'mg/dL' },
];

const CR_UNITS: { value: CrUnit; label: string }[] = [
  { value: 'umol/L', label: 'μmol/L' },
  { value: 'mg/dL', label: 'mg/dL' },
];

const ALB_UNITS: { value: AlbUnit; label: string }[] = [
  { value: 'g/L', label: 'g/L' },
  { value: 'g/dL', label: 'g/dL' },
];

export const MeldView: React.FC<MeldViewProps> = ({ embedded = false }) => {
  const state = usePatientState();
  const { dispatch, patchPatient, prefs } = usePatientActions();

  const evaluation = useMemo(() => evaluateMeldFromPatient(state), [state]);
  const riskLevel = evaluation.valid ? evaluation.result.riskLevel : 'neutral';
  const visual = RISK_VISUAL_MAP[riskLevel];
  const RiskIcon = visual.Icon;

  const tbilWarning = getPlausibilityWarning('tbil', state.tbil, state.tbilUnit);
  const inrWarning = getPlausibilityWarning('inr', state.inr);
  const crWarning = getPlausibilityWarning('cr', state.cr, state.crUnit);
  const naWarning = getPlausibilityWarning('na', state.na);
  const albWarning = getPlausibilityWarning('alb', state.alb, state.albUnit);

  const bedPrefix = state.bedLabel.trim() ? `[${state.bedLabel.trim()}] ` : '';

  const handleToggleDialysis = () => {
    void triggerHaptic(prefs.hapticsEnabled);
    patchPatient({ dialysis: !state.dialysis });
  };

  const handleSwitchToInr = () => {
    void triggerHaptic(prefs.hapticsEnabled);
    patchPatient({ coagulationMode: 'inr' });
  };

  const renderScoreSummaryCards = () => {
    if (!evaluation.valid) {
      return (
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-start gap-2.5">
            {evaluation.reason === 'PT_PROLONG_MODE_UNSUPPORTED' ? (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            ) : (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                MELD / MELD-Na / MELD 3.0 待计算
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {evaluation.message}
              </p>
              {evaluation.reason === 'PT_PROLONG_MODE_UNSUPPORTED' && (
                <button
                  type="button"
                  onClick={handleSwitchToInr}
                  className="mt-2.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-amber-700 active:scale-[0.98] dark:bg-amber-500 dark:text-slate-950"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>一键切换至 INR 模式</span>
                </button>
              )}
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
          <div className="flex items-center gap-1.5">
            <RiskIcon className={`h-4 w-4 shrink-0 ${visual.accentText}`} />
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
              MELD 综合分层（OPTN 2023）
            </span>
          </div>
          <span
            className={`tabular-nums rounded-full border px-2 py-0.5 text-[11px] font-bold ${visual.pillBg}`}
          >
            3个月参考病死率 {result.primaryMortality.mortalityRate3Month}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {/* 经典 UNOS MELD */}
          <div className="rounded-xl border border-black/5 bg-white/85 p-2.5 text-center dark:border-white/10 dark:bg-slate-900/75">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              经典 MELD
            </div>
            <div className="tabular-nums mt-0.5 text-xl font-extrabold text-slate-900 dark:text-slate-100">
              {result.meld}
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              病死率 {result.mortality.mortalityRate3Month}
            </div>
          </div>

          {/* UNOS MELD-Na */}
          <div className="rounded-xl border border-black/5 bg-white/85 p-2.5 text-center dark:border-white/10 dark:bg-slate-900/75">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              MELD-Na
            </div>
            <div className="tabular-nums mt-0.5 text-xl font-extrabold text-slate-900 dark:text-slate-100">
              {result.meldNa ?? '--'}
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              {result.meldNaMortality
                ? `病死率 ${result.meldNaMortality.mortalityRate3Month}`
                : '血钠异常'}
            </div>
          </div>

          {/* OPTN 2023 MELD 3.0 */}
          <div
            className={`rounded-xl border p-2.5 text-center ${
              result.meld3 !== null
                ? 'border-sky-300/90 bg-sky-50/90 dark:border-sky-700/80 dark:bg-sky-950/60'
                : 'border-dashed border-slate-300 bg-white/60 dark:border-slate-700 dark:bg-slate-900/40'
            }`}
          >
            <div className="text-[11px] font-semibold text-sky-800 dark:text-sky-300">
              MELD 3.0
            </div>
            <div className="tabular-nums mt-0.5 text-xl font-extrabold text-sky-950 dark:text-sky-100">
              {result.meld3 ?? '--'}
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              {result.meld3 !== null
                ? `OPTN 2023 · ${result.sex === 'female' ? '女' : '男'}`
                : '补充 Alb 自动算出'}
            </div>
          </div>
        </div>

        {/* 截断参数透明回显 */}
        <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
          <span className="tabular-nums rounded-md bg-white/75 px-2 py-0.5 dark:bg-slate-900/60">
            TBil {result.normalizedInputs.tbilMgDl.toFixed(2)} mg/dL
          </span>
          <span className="tabular-nums rounded-md bg-white/75 px-2 py-0.5 dark:bg-slate-900/60">
            INR {result.normalizedInputs.inr.toFixed(2)}
          </span>
          <span className="tabular-nums rounded-md bg-white/75 px-2 py-0.5 dark:bg-slate-900/60">
            Cr {result.normalizedInputs.crMgDlClassic.toFixed(2)}
            {result.meld3 !== null &&
            result.normalizedInputs.crMgDlMeld3 !== result.normalizedInputs.crMgDlClassic
              ? ` (3.0截断 ${result.normalizedInputs.crMgDlMeld3.toFixed(1)})`
              : ''}{' '}
            mg/dL
          </span>
          {result.normalizedInputs.naMmolL !== null && (
            <span className="tabular-nums rounded-md bg-white/75 px-2 py-0.5 dark:bg-slate-900/60">
              Na {result.normalizedInputs.naMmolL} mmol/L
            </span>
          )}
          {result.normalizedInputs.albGDl !== null && (
            <span className="tabular-nums rounded-md bg-white/75 px-2 py-0.5 dark:bg-slate-900/60">
              Alb {result.normalizedInputs.albGDl.toFixed(2)} g/dL
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={embedded ? 'space-y-3' : 'space-y-3.5 pb-32'}>
      {/* 实时结果三联卡（单评分与联评模式均展示） */}
      {renderScoreSummaryCards()}

      {/* 近 7 天透析开关（MELD 专属高频操作项，单评分与联评模式均保留） */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
            <Activity className="h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
            <span>近 7 天透析 ≥2 次或 24h CVVHD</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {state.dialysis
              ? '已启用透析规则：经典 MELD 强制 Cr=4.0 mg/dL，MELD 3.0 强制 Cr=3.0 mg/dL'
              : '未接受近期透析时按实测肌酐截断计算'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={state.dialysis}
          onClick={handleToggleDialysis}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
            state.dialysis
              ? 'bg-rose-600 dark:bg-rose-500'
              : 'bg-slate-300 dark:bg-slate-700'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              state.dialysis ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* 性别选择（MELD 3.0 女性 +1.33） */}
      <OptionScoreCard<Sex>
        title="性别（用于 MELD 3.0 校正）"
        subtitle="OPTN 2023 MELD 3.0 中女性患者自动 +1.33 分"
        columns={2}
        value={state.sex}
        onChange={(sex) => {
          void triggerHaptic(prefs.hapticsEnabled);
          patchPatient({ sex });
        }}
        options={[
          { value: 'male', label: '男性', pointsLabel: '+0' },
          { value: 'female', label: '女性', pointsLabel: '+1.33' },
        ]}
      />

      {/* 独立模式：完整生化输入区 + 指南 + 吸底结果栏 */}
      {!embedded && (
        <>
          {state.coagulationMode === 'pt_prolong' && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>当前患者凝血模式为 PT 延长秒数，MELD 需使用 INR。</span>
              </div>
              <button
                type="button"
                onClick={handleSwitchToInr}
                className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-bold text-white dark:bg-amber-500 dark:text-slate-950"
              >
                切回 INR
              </button>
            </div>
          )}

          <LabInputField
            label="总胆红素（TBil）"
            sublabel="下限截断 1.0 mg/dL (17.1 μmol/L)"
            value={state.tbil}
            onChange={(val) => patchPatient({ tbil: val })}
            unit={state.tbilUnit}
            units={TBIL_UNITS}
            onUnitChange={(u) =>
              dispatch({ type: 'SET_TBIL_UNIT', unit: u as TbilUnit })
            }
            placeholder={state.tbilUnit === 'umol/L' ? '如 51.3' : '如 3.0'}
            synced={Boolean(state.tbil.trim())}
            warning={tbilWarning}
          />

          <LabInputField
            label="国际标准化比值（INR）"
            sublabel="下限截断 1.0"
            value={state.inr}
            onChange={(val) =>
              patchPatient({ inr: val, coagulationMode: 'inr' })
            }
            placeholder="如 1.60"
            synced={Boolean(state.inr.trim()) && state.coagulationMode === 'inr'}
            warning={inrWarning}
          />

          <LabInputField
            label="血肌酐（Cr）"
            sublabel={
              state.dialysis
                ? '透析已开启：自动按 4.0 / 3.0 mg/dL 计'
                : '经典上限 4.0 mg/dL；MELD 3.0 上限 3.0 mg/dL'
            }
            value={state.cr}
            onChange={(val) => patchPatient({ cr: val })}
            unit={state.crUnit}
            units={CR_UNITS}
            onUnitChange={(u) =>
              dispatch({ type: 'SET_CR_UNIT', unit: u as CrUnit })
            }
            placeholder={state.crUnit === 'umol/L' ? '如 115.0' : '如 1.30'}
            synced={Boolean(state.cr.trim())}
            warning={crWarning}
            disabled={state.dialysis}
          />

          <LabInputField
            label="血钠（Na）"
            sublabel="截断区间 125~137 mmol/L，未填默认 137"
            value={state.na}
            onChange={(val) => patchPatient({ na: val })}
            unit="mmol/L"
            placeholder="默认 137"
            synced={Boolean(state.na.trim())}
            warning={naWarning}
          />

          <LabInputField
            label="血清白蛋白（Alb · 选填解锁 MELD 3.0）"
            sublabel="截断区间 1.5~3.5 g/dL (15~35 g/L)"
            value={state.alb}
            onChange={(val) => patchPatient({ alb: val })}
            unit={state.albUnit}
            units={ALB_UNITS}
            onUnitChange={(u) =>
              dispatch({ type: 'SET_ALB_UNIT', unit: u as AlbUnit })
            }
            placeholder={state.albUnit === 'g/L' ? '如 30.0' : '如 3.0'}
            synced={Boolean(state.alb.trim())}
            warning={albWarning}
          />

          <GuidelineCard guidelines={MELD_GUIDELINES} />

          <ResultStickyBar
            riskLevel={riskLevel}
            primaryScore={evaluation.valid ? evaluation.result.primaryScore : '--'}
            primaryUnit="分"
            gradeLabel={
              evaluation.valid
                ? `${evaluation.result.primaryLabel} · 病死率 ${evaluation.result.primaryMortality.mortalityRate3Month}`
                : '待完善指标'
            }
            subtitle={
              evaluation.valid
                ? evaluation.result.summary.fullLine
                : evaluation.message
            }
            badges={
              evaluation.valid
                ? [
                    { label: 'MELD', value: `${evaluation.result.meld}分` },
                    ...(evaluation.result.meldNa !== null
                      ? [{ label: 'MELD-Na', value: `${evaluation.result.meldNa}分` }]
                      : []),
                    ...(evaluation.result.meld3 !== null
                      ? [
                          {
                            label: 'MELD 3.0',
                            value: `${evaluation.result.meld3}分`,
                            riskLevel: evaluation.result.meld3Mortality?.riskLevel,
                          },
                        ]
                      : []),
                  ]
                : undefined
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

export default MeldView;
