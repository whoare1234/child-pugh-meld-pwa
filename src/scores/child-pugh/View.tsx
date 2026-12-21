import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Info,
  Sparkles,
} from 'lucide-react';
import {
  GuidelineCard,
  LabInputField,
  OptionScoreCard,
  RISK_VISUAL_MAP,
  ResultStickyBar,
} from '../../components/primitives';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import type { AlbUnit, CoagulationMode, TbilUnit } from '../../core/types';
import { getPlausibilityWarning } from '../../core/units';
import { triggerHaptic } from '../../platform/native';
import {
  ASCITES_OPTIONS,
  ENCEPHALOPATHY_OPTIONS,
  WEST_HAVEN_GUIDE,
  evaluateChildPughFromPatient,
  syncAlbInputFromScore,
  syncAlbScoreFromInput,
  syncCoagulationInputFromScore,
  syncCoagulationScoreFromInput,
  syncTbilInputFromScore,
  syncTbilScoreFromInput,
  type ChildPughPoints,
} from './logic';
import { CHILD_PUGH_GUIDELINES } from './meta';

export interface ChildPughViewProps {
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

const COAG_MODES: { value: CoagulationMode; label: string }[] = [
  { value: 'inr', label: 'INR' },
  { value: 'pt_prolong', label: 'PT延长(s)' },
];

function getTbilTierLabels(unit: TbilUnit, cholestatic: boolean): [string, string, string] {
  if (cholestatic) {
    return unit === 'umol/L'
      ? ['<68', '68~170', '>170']
      : ['<4.0', '4.0~10.0', '>10.0'];
  }
  return unit === 'umol/L'
    ? ['<34', '34~51', '>51']
    : ['<2.0', '2.0~3.0', '>3.0'];
}

function getAlbTierLabels(unit: AlbUnit): [string, string, string] {
  return unit === 'g/L' ? ['>35', '28~35', '<28'] : ['>3.5', '2.8~3.5', '<2.8'];
}

function getCoagTierLabels(mode: CoagulationMode): [string, string, string] {
  return mode === 'inr' ? ['<1.7', '1.7~2.3', '>2.3'] : ['<4s', '4~6s', '>6s'];
}

export const ChildPughView: React.FC<ChildPughViewProps> = ({ embedded = false }) => {
  const state = usePatientState();
  const { dispatch, patchPatient, prefs } = usePatientActions();
  const [showWestHaven, setShowWestHaven] = useState(false);

  const result = useMemo(() => evaluateChildPughFromPatient(state), [state]);
  const visual = RISK_VISUAL_MAP[result.riskLevel];
  const RiskIcon = visual.Icon;

  const tbilTiers = getTbilTierLabels(state.tbilUnit, state.cholestatic);
  const albTiers = getAlbTierLabels(state.albUnit);
  const coagTiers = getCoagTierLabels(state.coagulationMode);

  const tbilWarning = getPlausibilityWarning('tbil', state.tbil, state.tbilUnit);
  const albWarning = getPlausibilityWarning('alb', state.alb, state.albUnit);
  const coagWarning =
    state.coagulationMode === 'inr'
      ? getPlausibilityWarning('inr', state.inr)
      : null;

  const handleToggleCholestatic = () => {
    void triggerHaptic(prefs.hapticsEnabled);
    const nextCholestatic = !state.cholestatic;
    const synced = syncTbilScoreFromInput(
      state.tbil,
      state.cpTbilPoints,
      state.tbilUnit,
      nextCholestatic
    );
    patchPatient({
      cholestatic: nextCholestatic,
      cpTbilPoints: synced.points,
    });
  };

  const handleTbilValueChange = (val: string) => {
    const synced = syncTbilScoreFromInput(
      val,
      result.breakdown.tbil,
      state.tbilUnit,
      state.cholestatic
    );
    patchPatient({ tbil: val, cpTbilPoints: synced.points });
  };

  const handleTbilPointClick = (pts: ChildPughPoints) => {
    void triggerHaptic(prefs.hapticsEnabled);
    const synced = syncTbilInputFromScore(
      pts,
      state.tbil,
      state.tbilUnit,
      state.cholestatic
    );
    patchPatient({
      cpTbilPoints: synced.points,
      tbil: synced.numericValue === null ? '' : state.tbil,
    });
  };

  const handleAlbValueChange = (val: string) => {
    const synced = syncAlbScoreFromInput(val, result.breakdown.alb, state.albUnit);
    patchPatient({ alb: val, cpAlbPoints: synced.points });
  };

  const handleAlbPointClick = (pts: ChildPughPoints) => {
    void triggerHaptic(prefs.hapticsEnabled);
    const synced = syncAlbInputFromScore(pts, state.alb, state.albUnit);
    patchPatient({
      cpAlbPoints: synced.points,
      alb: synced.numericValue === null ? '' : state.alb,
    });
  };

  const handleCoagModeChange = (nextMode: CoagulationMode) => {
    void triggerHaptic(prefs.hapticsEnabled);
    const activeVal = nextMode === 'inr' ? state.inr : state.ptProlong;
    const synced = syncCoagulationScoreFromInput(
      activeVal,
      result.breakdown.coagulation,
      nextMode
    );
    patchPatient({
      coagulationMode: nextMode,
      cpCoagPoints: synced.points,
    });
  };

  const handleCoagValueChange = (val: string) => {
    const synced = syncCoagulationScoreFromInput(
      val,
      result.breakdown.coagulation,
      state.coagulationMode
    );
    if (state.coagulationMode === 'inr') {
      patchPatient({ inr: val, cpCoagPoints: synced.points });
    } else {
      patchPatient({ ptProlong: val, cpCoagPoints: synced.points });
    }
  };

  const handleCoagPointClick = (pts: ChildPughPoints) => {
    void triggerHaptic(prefs.hapticsEnabled);
    const activeVal = state.coagulationMode === 'inr' ? state.inr : state.ptProlong;
    const synced = syncCoagulationInputFromScore(
      pts,
      activeVal,
      state.coagulationMode
    );
    if (state.coagulationMode === 'inr') {
      patchPatient({
        cpCoagPoints: synced.points,
        inr: synced.numericValue === null ? '' : state.inr,
      });
    } else {
      patchPatient({
        cpCoagPoints: synced.points,
        ptProlong: synced.numericValue === null ? '' : state.ptProlong,
      });
    }
  };

  const bedPrefix = state.bedLabel.trim() ? `[${state.bedLabel.trim()}] ` : '';

  const renderTierSelector = (
    labels: [string, string, string],
    currentPoints: ChildPughPoints,
    onSelect: (pts: ChildPughPoints) => void,
    syncedByLab: boolean
  ) => (
    <div className="mt-2.5">
      <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span>{syncedByLab ? '已由化验值自动判定（点按其他档位可改为手选）' : '无化验值时可直接点选分值档位'}</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5" role="radiogroup">
        {([1, 2, 3] as ChildPughPoints[]).map((pts, idx) => {
          const active = currentPoints === pts;
          return (
            <button
              key={pts}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelect(pts)}
              className={`min-h-[44px] rounded-xl border px-2 py-1.5 text-center transition-all active:scale-[0.98] ${
                active
                  ? 'border-sky-500 bg-sky-50 text-sky-900 ring-1 ring-sky-500/30 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-100'
                  : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300'
              }`}
            >
              <div className="tabular-nums text-xs font-bold">{pts} 分</div>
              <div className="tabular-nums mt-0.5 text-[11px] opacity-80">
                {labels[idx]}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const westHavenHelper = (
    <div>
      <button
        type="button"
        onClick={() => {
          void triggerHaptic(prefs.hapticsEnabled);
          setShowWestHaven((prev) => !prev);
        }}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/80 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        <BookOpen className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
        <span>West-Haven 0~4 期分期速查</span>
        {showWestHaven ? (
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>

      {showWestHaven && (
        <div className="mt-2.5 space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/90 p-2.5 dark:border-slate-700/80 dark:bg-slate-800/70">
          {WEST_HAVEN_GUIDE.map((item) => (
            <div
              key={item.stage}
              className="rounded-lg bg-white/90 px-2.5 py-2 text-xs dark:bg-slate-900/75"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800 dark:text-slate-100">
                  {item.stage} · {item.title}
                </span>
                <span className="tabular-nums shrink-0 rounded-md bg-sky-100 px-1.5 py-0.5 text-[11px] font-bold text-sky-800 dark:bg-sky-900/60 dark:text-sky-200">
                  计 {item.points} 分
                </span>
              </div>
              <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                {item.manifestation}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                体征：{item.signs}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className={embedded ? 'space-y-3' : 'space-y-3.5 pb-32'}>
      {/* 联评模式顶部紧凑结果卡 */}
      {embedded && (
        <div
          className={`rounded-2xl border p-3.5 transition-colors ${visual.barBg} ${visual.border}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <RiskIcon className={`h-5 w-5 shrink-0 ${visual.accentText}`} />
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Child-Pugh 肝功能分级
                  </span>
                  <span
                    className={`tabular-nums rounded-full border px-2 py-0.5 text-xs font-bold ${visual.pillBg}`}
                  >
                    {result.totalScore} 分 · {result.gradeLabel}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {result.prognosisSummary}
                </p>
              </div>
            </div>
          </div>

          {/* 化验同步明细 */}
          <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
            <span className="rounded-md bg-white/80 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
              脑病 {result.breakdown.encephalopathy}分
            </span>
            <span className="rounded-md bg-white/80 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
              腹水 {result.breakdown.ascites}分
            </span>
            <span className="rounded-md bg-white/80 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
              TBil {result.breakdown.tbil}分{result.syncedFromLabs.tbil ? ' · 同步' : ''}
            </span>
            <span className="rounded-md bg-white/80 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
              Alb {result.breakdown.alb}分{result.syncedFromLabs.alb ? ' · 同步' : ''}
            </span>
            <span className="rounded-md bg-white/80 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
              {state.coagulationMode === 'inr' ? 'INR' : 'PT延长'} {result.breakdown.coagulation}分
              {result.syncedFromLabs.coagulation ? ' · 同步' : ''}
            </span>
          </div>
        </div>
      )}

      {/* PBC / PSC 胆汁淤积模式切换条 */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            <span>PBC / PSC 胆汁淤积模式</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {state.cholestatic
              ? `已启用：TBil 界值放宽为 ${tbilTiers.join(' / ')} ${state.tbilUnit === 'umol/L' ? 'μmol/L' : 'mg/dL'}`
              : '常规肝病标准（原发性胆汁性/硬化性胆管炎请开启）'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={state.cholestatic}
          onClick={handleToggleCholestatic}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
            state.cholestatic
              ? 'bg-amber-500 dark:bg-amber-400'
              : 'bg-slate-300 dark:bg-slate-700'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              state.cholestatic ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* 1. 肝性脑病（含 West-Haven 0~4 期速查） */}
      <OptionScoreCard<ChildPughPoints>
        title="肝性脑病"
        subtitle="参考 West-Haven 分期标准"
        badge={`${result.breakdown.encephalopathy} 分`}
        columns={3}
        value={state.cpEncephalopathy}
        onChange={(pts) => {
          void triggerHaptic(prefs.hapticsEnabled);
          patchPatient({ cpEncephalopathy: pts });
        }}
        options={ENCEPHALOPATHY_OPTIONS.map((opt) => ({
          value: opt.points,
          label: opt.label,
          desc: opt.description,
          pointsLabel: `${opt.points}分`,
        }))}
        extraContent={westHavenHelper}
      />

      {/* 2. 腹水 */}
      <OptionScoreCard<ChildPughPoints>
        title="腹水"
        subtitle="体格检查或超声评估"
        badge={`${result.breakdown.ascites} 分`}
        columns={3}
        value={state.cpAscites}
        onChange={(pts) => {
          void triggerHaptic(prefs.hapticsEnabled);
          patchPatient({ cpAscites: pts });
        }}
        options={ASCITES_OPTIONS.map((opt) => ({
          value: opt.points,
          label: opt.label,
          desc: opt.description,
          pointsLabel: `${opt.points}分`,
        }))}
      />

      {/* 3~5. 生化指标区：单评分模式完整展示 LabInputField + 双向同步档位；联评模式仅在缺失时给出手选档位兜底 */}
      {!embedded ? (
        <>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <LabInputField
              label="总胆红素（TBil）"
              sublabel={state.cholestatic ? 'PBC/PSC 胆汁淤积界值' : '常规肝病界值'}
              value={state.tbil}
              onChange={handleTbilValueChange}
              unit={state.tbilUnit}
              units={TBIL_UNITS}
              onUnitChange={(u) =>
                dispatch({ type: 'SET_TBIL_UNIT', unit: u as TbilUnit })
              }
              placeholder={state.tbilUnit === 'umol/L' ? '如 42.0' : '如 2.5'}
              synced={result.syncedFromLabs.tbil}
              warning={tbilWarning}
              rightBadge={`${result.breakdown.tbil} 分`}
              className="border-0 p-0 shadow-none dark:bg-transparent"
            />
            {renderTierSelector(
              tbilTiers,
              result.breakdown.tbil,
              handleTbilPointClick,
              result.syncedFromLabs.tbil
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <LabInputField
              label="血清白蛋白（Alb）"
              sublabel="反映肝脏合成储备"
              value={state.alb}
              onChange={handleAlbValueChange}
              unit={state.albUnit}
              units={ALB_UNITS}
              onUnitChange={(u) =>
                dispatch({ type: 'SET_ALB_UNIT', unit: u as AlbUnit })
              }
              placeholder={state.albUnit === 'g/L' ? '如 32.0' : '如 3.2'}
              synced={result.syncedFromLabs.alb}
              warning={albWarning}
              rightBadge={`${result.breakdown.alb} 分`}
              className="border-0 p-0 shadow-none dark:bg-transparent"
            />
            {renderTierSelector(
              albTiers,
              result.breakdown.alb,
              handleAlbPointClick,
              result.syncedFromLabs.alb
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <LabInputField
              label={state.coagulationMode === 'inr' ? '国际标准化比值（INR）' : 'PT 延长秒数'}
              sublabel="华法林等抗凝药会干扰凝血计分"
              value={state.coagulationMode === 'inr' ? state.inr : state.ptProlong}
              onChange={handleCoagValueChange}
              unit={state.coagulationMode}
              units={COAG_MODES}
              onUnitChange={(m) => handleCoagModeChange(m as CoagulationMode)}
              placeholder={state.coagulationMode === 'inr' ? '如 1.45' : '如 3.5'}
              synced={result.syncedFromLabs.coagulation}
              warning={coagWarning}
              rightBadge={`${result.breakdown.coagulation} 分`}
              className="border-0 p-0 shadow-none dark:bg-transparent"
            />
            {renderTierSelector(
              coagTiers,
              result.breakdown.coagulation,
              handleCoagPointClick,
              result.syncedFromLabs.coagulation
            )}
            <div className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-amber-50/90 px-2.5 py-2 text-[11px] leading-relaxed text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>使用华法林/抗凝药物者 INR 不反映真实肝合成功能，需结合临床判读。</span>
            </div>
          </div>

          <GuidelineCard guidelines={CHILD_PUGH_GUIDELINES} />

          <ResultStickyBar
            riskLevel={result.riskLevel}
            primaryScore={result.totalScore}
            primaryUnit="分"
            gradeLabel={`Child-Pugh ${result.gradeLabel}`}
            subtitle={result.prognosisSummary}
            badges={[
              `脑病 ${result.breakdown.encephalopathy}`,
              `腹水 ${result.breakdown.ascites}`,
              `TBil ${result.breakdown.tbil}`,
              `Alb ${result.breakdown.alb}`,
              `${state.coagulationMode === 'inr' ? 'INR' : 'PT'} ${result.breakdown.coagulation}`,
            ]}
            onCopyFull={() => `${bedPrefix}${result.summary.fullLine}`}
            onCopyShort={() => `${bedPrefix}${result.summary.shortLine}`}
            hapticsEnabled={prefs.hapticsEnabled}
          />
        </>
      ) : (
        /* 联评模式：若顶部公共化验单暂未录入 TBil/Alb/INR，允许在此快速手选档位 */
        (!result.syncedFromLabs.tbil ||
          !result.syncedFromLabs.alb ||
          !result.syncedFromLabs.coagulation) && (
          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3 dark:border-slate-800 dark:bg-slate-900/90">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Info className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
              <span>未录入化验值项目（可直接在上方录入，或在此快速点选档位）</span>
            </div>
            <div className="mt-2.5 space-y-3">
              {!result.syncedFromLabs.tbil && (
                <div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    TBil 分值档位（{state.tbilUnit === 'umol/L' ? 'μmol/L' : 'mg/dL'}）
                  </div>
                  {renderTierSelector(
                    tbilTiers,
                    result.breakdown.tbil,
                    handleTbilPointClick,
                    false
                  )}
                </div>
              )}
              {!result.syncedFromLabs.alb && (
                <div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Alb 分值档位（{state.albUnit}）
                  </div>
                  {renderTierSelector(
                    albTiers,
                    result.breakdown.alb,
                    handleAlbPointClick,
                    false
                  )}
                </div>
              )}
              {!result.syncedFromLabs.coagulation && (
                <div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {state.coagulationMode === 'inr' ? 'INR' : 'PT 延长'} 分值档位
                  </div>
                  {renderTierSelector(
                    coagTiers,
                    result.breakdown.coagulation,
                    handleCoagPointClick,
                    false
                  )}
                </div>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
};

export default ChildPughView;
