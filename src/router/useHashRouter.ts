import { useCallback, useEffect, useState } from 'react';

export type AppRoute =
  | { name: 'home' }
  | { name: 'score'; id: string }
  | { name: 'bundle'; id: string };

/**
 * 解析 hash 字符串为应用路由
 */
export function parseHashRoute(hash: string): AppRoute {
  const cleaned = hash.replace(/^#/, '') || '/';
  const scoreMatch = cleaned.match(/^\/score\/([a-z0-9-]+)$/i);
  if (scoreMatch) {
    return { name: 'score', id: scoreMatch[1] };
  }
  const bundleMatch = cleaned.match(/^\/bundle\/([a-z0-9-]+)$/i);
  if (bundleMatch) {
    return { name: 'bundle', id: bundleMatch[1] };
  }
  return { name: 'home' };
}

/**
 * 零依赖轻量 Hash 路由 Hook（兼容 Capacitor 本地 WebView 与 PWA 离线环境）
 */
export function useHashRouter() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { name: 'home' }
  );

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((to: string) => {
    const targetHash = to.startsWith('#') ? to : `#${to}`;
    if (window.location.hash === targetHash) return;
    window.location.hash = targetHash;
  }, []);

  const goHome = useCallback(() => {
    if (window.location.hash && window.location.hash !== '#/' && window.location.hash !== '#') {
      window.history.back();
      // 若直接从深链进入导致历史栈为空，兜底重置到首页
      window.setTimeout(() => {
        if (parseHashRoute(window.location.hash).name !== 'home') {
          window.location.hash = '#/';
        }
      }, 60);
    } else {
      window.location.hash = '#/';
    }
  }, []);

  return { route, navigate, goHome };
}
