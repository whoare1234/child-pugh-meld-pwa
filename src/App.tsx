import React, { useEffect, useRef, useState } from 'react';
import { PatientSheet } from './components/primitives';
import { PatientProvider, usePatientActions } from './core/patientStore';
import { BundlePage } from './pages/BundlePage';
import { HomePage } from './pages/HomePage';
import { ScorePage } from './pages/ScorePage';
import { registerBackButton, syncStatusBar } from './platform/native';
import { useHashRouter } from './router/useHashRouter';

const EXIT_CONFIRM_WINDOW_MS = 2000;

const AppShell: React.FC = () => {
  const { route, navigate, goHome } = useHashRouter();
  const { isDarkResolved, recordRecent } = usePatientActions();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [exitToastVisible, setExitToastVisible] = useState(false);

  const lastBackPressRef = useRef<number>(0);
  const exitToastTimerRef = useRef<number | null>(null);

  // 保存最新状态给原生返回键监听，避免重复绑定
  const navStateRef = useRef({
    sheetOpen,
    searchQuery,
    route,
    goHome,
  });

  useEffect(() => {
    navStateRef.current = { sheetOpen, searchQuery, route, goHome };
  }, [sheetOpen, searchQuery, route, goHome]);

  // 同步 Android 状态栏明暗与深色模式
  useEffect(() => {
    void syncStatusBar(isDarkResolved);
  }, [isDarkResolved]);

  // 进入评分页或联评页时自动记录最近使用
  useEffect(() => {
    if (route.name === 'score') {
      recordRecent(route.id);
    } else if (route.name === 'bundle') {
      recordRecent(`bundle:${route.id}`);
    }
  }, [route, recordRecent]);

  // 注册 Android 返回键逐级拦截：
  // 1. 关 PatientSheet -> 2. 清空搜索 -> 3. 子页回首页 -> 4. 首页 2 秒内再按退出
  useEffect(() => {
    const unregister = registerBackButton(() => {
      const current = navStateRef.current;

      if (current.sheetOpen) {
        setSheetOpen(false);
        return true;
      }

      if (current.route.name === 'home' && current.searchQuery.trim() !== '') {
        setSearchQuery('');
        return true;
      }

      if (current.route.name !== 'home') {
        current.goHome();
        return true;
      }

      const now = Date.now();
      if (now - lastBackPressRef.current < EXIT_CONFIRM_WINDOW_MS) {
        return false;
      }

      lastBackPressRef.current = now;
      setExitToastVisible(true);
      if (exitToastTimerRef.current !== null) {
        window.clearTimeout(exitToastTimerRef.current);
      }
      exitToastTimerRef.current = window.setTimeout(() => {
        setExitToastVisible(false);
        exitToastTimerRef.current = null;
      }, EXIT_CONFIRM_WINDOW_MS);
      return true;
    });

    return () => {
      unregister();
      if (exitToastTimerRef.current !== null) {
        window.clearTimeout(exitToastTimerRef.current);
      }
    };
  }, []);

  return (
    <>
      {route.name === 'score' ? (
        <ScorePage
          scoreId={route.id}
          onGoHome={goHome}
          onOpenPatientSheet={() => setSheetOpen(true)}
        />
      ) : route.name === 'bundle' ? (
        <BundlePage
          bundleId={route.id}
          onGoHome={goHome}
          onOpenPatientSheet={() => setSheetOpen(true)}
        />
      ) : (
        <HomePage
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          onNavigate={navigate}
          onOpenPatientSheet={() => setSheetOpen(true)}
        />
      )}

      {/* 全局挂载患者化验单快捷池抽屉 */}
      <PatientSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />

      {/* Android 首页再按一次退出 Toast */}
      {exitToastVisible && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-12 z-50 flex justify-center px-4"
        >
          <div className="rounded-full bg-slate-900/95 px-4 py-2.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md dark:bg-slate-100/95 dark:text-slate-900">
            再按一次退出 GastroScore
          </div>
        </div>
      )}
    </>
  );
};

export function App() {
  return (
    <PatientProvider>
      <AppShell />
    </PatientProvider>
  );
}

export default App;
