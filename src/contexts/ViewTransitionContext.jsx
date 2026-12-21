import React, { createContext, useContext, useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import api from '../api';
import { PERF_LITE } from '../perf';

const isHoverSupported = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;

const ViewTransitionStateContext = createContext(null);
const ViewTransitionActionsContext = createContext({
  navigateWithTransition: () => {},
  prefetchRoute: () => {}
});

const ROUTE_PREFETCH = {
  '/index': {
    preload: () => import('../components/IndexView'),
    queryKey: ['chapters'],
    url: '/chapters?lean=true'
  },
  '/visuals': {
    preload: () => import('../components/visuals/VisualsView'),
    queryKey: ['visuals'],
    url: '/visuals'
  },
  '/video': {
    preload: () => import('../components/video/VideoView'),
    queryKey: ['videos'],
    url: '/videos'
  },
  '/gamedev': {
    preload: () => import('../components/games/GamesView'),
    queryKey: ['games'],
    url: '/games'
  },
  '/dev': {
    preload: () => import('../components/dev/DevView'),
    queryKey: ['dev-projects'],
    url: '/dev-projects'
  },
  '/music': {
    preload: () => import('../components/music/MusicView'),
    queryKey: ['tracks'],
    url: '/tracks'
  },
  '/about': {
    preload: () => import('../components/about/AboutView'),
    queryKey: ['about'],
    url: '/about'
  }
};

const ROUTE_TRANSITIONS = {
  '/index': {
    type: 'letters',
    swapAtMs: 480,
    totalMs: 1060,
    preload: () => import('../components/IndexView')
  },
  '/dev': {
    type: 'dev',
    swapAtMs: 360,
    totalMs: 840,
    preload: () => import('../components/dev/DevView')
  },
  '/gamedev': {
    type: 'games',
    swapAtMs: 360,
    totalMs: 920,
    preload: () => import('../components/games/GamesView')
  },
  '/music': {
    type: 'music',
    swapAtMs: 360,
    totalMs: 920,
    preload: () => import('../components/music/MusicView')
  },
  '/video': {
    type: 'video',
    swapAtMs: 380,
    totalMs: 940,
    preload: () => import('../components/video/VideoView')
  },
  '/visuals': {
    type: 'visuals',
    swapAtMs: 400,
    totalMs: 940,
    preload: () => import('../components/visuals/VisualsView')
  }
};

export function ViewTransitionProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [transition, setTransition] = useState(null);
  const timersRef = useRef([]);
  const seqRef = useRef(0);
  const prefetchedRef = useRef(new Set());
  const pathnameRef = useRef(location.pathname);
  pathnameRef.current = location.pathname;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const prefetchRoute = useCallback(
    (targetPath) => {
      if (!isHoverSupported || !targetPath || prefetchedRef.current.has(targetPath)) return;
      const meta = ROUTE_PREFETCH[targetPath];
      if (!meta) return;
      prefetchedRef.current.add(targetPath);
      try {
        meta.preload?.().catch(() => {});
      } catch {}
      if (meta.queryKey && meta.url) {
        queryClient.prefetchQuery({
          queryKey: meta.queryKey,
          queryFn: async () => {
            const res = await api.get(meta.url, { ignoreGlobalError: true });
            return res.data;
          }
        }).catch(() => {});
      }
    },
    [queryClient]
  );

  const navigateWithTransition = useCallback(
    (targetPath) => {
      if (!targetPath) return;

      // Same route or Letters (/index) or reduced motion / perf-lite -> direct navigation
      const config = ROUTE_TRANSITIONS[targetPath];
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!config || targetPath === pathnameRef.current || prefersReduced || PERF_LITE) {
        clearTimers();
        setTransition(null);
        navigate(targetPath);
        return;
      }

      clearTimers();

      // Warm up the target route's lazy JS chunk during the entry curtain
      try {
        config.preload?.().catch(() => {});
      } catch {}

      seqRef.current += 1;
      const id = seqRef.current;

      setTransition({
        id,
        type: config.type,
        phase: 'enter',
        swapAtMs: config.swapAtMs,
        totalMs: config.totalMs
      });

      const swapTimer = setTimeout(() => {
        navigate(targetPath);
        setTransition((prev) => (prev && prev.id === id ? { ...prev, phase: 'exit' } : prev));
      }, config.swapAtMs);

      const endTimer = setTimeout(() => {
        setTransition((prev) => (prev && prev.id === id ? null : prev));
      }, config.totalMs);

      timersRef.current = [swapTimer, endTimer];
    },
    [navigate, clearTimers]
  );

  const actions = useMemo(
    () => ({ navigateWithTransition, prefetchRoute }),
    [navigateWithTransition, prefetchRoute]
  );

  return (
    <ViewTransitionActionsContext.Provider value={actions}>
      <ViewTransitionStateContext.Provider value={transition}>
        {children}
      </ViewTransitionStateContext.Provider>
    </ViewTransitionActionsContext.Provider>
  );
}

export function useViewTransitionActions() {
  return useContext(ViewTransitionActionsContext);
}

export function useViewTransitionState() {
  return useContext(ViewTransitionStateContext);
}

export function useViewTransition() {
  const transition = useContext(ViewTransitionStateContext);
  const actions = useContext(ViewTransitionActionsContext);
  return { transition, ...actions };
}
