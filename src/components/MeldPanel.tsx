import { useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import {
  DEFAULT_NA_MMOL_L,
  formatCrUnitLabel,
  formatTbilUnitLabel,
  parseValidNumber,
  type CoagulationMode,
  type CrUnit,
  type MeldEvaluation,
  type MeldMortalityInfo,
  type TbilUnit,
} from '../utils/medicalCalculators';

interface MeldPanelProps {
  tbilInput: string;
  tbilUnit: TbilUnit;
  coagulationMode: CoagulationMode;
  coagulationInput: string;
  crInput: string;
  crUnit: CrUnit;
  naInput: string;
  meldEvaluation: MeldEvaluation;
  onCrUnitChange: (nextUnit: CrUnit) => void;
  onCrInputChange: (rawValue: string) => void;
  onNaInputChange: (rawValue: string) => void;
  onSwitchToInrMode: () => void;
}

const RISK_BADGE_CLASSES: Record<MeldMortalityInfo['riskLevel'], string> = {
  low: 'bg-emerald-100 text-emerald-800',
  moderate: 'bg-teal-100 text-teal-800',
  high: 'bg-amber-100 text-amber-900',
  very_high: 'bg-orange-100 text-orange-900',
  critical: 'bg-rose-100 text-rose-900',
};

const RISK_LABEL: Record<MeldMortalityInfo['riskLevel'], string> = {
  low: '低风险',
  moderate: '中风险',
  high: '高风险',
  very_high: '极高风险',
  critical: '危重风险',
};

/**
 * 联动选填 MELD / MELD-Na 可折叠评估面板
 */
export function MeldPanel({
  tbilInput,
  tbilUnit,
  coagulationMode,
  coagulationInput,
  crInput,
  crUnit,
  naInput,
  meldEvaluation,
  onCrUnitChange,
  onCrInputChange,
  onNaInputChange,
  onSwitchToInrMode,
}: MeldPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  const validTbil = parseValidNumber(tbilInput, { allowZero: false });
  const validInr =
    coagulationMode === 'inr'
      ? parseValidNumber(coagulationInput, { allowZero: false })
      : null;

  const isCrInvalid =
    crInput.trim() !== '' &&
    parseValidNumber(crInput, { allowZero: false }) === null;

  const isNaInvalid =
    naInput.trim() !== '' &&
    parseValidNumber(naInput, { allowZero: false }) === null;

  return (
    <section
      className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm"
      aria-label="MELD / MELD-Na 联动评估"
    >
      {/* 可折叠面板头部 */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-50/80 active:bg-slate-100/70"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">
              MELD / MELD-Na 评分
            </span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
              联动选填
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            自动复用上方 TBil 与 INR，补充血肌酐 (Cr) 即可实时计算
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {meldEvaluation.valid ? (
            <span className="rounded-lg bg-teal-50 px-2 py-1 text-xs font-semibold tabular-nums text-teal-700">
              MELD {meldEvaluation.result.meld}
              {meldEvaluation.result.meldNa !== null &&
              meldEvaluation.result.meldNa !== meldEvaluation.result.meld
                ? ` / Na ${meldEvaluation.result.meldNa}`
                : ''}
            </span>
          ) : (
            <span className="text-xs font-medium text-slate-400">
              {isOpen ? '收起' : '展开'}
            </span>
          )}
          {isOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          )}
        </div>
      </button>

      {/* 面板展开主体 */}
      {isOpen && (
        <div className="space-y-4 border-t border-slate-100 px-4 pb-4 pt-3.5">
          {/* 上方 TBil 与 INR 联动状态概览 */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Info className="h-3.5 w-3.5 text-teal-600" />
              <span>联动指标状态</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-white px-2.5 py-2 ring-1 ring-slate-200/70">
                <span className="block text-[11px] text-slate-500">
                  总胆红素 (TBil)
                </span>
                {validTbil !== null ? (
                  <span className="mt-0.5 block font-semibold tabular-nums text-slate-900">
                    {tbilUnit === 'umol/L'
                      ? validTbil.toFixed(1)
                      : validTbil.toFixed(2)}{' '}
                    {formatTbilUnitLabel(tbilUnit)}
                  </span>
                ) : (
                  <span className="mt-0.5 block font-medium text-amber-700">
                    待填写（需 &gt; 0）
                  </span>
                )}
              </div>

              <div className="rounded-lg bg-white px-2.5 py-2 ring-1 ring-slate-200/70">
                <span className="block text-[11px] text-slate-500">
                  凝血比值 (INR)
                </span>
                {coagulationMode === 'pt_prolong' ? (
                  <span className="mt-0.5 block font-medium text-amber-700">
                    当前为 PT 延长模式
                  </span>
                ) : validInr !== null ? (
                  <span className="mt-0.5 block font-semibold tabular-nums text-slate-900">
                    {validInr.toFixed(2)}
                  </span>
                ) : (
                  <span className="mt-0.5 block font-medium text-amber-700">
                    待填写（需 &gt; 0）
                  </span>
                )}
              </div>
            </div>

            {coagulationMode === 'pt_prolong' && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                <span className="text-[11px] font-medium text-amber-900">
                  MELD 公式仅支持 INR，暂不支持 PT 延长秒数
                </span>
                <button
                  type="button"
                  onClick={onSwitchToInrMode}
                  className="rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-amber-700 active:bg-amber-800"
                >
                  一键切回 INR 模式
                </button>
              </div>
            )}
          </div>

          {/* 血肌酐 (Cr) 选填输入 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="meld-cr-input"
                className="text-xs font-semibold text-slate-800"
              >
                血肌酐 (Cr)
                <span className="ml-1 text-[11px] font-normal text-slate-500">
                  计算 MELD 必填
                </span>
              </label>

              <div
                className="inline-flex rounded-lg bg-slate-100 p-0.5"
                role="group"
                aria-label="血肌酐单位切换"
              >
                {(['umol/L', 'mg/dL'] as const).map((unitOpt) => {
                  const active = crUnit === unitOpt;
                  return (
                    <button
                      key={unitOpt}
                      type="button"
                      onClick={() => {
                        if (!active) onCrUnitChange(unitOpt);
                      }}
                      className={`min-h-[26px] rounded-md px-2 py-0.5 text-[11px] font-semibold transition-all ${
                        active
                          ? 'bg-white text-teal-700 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {formatCrUnitLabel(unitOpt)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative">
              <input
                id="meld-cr-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={crInput}
                onChange={(e) => onCrInputChange(e.target.value)}
                placeholder={
                  crUnit === 'umol/L'
                    ? '例如 88.4（常用参考 44~133）'
                    : '例如 1.00（常用参考 0.5~1.5）'
                }
                aria-invalid={isCrInvalid}
                className={`h-11 w-full rounded-xl border bg-slate-50/70 pl-3.5 pr-16 text-base font-medium tabular-nums text-slate-900 placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 ${
                  isCrInvalid
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-teal-600 focus:ring-teal-600/20'
                }`}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-500">
                {formatCrUnitLabel(crUnit)}
              </span>
            </div>
            {isCrInvalid && (
              <p className="mt-1 text-[11px] font-medium text-rose-600">
                请输入大于 0 的有效血肌酐数值
              </p>
            )}
          </div>

          {/* 血钠 (Na) 选填输入 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="meld-na-input"
                className="text-xs font-semibold text-slate-800"
              >
                血钠 (Na)
                <span className="ml-1 text-[11px] font-normal text-slate-500">
                  MELD-Na 选填，默认 {DEFAULT_NA_MMOL_L}
                </span>
              </label>
            </div>

            <div className="relative">
              <input
                id="meld-na-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={naInput}
                onChange={(e) => onNaInputChange(e.target.value)}
                placeholder={`默认 ${DEFAULT_NA_MMOL_L}（MELD-Na 截断范围 125~137）`}
                aria-invalid={isNaInvalid}
                className={`h-11 w-full rounded-xl border bg-slate-50/70 pl-3.5 pr-20 text-base font-medium tabular-nums text-slate-900 placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 ${
                  isNaInvalid
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-teal-600 focus:ring-teal-600/20'
                }`}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-500">
                mmol/L
              </span>
            </div>
            {isNaInvalid ? (
              <p className="mt-1 text-[11px] font-medium text-rose-600">
                血钠数值无效（需 &gt; 0），暂不计算 MELD-Na
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-slate-500">
                留空将按 {DEFAULT_NA_MMOL_L} mmol/L 计算；MELD &gt; 11 时血钠按 125~137 截断
              </p>
            )}
          </div>

          {/* MELD / MELD-Na 实时计算结果展示 */}
          {meldEvaluation.valid ? (
            <div className="rounded-xl border border-teal-200/80 bg-teal-50/60 p-3.5">
              <div className="grid grid-cols-2 gap-3">
                {/* 标准 MELD */}
                <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-semibold text-slate-500">
                      MELD 评分
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                        RISK_BADGE_CLASSES[meldEvaluation.result.mortality.riskLevel]
                      }`}
                    >
                      {RISK_LABEL[meldEvaluation.result.mortality.riskLevel]}
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-2xl font-extrabold tabular-nums text-slate-900">
                      {meldEvaluation.result.meld}
                    </span>
                    <span className="text-xs text-slate-500">分</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">
                    3个月病死率{' '}
                    <span className="font-semibold text-slate-900">
                      {meldEvaluation.result.mortality.mortalityRate3Month}
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-400">
                    区间：{meldEvaluation.result.mortality.scoreRange}
                  </p>
                </div>

                {/* MELD-Na */}
                <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-semibold text-slate-500">
                      MELD-Na 评分
                    </span>
                    {meldEvaluation.result.meldNaMortality && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                          RISK_BADGE_CLASSES[
                            meldEvaluation.result.meldNaMortality.riskLevel
                          ]
                        }`}
                      >
                        {
                          RISK_LABEL[
                            meldEvaluation.result.meldNaMortality.riskLevel
                          ]
                        }
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-2xl font-extrabold tabular-nums text-slate-900">
                      {meldEvaluation.result.meldNa ?? '--'}
                    </span>
                    {meldEvaluation.result.meldNa !== null && (
                      <span className="text-xs text-slate-500">分</span>
                    )}
                  </div>
                  {meldEvaluation.result.meldNaMortality ? (
                    <>
                      <p className="mt-1 text-[11px] text-slate-600">
                        3个月病死率{' '}
                        <span className="font-semibold text-slate-900">
                          {
                            meldEvaluation.result.meldNaMortality
                              .mortalityRate3Month
                          }
                        </span>
                      </p>
                      <p className="text-[10px] text-slate-400">
                        校正血钠：{meldEvaluation.result.normalizedInputs.naMmolL}{' '}
                        mmol/L
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-[11px] text-amber-700">
                      血钠输入无效，未计算
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{meldEvaluation.message}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
