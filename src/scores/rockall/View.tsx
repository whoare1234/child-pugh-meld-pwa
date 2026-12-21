import React, { useMemo } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import {
  GuidelineCard,
  LabInputField,
  OptionScoreCard,
  ResultStickyBar,
  RISK_VISUAL_MAP,
  type ScoreOption,
} from '../../components/primitives';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import { getPlausibilityWarning } from '../../core/units';
import {
  calculateRockall,
  type RockallComorbidity,
  type RockallDiagnosis,
  type RockallSrh,
} from './logic';
import { ROCKALL_GUIDELINES } from './meta';

export interface RockallViewProps {
  embedded?: boolean;
}

const COMORBIDITY_OPTIONS: ScoreOption<RockallComorbidity>[] = [
  {
    value: 'none',
    label: '无重大伴发疾病',
    desc: '无心衰、缺血性心脏病、肝肾衰或转移癌',
    pointsLabel: '0 分',
  },
  {
    value: 'major',
    label: '心衰 / 缺血性心脏病等重要共病',
    desc: '充血性心衰、冠心病或其他重要器官合并症',
    pointsLabel: '+2 分',
  },
  {
    value: 'severe',
    label: '肾衰竭 / 肝衰竭 / 广泛转移性肿瘤',
    desc: '互斥最高档，选此项不可与 2 分共病叠加',
    pointsLabel: '+3 分',
  },
];

const DIAGNOSIS_OPTIONS: ScoreOption<RockallDiagnosis>[] = [
  {
    value: 'unset',
    label: '暂未行内镜（仅算临床 Rockall）',
    desc: '不计入内镜段分值',
    pointsLabel: '未选',
  },
  {
    value: 'mw_no_srh',
    label: 'Mallory-Weiss 撕裂 / 无病灶且无 SRH',
    desc: '食管贲门黏膜撕裂或内镜未见明显病灶且无近期出血征象',
    pointsLabel: '0 分',
  },
  {
    value: 'other',
    label: '消化性溃疡等其他所有诊断',
    desc: '胃/十二指肠溃疡、糜烂、食管炎等非肿瘤病灶',
    pointsLabel: '+1 分',
  },
  {
    value: 'malignancy',
    label: '上消化道恶性肿瘤',
    desc: '胃癌、食管癌等上消化道恶性病变',
    pointsLabel: '+2 分',
  },
];

const SRH_OPTIONS: ScoreOption<RockallSrh>[] = [
  {
    value: 'unset',
    label: '暂未评估',
    desc: '不计入内镜段分值',
    pointsLabel: '未选',
  },
  {
    value: 'none_dark',
    label: '无出血征象或仅黑色基底',
    desc: '洁净基底或平坦色素斑（相当于 Forrest IIc / III）',
    pointsLabel: '0 分',
  },
  {
    value: 'high_risk',
    label: '上消化道积血 / 附着血凝块 / 可见血管 / 活动性喷血',
    desc: '高危近期出血征象（SRH）',
    pointsLabel: '+2 分',
  },
];

function getShockBadgeText(points: number | null): string {
  if (points === null) return '待填 SBP/HR';
  if (points === 0) return '无休克 (+0 分)';
  if (points === 1) return '心动过速 (+1 分)';
  return '低血压休克 (+2 分)';
}

export const RockallView: React.FC<RockallViewProps> = ({ embedded = false }) => {
  const patient = usePatientState();
  const { patchPatient, prefs } = usePatientActions();

  const result = useMemo(
    () =>
      calculateRockall({
        age: patient.age,
        sbp: patient.sbp,
        hr: patient.hr,
        comorbidity: patient.rockallComorbidity,
        diagnosis: patient.rockallDiagnosis,
        srh: patient.rockallSrh,
      }),
    [
      patient.age,
      patient.sbp,
      patient.hr,
      patient.rockallComorbidity,
      patient.rockallDiagnosis,
      patient.rockallSrh,
    ]
  );

  const visual = RISK_VISUAL_MAP[result.riskLevel];
  const RiskIcon = visual.Icon;
  const ageWarning = getPlausibilityWarning('age', patient.age);
  const bedPrefix = patient.bedLabel.trim() ? `[${patient.bedLabel.trim()}] ` : '';

  const endoscopySection = (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          内镜后附加段（可选，两项均选输出完整 Rockall 0~11 分）
        </h3>
        {result.endoscopyComplete && (
          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:bg-sky-900/60 dark:text-sky-200">
            内镜 +{(result.breakdown.diagnosisPoints ?? 0) + (result.breakdown.srhPoints ?? 0)} 分
          </span>
        )}
      </div>

      <OptionScoreCard<RockallDiagnosis>
        title="内镜下诊断"
        badge={
          result.breakdown.diagnosisPoints !== null
            ? `+${result.breakdown.diagnosisPoints} 分`
            : '可选'
        }
        options={DIAGNOSIS_OPTIONS}
        value={patient.rockallDiagnosis}
        onChange={(rockallDiagnosis) => patchPatient({ rockallDiagnosis })}
      />

      <OptionScoreCard<RockallSrh>
        title="近期出血征象 (SRH)"
        badge={
          result.breakdown.srhPoints !== null
            ? `+${result.breakdown.srhPoints} 分`
            : '可选'
        }
        options={SRH_OPTIONS}
        value={patient.rockallSrh}
        onChange={(rockallSrh) => patchPatient({ rockallSrh })}
      />

      {result.endoscopyHint && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{result.endoscopyHint}</span>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return (
      <section className="space-y-3 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-sm dark:border-slate-700/80 dark:bg-slate-900/90">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Rockall 评分（临床 / 完整）
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              临床 0~7 分 · 内镜后完整 0~11 分
            </p>
          </div>
          <div
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold ${visual.pillBg}`}
          >
            <RiskIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="tabular-nums">
              {result.fullScore !== null
                ? `完整 ${result.fullScore} 分`
                : `临床 ${result.clinicalScore} 分`}
            </span>
            <span>· {result.riskLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="rounded-lg bg-slate-100 px-2 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            年龄：
            {result.breakdown.agePoints !== null
              ? `${patient.age}岁 (+${result.breakdown.agePoints})`
              : '待填'}
          </span>
          <span className="rounded-lg bg-slate-100 px-2 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            休克：{getShockBadgeText(result.breakdown.shockPoints)}
          </span>
          {result.fullScore !== null && (
            <span className="rounded-lg bg-sky-50 px-2 py-1 font-semibold text-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
              临床段 {result.clinicalScore} 分 ({result.clinicalRiskLabel})
            </span>
          )}
        </div>

        <OptionScoreCard<RockallComorbidity>
          title="伴发疾病（互斥单选）"
          subtitle="防止重复累加：按最高严重度选择一项"
          badge={`+${result.breakdown.comorbidityPoints} 分`}
          options={COMORBIDITY_OPTIONS}
          value={patient.rockallComorbidity}
          onChange={(rockallComorbidity) => patchPatient({ rockallComorbidity })}
        />

        {endoscopySection}

        <div
          className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${visual.barBg} ${visual.border} ${visual.accentText}`}
        >
          {result.clinicalAdvice}
        </div>
      </section>
    );
  }

  const primaryScoreDisplay =
    result.fullScore !== null ? result.fullScore : result.clinicalScore;
  const primaryGradeDisplay = !result.clinicalComplete
    ? '待补全临床项'
    : result.fullScore !== null
      ? `完整 Rockall ${result.fullRiskLabel}`
      : `临床 Rockall ${result.clinicalRiskLabel}`;

  return (
    <div className="space-y-3.5 pb-28">
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            临床段（内镜前 · 0~7 分）
          </h3>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            临床 {result.clinicalScore} / 7 分
          </span>
        </div>

        <LabInputField
          label="年龄"
          sublabel="<60岁(0分) / 60~79岁(+1分) / ≥80岁(+2分)"
          value={patient.age}
          onChange={(val) => patchPatient({ age: val })}
          unit="岁"
          placeholder="如 68"
          synced={patient.age.trim() !== ''}
          warning={ageWarning}
          rightBadge={
            result.breakdown.agePoints !== null
              ? `+${result.breakdown.agePoints} 分`
              : '必填'
          }
        />

        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm dark:border-slate-700/80 dark:bg-slate-900/90">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                休克状态（SBP 与 HR 联合判定）
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                SBP&lt;100 (+2) · SBP≥100 且 HR≥100 (+1) · 其余 (0)
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {getShockBadgeText(result.breakdown.shockPoints)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <LabInputField
              label="收缩压 (SBP)"
              value={patient.sbp}
              onChange={(val) => patchPatient({ sbp: val })}
              unit="mmHg"
              placeholder="如 110"
              synced={patient.sbp.trim() !== ''}
            />
            <LabInputField
              label="心率 (HR)"
              value={patient.hr}
              onChange={(val) => patchPatient({ hr: val })}
              unit="次/分"
              placeholder="如 108"
              synced={patient.hr.trim() !== ''}
            />
          </div>
        </div>

        <OptionScoreCard<RockallComorbidity>
          title="伴发疾病（互斥单选）"
          subtitle="肾衰/肝衰/广泛转移癌计 3 分，不可与心衰/冠心病 2 分叠加"
          badge={`+${result.breakdown.comorbidityPoints} 分`}
          options={COMORBIDITY_OPTIONS}
          value={patient.rockallComorbidity}
          onChange={(rockallComorbidity) => patchPatient({ rockallComorbidity })}
        />
      </div>

      {endoscopySection}

      {!result.clinicalComplete && (
        <div className="flex items-start gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <span>
            临床段尚缺 <strong>{result.missingClinicalFields.join('、')}</strong>
            ，补全后即自动输出临床及完整 Rockall 分层。
          </span>
        </div>
      )}

      <GuidelineCard guidelines={ROCKALL_GUIDELINES} />

      <ResultStickyBar
        riskLevel={result.riskLevel}
        primaryScore={primaryScoreDisplay}
        primaryUnit="分"
        gradeLabel={primaryGradeDisplay}
        subtitle={result.clinicalAdvice}
        badges={
          result.fullScore !== null
            ? [
                {
                  label: '临床 Rockall',
                  value: `${result.clinicalScore}分(${result.clinicalRiskLabel})`,
                  riskLevel: result.clinicalRiskLevel,
                },
                {
                  label: '完整满分',
                  value: '11分',
                  riskLevel: result.riskLevel,
                },
              ]
            : [
                {
                  label: '临床段',
                  value: `${result.clinicalScore}/7分`,
                  riskLevel: result.clinicalRiskLevel,
                },
                {
                  label: '内镜段',
                  value: '未选',
                  riskLevel: 'neutral',
                },
              ]
        }
        onCopyFull={() => `${bedPrefix}${result.summary.fullLine}`}
        onCopyShort={() => `${bedPrefix}${result.summary.shortLine}`}
        copyDisabled={!result.clinicalComplete}
        hapticsEnabled={prefs.hapticsEnabled}
      />
    </div>
  );
};

export default RockallView;
