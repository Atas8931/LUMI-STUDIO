'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { HomeData } from '../app/photos';

const base = (process.env.NEXT_PUBLIC_API_BASE_URL || '').replace(/\/$/, '');

type RequestState<T> = {
  path: string;
  data?: T;
  failed: boolean;
  loading: boolean;
};

export function useApi<T>(path: string) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<RequestState<T>>({ path, loading: true, failed: false });

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let active = true;
    // 保留上次的分类按钮，切换期间只隐藏旧作品。
    setState((old) => ({ path, data: old.data, loading: true, failed: false }));
    async function load() {
      try {
        const response = await fetch(base + path, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error(String(response.status));
        const data: T = await response.json();
        if (active) setState({ path, data, loading: false, failed: false });
      } catch {
        if (active) setState((old) => ({ ...old, loading: false, failed: true }));
      } finally {
        clearTimeout(timer);
      }
    }
    load();
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [path, attempt]);

  const loading = state.path !== path || state.loading;
  return {
    data: loading || state.failed ? undefined : state.data,
    lastData: state.data,
    failed: !loading && state.failed,
    retry: () => setAttempt((n) => n + 1),
  };
}

const HomeContext = createContext<ReturnType<typeof useApi<HomeData>> | null>(null);

export function HomeProvider({ children }: { children: ReactNode }) {
  const home = useApi<HomeData>('/api/home');
  return <HomeContext.Provider value={home}>{children}</HomeContext.Provider>;
}

export function useHome() {
  const home = useContext(HomeContext);
  if (!home) throw new Error('缺少 HomeProvider');
  return home;
}

export function LoadStatus({
  name,
  failed,
  retry,
}: {
  name: string;
  failed: boolean;
  retry: () => void;
}) {
  return failed ? (
    <div className="load-status" role="alert">
      <p>{name}暂时无法加载，请稍后重试。</p>
      <button className="inline-link" onClick={retry}>
        重新加载
      </button>
    </div>
  ) : (
    <p className="load-status" role="status">
      正在加载{name}…
    </p>
  );
}
