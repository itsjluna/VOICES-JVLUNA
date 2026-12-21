import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import DockNav from './components/DockNav';
import FlashlightOverlay from './components/FlashlightOverlay';
import GlobalAdvisory from './components/GlobalAdvisory';
import { ViewTransitionProvider } from './contexts/ViewTransitionContext';
import ViewTransitionOverlay from './components/transitions/ViewTransitionOverlay';

import { useMobileTapFix } from './hooks/useMobileTapFix';

import WelcomeScreen from './components/WelcomeScreen';

function lazyWithRetry(importer) {
  return React.lazy(() =>
    importer().catch((err) => {
      const key = `chunk_reload_${window.location.pathname}`;
      try {
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          window.location.reload();
          return new Promise(() => {});
        }
        sessionStorage.removeItem(key);
      } catch {}
      throw err;
    })
  );
}

class RouteErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', gap: '1rem', textAlign: 'center', padding: '2rem' }}>
          <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', opacity: 0.85 }}>
            A new version of the site was just published.
          </p>
          <button type="button" onClick={() => window.location.reload()}>
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const IndexView = lazyWithRetry(() => import('./components/IndexView'));
const ChapterView = lazyWithRetry(() => import('./components/ChapterView'));
const PoemView = lazyWithRetry(() => import('./components/PoemView'));
const IntermissionView = lazyWithRetry(() => import('./components/IntermissionView'));
const VentView = lazyWithRetry(() => import('./components/VentView'));

const AdminDashboard = lazyWithRetry(() => import('./components/AdminDashboard'));
const ErrorView = lazyWithRetry(() => import('./components/ErrorView'));
const CountdownView = lazyWithRetry(() => import('./components/CountdownView'));
const MusicView = lazyWithRetry(() => import('./components/music/MusicView'));
const VideoView = lazyWithRetry(() => import('./components/video/VideoView'));
const GamesView = lazyWithRetry(() => import('./components/games/GamesView'));
const VisualsView = lazyWithRetry(() => import('./components/visuals/VisualsView'));
const DevView = lazyWithRetry(() => import('./components/dev/DevView'));
const AboutView = lazyWithRetry(() => import('./components/about/AboutView'));
const CardView = lazyWithRetry(() => import('./components/card/CardView'));

const SUSPENSE_FALLBACK = (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'var(--text-color)' }}>
    Loading...
  </div>
);

const LAUNCH_DATE_MS = new Date('2026-10-02T23:00:00-06:00').getTime();

function computeIsLocked() {
  const isProd = import.meta.env.VITE_VERCEL_ENV === 'production' || process.env.VERCEL_ENV === 'production';
  if (!isProd || Date.now() >= LAUNCH_DATE_MS) return false;
  const path = window.location.pathname;
  return !(path.startsWith('/admin') || path.startsWith('/dashboard'));
}

function AnimatedRoutes() {
  const location = useLocation();
  const navigate = useNavigate();
  const pathnameRef = React.useRef(location.pathname);
  pathnameRef.current = location.pathname;

  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  React.useEffect(() => {
    const handleApiError = (e) => {
      if (pathnameRef.current !== '/error') {
        navigate(`/error?code=${e.detail.code}`, { replace: true });
      }
    };
    window.addEventListener('api-error', handleApiError);
    return () => window.removeEventListener('api-error', handleApiError);
  }, [navigate]);

  return (
    <RouteErrorBoundary key={location.pathname}>
      <AnimatePresence mode="wait">
        <React.Suspense fallback={SUSPENSE_FALLBACK}>
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<WelcomeScreen />} />
            <Route path="/index" element={<IndexView />} />
            <Route path="/journal" element={<Navigate to="/index" replace />} />
            <Route path="/chapter/:id" element={<ChapterView />} />
            <Route path="/intermission/:id" element={<IntermissionView />} />
            <Route path="/vent/:id" element={<VentView />} />
            <Route path="/poem/:id" element={<PoemView />} />
            <Route path="/visuals" element={<VisualsView />} />
            <Route path="/video" element={<VideoView />} />
            <Route path="/gamedev" element={<GamesView />} />
            <Route path="/dev" element={<DevView />} />
            <Route path="/music" element={<MusicView />} />
            <Route path="/about" element={<AboutView />} />
            <Route path="/card" element={<CardView />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/error" element={<ErrorView />} />
            <Route path="*" element={<ErrorView fallbackCode={404} />} />
          </Routes>
        </React.Suspense>
      </AnimatePresence>
    </RouteErrorBoundary>
  );
}

function App() {
  useMobileTapFix();
  const [isLocked, setIsLocked] = React.useState(computeIsLocked);

  React.useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    const handlePreloadError = () => {
      const key = `vite_preload_${window.location.pathname}`;
      try {
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          window.location.reload();
        }
      } catch {
        window.location.reload();
      }
    };
    window.addEventListener('vite:preloadError', handlePreloadError);
    return () => window.removeEventListener('vite:preloadError', handlePreloadError);
  }, []);

  React.useEffect(() => {
    if (!isLocked) return;
    const interval = setInterval(() => {
      if (!computeIsLocked()) {
        setIsLocked(false);
        clearInterval(interval);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isLocked]);

  return (
    <Router>
      {isLocked ? (
        <React.Suspense fallback={SUSPENSE_FALLBACK}>
          <CountdownView />
        </React.Suspense>
      ) : (
        <GlobalAdvisory>
          <ViewTransitionProvider>
            <FlashlightOverlay />
            <ViewTransitionOverlay />
            <DockNav />
            <div className="container">
              <AnimatedRoutes />
            </div>
          </ViewTransitionProvider>
        </GlobalAdvisory>
      )}
    </Router>
  );
}

export default App;
