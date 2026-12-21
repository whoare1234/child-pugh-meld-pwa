import React, { useMemo } from 'react';
import { Activity, Check, Sparkles } from 'lucide-react';
import {
  GuidelineCard,
  LabInputField,
  OptionScoreCard,
  ResultStickyBar,
  RISK_VISUAL_MAP,
} from '../../components/primitives';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import type { UreaUnit } from '../../core/types';
import { getPlausibilityWarning } from '../../core/units';
import {
  BISAP_SIRS_ITEMS,
  calculateBisap,
  isHrSirsPositive,
  type BisapSirsCriteria,
} from './logic';
import { BISAP_GUIDELINES } from './meta';

export interface BisapViewProps {
  embedded?: boolean;
}

const UREA_UNITS: { value: UreaUnit; label: string }[] = [
  { value: 'mmol/L', label: 'Urea mmol/L' },
  { value: 'mg/dL', label: 'BUN mg/dL' },
];

const YES_NO_OPTIONS: { value: boolean; label: string; desc: string; pointsLabel: string }[] = [
  { value: false, label: '无', desc: '未见相关表现', pointsLabel: '0 分' },
  { value: true, label: '有', desc: '符合阳性标准', pointsLabel: '+1 分' },
];

export const BisapView: React.FC<BisapViewProps> = ({ embedded = false }) => {
  const patient = usePatientState();
  const { dispatch, patchPatient, prefs } = usePatientActions();

  const sirs: BisapSirsCriteria = useMemo(
    () => ({
      temp: patient.bisapSirsTemp,
      hr: patient.bisapSirsHr,
      resp: patient.bisapSirsResp,
      wbc: patient.bisapSirsWbc,
    }),
    [
      patient.bisapSirsTemp,
      patient.bisapSirsHr,
      patient.bisapSirsResp,
      patient.bisapSirsWbc,
    ]
  );

  const result = useMemo(
    () =>
      calculateBisap({
        urea: patient.urea,
        ureaUnit: patient.ureaUnit,
        impairedMental: patient.bisapImpairedMental,
        sirs,
        age: patient.age,
        pleuralEffusion: patient.bisapPleuralEffusion,
      }),
    [
      patient.urea,
      patient.ureaUnit,
      patient.bisapImpairedMental,
      sirs,
      patient.age,
      patient.bisapPleuralEffusion,
    ]
  );

  const hrSuggestsSirs = useMemo(() => isHrSirsPositive(patient.hr), [patient.hr]);
  const ageWarning = useMemo(() => getPlausibilityWarning('age', patient.age), [patient.age]);
  const visual = RISK_VISUAL_MAP[result.riskLevel];
  const RiskIcon = visual.Icon;

  const toggleSirsItem = (key: keyof BisapSirsCriteria) => {
    switch (key) {
      case 'temp':
        patchPatient({ bisapSirsTemp: !patient.bisapSirsTemp });
        break;
      case 'hr':
        patchPatient({ bisapSirsHr: !patient.bisapSirsHr });
        break;
      case 'resp':
        patchPatient({ bisapSirsResp: !patient.bisapSirsResp });
        break;
      case 'wbc':
        patchPatient({ bisapSirsWbc: !patient.bisapSirsWbc });
        break;
    }
  };

  return (
    <div className={embedded ? 'space-y-3' : 'space-y-4 pb-36'}>
      {/* 联评嵌入模式下的紧凑结果抬头 */}
      {embedded && (
        <div
          className={`rounded-2xl border p-3.5 transition-colors ${visual.barBg} ${visual.border}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <RiskIcon className={`w-5 h-5 shrink-0 ${visual.accentText}`} />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    BISAP 评分
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${visual.pillBg}`}
                  >
                    {result.complete ? `${result.score} 分 · ${result.gradeLabel}` : result.gradeLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {result.mortalityRef}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
            <span
              className={`px-2 py-0.5 rounded-md border ${
                result.items.bun.valid
                  ? 'bg-cyan-50 border-cyan-200 text-cyan-800 dark:bg-cyan-950/60 dark:border-cyan-800 dark:text-cyan-200'
                  : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-200'
              }`}
            >
              {result.items.bun.valid
                ? `${patient.ureaUnit === 'mg/dL' ? 'BUN' : 'Urea'} ${patient.urea} ${patient.ureaUnit} (+${result.items.bun.points})`
                : '血尿素/BUN 待录入'}
            </span>
            <span
              className={`px-2 py-0.5 rounded-md border ${
                result.items.age.valid
                  ? 'bg-cyan-50 border-cyan-200 text-cyan-800 dark:bg-cyan-950/60 dark:border-cyan-800 dark:text-cyan-200'
                  : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-200'
              }`}
            >
              {result.items.age.valid
                ? `年龄 ${patient.age} 岁 (+${result.items.age.points})`
                : '年龄 待录入'}
            </span>
          </div>
        </div>
      )}

      {/* 独立模式下显示 BUN/Urea 与年龄输入框 */}
      {!embedded && (
        <>
          <LabInputField
            label={patient.ureaUnit === 'mg/dL' ? '尿素氮 (BUN)' : '血尿素 (Urea)'}
            sublabel={`阳性阈值：${result.items.bun.thresholdLabel}（按当前单位直判）`}
            value={patient.urea}
            onChange={(val) => patchPatient({ urea: val })}
            units={UREA_UNITS}
            unit={patient.ureaUnit}
            onUnitChange={(u) =>
              dispatch({ type: 'SET_UREA_UNIT', unit: u as UreaUnit })
            }
            placeholder={patient.ureaUnit === 'mg/dL' ? '如 26' : '如 9.2'}
            synced={patient.urea.trim() !== ''}
            rightBadge={
              result.items.bun.valid ? `+${result.items.bun.points} 分` : '待填'
            }
          />

          <LabInputField
            label="年龄"
            sublabel="阳性阈值：> 60 岁（+1 分）"
            value={patient.age}
            onChange={(val) => patchPatient({ age: val })}
            unit="岁"
            placeholder="如 65"
            synced={patient.age.trim() !== ''}
            warning={ageWarning}
            rightBadge={
              result.items.age.valid ? `+${result.items.age.points} 分` : '待填'
            }
          />
        </>
      )}

      {/* S - SIRS 4 项快速勾选器 */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                SIRS 全身炎症反应标准
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              快速勾选命中条目，满足 ≥ 2 项自动计 +1 分
            </p>
          </div>
          <span
            className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
              result.items.sirs.met
                ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800'
                : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
            }`}
          >
            {result.items.sirs.count}/4 项 · +{result.items.sirs.points} 分
          </span>
        </div>

        {/* 共享池心率 > 90 联动提醒 / 一键同步 */}
        {hrSuggestsSirs && !patient.bisapSirsHr && (
          <button
            type="button"
            onClick={() => patchPatient({ bisapSirsHr: true })}
            className="w-full mb-3 min-h-[44px] px-3 py-2 rounded-xl border border-cyan-300 dark:border-cyan-700 bg-cyan-50/90 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-100 text-xs font-medium flex items-center justify-between gap-2 text-left active:scale-[0.99] transition"
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
              共享池心率为 {patient.hr} 次/分（&gt; 90），建议同步勾选“心率增快”
            </span>
            <span className="shrink-0 font-semibold underline underline-offset-2">
              一键同步
            </span>
          </button>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {BISAP_SIRS_ITEMS.map((item) => {
            const active = sirs[item.key];
            return (
              <button
                key={item.key}
                type="button"
                role="checkbox"
                aria-checked={active}
                onClick={() => toggleSirsItem(item.key)}
                className={`min-h-[52px] px-3 py-2.5 rounded-xl border text-left transition flex items-start gap-2.5 active:scale-[0.99] ${
                  active
                    ? 'border-teal-500 bg-teal-50/80 dark:border-teal-400 dark:bg-teal-950/50'
                    : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70 dark:border-slate-700/80 dark:bg-slate-800/50 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                    active
                      ? 'bg-teal-600 border-teal-600 text-white dark:bg-teal-500 dark:border-teal-500 dark:text-slate-950'
                      : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.label}
                    {item.key === 'hr' && hrSuggestsSirs && active && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-800 dark:bg-cyan-900/70 dark:text-cyan-200">
                        HR {patient.hr}
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.desc}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* I - 意识障碍 */}
      <OptionScoreCard<boolean>
        title="意识障碍 (Impaired Mental Status)"
        subtitle="GCS < 15、嗜睡、定向力障碍、昏睡或昏迷"
        badge={`+${result.items.impairedMental.points} 分`}
        options={YES_NO_OPTIONS}
        value={patient.bisapImpairedMental}
        onChange={(val) => patchPatient({ bisapImpairedMental: val })}
        columns={2}
      />

      {/* P - 胸腔积液 */}
      <OptionScoreCard<boolean>
        title="胸腔积液 (Pleural Effusion)"
        subtitle="胸片、胸部 CT 或床旁超声证实单/双侧胸腔积液"
        badge={`+${result.items.pleuralEffusion.points} 分`}
        options={YES_NO_OPTIONS}
        value={patient.bisapPleuralEffusion}
        onChange={(val) => patchPatient({ bisapPleuralEffusion: val })}
        columns={2}
      />

      {/* 独立模式下显示指南依据与吸底悬浮栏 */}
      {!embedded && (
        <>
          <GuidelineCard guidelines={BISAP_GUIDELINES} />

          <ResultStickyBar
            riskLevel={result.riskLevel}
            primaryScore={result.complete ? result.score : '--'}
            primaryUnit="/ 5 分"
            gradeLabel={result.gradeLabel}
            subtitle={result.mortalityRef}
            badges={[
              {
                label: 'SIRS',
                value: `${result.items.sirs.count}/4`,
                riskLevel: result.items.sirs.met ? 'high' : 'neutral',
              },
            ]}
            onCopyFull={() => result.summary.fullLine}
            onCopyShort={() => result.summary.shortLine}
            copyDisabled={!result.complete}
            hapticsEnabled={prefs.hapticsEnabled}
            detailContent={
              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
                <p className="leading-relaxed">{result.clinicalNote}</p>
                <div className="grid grid-cols-5 gap-1 pt-1 text-center">
                  <div className="rounded-lg bg-white/70 dark:bg-slate-800/70 px-1 py-1.5">
                    <div className="text-[10px] text-slate-500">B 尿素</div>
                    <div className="font-bold">
                      {result.items.bun.valid ? `+${result.items.bun.points}` : '--'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/70 dark:bg-slate-800/70 px-1 py-1.5">
                    <div className="text-[10px] text-slate-500">I 意识</div>
                    <div className="font-bold">+{result.items.impairedMental.points}</div>
                  </div>
                  <div className="rounded-lg bg-white/70 dark:bg-slate-800/70 px-1 py-1.5">
                    <div className="text-[10px] text-slate-500">S SIRS</div>
                    <div className="font-bold">+{result.items.sirs.points}</div>
                  </div>
                  <div className="rounded-lg bg-white/70 dark:bg-slate-800/70 px-1 py-1.5">
                    <div className="text-[10px] text-slate-500">A 年龄</div>
                    <div className="font-bold">
                      {result.items.age.valid ? `+${result.items.age.points}` : '--'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/70 dark:bg-slate-800/70 px-1 py-1.5">
                    <div className="text-[10px] text-slate-500">P 胸水</div>
                    <div className="font-bold">+{result.items.pleuralEffusion.points}</div>
                  </div>
                </div>
              </div>
            }
          />
        </>
      )}
    </div>
  );
};

export default BisapView;
