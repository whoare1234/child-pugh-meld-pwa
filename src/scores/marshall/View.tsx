import React, { useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Info, Wind } from 'lucide-react';
import {
  GuidelineCard,
  LabInputField,
  OptionScoreCard,
  ResultStickyBar,
  RISK_VISUAL_MAP,
} from '../../components/primitives';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import type { CrUnit } from '../../core/types';
import { getPlausibilityWarning } from '../../core/units';
import {
  calculateMarshall,
  isSbpHypotensive,
  MARSHALL_CV_OPTIONS,
  type MarshallCvState,
} from './logic';
import { MARSHALL_GUIDELINES } from './meta';

export interface MarshallViewProps {
  embedded?: boolean;
}

const CR_UNITS: { value: CrUnit; label: string }[] = [
  { value: 'umol/L', label: 'μmol/L' },
  { value: 'mg/dL', label: 'mg/dL' },
];

export const MarshallView: React.FC<MarshallViewProps> = ({ embedded = false }) => {
  const patient = usePatientState();
  const { dispatch, patchPatient, prefs } = usePatientActions();
  const [showEmbeddedAbg, setShowEmbeddedAbg] = useState(false);

  const result = useMemo(
    () =>
      calculateMarshall({
        pao2: patient.pao2,
        fio2: patient.fio2,
        cr: patient.cr,
        crUnit: patient.crUnit,
        cvState: patient.marshallCvState,
      }),
    [
      patient.pao2,
      patient.fio2,
      patient.cr,
      patient.crUnit,
      patient.marshallCvState,
    ]
  );

  const fio2Warning = useMemo(
    () => getPlausibilityWarning('fio2', patient.fio2),
    [patient.fio2]
  );
  const crWarning = useMemo(
    () => getPlausibilityWarning('cr', patient.cr, patient.crUnit),
    [patient.cr, patient.crUnit]
  );
  const sbpHypotensive = useMemo(() => isSbpHypotensive(patient.sbp), [patient.sbp]);

  const visual = RISK_VISUAL_MAP[result.riskLevel];
  const RiskIcon = visual.Icon;

  const cvOptions = useMemo(
    () =>
      MARSHALL_CV_OPTIONS.map((item) => ({
        value: item.value,
        label: item.label,
        desc: item.desc,
        pointsLabel: `${item.points} 分`,
      })),
    []
  );

  const systemsSummary = [
    {
      key: 'resp',
      name: '呼吸系统',
      points: result.respiratory.points,
      note: result.respiratory.note,
      failed: result.respiratory.points >= 2,
    },
    {
      key: 'renal',
      name: '肾脏系统',
      points: result.renal.points,
      note: result.renal.note,
      failed: result.renal.points >= 2,
    },
    {
      key: 'cv',
      name: '心血管系统',
      points: result.cv.points,
      note: result.cv.label,
      failed: result.cv.points >= 2,
    },
  ];

  return (
    <div className={embedded ? 'space-y-3' : 'space-y-4 pb-36'}>
      {/* 三系统器官衰竭概览与亚特兰大持续时间分型提示 */}
      <div
        className={`rounded-2xl border p-3.5 transition-colors ${visual.barBg} ${visual.border}`}
      >
        <div className="flex items-start gap-2">
          <RiskIcon className={`w-5 h-5 shrink-0 mt-0.5 ${visual.accentText}`} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {embedded ? '改良 Marshall 器官功能评分' : result.gradeLabel}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${visual.pillBg}`}
              >
                {result.complete
                  ? `总分 ${result.totalScore} 分 · ${result.hasOrganFailure ? '存在器官衰竭' : '无器官衰竭'}`
                  : result.gradeLabel}
              </span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
              {result.atlantaTimingNote}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-3">
          {systemsSummary.map((sys) => (
            <div
              key={sys.key}
              className={`rounded-xl border px-2.5 py-2 ${
                sys.failed
                  ? 'border-rose-300 bg-rose-50/90 dark:border-rose-700 dark:bg-rose-950/60'
                  : 'border-slate-200/80 bg-white/80 dark:border-slate-700/80 dark:bg-slate-900/70'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {sys.name}
                </span>
                <span
                  className={`text-xs font-bold ${
                    sys.failed
                      ? 'text-rose-700 dark:text-rose-300'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {sys.points} 分
                </span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {sys.failed ? '≥2 器官衰竭' : sys.note}
              </div>
            </div>
          ))}
        </div>

        {embedded && (
          <button
            type="button"
            onClick={() => setShowEmbeddedAbg((prev) => !prev)}
            className="mt-2.5 w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/75 dark:bg-slate-900/60 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-between"
          >
            <span className="flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              {result.respiratory.evaluated
                ? `呼吸氧合已录：${result.respiratory.note}`
                : '呼吸氧合未录（默认 0 分）· 点此补充血气 PaO₂/FiO₂'}
            </span>
            {showEmbeddedAbg ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>
        )}
      </div>

      {/* 呼吸系统：PaO2 & FiO2（独立模式始终显示；联评模式按需展开） */}
      {(!embedded || showEmbeddedAbg) && (
        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                呼吸系统（PaO₂ / FiO₂）
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                未填血气时默认计 0 分；FiO₂ 自动识别 0.21~1.0 或 21~100%
              </p>
            </div>
            <span
              className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                result.respiratory.points >= 2
                  ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800'
                  : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
              }`}
            >
              {result.respiratory.evaluated
                ? `氧合 ${result.respiratory.ratio} · ${result.respiratory.points} 分`
                : '未评估 · 0 分'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LabInputField
              label="动脉氧分压 (PaO₂)"
              value={patient.pao2}
              onChange={(val) => patchPatient({ pao2: val })}
              unit="mmHg"
              placeholder="选填，如 80"
              synced={patient.pao2.trim() !== ''}
            />
            <LabInputField
              label="吸入氧浓度 (FiO₂)"
              value={patient.fio2}
              onChange={(val) => patchPatient({ fio2: val })}
              unit="小数或%"
              placeholder="如 0.21 或 40"
              synced={patient.fio2.trim() !== ''}
              warning={
                result.respiratory.fio2Invalid
                  ? 'FiO₂ 数值超出合理范围，请输入 0.21~1.0（小数）或 21~100（百分比）。'
                  : fio2Warning
              }
            />
          </div>
        </section>
      )}

      {/* 肾脏系统：Cr（独立模式展示输入框；联评模式由顶部公共化验池录入） */}
      {!embedded && (
        <div className="space-y-2">
          <LabInputField
            label="肾脏系统 · 血肌酐 (Cr)"
            sublabel={
              patient.crUnit === 'umol/L'
                ? '<134→0 · 134~169→1 · 170~310→2 · 311~439→3 · >439→4'
                : '<1.4→0 · 1.4~1.8→1 · 1.9~3.6→2 · 3.6~4.9→3 · >4.9→4'
            }
            value={patient.cr}
            onChange={(val) => patchPatient({ cr: val })}
            units={CR_UNITS}
            unit={patient.crUnit}
            onUnitChange={(u) => dispatch({ type: 'SET_CR_UNIT', unit: u as CrUnit })}
            placeholder={patient.crUnit === 'umol/L' ? '如 185' : '如 2.1'}
            synced={patient.cr.trim() !== ''}
            warning={crWarning}
            rightBadge={
              result.renal.evaluated ? `${result.renal.points} 分` : '待填'
            }
          />
          <div className="flex items-start gap-2 rounded-xl border border-amber-200/90 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>CKD 警示：</strong>基础慢性肾脏病患者不可直接套用绝对肌酐界值，需结合较基线肾功能恶化程度判定。
            </span>
          </div>
        </div>
      )}

      {/* 心血管系统 5 档选择 */}
      <OptionScoreCard<MarshallCvState>
        title="心血管系统（收缩压与血气酸中毒）"
        subtitle="≥ 2 分即判定为心血管系统衰竭"
        badge={`${result.cv.points} 分`}
        options={cvOptions}
        value={patient.marshallCvState}
        onChange={(val) => patchPatient({ marshallCvState: val })}
        columns={1}
        extraContent={
          sbpHypotensive && patient.marshallCvState === 'sbp_ge_90' ? (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 px-3 py-2 text-xs text-amber-900 dark:text-amber-100">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>
                共享池收缩压 SBP 为 <strong>{patient.sbp} mmHg</strong>（&lt; 90），请核对是否应选择低血压对应分档。
              </span>
            </div>
          ) : undefined
        }
      />

      {/* 独立模式下显示指南卡与吸底结果栏 */}
      {!embedded && (
        <>
          <GuidelineCard guidelines={MARSHALL_GUIDELINES} />

          <ResultStickyBar
            riskLevel={result.riskLevel}
            primaryScore={result.complete ? result.totalScore : '--'}
            primaryUnit="/ 12 分"
            gradeLabel={result.gradeLabel}
            subtitle={
              result.hasOrganFailure
                ? '持续 <48h 为 MSAP · 持续 ≥48h 为 SAP'
                : result.atlantaTimingNote
            }
            badges={[
              {
                label: '呼吸',
                value: `${result.respiratory.points}分`,
                riskLevel: result.respiratory.points >= 2 ? 'high' : 'neutral',
              },
              {
                label: '肾脏',
                value: `${result.renal.points}分`,
                riskLevel: result.renal.points >= 2 ? 'high' : 'neutral',
              },
              {
                label: '心血管',
                value: `${result.cv.points}分`,
                riskLevel: result.cv.points >= 2 ? 'high' : 'neutral',
              },
            ]}
            onCopyFull={() => result.summary.fullLine}
            onCopyShort={() => result.summary.shortLine}
            copyDisabled={!result.complete}
            hapticsEnabled={prefs.hapticsEnabled}
            detailContent={
              <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                <p className="font-medium">{result.atlantaTimingNote}</p>
                <p>
                  呼吸：{result.respiratory.note}（{result.respiratory.points} 分）；肾脏：
                  {result.renal.note}（{result.renal.points} 分）；心血管：
                  {result.cv.label}（{result.cv.points} 分）。
                </p>
              </div>
            }
          />
        </>
      )}
    </div>
  );
};

export default MarshallView;
