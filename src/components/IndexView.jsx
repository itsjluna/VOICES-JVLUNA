import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBookOpen, FaTicketAlt, FaSun, FaMoon, FaStickyNote, FaCloud, FaCloudRain, FaSnowflake, FaEye, FaEyeSlash, FaFilter, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import api from '../api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { IndexScatter } from './IndexScatter';
import { PERF_LITE } from '../perf';

import { useLanguage } from '../contexts/LanguageContext';
import PageWrapper from './PageWrapper';

const isHoverSupported = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;
const WEATHER_CACHE_KEY = 'local_weather_cache_v1';
const WEATHER_CACHE_TTL_MS = 30 * 60 * 1000;

const THEME_FILTER_OPTIONS = [
  { id: 'all', en: 'ALL ENTRIES', es: 'TODAS LAS ENTRADAS' },
  { id: 'winter', en: 'WINTER', es: 'INVIERNO' },
  { id: 'spring', en: 'SPRING', es: 'PRIMAVERA' },
  { id: 'summer', en: 'SUMMER', es: 'VERANO' },
  { id: 'autumn', en: 'AUTUMN', es: 'OTOÑO' },
  { id: 'intermissions', en: 'INTERMISSIONS', es: 'INTERMEDIOS' }
];

const CLOUD_PATHS = [
  "M 30 50 A 15 15 0 0 1 30 20 A 25 25 0 0 1 75 10 A 20 20 0 0 1 110 25 A 15 15 0 0 1 110 50 Z",
  "M 35 55 A 18 18 0 0 1 35 19 A 28 28 0 0 1 85 7 A 22 22 0 0 1 120 25 A 18 18 0 0 1 120 55 Z",
  "M 40 60 A 20 20 0 0 1 40 20 A 30 30 0 0 1 100 20 A 20 20 0 0 1 100 60 Z"
];

const IndexSky = React.memo(function IndexSky({ localWeather, showSky, isDaytime, isDawn, isSunset }) {
  const weatherSvgRef = useRef(null);

  // Pause SMIL animations when sky is hidden or browser tab is backgrounded
  useEffect(() => {
    const sync = () => {
      const svg = weatherSvgRef.current;
      if (!svg) return;
      try {
        if (!showSky || document.hidden) svg.pauseAnimations?.();
        else svg.unpauseAnimations?.();
      } catch {}
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [showSky, localWeather]);

  let skyGradientBase = 'linear-gradient(to bottom, rgba(10, 25, 47, 0.6) 0%, rgba(10, 25, 47, 0) 100%)';
  let skyIcon = <FaMoon />;
  if (isDawn) {
    skyGradientBase = 'linear-gradient(to bottom, rgba(255, 183, 178, 0.6) 0%, rgba(255, 183, 178, 0) 100%)';
    skyIcon = <FaSun />;
  } else if (isSunset) {
    skyGradientBase = 'linear-gradient(to bottom, rgba(255, 154, 118, 0.6) 0%, rgba(255, 154, 118, 0) 100%)';
    skyIcon = <FaSun />;
  } else if (isDaytime) {
    skyGradientBase = 'linear-gradient(to bottom, rgba(135, 206, 235, 0.6) 0%, rgba(135, 206, 235, 0) 100%)';
    skyIcon = <FaSun />;
  }

  let skyGradientWeather = 'transparent';
  if (localWeather === 'cloudy') {
    skyIcon = <FaCloud />;
    skyGradientWeather = isDaytime ? 'linear-gradient(to bottom, rgba(150, 160, 170, 0.7) 0%, rgba(200, 210, 220, 0) 100%)' : 'linear-gradient(to bottom, rgba(30, 40, 50, 0.8) 0%, rgba(30, 40, 50, 0) 100%)';
  } else if (localWeather === 'rain') {
    skyIcon = <FaCloudRain />;
    skyGradientWeather = isDaytime ? 'linear-gradient(to bottom, rgba(100, 120, 140, 0.8) 0%, rgba(140, 160, 180, 0) 100%)' : 'linear-gradient(to bottom, rgba(15, 20, 30, 0.9) 0%, rgba(15, 20, 30, 0) 100%)';
  } else if (localWeather === 'snow') {
    skyIcon = <FaSnowflake />;
    skyGradientWeather = isDaytime ? 'linear-gradient(to bottom, rgba(180, 190, 200, 0.7) 0%, rgba(220, 230, 240, 0) 100%)' : 'linear-gradient(to bottom, rgba(40, 50, 60, 0.8) 0%, rgba(40, 50, 60, 0) 100%)';
  }

  const weatherEffects = useMemo(() => {
    if (localWeather === 'loading' || PERF_LITE) return null;

    const elements = [];

    if (localWeather === 'clear' && (!isDaytime && !isDawn && !isSunset)) {
      elements.push(
        Array.from({ length: 40 }, (_, i) => {
          const cx = Math.random() * 100;
          const cy = Math.random() * 80;
          const r = Math.random() * 1.5 + 0.5;
          const dur = Math.random() * 4 + 2;
          return (
            <circle key={`star-${i}`} cx={`${cx}%`} cy={`${cy}%`} r={r} fill="#fff">
              <animate attributeName="opacity" values="0.1; 0.8; 0.1" dur={`${dur}s`} repeatCount="indefinite" />
            </circle>
          );
        })
      );
    }

    if (localWeather === 'cloudy' || localWeather === 'rain' || localWeather === 'snow' || (localWeather === 'clear' && (isDaytime || isDawn || isSunset))) {
      const cloudCount = (localWeather === 'cloudy' || localWeather === 'rain' || localWeather === 'snow') ? 6 : 2;
      const opacity = localWeather === 'clear' ? 0.3 : (isDaytime ? 0.5 : 0.25);
      elements.push(
        Array.from({ length: cloudCount }, (_, i) => {
          const scale = Math.random() * 1.25 + 0.75;
          const dur = Math.random() * 120 + 180;
          const begin = Math.random() * 120;
          const y = Math.random() * 200 - 20;
          return (
            <g key={`cloud-${i}`}>
              <animateTransform attributeName="transform" type="translate" from={`-300 ${y}`} to={`2000 ${y}`} dur={`${dur}s`} begin={`-${begin}s`} repeatCount="indefinite" />
              <path d={CLOUD_PATHS[i % 3]} fill="#fff" opacity={opacity} transform={`scale(${scale})`} />
            </g>
          );
        })
      );
    }

    if (localWeather === 'rain') {
      elements.push(
        Array.from({ length: 45 }, (_, i) => {
          const left = Math.random() * 120 - 10;
          const dur = Math.random() * 0.8 + 0.6;
          const delay = Math.random() * 5;
          const width = Math.random() * 0.5 + 0.5;
          const opacity = Math.random() * 0.3 + 0.1;
          return (
            <g key={`rain-${i}`}>
              <line stroke="#a0c0d0" strokeWidth={width} opacity={opacity}>
                <animate attributeName="x1" from={`${left}%`} to={`${left - 20}%`} dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
                <animate attributeName="y1" from="-10%" to="110%" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
                <animate attributeName="x2" from={`${left - 5}%`} to={`${left - 25}%`} dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
                <animate attributeName="y2" from="10%" to="130%" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
              </line>
              <ellipse cx={`${left - 15}%`} cy="95%" rx="1" ry="0.5" fill="none" stroke="#a0c0d0" strokeWidth="1" opacity="0">
                <animate attributeName="opacity" values="0; 0.5; 0" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
                <animate attributeName="rx" values="0; 10; 20" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
                <animate attributeName="ry" values="0; 2.5; 5" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
              </ellipse>
            </g>
          );
        })
      );
    }

    if (localWeather === 'snow') {
      elements.push(
        <g key="snow-group">
          <defs>
            <radialGradient id="index-snow-glow">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="55%" stopColor="#ffffff" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
          </defs>
          {Array.from({ length: 80 }, (_, i) => {
            const dur = Math.random() * 10 + 8;
            const cx = Math.random() * 100;
            const r = (Math.random() * 2.5 + 1) * 1.5;
            const sway = Math.random() * 8 + 3;
            const opacity = Math.random() * 0.6 + 0.2;
            const delay = Math.random() * dur;
            return (
              <circle key={`snow-${i}`} cx={`${cx}%`} cy="-10%" r={r} fill="url(#index-snow-glow)" opacity={opacity}>
                <animate attributeName="cy" from="-10%" to="110%" dur={`${dur}s`} begin={`-${delay}s`} repeatCount="indefinite" />
                <animate attributeName="cx" values={`${cx}%; ${cx + sway}%; ${cx - sway / 2}%; ${cx}%`} dur={`${dur * 0.65}s`} begin={`-${delay}s`} repeatCount="indefinite" calcMode="spline" keyTimes="0; 0.333; 0.666; 1" keySplines="0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1" />
                <animate attributeName="opacity" values={`${opacity}; ${opacity * 0.3}; ${opacity}`} dur={`${dur * 0.5}s`} begin={`-${delay}s`} repeatCount="indefinite" />
              </circle>
            );
          })}
        </g>
      );
    }

    return elements;
  }, [localWeather, isDaytime, isDawn, isSunset]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 2 }}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '40vh',
        background: skyGradientBase,
        zIndex: 0,
        pointerEvents: 'none',
        contain: 'strict',
        WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 50%, transparent 100%)',
        maskImage: 'linear-gradient(to bottom, black 0%, black 50%, transparent 100%)'
      }}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: localWeather === 'loading' ? 0 : 1, background: skyGradientWeather }}
        transition={{ duration: 2, ease: "easeInOut" }}
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
      />

      <motion.svg
        ref={weatherSvgRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: localWeather === 'loading' || !showSky ? 0 : 1 }}
        transition={{ duration: 2, ease: "easeInOut" }}
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
      >
        {weatherEffects}
      </motion.svg>

      <motion.div
        className={(localWeather === 'clear' || localWeather === 'loading') && !PERF_LITE ? 'sky-icon-spin' : undefined}
        animate={{ opacity: showSky ? 0.15 : 0 }}
        transition={{ duration: 0.6, ease: "linear" }}
        style={{ position: 'absolute', top: '15vh', right: '15vw', fontSize: '3.5rem', color: 'var(--text-color)', opacity: 0.15 }}
      >
        {skyIcon}
      </motion.div>
    </motion.div>
  );
});

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.15 }
  }
};

const itemVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.8, ease: "easeOut" } }
};

function IndexView() {

  const [activeTheme, setActiveTheme] = useState('all');
  const [activeTab, setActiveTab] = useState('poetry');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [localWeather, setLocalWeather] = useState(() => {
    try {
      const raw = sessionStorage.getItem(WEATHER_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Date.now() - parsed.ts < WEATHER_CACHE_TTL_MS && parsed.weather) {
          return parsed.weather;
        }
      }
    } catch {}
    return 'loading';
  });
  const [showSky, setShowSky] = useState(true);
  const [showQuote, setShowQuote] = useState(false);
  const [isExtraSmall, setIsExtraSmall] = useState(window.innerWidth < 325);
  const { language } = useLanguage();
  const queryClient = useQueryClient();

  useEffect(() => {
    let timer = null;
    const handleResize = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        setIsExtraSmall(window.innerWidth < 325);
      }, 120);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    if (showQuote) {
      const timer = setTimeout(() => setShowQuote(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [showQuote, showSky]);

  // Time of day logic
  const hour = useMemo(() => new Date().getHours(), []);
  const isDaytime = hour >= 6 && hour < 18;
  const isDawn = hour >= 5 && hour <= 7;
  const isSunset = hour >= 17 && hour <= 19;

  const { data: chapters = [], isLoading } = useQuery({
    queryKey: ['chapters', 'lean'],
    queryFn: async () => {
      const res = await api.get('/chapters?lean=true');
      return res.data;
    }
  });

  // Defer external geolocation/weather calls so index chapters load with priority bandwidth
  useEffect(() => {
    if (localWeather !== 'loading') return;
    let cancelled = false;
    let idleId = null;
    let timerId = null;

    async function fetchWeather() {
      try {
        const geoRes = await fetch('https://get.geojs.io/v1/ip/geo.json');
        if (!geoRes.ok) return;
        const geoData = await geoRes.json();
        
        const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${geoData.latitude}&longitude=${geoData.longitude}&current_weather=true`);
        if (!weatherRes.ok) return;
        const weatherData = await weatherRes.json();
        const code = weatherData.current_weather.weathercode;
        
        let nextWeather = 'clear';
        if ([1, 2, 3, 45, 48].includes(code)) nextWeather = 'cloudy';
        else if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) nextWeather = 'rain';
        else if ([71, 73, 75, 77, 85, 86].includes(code)) nextWeather = 'snow';

        try {
          sessionStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ ts: Date.now(), weather: nextWeather }));
        } catch {}
        if (!cancelled) setLocalWeather(nextWeather);
      } catch (err) {
        console.error('Error fetching weather:', err);
      }
    }

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(() => { if (!cancelled) fetchWeather(); }, { timeout: 600 });
    } else {
      timerId = setTimeout(() => { if (!cancelled) fetchWeather(); }, 300);
    }

    return () => {
      cancelled = true;
      if (idleId !== null && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [localWeather]);

  const tabChapters = useMemo(
    () => chapters.filter(c => (activeTab === 'poetry' ? !c.isVent : c.isVent)),
    [chapters, activeTab]
  );

  const filteredChapters = useMemo(() => {
    if (activeTab === 'vents' || activeTheme === 'all') return tabChapters;
    if (activeTheme === 'intermissions') return tabChapters.filter(c => c.isIntermission);
    return tabChapters.filter(c => c.theme === activeTheme && !c.isIntermission);
  }, [tabChapters, activeTab, activeTheme]);

  const prefetchEntry = useCallback((chapter) => {
    if (!isHoverSupported) return;
    if (chapter.isIntermission) {
      queryClient.prefetchQuery({
        queryKey: ['intermission', chapter._id],
        queryFn: async () => (await api.get(`/chapters/${chapter._id}`)).data
      });
    } else if (chapter.isVent) {
      queryClient.prefetchQuery({
        queryKey: ['vent', chapter._id],
        queryFn: async () => (await api.get(`/chapters/${chapter._id}`)).data
      });
    } else {
      queryClient.prefetchQuery({
        queryKey: ['chapter', chapter._id],
        queryFn: async () => {
          const [chapRes, poemRes] = await Promise.all([
            api.get(`/chapters/${chapter._id}`),
            api.get(`/poems?chapterId=${chapter._id}&lean=true`)
          ]);
          return { chapter: chapRes.data, poems: poemRes.data };
        }
      });
    }
  }, [queryClient]);

  return (
    <PageWrapper 
      isLoading={isLoading}
      loadingTextEn="RETRIEVING ARCHIVES..."
      loadingTextEs="RECUPERANDO ARCHIVOS..."
      style={{ flex: 1, padding: 'clamp(2rem, 5vw, 4rem) clamp(1rem, 5vw, 2rem)', display: 'flex', flexDirection: 'column', position: 'relative', alignItems: 'center', width: '100%' }}
    >

      <AnimatePresence mode="wait">
        {showQuote && (
          <motion.div
            key={showSky ? 'waiting' : 'heavens'}
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 0.5, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            transition={{ duration: 0.8 }}
            style={{ 
              position: 'fixed', 
              top: '20px', 
              left: '50%', 
              transform: 'translateX(-50%)', 
              zIndex: 100, 
              fontFamily: 'var(--font-mono)', 
              fontSize: '0.65rem', 
              letterSpacing: '0.2em', 
              textTransform: 'uppercase', 
              pointerEvents: 'none' 
            }}
          >
            {showSky ? 'they are waiting' : 'somewhere in the heavens'}
          </motion.div>
        )}
      </AnimatePresence>

      <IndexScatter />
      
      {/* Full-width Sky Background */}
      <IndexSky
        localWeather={localWeather}
        showSky={showSky}
        isDaytime={isDaytime}
        isDawn={isDawn}
        isSunset={isSunset}
      />

      {/* Main Content Card */}
      <div className="glass-panel" style={{
        maxWidth: '800px',
        margin: '0 auto',
        width: '100%',
        padding: 'clamp(1.5rem, 5vw, 3rem)',
        position: 'relative',
        zIndex: 10,
        flexShrink: 0,
        boxSizing: 'border-box'
      }}>
        <div style={{ marginBottom: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', width: '100%' }}>
          <div style={{ fontSize: '0.75rem', letterSpacing: '0.2em', textTransform: 'uppercase', opacity: 0.5 }}>
            {language === 'EN' ? 'Section' : 'Sección'}
          </div>
          <div style={{ 
            display: 'flex', 
            flexDirection: isExtraSmall ? 'column' : 'row',
            alignItems: 'center', 
            justifyContent: isExtraSmall ? 'center' : 'space-between',
            gap: isExtraSmall ? '2rem' : '0.5rem',
            width: '100%',
            maxWidth: '400px'
          }}>
            <motion.div 
              whileHover={isHoverSupported ? { scale: 1.05 } : undefined} whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab('poetry')}
              style={{ 
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.8rem',
                cursor: 'pointer',
                opacity: activeTab === 'poetry' ? 1 : 0.3,
                transition: 'opacity 0.3s',
                flex: isExtraSmall ? 'none' : 1
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: 'clamp(0.85rem, 3vw, 1rem)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
                <FaBookOpen size={16} />
                <span>{language === 'EN' ? 'Letters' : 'Letras'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FaChevronLeft size={10} style={{ opacity: activeTab === 'poetry' ? 1 : 0, transition: 'opacity 0.3s' }} />
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: activeTab === 'poetry' ? 'var(--text-color)' : 'transparent', border: '1px solid var(--text-color)', transition: 'background-color 0.3s, border-color 0.3s' }} />
                <FaChevronRight size={10} style={{ opacity: activeTab === 'poetry' ? 1 : 0, transition: 'opacity 0.3s' }} />
              </div>
            </motion.div>

            {!isExtraSmall && (
              <div style={{ opacity: 0.2, display: 'flex', alignItems: 'center' }}>
                <span style={{ fontSize: '1.5rem', letterSpacing: '-0.2em' }}>&mdash;</span>
              </div>
            )}
            
            <motion.div 
              whileHover={isHoverSupported ? { scale: 1.05 } : undefined} whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab('vents')}
              style={{ 
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.8rem',
                cursor: 'pointer',
                opacity: activeTab === 'vents' ? 1 : 0.3,
                transition: 'opacity 0.3s',
                flex: isExtraSmall ? 'none' : 1
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: 'clamp(0.85rem, 3vw, 1rem)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
                <FaStickyNote size={16} />
                <span>Vents</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FaChevronLeft size={10} style={{ opacity: activeTab === 'vents' ? 1 : 0, transition: 'opacity 0.3s' }} />
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: activeTab === 'vents' ? 'var(--text-color)' : 'transparent', border: '1px solid var(--text-color)', transition: 'background-color 0.3s, border-color 0.3s' }} />
                <FaChevronRight size={10} style={{ opacity: activeTab === 'vents' ? 1 : 0, transition: 'opacity 0.3s' }} />
              </div>
            </motion.div>
          </div>
        </div>
        
        {!isLoading && (
          <motion.div variants={containerVariants} initial="hidden" animate="show" style={{ width: '100%' }}>
            <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
              <motion.button 
                whileHover={isHoverSupported ? { scale: 1.05, backgroundColor: 'var(--text-color)', color: 'var(--bg-color)' } : undefined} whileTap={{ scale: 0.95, backgroundColor: isHoverSupported ? undefined : 'var(--text-color)', color: isHoverSupported ? undefined : 'var(--bg-color)'  }}
                onClick={() => { setShowSky(!showSky); setShowQuote(true); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-color)',
                  padding: '1rem clamp(1.5rem, 4vw, 3rem)',
                  cursor: 'pointer'
                }}
              >
                {showSky ? <FaEye size={16} /> : <FaEyeSlash size={16} />}
              </motion.button>
              
              <div style={{ position: 'relative' }}>
                {activeTab === 'poetry' && (
                  <motion.button 
                    whileHover={isHoverSupported ? { scale: 1.05, backgroundColor: 'var(--text-color)', color: 'var(--bg-color)' } : undefined} whileTap={{ scale: 0.95, backgroundColor: isHoverSupported ? undefined : 'var(--text-color)', color: isHoverSupported ? undefined : 'var(--bg-color)'  }}
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-color)',
                      padding: '1rem clamp(1.5rem, 4vw, 3rem)',
                      cursor: 'pointer'
                    }}
                  >
                    <FaFilter size={16} />
                  </motion.button>
                )}

                <AnimatePresence>
                  {isDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="glass-panel"
                      style={{
                        position: 'absolute',
                        top: '100%',
                        right: 0,
                        marginTop: '0.5rem',
                        padding: '1rem',
                        zIndex: 50,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem',
                        minWidth: '200px'
                      }}
                    >
                      {THEME_FILTER_OPTIONS.map((theme) => (
                        <div 
                          key={theme.id}
                          onClick={() => { setActiveTheme(theme.id); setIsDropdownOpen(false); }}
                          style={{
                            padding: '0.5rem 1rem',
                            cursor: 'pointer',
                            color: activeTheme === theme.id ? 'var(--bg-color)' : 'var(--text-color)',
                            backgroundColor: activeTheme === theme.id ? 'var(--text-color)' : 'transparent',
                            borderRadius: '4px',
                            fontFamily: 'var(--font-sans)',
                            fontSize: '0.85rem',
                            letterSpacing: '0.1em',
                            textTransform: 'uppercase',
                            transition: 'background-color 0.2s ease, color 0.2s ease'
                          }}
                          onMouseEnter={(e) => {
                            if (activeTheme !== theme.id) {
                              e.currentTarget.style.backgroundColor = 'rgba(128,128,128,0.2)';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (activeTheme !== theme.id) {
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }
                          }}
                        >
                          {language === 'EN' ? theme.en : theme.es}
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {activeTab === 'poetry' && tabChapters.length === 0 && <p style={{ textAlign: 'center', fontStyle: 'italic', opacity: 0.5 }}>{language === 'EN' ? 'The archives are empty...' : 'Los archivos están vacíos...'}</p>}
            {activeTab === 'vents' && tabChapters.length === 0 && <p style={{ textAlign: 'center', fontStyle: 'italic', opacity: 0.5 }}>{language === 'EN' ? 'There are no vents...' : 'No hay vents...'}</p>}
            
            {filteredChapters.map((chapter, index) => {
              const isInt = chapter.isIntermission;
              const isVent = chapter.isVent;
              
              let linkPath = `/chapter/${chapter._id}`;
              if (isInt) linkPath = `/intermission/${chapter._id}`;
              if (isVent) linkPath = `/vent/${chapter._id}`;
              
              let icon = <FaBookOpen />;
              let iconColor = 'var(--text-color)';
              let numberText = String(index + 1).padStart(2, '0');
              
              if (isInt || isVent) {
                let sum = 0;
                for (let i = 0; i < chapter._id.length; i++) {
                  sum += chapter._id.charCodeAt(i);
                }
                if (isVent) {
                  const ventColors = ['#e6d15a', '#ff948d', '#8fc58f', '#7ec4a8', '#bed69b']; // slightly darker versions of post-its so text is readable
                  iconColor = ventColors[sum % ventColors.length];
                } else {
                  const t = (chapter.theme || '').toLowerCase();
                  if (t.includes('plane')) iconColor = '#8ecae6';
                  else if (t.includes('train')) iconColor = '#e63946';
                  else if (t.includes('bus')) iconColor = '#e9c46a';
                  else if (t.includes('boat')) iconColor = '#2a9d8f';
                  else if (t.includes('walking')) iconColor = '#f4a261';
                  else if (t.includes('car')) iconColor = '#e63946';
                  else {
                    const ticketColors = ['#e63946', '#2a9d8f', '#e9c46a', '#f4a261', '#8ecae6'];
                    iconColor = ticketColors[sum % ticketColors.length];
                  }
                }
              }
              
              if (isInt) { 
                icon = <FaTicketAlt />; 
                numberText = 'INT';
              } else if (isVent) {
                icon = <FaStickyNote />;
                numberText = 'VNT';
              }

              return (
                <motion.div variants={itemVariants} key={chapter._id} style={{ marginBottom: '1.5rem' }}>
                  <Link 
                    to={linkPath} 
                    onMouseEnter={() => prefetchEntry(chapter)}
                    onFocus={() => prefetchEntry(chapter)}
                    style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}
                    className="index-item"
                  >
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'baseline', 
                      justifyContent: 'space-between',
                      width: '100%',
                      opacity: 1,
                      transition: 'opacity 0.3s ease'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', flexShrink: 1, paddingRight: '1rem' }}>
                        <span style={{ 
                          marginRight: '1rem',
                          color: iconColor,
                          fontSize: '0.9rem',
                          display: 'flex',
                          alignItems: 'center',
                          transform: 'translateY(2px)',
                          flexShrink: 0
                        }}>
                          {icon}
                        </span>

                        <span style={{ 
                          fontSize: '1.2rem', 
                          fontStyle: (isInt || isVent) ? 'italic' : 'normal',
                          fontWeight: (isInt || isVent) ? 'normal' : '500',
                          letterSpacing: '0.05em',
                          color: 'inherit',
                          opacity: 1,
                          wordWrap: 'break-word',
                          overflowWrap: 'break-word',
                          wordBreak: 'break-word',
                          whiteSpace: 'normal'
                        }}>
                          {language === 'EN' && chapter.titleEn ? chapter.titleEn : chapter.title}
                        </span>
                      </div>
                      
                      <span className="toc-leader" style={{ opacity: 0.2 }}></span>
                      
                      {/* Only display numbers for chapters, not int/vents */}
                      {!isInt && !isVent && (
                        <span style={{ 
                          fontFamily: 'var(--font-mono)', 
                          fontSize: '1rem', 
                          opacity: 0.8,
                          letterSpacing: '0.1em',
                          color: 'var(--text-color)',
                          flexShrink: 0
                        }}>
                          {numberText}
                        </span>
                      )}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>



      {/* Debug Buttons - Temporary (Dev Only) */}
      {import.meta.env.DEV && (
        <div style={{ position: 'fixed', bottom: '10px', right: '10px', zIndex: 100, display: 'flex', gap: '5px', opacity: 0.2, transition: 'opacity 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.opacity = 1} onMouseLeave={(e) => e.currentTarget.style.opacity = 0.2}>
          <button onClick={() => setLocalWeather('clear')} style={{ background: '#333', color: '#fff', border: 'none', padding: '5px', cursor: 'pointer', fontSize: '10px' }}>Clear</button>
          <button onClick={() => setLocalWeather('cloudy')} style={{ background: '#333', color: '#fff', border: 'none', padding: '5px', cursor: 'pointer', fontSize: '10px' }}>Cloudy</button>
          <button onClick={() => setLocalWeather('rain')} style={{ background: '#333', color: '#fff', border: 'none', padding: '5px', cursor: 'pointer', fontSize: '10px' }}>Rain</button>
          <button onClick={() => setLocalWeather('snow')} style={{ background: '#333', color: '#fff', border: 'none', padding: '5px', cursor: 'pointer', fontSize: '10px' }}>Snow</button>
        </div>
      )}
    </PageWrapper>
  );
}

export default React.memo(IndexView);




