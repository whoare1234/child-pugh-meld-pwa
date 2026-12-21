import React, { useEffect } from 'react';
import {
  Activity,
  Beaker,
  Check,
  ClipboardList,
  Droplets,
  RotateCcw,
  UserRound,
  X,
} from 'lucide-react';
import type { AlbUnit, CrUnit, HbUnit, Sex, TbilUnit, UreaUnit } from '../../core/types';
import { getPlausibilityWarning } from '../../core/units';
import { usePatientActions, usePatientState } from '../../core/patientStore';
import { triggerHaptic } from '../../platform/native';
import { LabInputField } from './LabInputField';

export interface PatientSheetProps {
  /** 抽屉开关状态 */
  open: boolean;
  /** 关闭回调 */
  onClose: () => void;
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

export const PatientSheet: React.FC<PatientSheetProps> = ({ open, onClose }) => {
  const patient = usePatientState();
  const { dispatch, patchPatient, resetPatient, filledCount, hasData, prefs } =
    usePatientActions();

  // 打开时锁定背景滚动并监听 Esc 关闭
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSexChange = (sex: Sex) => {
    if (patient.sex === sex) return;
    void triggerHaptic(prefs.hapticsEnabled);
    patchPatient({ sex });
  };

  const handleDialysisToggle = () => {
    void triggerHaptic(prefs.hapticsEnabled);
    patchPatient({ dialysis: !patient.dialysis });
  };

  const handleReset = () => {
    void triggerHaptic(prefs.hapticsEnabled);
    resetPatient();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="患者化验单快捷池"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-slate-50 shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:rounded-3xl">
        {/* 顶部拖拽提示条 + 吸顶 Header */}
        <div className="shrink-0 border-b border-slate-200/90 bg-white px-4 pb-3 pt-2.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                    患者化验单快捷池
                  </h2>
                  <span className="tabular-nums rounded-full bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300">
                    已录 {filledCount} 项
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  对着 HIS 一次录入，全站 11 项评分自动同步
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="关闭化验单抽屉"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 active:scale-95 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 滚动表单内容区 */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
          {/* 分组 1：患者标识与基本信息 */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-600 dark:text-slate-400">
              <UserRound className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              <span>基本信息（仅临时内存，绝不上传或写入本地存储）</span>
            </div>

            {/* 床号便签 */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <label
                htmlFor="patient-sheet-bed-label"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-100"
              >
                床号 / 临时便签（可选）
              </label>
              <div className="relative mt-2 flex items-center">
                <input
                  id="patient-sheet-bed-label"
                  type="text"
                  maxLength={24}
                  value={patient.bedLabel}
                  onChange={(e) => patchPatient({ bedLabel: e.target.value })}
                  placeholder="如：12床、急诊抢救3（请勿填姓名或身份证号）"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400 dark:focus:bg-slate-800"
                />
                {patient.bedLabel && (
                  <button
                    type="button"
                    onClick={() => patchPatient({ bedLabel: '' })}
                    aria-label="清除床号便签"
                    className="absolute right-1 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* 年龄 + 性别 */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <LabInputField
                label="年龄"
                value={patient.age}
                onChange={(val) => patchPatient({ age: val })}
                unit="岁"
                inputMode="numeric"
                placeholder="如 62"
                warning={getPlausibilityWarning('age', patient.age)}
              />

              <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    性别
                  </span>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    用于 MELD 3.0 与 GBS 血红蛋白界值
                  </p>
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
                    ] as const
                  ).map((item) => {
                    const selected = patient.sex === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => handleSexChange(item.value)}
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
            </div>
          </section>

          {/* 分组 2：肝功能、凝血与血小板 */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-600 dark:text-slate-400">
              <Beaker className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              <span>肝功能、凝血与血小板</span>
            </div>

            <LabInputField
              label="总胆红素 (TBil)"
              value={patient.tbil}
              onChange={(val) => patchPatient({ tbil: val })}
              unit={patient.tbilUnit}
              units={TBIL_UNITS}
              onUnitChange={(u) => dispatch({ type: 'SET_TBIL_UNIT', unit: u as TbilUnit })}
              placeholder={patient.tbilUnit === 'umol/L' ? '如 34.2' : '如 2.0'}
            />

            <LabInputField
              label="白蛋白 (Alb)"
              value={patient.alb}
              onChange={(val) => patchPatient({ alb: val })}
              unit={patient.albUnit}
              units={ALB_UNITS}
              onUnitChange={(u) => dispatch({ type: 'SET_ALB_UNIT', unit: u as AlbUnit })}
              placeholder={patient.albUnit === 'g/L' ? '如 32' : '如 3.2'}
              warning={getPlausibilityWarning('alb', patient.alb, patient.albUnit)}
            />

            <LabInputField
              label="凝血酶原国际标准化比值 (INR)"
              value={patient.inr}
              onChange={(val) => patchPatient({ inr: val })}
              unit="INR"
              placeholder="如 1.45"
              warning={getPlausibilityWarning('inr', patient.inr)}
            />

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <LabInputField
                label="AST"
                value={patient.ast}
                onChange={(val) => patchPatient({ ast: val })}
                unit="U/L"
                placeholder="如 68"
              />
              <LabInputField
                label="ALT"
                value={patient.alt}
                onChange={(val) => patchPatient({ alt: val })}
                unit="U/L"
                placeholder="如 54"
              />
              <LabInputField
                label="血小板 (PLT)"
                value={patient.plt}
                onChange={(val) => patchPatient({ plt: val })}
                unit="×10⁹/L"
                placeholder="如 125"
                warning={getPlausibilityWarning('plt', patient.plt)}
              />
            </div>
          </section>

          {/* 分组 3：肾功能与电解质 */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-600 dark:text-slate-400">
              <Droplets className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              <span>肾功能与电解质</span>
            </div>

            <LabInputField
              label="血肌酐 (Cr)"
              value={patient.cr}
              onChange={(val) => patchPatient({ cr: val })}
              unit={patient.crUnit}
              units={CR_UNITS}
              onUnitChange={(u) => dispatch({ type: 'SET_CR_UNIT', unit: u as CrUnit })}
              placeholder={patient.crUnit === 'umol/L' ? '如 88' : '如 1.0'}
              warning={getPlausibilityWarning('cr', patient.cr, patient.crUnit)}
            />

            <LabInputField
              label="血钠 (Na⁺)"
              sublabel="MELD-Na / MELD 3.0 截断区间 125~137 mmol/L"
              value={patient.na}
              onChange={(val) => patchPatient({ na: val })}
              unit="mmol/L"
              placeholder="如 137"
              warning={getPlausibilityWarning('na', patient.na)}
            />

            <LabInputField
              label="尿素 / 尿素氮 (Urea / BUN)"
              sublabel="GBS 与 BISAP 自动按单位等价换算（1 mmol/L = 2.801 mg/dL）"
              value={patient.urea}
              onChange={(val) => patchPatient({ urea: val })}
              unit={patient.ureaUnit}
              units={UREA_UNITS}
              onUnitChange={(u) => dispatch({ type: 'SET_UREA_UNIT', unit: u as UreaUnit })}
              placeholder={patient.ureaUnit === 'mmol/L' ? '如 7.5' : '如 21'}
            />

            {/* 近 7 天透析开关 */}
            <button
              type="button"
              role="switch"
              aria-checked={patient.dialysis}
              onClick={handleDialysisToggle}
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
                  勾选后 MELD 肌酐按 4.0 mg/dL、MELD 3.0 按 3.0 mg/dL 计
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
          </section>

          {/* 分组 4：血红蛋白、生命体征与氧合 */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-600 dark:text-slate-400">
              <Activity className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              <span>血红蛋白、生命体征与氧合</span>
            </div>

            <LabInputField
              label="血红蛋白 (Hb)"
              value={patient.hb}
              onChange={(val) => patchPatient({ hb: val })}
              unit={patient.hbUnit}
              units={HB_UNITS}
              onUnitChange={(u) => dispatch({ type: 'SET_HB_UNIT', unit: u as HbUnit })}
              placeholder={patient.hbUnit === 'g/L' ? '如 95' : '如 9.5'}
              warning={getPlausibilityWarning('hb', patient.hb, patient.hbUnit)}
            />

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <LabInputField
                label="收缩压 (SBP)"
                value={patient.sbp}
                onChange={(val) => patchPatient({ sbp: val })}
                unit="mmHg"
                inputMode="numeric"
                placeholder="如 105"
              />
              <LabInputField
                label="心率 (HR)"
                value={patient.hr}
                onChange={(val) => patchPatient({ hr: val })}
                unit="次/分"
                inputMode="numeric"
                placeholder="如 98"
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <LabInputField
                label="动脉氧分压 (PaO₂)"
                value={patient.pao2}
                onChange={(val) => patchPatient({ pao2: val })}
                unit="mmHg"
                placeholder="如 82"
              />
              <LabInputField
                label="吸氧浓度 (FiO₂)"
                sublabel="支持 0.21~1.0 或 21~100%"
                value={patient.fio2}
                onChange={(val) => patchPatient({ fio2: val })}
                unit="小数/%"
                placeholder="如 0.21 或 40"
                warning={getPlausibilityWarning('fio2', patient.fio2)}
              />
            </div>
          </section>
        </div>

        {/* 底部吸底操作栏 */}
        <div className="shrink-0 border-t border-slate-200/90 bg-white px-4 py-3 pb-safe dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 pb-1">
            {hasData && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 active:scale-[0.98] dark:border-rose-800/80 dark:bg-rose-950/50 dark:text-rose-300"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>清空下一位</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-teal-600 px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-teal-700 active:scale-[0.98] dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              完成并同步至评分
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
