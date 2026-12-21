import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  LabInputField,
  PatientBar,
  RISK_VISUAL_MAP,
  ResultStickyBar,
  type ResultStickyItem,
} from '../components/primitives';
import {
  usePatientActions,
  usePatientState,
  type PatientState,
} from '../core/patientStore';
import { buildBundleSummary, getHighestRiskLevel } from '../core/summary';
import type {
  AlbUnit,
  CrUnit,
  HbUnit,
  RiskLevel,
  Sex,
  SharedLabKey,
  SummaryFragment,
  TbilUnit,
  UreaUnit,
} from '../core/types';
import { getPlausibilityWarning } from '../core/units';
import { triggerHaptic } from '../platform/native';
import { getBundleById } from '../registry/bundles';
import { getScoreById } from '../registry/scores';
import { evaluateBundleScore } from './bundleEvaluator';

export interface BundlePageProps {
  bundleId: string;
  onGoHome: () => void;
  onOpenPatientSheet: () => void;
}

const TBIL_UNITS = [
  { value: 'umol/L', label: 'μmol/L' },
  { value: 'mg/dL', label: 'mg/dL' },
];
const ALB_UNITS = [
  { value: 'g/L', label: 'g/L' },
  { value: 'g/dL', label: 'g/dL' },
];
const CR_UNITS = [
  { value: 'umol/L', label: 'μmol/L' },
  { value: 'mg/dL', label: 'mg/dL' },
];
const UREA_UNITS = [
  { value: 'mmol/L', label: 'Urea mmol/L' },
  { value: 'mg/dL', label: 'BUN mg/dL' },
];
const HB_UNITS = [
  { value: 'g/L', label: 'g/L' },
  { value: 'g/dL', label: 'g/dL' },
];

const EmbeddedFallback: React.FC = () => (
  <div className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70" />
);

export const BundlePage: React.FC<BundlePageProps> = ({
  bundleId,
  onGoHome,
  onOpenPatientSheet,
}) => {
  const patient = usePatientState();
  const { dispatch, patchPatient, filledCount, prefs } = usePatientActions();
  const bundle = getBundleById(bundleId);

  const [sharedOpen, setSharedOpen] = useState(true);
  const [expandedScores, setExpandedScores] = useState<Record<string, boolean>>({});

  // 切换组合包时默认全部展开
  useEffect(() => {
    if (!bundle) return;
    const next: Record<string, boolean> = {};
    for (const id of bundle.scoreIds) {
      next[id] = true;
    }
    setExpandedScores(next);
  }, [bundle]);

  // 基于 PatientState 实时调用各评分纯函数计算全部 SummaryFragment（无重复状态）
  const evaluatedItems = useMemo(() => {
    if (!bundle) return [];
    return bundle.scoreIds.map((scoreId) => evaluateBundleScore(scoreId, patient));
  }, [bundle, patient]);

  const fragments: SummaryFragment[] = useMemo(
    () => evaluatedItems.map((item) => item.summary),
    [evaluatedItems]
  );

  const stickyItems: ResultStickyItem[] = useMemo(
    () =>
      evaluatedItems.map((item) => ({
        id: item.scoreId,
        label: item.badgeLabel,
        valueText: item.valueText,
        riskLevel: item.riskLevel,
        detail: item.summary.fullLine,
      })),
    [evaluatedItems]
  );

  const highestRisk: RiskLevel = useMemo(
    () => getHighestRiskLevel(fragments.map((f) => f.riskLevel)),
    [fragments]
  );

  const completedCount = useMemo(
    () => fragments.filter((f) => f.complete).length,
    [fragments]
  );

  const evalMap = useMemo(
    () => Object.fromEntries(evaluatedItems.map((item) => [item.scoreId, item])),
    [evaluatedItems]
  );

  if (!bundle) {
    return (
      <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 pt-safe backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
          <div className="mx-auto flex max-w-lg items-center gap-2 px-3 py-2.5">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="返回首页"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="text-base font-bold">未找到联评组合包</h1>
          </div>
        </header>
        <main className="mx-auto max-w-lg px-4 py-12 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            组合包标识 “{bundleId}” 不存在。
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-teal-600 px-5 text-sm font-bold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
          >
            返回 GastroScore 首页
          </button>
        </main>
      </div>
    );
  }

  // 统计公共录入区已填进度
  const countableSharedKeys = bundle.sharedKeys.filter(
    (k) => k !== 'sex' && k !== 'dialysis'
  );
  const sharedFilledCount = countableSharedKeys.filter((k) => {
    const val = patient[k as keyof PatientState];
    return typeof val === 'string' && val.trim() !== '';
  }).length;

  const toggleScoreSection = (scoreId: string) => {
    void triggerHaptic(prefs.hapticsEnabled);
    setExpandedScores((prev) => ({
      ...prev,
      [scoreId]: !(prev[scoreId] ?? true),
    }));
  };

  const renderSharedControl = (key: SharedLabKey): React.ReactNode => {
    switch (key) {
      case 'tbil':
        return (
          <LabInputField
            key="tbil"
            label="总胆红素 (TBil)"
            value={patient.tbil}
            onChange={(val) => patchPatient({ tbil: val })}
            unit={patient.tbilUnit}
            units={TBIL_UNITS}
            onUnitChange={(u) => dispatch({ type: 'SET_TBIL_UNIT', unit: u as TbilUnit })}
            placeholder={patient.tbilUnit === 'umol/L' ? '如 34.2' : '如 2.0'}
            synced={patient.tbil.trim() !== ''}
          />
        );
      case 'alb':
        return (
          <LabInputField
            key="alb"
            label="白蛋白 (Alb)"
            value={patient.alb}
            onChange={(val) => patchPatient({ alb: val })}
            unit={patient.albUnit}
            units={ALB_UNITS}
            onUnitChange={(u) => dispatch({ type: 'SET_ALB_UNIT', unit: u as AlbUnit })}
            placeholder={patient.albUnit === 'g/L' ? '如 32' : '如 3.2'}
            synced={patient.alb.trim() !== ''}
            warning={getPlausibilityWarning('alb', patient.alb, patient.albUnit)}
          />
        );
      case 'inr':
        return (
          <LabInputField
            key="inr"
            label="凝血 INR"
            sublabel={
              patient.coagulationMode === 'pt_prolong'
                ? '当前 Child-Pugh 为 PT 延长模式，录入 INR 将自动用于 MELD / AIMS65'
                : undefined
            }
            value={patient.inr}
            onChange={(val) =>
              patchPatient({
                inr: val,
                ...(val.trim() !== '' && patient.coagulationMode === 'pt_prolong'
                  ? { coagulationMode: 'inr' }
                  : {}),
              })
            }
            unit="INR"
            placeholder="如 1.45"
            synced={patient.inr.trim() !== ''}
            warning={getPlausibilityWarning('inr', patient.inr)}
            extraAction={
              patient.coagulationMode === 'pt_prolong' ? (
                <button
                  type="button"
                  onClick={() => patchPatient({ coagulationMode: 'inr' })}
                  className="rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-200 dark:bg-amber-900/60 dark:text-amber-200"
                >
                  切回 INR 模式
                </button>
              ) : undefined
            }
          />
        );
      case 'cr':
        return (
          <LabInputField
            key="cr"
            label="血肌酐 (Cr)"
            value={patient.cr}
            onChange={(val) => patchPatient({ cr: val })}
            unit={patient.crUnit}
            units={CR_UNITS}
            onUnitChange={(u) => dispatch({ type: 'SET_CR_UNIT', unit: u as CrUnit })}
            placeholder={patient.crUnit === 'umol/L' ? '如 88' : '如 1.0'}
            synced={patient.cr.trim() !== ''}
            warning={getPlausibilityWarning('cr', patient.cr, patient.crUnit)}
          />
        );
      case 'na':
        return (
          <LabInputField
            key="na"
            label="血钠 (Na⁺)"
            sublabel="MELD-Na / MELD 3.0 截断区间 125~137 mmol/L"
            value={patient.na}
            onChange={(val) => patchPatient({ na: val })}
            unit="mmol/L"
            placeholder="如 137"
            synced={patient.na.trim() !== ''}
            warning={getPlausibilityWarning('na', patient.na)}
          />
        );
      case 'ast':
        return (
          <LabInputField
            key="ast"
            label="AST"
            value={patient.ast}
            onChange={(val) => patchPatient({ ast: val })}
            unit="U/L"
            placeholder="如 68"
            synced={patient.ast.trim() !== ''}
          />
        );
      case 'alt':
        return (
          <LabInputField
            key="alt"
            label="ALT"
            value={patient.alt}
            onChange={(val) => patchPatient({ alt: val })}
            unit="U/L"
            placeholder="如 54"
            synced={patient.alt.trim() !== ''}
          />
        );
      case 'plt':
        return (
          <LabInputField
            key="plt"
            label="血小板 (PLT)"
            value={patient.plt}
            onChange={(val) => patchPatient({ plt: val })}
            unit="×10⁹/L"
            placeholder="如 125"
            synced={patient.plt.trim() !== ''}
            warning={getPlausibilityWarning('plt', patient.plt)}
          />
        );
      case 'urea':
        return (
          <LabInputField
            key="urea"
            label="尿素 / 尿素氮 (Urea / BUN)"
            sublabel="1 mmol/L Urea = 2.801 mg/dL BUN，切换单位自动换算"
            value={patient.urea}
            onChange={(val) => patchPatient({ urea: val })}
            unit={patient.ureaUnit}
            units={UREA_UNITS}
            onUnitChange={(u) => dispatch({ type: 'SET_UREA_UNIT', unit: u as UreaUnit })}
            placeholder={patient.ureaUnit === 'mmol/L' ? '如 8.5' : '如 24'}
            synced={patient.urea.trim() !== ''}
          />
        );
      case 'hb':
        return (
          <LabInputField
            key="hb"
            label="血红蛋白 (Hb)"
            value={patient.hb}
            onChange={(val) => patchPatient({ hb: val })}
            unit={patient.hbUnit}
            units={HB_UNITS}
            onUnitChange={(u) => dispatch({ type: 'SET_HB_UNIT', unit: u as HbUnit })}
            placeholder={patient.hbUnit === 'g/L' ? '如 95' : '如 9.5'}
            synced={patient.hb.trim() !== ''}
            warning={getPlausibilityWarning('hb', patient.hb, patient.hbUnit)}
          />
        );
      case 'sbp':
        return (
          <LabInputField
            key="sbp"
            label="收缩压 (SBP)"
            value={patient.sbp}
            onChange={(val) => patchPatient({ sbp: val })}
            unit="mmHg"
            inputMode="numeric"
            placeholder="如 105"
            synced={patient.sbp.trim() !== ''}
          />
        );
      case 'hr':
        return (
          <LabInputField
            key="hr"
            label="心率 (HR)"
            value={patient.hr}
            onChange={(val) => patchPatient({ hr: val })}
            unit="次/分"
            inputMode="numeric"
            placeholder="如 98"
            synced={patient.hr.trim() !== ''}
          />
        );
      case 'pao2':
        return (
          <LabInputField
            key="pao2"
            label="动脉氧分压 (PaO₂)"
            value={patient.pao2}
            onChange={(val) => patchPatient({ pao2: val })}
            unit="mmHg"
            placeholder="如 82"
            synced={patient.pao2.trim() !== ''}
          />
        );
      case 'fio2':
        return (
          <LabInputField
            key="fio2"
            label="吸氧浓度 (FiO₂)"
            sublabel="支持小数（0.21~1.0）或百分比（21~100%）"
            value={patient.fio2}
            onChange={(val) => patchPatient({ fio2: val })}
            unit="小数/%"
            placeholder="如 0.21 或 40"
            synced={patient.fio2.trim() !== ''}
            warning={getPlausibilityWarning('fio2', patient.fio2)}
          />
        );
      case 'age':
        return (
          <LabInputField
            key="age"
            label="年龄"
            value={patient.age}
            onChange={(val) => patchPatient({ age: val })}
            unit="岁"
            inputMode="numeric"
            placeholder="如 62"
            synced={patient.age.trim() !== ''}
            warning={getPlausibilityWarning('age', patient.age)}
          />
        );
      case 'sex':
        return (
          <div
            key="sex"
            className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                性别
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                MELD 3.0 / GBS 界值联动
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="患者性别"
              className="mt-2.5 grid grid-cols-2 gap-2"
            >
              {(
                [
                  { value: 'male', label: '男' },
                  { value: 'female', label: '女' },
                ] as Array<{ value: Sex; label: string }>
              ).map((item) => {
                const selected = patient.sex === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      void triggerHaptic(prefs.hapticsEnabled);
                      patchPatient({ sex: item.value });
                    }}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold transition-all active:scale-[0.98] ${
                      selected
                        ? 'border-teal-500 bg-teal-50 text-teal-800 ring-1 ring-teal-500/25 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-200'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300'
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      case 'dialysis':
        return (
          <button
            key="dialysis"
            type="button"
            role="switch"
            aria-checked={patient.dialysis}
            onClick={() => {
              void triggerHaptic(prefs.hapticsEnabled);
              patchPatient({ dialysis: !patient.dialysis });
            }}
            className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
              patient.dialysis
                ? 'border-amber-400 bg-amber-50/90 dark:border-amber-600 dark:bg-amber-950/45'
                : 'border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                近 7 天透析 ≥2 次或 24h CVVHD
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                勾选后 MELD 肌酐强制取 4.0 mg/dL，MELD 3.0 强制取 3.0 mg/dL
              </p>
            </div>
            <span
              aria-hidden="true"
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                patient.dialysis
                  ? 'bg-amber-500 dark:bg-amber-500'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  patient.dialysis ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* 吸顶顶栏 */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 pt-safe backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-lg items-center gap-2 px-3 py-2">
          <button
            type="button"
            onClick={() => {
              void triggerHaptic(prefs.hapticsEnabled);
              onGoHome();
            }}
            aria-label="返回首页"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-slate-100 active:scale-95 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-0.5 rounded-md bg-teal-600 px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-teal-500 dark:text-slate-950">
                <Layers className="h-2.5 w-2.5" aria-hidden="true" />
                联评
              </span>
              <h1 className="truncate text-[15px] font-bold text-slate-900 dark:text-white">
                {bundle.name}
              </h1>
            </div>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {bundle.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              void triggerHaptic(prefs.hapticsEnabled);
              onOpenPatientSheet();
            }}
            aria-label={`打开患者化验池，已录 ${filledCount} 项`}
            className={`flex h-11 shrink-0 items-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition-colors active:scale-95 ${
              filledCount > 0
                ? 'border-cyan-300 bg-cyan-50 text-cyan-800 hover:bg-cyan-100 dark:border-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-200'
                : 'border-slate-200/90 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{filledCount > 0 ? filledCount : '化验池'}</span>
          </button>
        </div>
      </header>

      {/* 页面主体（底部留足 pb-44 避免被吸底联评结果栏遮挡） */}
      <main className="mx-auto max-w-lg space-y-4 px-4 pb-44 pt-3">
        <PatientBar onOpenSheet={onOpenPatientSheet} />

        {/* 去重公共化验与体征录入区 */}
        <section
          aria-label="公共化验与体征录入区"
          className="overflow-hidden rounded-2xl border border-teal-200/80 bg-white shadow-sm dark:border-teal-800/70 dark:bg-slate-900"
        >
          <button
            type="button"
            onClick={() => setSharedOpen((prev) => !prev)}
            aria-expanded={sharedOpen}
            className="flex min-h-[52px] w-full items-center justify-between gap-2 border-b border-slate-100 bg-teal-50/70 px-4 py-3 text-left transition-colors hover:bg-teal-50 dark:border-slate-800 dark:bg-teal-950/35 dark:hover:bg-teal-950/50"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400"
                  aria-hidden="true"
                />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  公共化验与体征（去重一次录入）
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                实时同步下方 {bundle.scoreIds.length} 项评分与患者共享池
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="tabular-nums rounded-full bg-teal-600/15 px-2.5 py-0.5 text-xs font-bold text-teal-800 dark:bg-teal-400/15 dark:text-teal-200">
                {sharedFilledCount}/{countableSharedKeys.length}
              </span>
              {sharedOpen ? (
                <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
              )}
            </div>
          </button>

          {sharedOpen && (
            <div className="space-y-2.5 p-3.5">
              {bundle.sharedKeys.map((key) => renderSharedControl(key))}
            </div>
          )}
        </section>

        {/* 分段展示该组合包内各评分卡片（默认展开，可折叠） */}
        <section aria-label="组合包各评分详情" className="space-y-3">
          {bundle.scoreIds.map((scoreId, idx) => {
            const meta = getScoreById(scoreId);
            if (!meta) return null;
            const ScoreComponent = meta.component;
            const isExpanded = expandedScores[scoreId] ?? true;
            const evalItem = evalMap[scoreId];
            const itemVisual = RISK_VISUAL_MAP[evalItem?.riskLevel ?? 'neutral'];

            return (
              <div
                key={scoreId}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() => toggleScoreSection(scoreId)}
                  aria-expanded={isExpanded}
                  className="flex min-h-[54px] w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="tabular-nums flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900 dark:text-slate-50">
                        {meta.name}
                      </h3>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {evalItem && (
                      <span
                        className={`tabular-nums inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${itemVisual.pillBg}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${itemVisual.dotBg}`}
                          aria-hidden="true"
                        />
                        <span>{evalItem.valueText}</span>
                      </span>
                    )}
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-950/40">
                    <Suspense fallback={<EmbeddedFallback />}>
                      <ScoreComponent embedded={true} />
                    </Suspense>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* 底部免责声明 */}
        <footer className="px-2 pt-2 text-center">
          <p className="text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
            100% 本地离线运算 · 零患者数据上传 · 仅供临床医务人员参考，不作为独立诊疗依据
          </p>
        </footer>
      </main>

      {/* 底部统一联评吸底结果栏 */}
      <ResultStickyBar
        riskLevel={highestRisk}
        gradeLabel={`${bundle.shortName} · 已完成 ${completedCount}/${fragments.length} 项`}
        items={stickyItems}
        onCopyFull={() =>
          buildBundleSummary(bundle.name, fragments, 'full', patient.bedLabel)
        }
        onCopyShort={() =>
          buildBundleSummary(bundle.name, fragments, 'short', patient.bedLabel)
        }
        copyDisabled={completedCount === 0}
        copyLabel="复制合并病历"
        hapticsEnabled={prefs.hapticsEnabled}
      />
    </div>
  );
};
