import React, { useMemo } from 'react';
import { AlertTriangle, Stethoscope } from 'lucide-react';
import {
  GuidelineCard,
  OptionScoreCard,
  ResultStickyBar,
  RISK_VISUAL_MAP,
} from '../../components/primitives';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import {
  calculateMayo,
  MAYO_BLOOD_OPTIONS,
  MAYO_MES_OPTIONS,
  MAYO_PGA_OPTIONS,
  MAYO_STOOL_OPTIONS,
  normalizeMayoEndoscopy,
  type MayoSubscore,
} from './logic';
import { MAYO_GUIDELINES } from './meta';

export interface MayoViewProps {
  embedded?: boolean;
}

export const MayoView: React.FC<MayoViewProps> = ({ embedded = false }) => {
  const patient = usePatientState();
  const { patchPatient, prefs } = usePatientActions();

  const result = useMemo(
    () =>
      calculateMayo({
        stool: patient.mayoStool,
        blood: patient.mayoBlood,
        pga: patient.mayoPga,
        mes: normalizeMayoEndoscopy(patient.mayoEndoscopy),
      }),
    [patient.mayoStool, patient.mayoBlood, patient.mayoPga, patient.mayoEndoscopy]
  );

  const visual = RISK_VISUAL_MAP[result.riskLevel];
  const RiskIcon = visual.Icon;

  const stoolOptions = useMemo(
    () =>
      MAYO_STOOL_OPTIONS.map((item) => ({
        value: item.value,
        label: item.label,
        desc: item.desc,
        pointsLabel: `${item.value} 分`,
      })),
    []
  );

  const bloodOptions = useMemo(
    () =>
      MAYO_BLOOD_OPTIONS.map((item) => ({
        value: item.value,
        label: item.label,
        desc: item.desc,
        pointsLabel: `${item.value} 分`,
      })),
    []
  );

  const pgaOptions = useMemo(
    () =>
      MAYO_PGA_OPTIONS.map((item) => ({
        value: item.value,
        label: item.label,
        desc: item.desc,
        pointsLabel: `${item.value} 分`,
      })),
    []
  );

  const mesOptions = useMemo(
    () =>
      MAYO_MES_OPTIONS.map((item) => ({
        value: item.value,
        label: item.label,
        desc: item.desc,
        pointsLabel: item.value === '' ? '不计分' : `${item.value} 分`,
      })),
    []
  );

  return (
    <div className={embedded ? 'space-y-3' : 'space-y-4 pb-36'}>
      {/* 模式状态与缓解规则关键提示条 */}
      <div
        className={`rounded-2xl border p-3.5 transition-colors ${visual.barBg} ${visual.border}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <RiskIcon className={`w-5 h-5 shrink-0 mt-0.5 ${visual.accentText}`} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {result.mode === 'partial'
                    ? 'Partial Mayo（未行内镜）'
                    : '完整改良 Mayo（含内镜）'}
                </span>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${visual.pillBg}`}
                >
                  {result.totalScore}/{result.maxScore} 分 · {result.gradeLabel}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                {result.clinicalNote}
              </p>
              {result.endoscopicNote && (
                <p className="text-xs text-teal-800 dark:text-teal-300 mt-1 flex items-center gap-1">
                  <Stethoscope className="w-3.5 h-3.5 shrink-0" />
                  <span>{result.endoscopicNote}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 总分=2 但存在单项 2 分不满足临床缓解的防错高亮警示 */}
        {result.subscoreDisqualifiedRemission && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 px-3 py-2 text-xs text-amber-900 dark:text-amber-100">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>缓解标准校验提示：</strong>完整 Mayo 临床缓解须同时满足“总分 ≤ 2 分”且“4 个单项均 ≤ 1 分”。当前存在单项 2 分，已自动判为<strong>轻度活动</strong>。
            </span>
          </div>
        )}
      </div>

      {/* 1. 排便次数 */}
      <OptionScoreCard<MayoSubscore>
        title="排便次数"
        subtitle="与患者平时正常排便次数相比"
        badge={`${patient.mayoStool} 分`}
        options={stoolOptions}
        value={patient.mayoStool}
        onChange={(val) => patchPatient({ mayoStool: val })}
        columns={2}
      />

      {/* 2. 便血 */}
      <OptionScoreCard<MayoSubscore>
        title="便血情况"
        subtitle="按当日最严重一次或整体便血表现评分"
        badge={`${patient.mayoBlood} 分`}
        options={bloodOptions}
        value={patient.mayoBlood}
        onChange={(val) => patchPatient({ mayoBlood: val })}
        columns={2}
      />

      {/* 3. 医师总体评价 PGA */}
      <OptionScoreCard<MayoSubscore>
        title="医师总体评价 (PGA)"
        subtitle="综合腹痛、一般状况、查体及患者主诉的整体判断"
        badge={`${patient.mayoPga} 分`}
        options={pgaOptions}
        value={patient.mayoPga}
        onChange={(val) => patchPatient({ mayoPga: val })}
        columns={2}
      />

      {/* 4. 内镜表现 MES（支持“未行内镜”自动切换 Partial Mayo） */}
      <OptionScoreCard<'' | MayoSubscore>
        title="内镜表现 (Mayo 内镜子评分 MES)"
        subtitle="选择“未行内镜”自动切换为 Partial Mayo（0~9 分）"
        badge={
          patient.mayoEndoscopy === ''
            ? 'Partial 模式'
            : `MES ${patient.mayoEndoscopy} 分`
        }
        options={mesOptions}
        value={patient.mayoEndoscopy}
        onChange={(val) => patchPatient({ mayoEndoscopy: val })}
        columns={1}
      />

      {/* 独立模式下显示指南依据与吸底悬浮栏 */}
      {!embedded && (
        <>
          <GuidelineCard guidelines={MAYO_GUIDELINES} />

          <ResultStickyBar
            riskLevel={result.riskLevel}
            primaryScore={result.totalScore}
            primaryUnit={`/ ${result.maxScore} 分`}
            gradeLabel={result.gradeLabel}
            subtitle={
              result.mode === 'partial'
                ? 'Partial Mayo（未行内镜）'
                : result.subscoreDisqualifiedRemission
                  ? '存在单项 2 分，不达临床缓解'
                  : `完整 Mayo · 内镜 MES ${patient.mayoEndoscopy} 分`
            }
            badges={[
              {
                label: result.mode === 'partial' ? 'Partial Mayo' : '完整 Mayo',
                riskLevel: 'neutral',
              },
              ...(patient.mayoEndoscopy !== ''
                ? [
                    {
                      label: 'MES',
                      value: `${patient.mayoEndoscopy}分`,
                      riskLevel:
                        patient.mayoEndoscopy >= 2
                          ? ('high' as const)
                          : ('low' as const),
                    },
                  ]
                : []),
            ]}
            onCopyFull={() => result.summary.fullLine}
            onCopyShort={() => result.summary.shortLine}
            hapticsEnabled={prefs.hapticsEnabled}
            detailContent={
              <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                <p>{result.clinicalNote}</p>
                {result.endoscopicNote && <p>{result.endoscopicNote}</p>}
                <p className="text-slate-500 dark:text-slate-400">
                  单项明细：排便 {patient.mayoStool} 分 · 便血 {patient.mayoBlood} 分 · PGA{' '}
                  {patient.mayoPga} 分 · 内镜{' '}
                  {patient.mayoEndoscopy === '' ? '未行' : `MES ${patient.mayoEndoscopy} 分`}
                </p>
              </div>
            }
          />
        </>
      )}
    </div>
  );
};

export default MayoView;
