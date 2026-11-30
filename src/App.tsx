import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomResultBar } from './components/BottomResultBar';
import { ClinicalOptionCard } from './components/ClinicalOptionCard';
import { HeaderToolbar } from './components/HeaderToolbar';
import { LabScoreCard, type ScoreTierOption } from './components/LabScoreCard';
import { MeldPanel } from './components/MeldPanel';
import {
  ASCITES_OPTIONS,
  ENCEPHALOPATHY_OPTIONS,
  calculateChildPugh,
  convertAlb,
  convertCr,
  convertTbil,
  evaluateMeld,
  formatClinicalSummary,
  formatTbilUnitLabel,
  parseValidNumber,
  syncAlbInputFromScore,
  syncAlbScoreFromInput,
  syncCoagulationInputFromScore,
  syncCoagulationScoreFromInput,
  syncTbilInputFromScore,
  syncTbilScoreFromInput,
  type AlbUnit,
  type ChildPughPoints,
  type CoagulationMode,
  type CrUnit,
  type TbilUnit,
} from './utils/medicalCalculators';

function formatConvertedNumber(value: number, decimals: number): string {
  return Number(value.toFixed(decimals)).toString();
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 某些非 HTTPS 环境或 WebView 会拒绝 Clipboard API，降级至 execCommand
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';

  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let success = false;
  try {
    success = document.execCommand('copy');
  } catch {
    success = false;
  } finally {
    document.body.removeChild(textarea);
  }

  return success;
}

function getTbilTierOptions(
  unit: TbilUnit,
  cholestatic: boolean
): ScoreTierOption[] {
  if (cholestatic) {
    return unit === 'umol/L'
      ? [
          { points: 1, rangeLabel: '< 68 μmol/L' },
          { points: 2, rangeLabel: '68~170 μmol/L' },
          { points: 3, rangeLabel: '> 170 μmol/L' },
        ]
      : [
          { points: 1, rangeLabel: '< 4.0 mg/dL' },
          { points: 2, rangeLabel: '4.0~10.0 mg/dL' },
          { points: 3, rangeLabel: '> 10.0 mg/dL' },
        ];
  }

  return unit === 'umol/L'
    ? [
        { points: 1, rangeLabel: '< 34 μmol/L' },
        { points: 2, rangeLabel: '34~51 μmol/L' },
        { points: 3, rangeLabel: '> 51 μmol/L' },
      ]
    : [
        { points: 1, rangeLabel: '< 2.0 mg/dL' },
        { points: 2, rangeLabel: '2.0~3.0 mg/dL' },
        { points: 3, rangeLabel: '> 3.0 mg/dL' },
      ];
}

function getAlbTierOptions(unit: AlbUnit): ScoreTierOption[] {
  return unit === 'g/L'
    ? [
        { points: 1, rangeLabel: '> 35 g/L' },
        { points: 2, rangeLabel: '28~35 g/L' },
        { points: 3, rangeLabel: '< 28 g/L' },
      ]
    : [
        { points: 1, rangeLabel: '> 3.5 g/dL' },
        { points: 2, rangeLabel: '2.8~3.5 g/dL' },
        { points: 3, rangeLabel: '< 2.8 g/dL' },
      ];
}

function getCoagulationTierOptions(mode: CoagulationMode): ScoreTierOption[] {
  return mode === 'inr'
    ? [
        { points: 1, rangeLabel: '< 1.7' },
        { points: 2, rangeLabel: '1.7~2.3' },
        { points: 3, rangeLabel: '> 2.3' },
      ]
    : [
        { points: 1, rangeLabel: '< 4 s' },
        { points: 2, rangeLabel: '4~6 s' },
        { points: 3, rangeLabel: '> 6 s' },
      ];
}

function App() {
  // Child-Pugh 模式与 5 项评分状态
  const [cholestatic, setCholestatic] = useState(false);
  const [encephalopathy, setEncephalopathy] = useState<ChildPughPoints>(1);
  const [ascites, setAscites] = useState<ChildPughPoints>(1);

  const [tbilUnit, setTbilUnit] = useState<TbilUnit>('umol/L');
  const [tbilInput, setTbilInput] = useState('');
  const [tbilPoints, setTbilPoints] = useState<ChildPughPoints>(1);

  const [albUnit, setAlbUnit] = useState<AlbUnit>('g/L');
  const [albInput, setAlbInput] = useState('');
  const [albPoints, setAlbPoints] = useState<ChildPughPoints>(1);

  const [coagulationMode, setCoagulationMode] =
    useState<CoagulationMode>('inr');
  const [coagulationInput, setCoagulationInput] = useState('');
  const [coagulationPoints, setCoagulationPoints] =
    useState<ChildPughPoints>(1);

  // MELD / MELD-Na 选填状态
  const [crUnit, setCrUnit] = useState<CrUnit>('umol/L');
  const [crInput, setCrInput] = useState('');
  const [naInput, setNaInput] = useState('');

  // 复制反馈状态
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string, isCopied: boolean) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setCopied(isCopied);
    setToastMessage(message);
    toastTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

  // 切换 PBC/PSC 模式时，若已有 TBil 数值则立即按新标准重算分值
  const handleToggleCholestatic = useCallback(() => {
    const next = !cholestatic;
    setCholestatic(next);
    const syncResult = syncTbilScoreFromInput(
      tbilInput,
      tbilPoints,
      tbilUnit,
      next
    );
    setTbilPoints(syncResult.points);
  }, [cholestatic, tbilInput, tbilPoints, tbilUnit]);

  // 重置所有状态
  const handleReset = useCallback(() => {
    setCholestatic(false);
    setEncephalopathy(1);
    setAscites(1);
    setTbilUnit('umol/L');
    setTbilInput('');
    setTbilPoints(1);
    setAlbUnit('g/L');
    setAlbInput('');
    setAlbPoints(1);
    setCoagulationMode('inr');
    setCoagulationInput('');
    setCoagulationPoints(1);
    setCrUnit('umol/L');
    setCrInput('');
    setNaInput('');
    setCopied(false);
    setToastMessage(null);
  }, []);

  // TBil 单位切换 + 数值换算 + 档位同步
  const handleTbilUnitChange = useCallback(
    (nextUnit: TbilUnit) => {
      const converted = convertTbil(tbilInput, tbilUnit, nextUnit);
      setTbilUnit(nextUnit);

      if (converted !== null) {
        const formatted = formatConvertedNumber(
          converted,
          nextUnit === 'umol/L' ? 1 : 2
        );
        setTbilInput(formatted);
        const syncResult = syncTbilScoreFromInput(
          formatted,
          tbilPoints,
          nextUnit,
          cholestatic
        );
        setTbilPoints(syncResult.points);
      }
    },
    [tbilInput, tbilUnit, tbilPoints, cholestatic]
  );

  const handleTbilInputChange = useCallback(
    (rawValue: string) => {
      setTbilInput(rawValue);
      const syncResult = syncTbilScoreFromInput(
        rawValue,
        tbilPoints,
        tbilUnit,
        cholestatic
      );
      setTbilPoints(syncResult.points);
    },
    [tbilPoints, tbilUnit, cholestatic]
  );

  const handleTbilSelectPoints = useCallback(
    (selectedPoints: ChildPughPoints) => {
      const syncResult = syncTbilInputFromScore(
        selectedPoints,
        tbilInput,
        tbilUnit,
        cholestatic
      );
      setTbilPoints(syncResult.points);
      if (syncResult.numericValue === null) {
        setTbilInput('');
      }
    },
    [tbilInput, tbilUnit, cholestatic]
  );

  // Alb 单位切换 + 数值换算 + 档位同步
  const handleAlbUnitChange = useCallback(
    (nextUnit: AlbUnit) => {
      const converted = convertAlb(albInput, albUnit, nextUnit);
      setAlbUnit(nextUnit);

      if (converted !== null) {
        const formatted = formatConvertedNumber(
          converted,
          nextUnit === 'g/L' ? 1 : 2
        );
        setAlbInput(formatted);
        const syncResult = syncAlbScoreFromInput(
          formatted,
          albPoints,
          nextUnit
        );
        setAlbPoints(syncResult.points);
      }
    },
    [albInput, albUnit, albPoints]
  );

  const handleAlbInputChange = useCallback(
    (rawValue: string) => {
      setAlbInput(rawValue);
      const syncResult = syncAlbScoreFromInput(rawValue, albPoints, albUnit);
      setAlbPoints(syncResult.points);
    },
    [albPoints, albUnit]
  );

  const handleAlbSelectPoints = useCallback(
    (selectedPoints: ChildPughPoints) => {
      const syncResult = syncAlbInputFromScore(
        selectedPoints,
        albInput,
        albUnit
      );
      setAlbPoints(syncResult.points);
      if (syncResult.numericValue === null) {
        setAlbInput('');
      }
    },
    [albInput, albUnit]
  );

  // 凝血模式切换（INR <-> PT 延长秒数不可直接数值换算，切换时清空输入框避免错算）
  const handleCoagulationModeChange = useCallback((nextMode: CoagulationMode) => {
    setCoagulationMode(nextMode);
    setCoagulationInput('');
  }, []);

  const handleCoagulationInputChange = useCallback(
    (rawValue: string) => {
      setCoagulationInput(rawValue);
      const syncResult = syncCoagulationScoreFromInput(
        rawValue,
        coagulationPoints,
        coagulationMode
      );
      setCoagulationPoints(syncResult.points);
    },
    [coagulationPoints, coagulationMode]
  );

  const handleCoagulationSelectPoints = useCallback(
    (selectedPoints: ChildPughPoints) => {
      const syncResult = syncCoagulationInputFromScore(
        selectedPoints,
        coagulationInput,
        coagulationMode
      );
      setCoagulationPoints(syncResult.points);
      if (syncResult.numericValue === null) {
        setCoagulationInput('');
      }
    },
    [coagulationInput, coagulationMode]
  );

  // Cr 单位切换 + 数值换算
  const handleCrUnitChange = useCallback(
    (nextUnit: CrUnit) => {
      const converted = convertCr(crInput, crUnit, nextUnit);
      setCrUnit(nextUnit);
      if (converted !== null) {
        setCrInput(
          formatConvertedNumber(converted, nextUnit === 'umol/L' ? 1 : 2)
        );
      }
    },
    [crInput, crUnit]
  );

  // 实时计算 Child-Pugh 与 MELD
  const prognosis = useMemo(
    () =>
      calculateChildPugh({
        encephalopathy,
        ascites,
        tbilPoints,
        albPoints,
        coagulationPoints,
      }),
    [encephalopathy, ascites, tbilPoints, albPoints, coagulationPoints]
  );

  const meldEvaluation = useMemo(
    () =>
      evaluateMeld({
        tbilValue: tbilInput,
        tbilUnit,
        coagulationMode,
        inrValue: coagulationMode === 'inr' ? coagulationInput : null,
        crValue: crInput,
        crUnit,
        naValue: naInput,
      }),
    [tbilInput, tbilUnit, coagulationMode, coagulationInput, crInput, crUnit, naInput]
  );

  // 复制病历摘要文本
  const handleCopySummary = useCallback(async () => {
    const summaryText = formatClinicalSummary({
      encephalopathy,
      ascites,
      tbilPoints,
      albPoints,
      coagulationPoints,
      tbilValue: tbilInput,
      tbilUnit,
      albValue: albInput,
      albUnit,
      coagulationMode,
      coagulationValue: coagulationInput,
      crValue: crInput,
      crUnit,
      naValue: naInput,
    });

    const success = await copyTextWithFallback(summaryText);
    if (success) {
      showToast('已复制到剪贴板', true);
    } else {
      showToast('复制失败，请检查浏览器剪贴板权限', false);
    }
  }, [
    encephalopathy,
    ascites,
    tbilPoints,
    albPoints,
    coagulationPoints,
    tbilInput,
    tbilUnit,
    albInput,
    albUnit,
    coagulationMode,
    coagulationInput,
    crInput,
    crUnit,
    naInput,
    showToast,
  ]);

  // 输入非法性校验（非空且无法解析为有效数值时提示）
  const isTbilInvalid =
    tbilInput.trim() !== '' &&
    parseValidNumber(tbilInput, { allowZero: true }) === null;

  const isAlbInvalid =
    albInput.trim() !== '' &&
    parseValidNumber(albInput, { allowZero: true }) === null;

  const isCoagInvalid =
    coagulationInput.trim() !== '' &&
    parseValidNumber(coagulationInput, {
      allowZero: coagulationMode === 'pt_prolong',
    }) === null;

  const tbilTierOptions = useMemo(
    () => getTbilTierOptions(tbilUnit, cholestatic),
    [tbilUnit, cholestatic]
  );

  const albTierOptions = useMemo(() => getAlbTierOptions(albUnit), [albUnit]);

  const coagulationTierOptions = useMemo(
    () => getCoagulationTierOptions(coagulationMode),
    [coagulationMode]
  );

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <HeaderToolbar
        cholestatic={cholestatic}
        onToggleCholestatic={handleToggleCholestatic}
        onReset={handleReset}
      />

      {/* 主体内容区：预留充足底部内边距防止吸底栏遮挡免责声明 */}
      <main className="mx-auto max-w-lg space-y-3 px-4 pb-44 pt-3.5">
        <ClinicalOptionCard
          title="肝性脑病"
          subtitle="West-Haven 临床分期"
          value={encephalopathy}
          options={ENCEPHALOPATHY_OPTIONS}
          onChange={setEncephalopathy}
        />

        <ClinicalOptionCard
          title="腹水"
          subtitle="查体或影像学评估"
          value={ascites}
          options={ASCITES_OPTIONS}
          onChange={setAscites}
        />

        <LabScoreCard
          id="tbil-input"
          title="总胆红素 (TBil)"
          badgeText={cholestatic ? 'PBC/PSC 标准' : undefined}
          unit={tbilUnit}
          unitOptions={[
            { value: 'umol/L', label: 'μmol/L' },
            { value: 'mg/dL', label: 'mg/dL' },
          ]}
          unitDisplayLabel={formatTbilUnitLabel(tbilUnit)}
          inputValue={tbilInput}
          placeholder={
            tbilUnit === 'umol/L'
              ? '输入总胆红素，或直接点选下方分值'
              : '输入总胆红素（mg/dL），或直接点选分值'
          }
          points={tbilPoints}
          tierOptions={tbilTierOptions}
          isInputInvalid={isTbilInvalid}
          invalidHint="请输入有效的非负数值"
          onUnitChange={handleTbilUnitChange}
          onInputChange={handleTbilInputChange}
          onSelectPoints={handleTbilSelectPoints}
        />

        <LabScoreCard
          id="alb-input"
          title="血清白蛋白 (Alb)"
          unit={albUnit}
          unitOptions={[
            { value: 'g/L', label: 'g/L' },
            { value: 'g/dL', label: 'g/dL' },
          ]}
          unitDisplayLabel={albUnit}
          inputValue={albInput}
          placeholder={
            albUnit === 'g/L'
              ? '输入白蛋白（g/L），或直接点选分值'
              : '输入白蛋白（g/dL），或直接点选分值'
          }
          points={albPoints}
          tierOptions={albTierOptions}
          isInputInvalid={isAlbInvalid}
          invalidHint="请输入有效的非负数值"
          onUnitChange={handleAlbUnitChange}
          onInputChange={handleAlbInputChange}
          onSelectPoints={handleAlbSelectPoints}
        />

        <LabScoreCard
          id="coagulation-input"
          title="凝血功能"
          unit={coagulationMode}
          unitOptions={[
            { value: 'inr', label: 'INR' },
            { value: 'pt_prolong', label: 'PT延长(s)' },
          ]}
          unitDisplayLabel={coagulationMode === 'inr' ? 'INR' : '秒 (s)'}
          inputValue={coagulationInput}
          placeholder={
            coagulationMode === 'inr'
              ? '输入 INR 数值，或直接点选分值'
              : '输入 PT 较对照延长秒数，或点选分值'
          }
          points={coagulationPoints}
          tierOptions={coagulationTierOptions}
          isInputInvalid={isCoagInvalid}
          invalidHint={
            coagulationMode === 'inr'
              ? '请输入大于 0 的有效 INR 数值'
              : '请输入有效的非负延长秒数'
          }
          onUnitChange={handleCoagulationModeChange}
          onInputChange={handleCoagulationInputChange}
          onSelectPoints={handleCoagulationSelectPoints}
        />

        <MeldPanel
          tbilInput={tbilInput}
          tbilUnit={tbilUnit}
          coagulationMode={coagulationMode}
          coagulationInput={coagulationInput}
          crInput={crInput}
          crUnit={crUnit}
          naInput={naInput}
          meldEvaluation={meldEvaluation}
          onCrUnitChange={handleCrUnitChange}
          onCrInputChange={setCrInput}
          onNaInputChange={setNaInput}
          onSwitchToInrMode={() => handleCoagulationModeChange('inr')}
        />

        {/* 医疗免责声明 */}
        <footer className="px-2 pt-2 text-center">
          <p className="text-[11px] leading-relaxed text-slate-400">
            仅供临床医务人员参考，不作为独立诊疗依据
          </p>
        </footer>
      </main>

      <BottomResultBar
        prognosis={prognosis}
        meldEvaluation={meldEvaluation}
        copied={copied}
        toastMessage={toastMessage}
        onCopySummary={handleCopySummary}
      />
    </div>
  );
}

export default App;
