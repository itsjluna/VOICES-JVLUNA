import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import DockNav from './components/DockNav';
import FlashlightOverlay from './components/FlashlightOverlay';
import GlobalAdvisory from './components/GlobalAdvisory';

import { useMobileTapFix } from './hooks/useMobileTapFix';

import WelcomeScreen from './components/WelcomeScreen';
const IndexView = React.lazy(() => import('./components/IndexView'));
const ChapterView = React.lazy(() => import('./components/ChapterView'));
const PoemView = React.lazy(() => import('./components/PoemView'));
const IntermissionView = React.lazy(() => import('./components/IntermissionView'));
const VentView = React.lazy(() => import('./components/VentView'));

const AdminDashboard = React.lazy(() => import('./components/AdminDashboard'));
const ErrorView = React.lazy(() => import('./components/ErrorView'));
const CountdownView = React.lazy(() => import('./components/CountdownView'));
const MusicView = React.lazy(() => import('./components/music/MusicView'));
const VideoView = React.lazy(() => import('./components/video/VideoView'));
const GamesView = React.lazy(() => import('./components/games/GamesView'));
const VisualsView = React.lazy(() => import('./components/visuals/VisualsView'));
const DevView = React.lazy(() => import('./components/dev/DevView'));
const AboutView = React.lazy(() => import('./components/about/AboutView'));
const CardView = React.lazy(() => import('./components/card/CardView'));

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
  );
}

function App() {
  useMobileTapFix();
  const [isLocked, setIsLocked] = React.useState(computeIsLocked);

  React.useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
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
          <FlashlightOverlay />
          <DockNav />
          <div className="container">
            <AnimatedRoutes />
          </div>
        </GlobalAdvisory>
      )}
    </Router>
  );
}

export default App;
