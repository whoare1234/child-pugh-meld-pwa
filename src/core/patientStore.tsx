import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import type {
  AlbUnit,
  CoagulationMode,
  CrUnit,
  HbUnit,
  Sex,
  TbilUnit,
  UreaUnit,
} from './types';
import { convertAlb, convertCr, convertHb, convertTbil, convertUrea } from './units';

/** 患者化验与体征共享池（绝不写入 localStorage，仅短期内存 + sessionStorage 防切后台回收） */
export interface PatientState {
  bedLabel: string;
  // 通用与肝胆指标
  tbil: string;
  tbilUnit: TbilUnit;
  alb: string;
  albUnit: AlbUnit;
  inr: string;
  ptProlong: string;
  coagulationMode: CoagulationMode;
  cholestatic: boolean;
  cr: string;
  crUnit: CrUnit;
  na: string;
  dialysis: boolean;
  ast: string;
  alt: string;
  plt: string;
  // 人口学与生命体征（出血、胰腺炎、FIB-4、MELD 3.0 共享）
  age: string;
  sex: Sex;
  urea: string;
  ureaUnit: UreaUnit;
  hb: string;
  hbUnit: HbUnit;
  sbp: string;
  hr: string;
  // 胰腺炎/器官功能共享
  pao2: string;
  fio2: string;
  // 评分独有状态（保存在同一患者会话中，切换评分不丢失）
  cpEncephalopathy: 1 | 2 | 3;
  cpAscites: 1 | 2 | 3;
  cpTbilPoints: 1 | 2 | 3;
  cpAlbPoints: 1 | 2 | 3;
  cpCoagPoints: 1 | 2 | 3;
  gbsMelena: boolean;
  gbsSyncope: boolean;
  gbsLiverDisease: boolean;
  gbsHeartFailure: boolean;
  rockallComorbidity: 'none' | 'major' | 'severe';
  rockallDiagnosis: 'unset' | 'mw_no_srh' | 'other' | 'malignancy';
  rockallSrh: 'unset' | 'none_dark' | 'high_risk';
  aimsAlteredMental: boolean;
  forrestGrade: '' | 'Ia' | 'Ib' | 'IIa' | 'IIb' | 'IIc' | 'III';
  bisapImpairedMental: boolean;
  bisapPleuralEffusion: boolean;
  bisapSirsTemp: boolean;
  bisapSirsHr: boolean;
  bisapSirsResp: boolean;
  bisapSirsWbc: boolean;
  marshallCvState: 'sbp_ge_90' | 'fluid_resp' | 'fluid_non_resp' | 'ph_lt_7_3' | 'ph_lt_7_2';
  mayoStool: 0 | 1 | 2 | 3;
  mayoBlood: 0 | 1 | 2 | 3;
  mayoPga: 0 | 1 | 2 | 3;
  mayoEndoscopy: '' | 0 | 1 | 2 | 3;
  // 时间戳用于 30 分钟跨班防串病人提醒
  lastUpdatedAt: number | null;
}

export const INITIAL_PATIENT_STATE: PatientState = {
  bedLabel: '',
  tbil: '',
  tbilUnit: 'umol/L',
  alb: '',
  albUnit: 'g/L',
  inr: '',
  ptProlong: '',
  coagulationMode: 'inr',
  cholestatic: false,
  cr: '',
  crUnit: 'umol/L',
  na: '137',
  dialysis: false,
  ast: '',
  alt: '',
  plt: '',
  age: '',
  sex: 'male',
  urea: '',
  ureaUnit: 'mmol/L',
  hb: '',
  hbUnit: 'g/L',
  sbp: '',
  hr: '',
  pao2: '',
  fio2: '',
  cpEncephalopathy: 1,
  cpAscites: 1,
  cpTbilPoints: 1,
  cpAlbPoints: 1,
  cpCoagPoints: 1,
  gbsMelena: false,
  gbsSyncope: false,
  gbsLiverDisease: false,
  gbsHeartFailure: false,
  rockallComorbidity: 'none',
  rockallDiagnosis: 'unset',
  rockallSrh: 'unset',
  aimsAlteredMental: false,
  forrestGrade: '',
  bisapImpairedMental: false,
  bisapPleuralEffusion: false,
  bisapSirsTemp: false,
  bisapSirsHr: false,
  bisapSirsResp: false,
  bisapSirsWbc: false,
  marshallCvState: 'sbp_ge_90',
  mayoStool: 0,
  mayoBlood: 0,
  mayoPga: 0,
  mayoEndoscopy: '',
  lastUpdatedAt: null,
};

type PatientAction =
  | { type: 'PATCH'; patch: Partial<PatientState>; silent?: boolean }
  | { type: 'SET_TBIL_UNIT'; unit: TbilUnit }
  | { type: 'SET_ALB_UNIT'; unit: AlbUnit }
  | { type: 'SET_CR_UNIT'; unit: CrUnit }
  | { type: 'SET_HB_UNIT'; unit: HbUnit }
  | { type: 'SET_UREA_UNIT'; unit: UreaUnit }
  | { type: 'RESET'; nextState?: PatientState }
  | { type: 'TOUCH' };

const SESSION_KEY = 'gastroscore_patient_session_v2';
const STALE_TIMEOUT_MS = 30 * 60 * 1000; // 30 分钟跨班防串病人提醒

function loadSessionPatient(): PatientState {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return INITIAL_PATIENT_STATE;
    const parsed = JSON.parse(raw) as Partial<PatientState>;
    return { ...INITIAL_PATIENT_STATE, ...parsed };
  } catch {
    return INITIAL_PATIENT_STATE;
  }
}

function patientReducer(state: PatientState, action: PatientAction): PatientState {
  const now = Date.now();
  switch (action.type) {
    case 'PATCH':
      return {
        ...state,
        ...action.patch,
        lastUpdatedAt: action.silent ? state.lastUpdatedAt : now,
      };
    case 'SET_TBIL_UNIT': {
      if (state.tbilUnit === action.unit) return state;
      const converted = convertTbil(state.tbil, state.tbilUnit, action.unit);
      return {
        ...state,
        tbilUnit: action.unit,
        tbil: converted === null ? state.tbil : String(converted),
        lastUpdatedAt: state.tbil ? now : state.lastUpdatedAt,
      };
    }
    case 'SET_ALB_UNIT': {
      if (state.albUnit === action.unit) return state;
      const converted = convertAlb(state.alb, state.albUnit, action.unit);
      return {
        ...state,
        albUnit: action.unit,
        alb: converted === null ? state.alb : String(converted),
        lastUpdatedAt: state.alb ? now : state.lastUpdatedAt,
      };
    }
    case 'SET_CR_UNIT': {
      if (state.crUnit === action.unit) return state;
      const converted = convertCr(state.cr, state.crUnit, action.unit);
      return {
        ...state,
        crUnit: action.unit,
        cr: converted === null ? state.cr : String(converted),
        lastUpdatedAt: state.cr ? now : state.lastUpdatedAt,
      };
    }
    case 'SET_HB_UNIT': {
      if (state.hbUnit === action.unit) return state;
      const converted = convertHb(state.hb, state.hbUnit, action.unit);
      return {
        ...state,
        hbUnit: action.unit,
        hb: converted === null ? state.hb : String(converted),
        lastUpdatedAt: state.hb ? now : state.lastUpdatedAt,
      };
    }
    case 'SET_UREA_UNIT': {
      if (state.ureaUnit === action.unit) return state;
      const converted = convertUrea(state.urea, state.ureaUnit, action.unit);
      return {
        ...state,
        ureaUnit: action.unit,
        urea: converted === null ? state.urea : String(converted),
        lastUpdatedAt: state.urea ? now : state.lastUpdatedAt,
      };
    }
    case 'RESET':
      if (action.nextState) return action.nextState;
      // 保留用户常用单位制，清空患者所有化验与体征
      return {
        ...INITIAL_PATIENT_STATE,
        tbilUnit: state.tbilUnit,
        albUnit: state.albUnit,
        crUnit: state.crUnit,
        hbUnit: state.hbUnit,
        ureaUnit: state.ureaUnit,
        coagulationMode: state.coagulationMode,
      };
    case 'TOUCH':
      return { ...state, lastUpdatedAt: now };
    default:
      return state;
  }
}

/** 统计当前患者已录入的非空共享指标 */
export function hasPatientData(state: PatientState): boolean {
  return Boolean(
    state.bedLabel.trim() ||
      state.tbil.trim() ||
      state.alb.trim() ||
      state.inr.trim() ||
      state.ptProlong.trim() ||
      state.cr.trim() ||
      state.ast.trim() ||
      state.alt.trim() ||
      state.plt.trim() ||
      state.age.trim() ||
      state.urea.trim() ||
      state.hb.trim() ||
      state.sbp.trim() ||
      state.hr.trim() ||
      state.pao2.trim() ||
      state.fio2.trim() ||
      state.forrestGrade !== '' ||
      state.dialysis ||
      state.cholestatic ||
      state.cpEncephalopathy > 1 ||
      state.cpAscites > 1 ||
      state.gbsMelena ||
      state.gbsSyncope ||
      state.gbsLiverDisease ||
      state.gbsHeartFailure ||
      state.rockallComorbidity !== 'none' ||
      state.rockallDiagnosis !== 'unset' ||
      state.rockallSrh !== 'unset' ||
      state.aimsAlteredMental ||
      state.bisapImpairedMental ||
      state.bisapPleuralEffusion ||
      state.mayoStool > 0 ||
      state.mayoBlood > 0 ||
      state.mayoPga > 0 ||
      state.mayoEndoscopy !== ''
  );
}

/** 判断某个共享指标键是否已有录入值 */
export function isSharedKeyFilled(state: PatientState, key: string): boolean {
  switch (key) {
    case 'tbil':
      return state.tbil.trim() !== '';
    case 'alb':
      return state.alb.trim() !== '';
    case 'inr':
      return state.inr.trim() !== '';
    case 'ptProlong':
      return state.ptProlong.trim() !== '';
    case 'cr':
      return state.cr.trim() !== '';
    case 'na':
      return state.na.trim() !== '';
    case 'ast':
      return state.ast.trim() !== '';
    case 'alt':
      return state.alt.trim() !== '';
    case 'plt':
      return state.plt.trim() !== '';
    case 'hb':
      return state.hb.trim() !== '';
    case 'urea':
      return state.urea.trim() !== '';
    case 'sbp':
      return state.sbp.trim() !== '';
    case 'hr':
      return state.hr.trim() !== '';
    case 'pao2':
      return state.pao2.trim() !== '';
    case 'fio2':
      return state.fio2.trim() !== '';
    case 'age':
      return state.age.trim() !== '';
    case 'sex':
      return true;
    default:
      return false;
  }
}

export type ThemeMode = 'system' | 'light' | 'dark';
export type FontSizeMode = 'normal' | 'large';

export interface PreferencesState {
  favorites: string[];
  recentIds: string[];
  theme: ThemeMode;
  fontSize: FontSizeMode;
  hapticsEnabled: boolean;
}

const PREFS_KEY = 'gastroscore_prefs_v2';

const DEFAULT_PREFS: PreferencesState = {
  favorites: ['child-pugh', 'meld', 'gbs', 'bisap'],
  recentIds: [],
  theme: 'system',
  fontSize: 'normal',
  hapticsEnabled: true,
};

function loadPrefs(): PreferencesState {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<PreferencesState>;
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : DEFAULT_PREFS.favorites,
      recentIds: Array.isArray(parsed.recentIds) ? parsed.recentIds : DEFAULT_PREFS.recentIds,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

interface PatientDispatchValue {
  dispatch: React.Dispatch<PatientAction>;
  patchPatient: (patch: Partial<PatientState>, silent?: boolean) => void;
  resetPatient: () => void;
  undoResetPatient: () => void;
  canUndoReset: boolean;
  isStaleSession: boolean;
  staleMinutes: number;
  confirmSamePatient: () => void;
  filledCount: number;
  hasData: boolean;
  // 偏好操作
  prefs: PreferencesState;
  toggleFavorite: (id: string) => void;
  recordRecent: (id: string) => void;
  setTheme: (theme: ThemeMode) => void;
  cycleTheme: () => void;
  toggleFontSize: () => void;
  toggleHaptics: () => void;
  isDarkResolved: boolean;
}

const PatientStateContext = createContext<PatientState>(INITIAL_PATIENT_STATE);
const PatientDispatchContext = createContext<PatientDispatchValue | null>(null);

export const PatientProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, dispatch] = useReducer(patientReducer, undefined, loadSessionPatient);
  const [prefs, setPrefs] = useState<PreferencesState>(loadPrefs);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );
  const [canUndoReset, setCanUndoReset] = useState(false);
  const [staleMinutes, setStaleMinutes] = useState(0);
  const undoSnapshotRef = useRef<PatientState | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  // 同步患者化验池到 sessionStorage（非 localStorage）
  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
    } catch {
      // 忽略存储配额限制
    }
  }, [state]);

  // 同步非患者偏好到 localStorage
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // 忽略存储配额限制
    }
  }, [prefs]);

  // 监听系统深色模式变化
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const isDarkResolved = prefs.theme === 'dark' || (prefs.theme === 'system' && systemDark);

  // 应用 dark 与大字号 class 到 <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDarkResolved);
    root.classList.toggle('font-large', prefs.fontSize === 'large');
  }, [isDarkResolved, prefs.fontSize]);

  // 检查 30 分钟跨班防串病人提醒
  useEffect(() => {
    const checkStale = () => {
      if (!state.lastUpdatedAt || !hasPatientData(state)) {
        setStaleMinutes(0);
        return;
      }
      const diff = Date.now() - state.lastUpdatedAt;
      setStaleMinutes(diff >= STALE_TIMEOUT_MS ? Math.floor(diff / 60000) : 0);
    };
    checkStale();
    const timer = window.setInterval(checkStale, 60000);
    const onVis = () => {
      if (document.visibilityState === 'visible') checkStale();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [state]);

  const patchPatient = useCallback((patch: Partial<PatientState>, silent?: boolean) => {
    dispatch({ type: 'PATCH', patch, silent });
  }, []);

  const resetPatient = useCallback(() => {
    undoSnapshotRef.current = state;
    dispatch({ type: 'RESET' });
    setCanUndoReset(true);
    setStaleMinutes(0);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => {
      undoSnapshotRef.current = null;
      setCanUndoReset(false);
    }, 5000);
  }, [state]);

  const undoResetPatient = useCallback(() => {
    if (undoSnapshotRef.current) {
      dispatch({ type: 'RESET', nextState: undoSnapshotRef.current });
      undoSnapshotRef.current = null;
    }
    setCanUndoReset(false);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
  }, []);

  const confirmSamePatient = useCallback(() => {
    dispatch({ type: 'TOUCH' });
    setStaleMinutes(0);
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setPrefs((prev) => {
      const exists = prev.favorites.includes(id);
      return {
        ...prev,
        favorites: exists
          ? prev.favorites.filter((item) => item !== id)
          : [id, ...prev.favorites],
      };
    });
  }, []);

  const recordRecent = useCallback((id: string) => {
    setPrefs((prev) => ({
      ...prev,
      recentIds: [id, ...prev.recentIds.filter((item) => item !== id)].slice(0, 6),
    }));
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setPrefs((prev) => ({ ...prev, theme }));
  }, []);

  const cycleTheme = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      theme:
        prev.theme === 'system'
          ? 'dark'
          : prev.theme === 'dark'
            ? 'light'
            : 'system',
    }));
  }, []);

  const toggleFontSize = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      fontSize: prev.fontSize === 'normal' ? 'large' : 'normal',
    }));
  }, []);

  const toggleHaptics = useCallback(() => {
    setPrefs((prev) => ({ ...prev, hapticsEnabled: !prev.hapticsEnabled }));
  }, []);

  const hasData = useMemo(() => hasPatientData(state), [state]);
  const filledCount = useMemo(() => {
    const keys = [
      'tbil',
      'alb',
      'inr',
      'cr',
      'ast',
      'alt',
      'plt',
      'age',
      'urea',
      'hb',
      'sbp',
      'hr',
      'pao2',
      'fio2',
    ];
    return keys.filter((k) => isSharedKeyFilled(state, k)).length;
  }, [state]);

  const dispatchValue = useMemo<PatientDispatchValue>(
    () => ({
      dispatch,
      patchPatient,
      resetPatient,
      undoResetPatient,
      canUndoReset,
      isStaleSession: staleMinutes > 0,
      staleMinutes,
      confirmSamePatient,
      filledCount,
      hasData,
      prefs,
      toggleFavorite,
      recordRecent,
      setTheme,
      cycleTheme,
      toggleFontSize,
      toggleHaptics,
      isDarkResolved,
    }),
    [
      patchPatient,
      resetPatient,
      undoResetPatient,
      canUndoReset,
      staleMinutes,
      confirmSamePatient,
      filledCount,
      hasData,
      prefs,
      toggleFavorite,
      recordRecent,
      setTheme,
      cycleTheme,
      toggleFontSize,
      toggleHaptics,
      isDarkResolved,
    ]
  );

  return (
    <PatientStateContext.Provider value={state}>
      <PatientDispatchContext.Provider value={dispatchValue}>
        {children}
      </PatientDispatchContext.Provider>
    </PatientStateContext.Provider>
  );
};

export function usePatientState(): PatientState {
  return useContext(PatientStateContext);
}

export function usePatientActions(): PatientDispatchValue {
  const ctx = useContext(PatientDispatchContext);
  if (!ctx) {
    throw new Error('usePatientActions 必须在 PatientProvider 内使用');
  }
  return ctx;
}
