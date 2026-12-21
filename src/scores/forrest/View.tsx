import React, { useMemo } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import {
  GuidelineCard,
  OptionScoreCard,
  ResultStickyBar,
  RISK_VISUAL_MAP,
  type ScoreOption,
} from '../../components/primitives';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import {
  evaluateForrest,
  FORREST_GRADE_LIST,
  type ForrestGrade,
} from './logic';
import { FORREST_GUIDELINES } from './meta';

export interface ForrestViewProps {
  embedded?: boolean;
}

const FORREST_OPTIONS: ScoreOption<ForrestGrade>[] = FORREST_GRADE_LIST.map(
  (spec) => ({
    value: spec.grade,
    label: `${spec.grade} 级 · ${spec.endoscopicFeature}`,
    desc: `${spec.category} · 再出血率 ${spec.rebleedingRate}`,
    pointsLabel: spec.shortRiskLabel,
  })
);

export const ForrestView: React.FC<ForrestViewProps> = ({ embedded = false }) => {
  const patient = usePatientState();
  const { patchPatient, prefs } = usePatientActions();

  const result = useMemo(
    () => evaluateForrest(patient.forrestGrade),
    [patient.forrestGrade]
  );

  const visual = RISK_VISUAL_MAP[result.riskLevel];
  const RiskIcon = visual.Icon;
  const bedPrefix = patient.bedLabel.trim() ? `[${patient.bedLabel.trim()}] ` : '';

  const detailCard = result.spec ? (
    <div
      className={`space-y-2 rounded-2xl border p-3.5 text-xs leading-relaxed ${visual.barBg} ${visual.border} ${visual.accentText}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-bold">
          <RiskIcon className="h-4 w-4 shrink-0" />
          {result.spec.title}
        </span>
        <span
          className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${visual.pillBg}`}
        >
          {result.spec.riskLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-1.5 pt-1 sm:grid-cols-2">
        <div className="rounded-xl bg-white/70 px-2.5 py-2 dark:bg-slate-950/40">
          <span className="block text-[11px] opacity-75">自然史再出血率</span>
          <strong className="text-xs font-semibold">
            {result.spec.rebleedingRate}
          </strong>
        </div>
        <div className="rounded-xl bg-white/70 px-2.5 py-2 dark:bg-slate-950/40">
          <span className="block text-[11px] opacity-75">内镜止血指征</span>
          <strong className="text-xs font-semibold">
            {result.spec.endoscopyNeeded}
          </strong>
        </div>
      </div>

      <div className="rounded-xl bg-white/70 px-2.5 py-2 dark:bg-slate-950/40">
        <span className="block text-[11px] opacity-75">抑酸管理参考</span>
        <span className="font-medium">{result.spec.ppiStrategy}</span>
      </div>
    </div>
  ) : null;

  const nonVaricealBanner = (
    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs leading-relaxed text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-200">
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
      <span>
        <strong>适用范围限定：</strong>
        仅适用于<strong>非静脉曲张性消化性溃疡出血</strong>
        ，不可套用于食管胃底静脉曲张破裂出血或肿瘤出血。
      </span>
    </div>
  );

  if (embedded) {
    return (
      <section className="space-y-3 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-sm dark:border-slate-700/80 dark:bg-slate-900/90">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Forrest 内镜出血分级
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              消化性溃疡内镜直视表现单选
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {patient.forrestGrade !== '' && (
              <button
                type="button"
                onClick={() => patchPatient({ forrestGrade: '' })}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <RotateCcw className="h-3 w-3" />
                清除
              </button>
            )}
            <div
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold ${visual.pillBg}`}
            >
              <RiskIcon className="h-3.5 w-3.5 shrink-0" />
              <span>
                {result.grade ? `Forrest ${result.grade}` : '未选择'}
              </span>
            </div>
          </div>
        </div>

        {nonVaricealBanner}

        <OptionScoreCard<'' | ForrestGrade>
          title="选择溃疡内镜分级"
          options={FORREST_OPTIONS}
          value={patient.forrestGrade}
          onChange={(val) =>
            patchPatient({
              forrestGrade: patient.forrestGrade === val ? '' : val,
            })
          }
        />

        {detailCard}
      </section>
    );
  }

  return (
    <div className="space-y-3.5 pb-28">
      {nonVaricealBanner}

      <OptionScoreCard<'' | ForrestGrade>
        title="消化性溃疡内镜下出血表现（Forrest 分级）"
        subtitle="点击对应分级，再次点击可取消选择"
        badge={result.grade ? `${result.grade} 级 · ${result.riskLabel}` : '请选择'}
        options={FORREST_OPTIONS}
        value={patient.forrestGrade}
        onChange={(val) =>
          patchPatient({
            forrestGrade: patient.forrestGrade === val ? '' : val,
          })
        }
        extraContent={
          patient.forrestGrade !== '' ? (
            <button
              type="button"
              onClick={() => patchPatient({ forrestGrade: '' })}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重置为未选择
            </button>
          ) : undefined
        }
      />

      {detailCard}

      <GuidelineCard guidelines={FORREST_GUIDELINES} />

      <ResultStickyBar
        riskLevel={result.riskLevel}
        primaryScore={result.grade ?? '--'}
        primaryUnit={result.grade ? '级' : undefined}
        gradeLabel={result.complete ? `Forrest ${result.riskLabel}` : '待选择分级'}
        subtitle={result.clinicalAdvice}
        badges={
          result.complete
            ? [
                {
                  label: '再出血率',
                  value: result.rebleedingRate,
                  riskLevel: result.riskLevel,
                },
              ]
            : undefined
        }
        onCopyFull={() => `${bedPrefix}${result.summary.fullLine}`}
        onCopyShort={() => `${bedPrefix}${result.summary.shortLine}`}
        copyDisabled={!result.complete}
        hapticsEnabled={prefs.hapticsEnabled}
      />
    </div>
  );
};

export default ForrestView;
