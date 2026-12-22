import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  FaTimes,
  FaPlay,
  FaTint,
  FaSeedling,
  FaSun,
  FaCloud,
  FaHeart,
  FaGamepad,
  FaChevronLeft,
  FaChevronRight
} from 'react-icons/fa';
import { useLanguage } from '../../contexts/LanguageContext';
import api from '../../api';
import PageWrapper from '../PageWrapper';
import BackButton from '../BackButton';
import './GamesView.css';

const THEMES = [
  { id: 'underwater', name: 'Underwater', icon: FaTint, c1: '#0f2027', c2: '#203a43', c3: '#2c5364', c4: '#00b4db', p1: '#00b4db', p2: '#0f2027' },
  { id: 'blossom', name: 'Blossom', icon: FaSeedling, c1: '#fbc2eb', c2: '#a6c1ee', c3: '#ff9a9e', c4: '#fecfef', p1: '#fbc2eb', p2: '#ff9a9e' },
  { id: 'spring', name: 'Spring Bloom', icon: FaSun, c1: '#56ab2f', c2: '#a8e063', c3: '#d4fc79', c4: '#96e6a1', p1: '#56ab2f', p2: '#96e6a1' },
  { id: 'skydive', name: 'Skydive', icon: FaCloud, c1: '#66a6ff', c2: '#89f7fe', c3: '#a1c4fd', c4: '#c2e9fb', p1: '#66a6ff', p2: '#89f7fe' },
  { id: 'girlypop', name: 'Girlypop', icon: FaHeart, c1: '#ff0844', c2: '#ffb199', c3: '#fbc2eb', c4: '#a6c1ee', p1: '#ff0844', p2: '#ffb199' }
];

function pickRandomThemeIdx(currentIdx) {
  if (THEMES.length <= 1) return 0;
  const candidates = [];
  for (let i = 0; i < THEMES.length; i += 1) {
    if (i !== currentIdx) candidates.push(i);
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function createTransitionBubbles(dir) {
  const sign = dir >= 0 ? 1 : -1;
  return Array.from({ length: 6 }).map((_, idx) => ({
    id: idx,
    size: Math.round(18 + Math.random() * 42),
    left: Math.round(12 + idx * 14 + Math.random() * 9),
    top: Math.round(28 + Math.random() * 52),
    driftX: sign * Math.round(24 + Math.random() * 46),
    driftY: -Math.round(52 + Math.random() * 82),
    delay: Number((idx * 0.04).toFixed(3))
  }));
}

const DEFAULT_JAM_DOG = {
  _id: 'default-jam-dog',
  title: 'JAM-DOG',
  genreEn: 'Stealth Collectathon Parody',
  genreEs: 'Parodia de Sigilo y Recolección',
  descriptionEn:
    "JAM-DOG is a small proof-of-concept collectathon demo about a dog who has to collect the ingredients to make a peanut butter and jelly sandwich without his owner noticing, inspired by and acting as a parody of Metal Gear's stealth mechanics.",
  descriptionEs:
    'JAM-DOG es una pequeña demo de prueba de concepto del genero collectathon sobre un perro que tiene que recolectar los ingredientes para hacer un sandwich de mantequilla de mani y mermelada sin que su dueño lo note, inspirado y siendo una parodia de las mecanicas de sigilo de Metal Gear.',
  previewVideoUrl: 'https://www.youtube.com/embed/YYUzG0kSPNc?autoplay=1&mute=1&loop=1&controls=0&playsinline=1&playlist=YYUzG0kSPNc',
  playEmbedUrl: 'https://play.unity.com/api/v1/games/game/5b9d3b61-8f55-4209-87c5-d6989ecadd0b/build/latest/frame',
  externalUrl: 'https://play.unity.com/en/games/5b9d3b61-8f55-4209-87c5-d6989ecadd0b/jam-dog',
  externalLabelEn: 'Go to Unity',
  externalLabelEs: 'Ir a Unity'
};

function parsePreviewMedia(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return { type: 'none', src: '' };
  const trimmed = rawUrl.trim();
  if (!trimmed) return { type: 'none', src: '' };

  // Match raw 11-character YouTube ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return {
      type: 'youtube',
      src: `https://www.youtube.com/embed/${trimmed}?autoplay=1&mute=1&loop=1&controls=0&playsinline=1&playlist=${trimmed}`
    };
  }

  // Match YouTube watch / share / shorts / embed URLs
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    const id = ytMatch[1];
    return {
      type: 'youtube',
      src: `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&controls=0&playsinline=1&playlist=${id}`
    };
  }

  // Direct video file (MP4, WebM, MOV, Supabase Storage, etc.)
  return { type: 'video', src: trimmed };
}

function buildClutterItems() {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 900;
  return [
    { src: '/games/ps2.webp', top: isMobile ? '2%' : '5%', left: isMobile ? '2%' : '5%', width: isMobile ? '180px' : '300px', transform: 'rotate(-15deg)' },
    { src: '/games/dualshock2.webp', bottom: isMobile ? '5%' : '10%', right: isMobile ? '2%' : '5%', width: isMobile ? '150px' : '250px', transform: 'rotate(25deg)' },
    { src: '/games/bot-ster.webp', bottom: isMobile ? '2%' : '5%', left: isMobile ? '5%' : '10%', width: isMobile ? '120px' : '200px', transform: 'rotate(-5deg)' },
    { src: '/games/iphone.webp', top: isMobile ? '10%' : '15%', right: isMobile ? '5%' : '15%', width: isMobile ? '100px' : '150px', transform: 'rotate(15deg)' },
    { src: '/games/xperiax10.webp', top: isMobile ? '85%' : '50%', left: isMobile ? '2%' : '2%', width: isMobile ? '90px' : '120px', transform: 'rotate(-30deg)' }
  ];
}

function buildGraphicItems() {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 900;
  return [
    { src: 'y2kstar.webp', style: { top: isMobile ? '5%' : '20%', left: isMobile ? '80%' : '30%', width: '80px', animationDelay: '0s' } },
    { src: 'y2kheart.webp', style: { top: isMobile ? '15%' : '10%', right: isMobile ? '85%' : '35%', width: '90px', animationDelay: '1s' } },
    { src: 'y2ksphere.webp', style: { bottom: isMobile ? '15%' : '20%', left: isMobile ? '80%' : '25%', width: '120px', animationDelay: '2s' } },
    { src: 'y2kflower.webp', style: { bottom: isMobile ? '5%' : '30%', right: isMobile ? '85%' : '20%', width: '100px', animationDelay: '0.5s' } },
    { src: 'y2kstar2.webp', style: { top: isMobile ? '40%' : '40%', right: '5%', width: '70px', animationDelay: '1.5s' } },
    { src: 'y2keart.webp', style: { bottom: isMobile ? '40%' : '15%', right: isMobile ? '10%' : '40%', width: '85px', animationDelay: '2.5s' } },
    { src: 'y2kclover.webp', style: { top: isMobile ? '60%' : '60%', left: isMobile ? '5%' : '15%', width: '95px', animationDelay: '0.2s' } },
    { src: 'y2kflag.webp', style: { top: isMobile ? '2%' : '5%', left: '50%', width: '110px', animationDelay: '1.2s' } },
    { src: 'y2kshine.webp', style: { bottom: isMobile ? '2%' : '5%', left: '45%', width: '60px', animationDelay: '0.8s' } }
  ];
}

const GamesAmbientLayers = React.memo(function GamesAmbientLayers({ rapidRays, aeroBubbles }) {
  return (
    <>
      <div className="aurora-ray ray-1"></div>
      <div className="aurora-ray ray-2"></div>
      <div className="aurora-ray ray-4"></div>

      {rapidRays.map((ray, i) => (
        <div
          key={`ray-${i}`}
          className="aurora-ray sharp-ray"
          style={{
            top: ray.top,
            animationDuration: ray.duration,
            animationDelay: ray.delay,
            '--ray-rot': ray.rotate,
            '--ray-op': ray.opacity
          }}
        />
      ))}
      <div className="aero-bubbles">
        {aeroBubbles.map((bubble, i) => (
          <div
            key={`bubble-${i}`}
            className="aero-bubble"
            style={{
              width: bubble.size,
              height: bubble.size,
              left: bubble.left,
              animationDuration: bubble.duration,
              animationDelay: bubble.delay,
              '--iri-rot': bubble.iriRot,
              '--iri-hue-deg': bubble.iriHueDeg
            }}
          />
        ))}
      </div>
    </>
  );
});

const GamesThemeSky = React.memo(function GamesThemeSky({ theme, isCrossfadeOut = false }) {
  return (
    <div
      className={`games-theme-sky${isCrossfadeOut ? ' is-fading-out' : ''}`}
      style={{
        '--sky-c1': theme.c1,
        '--sky-c2': theme.c2,
        '--sky-c3': theme.c3,
        '--sky-c4': theme.c4
      }}
      aria-hidden="true"
    >
      <div className="mesh-orb orb-1"></div>
      <div className="mesh-orb orb-2"></div>
      <div className="mesh-orb orb-3"></div>
    </div>
  );
});

const AeroThemePulse = React.memo(function AeroThemePulse({ pulse }) {
  return (
    <div className="aero-theme-transition-layer" aria-hidden="true">
      <div
        className={`aero-theme-sweep ${pulse.dir > 0 ? 'dir-next' : 'dir-prev'}`}
        style={{
          '--pulse-c2': pulse.c2,
          '--pulse-c4': pulse.c4,
          '--pulse-p1': pulse.p1
        }}
      />
      <div
        className="aero-theme-bloom"
        style={{
          '--pulse-c3': pulse.c3,
          '--pulse-c4': pulse.c4,
          '--pulse-p1': pulse.p1
        }}
      />
      {pulse.bubbles.map((b) => (
        <div
          key={b.id}
          className="aero-theme-burst-bubble"
          style={{
            width: `${b.size}px`,
            height: `${b.size}px`,
            left: `${b.left}%`,
            top: `${b.top}%`,
            '--pulse-p1': pulse.p1,
            '--drift-x': `${b.driftX}px`,
            '--drift-y': `${b.driftY}px`,
            '--delay': `${b.delay}s`
          }}
        />
      ))}
    </div>
  );
});

const GamesClutter = React.memo(function GamesClutter({ items }) {
  return (
    <div className="games-clutter">
      {items.map((item, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, scale: 0.5, filter: 'blur(10px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1.2, delay: i * 0.15, type: 'spring', bounce: 0.4 }}
          style={{ position: 'absolute', top: item.top, bottom: item.bottom, left: item.left, right: item.right, width: item.width }}
        >
          <img src={item.src} alt="" loading="lazy" decoding="async" className="clutter-img" style={{ width: '100%', transform: item.transform, filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.5))', position: 'relative' }} />
        </motion.div>
      ))}
    </div>
  );
});

const GamesGraphics = React.memo(function GamesGraphics({ items }) {
  return (
    <div className="games-graphics">
      {items.map((g, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, scale: 0, filter: 'blur(10px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1, delay: 0.3 + i * 0.1, type: 'spring', bounce: 0.5 }}
          style={{ position: 'absolute', top: g.style.top, bottom: g.style.bottom, left: g.style.left, right: g.style.right, width: g.style.width }}
        >
          <img src={`/games/graphics/${g.src}`} alt="" loading="lazy" decoding="async" className="graphic-img" style={{ width: '100%', animationDelay: g.style.animationDelay, position: 'relative' }} />
        </motion.div>
      ))}
    </div>
  );
});

const GamePlayModal = React.memo(function GamePlayModal({ game, activeTheme, onClose }) {
  const wrapperRef = useRef(null);
  const isItchEmbed = Boolean(game?.playEmbedUrl && /itch\.io\/embed-upload/i.test(game.playEmbedUrl));
  const [itchScale, setItchScale] = useState(1);

  useEffect(() => {
    if (!isItchEmbed) {
      setItchScale(1);
      return undefined;
    }
    const el = wrapperRef.current;
    if (!el) return undefined;

    const NATIVE_W = 1366;
    const NATIVE_H = 788;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const next = Math.min(rect.width / NATIVE_W, rect.height / NATIVE_H, 1);
      setItchScale(next);
    };

    updateScale();
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScale);
      ro.observe(el);
    }
    window.addEventListener('resize', updateScale, { passive: true });
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [isItchEmbed]);

  return (
    <motion.div
      className="game-modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      style={{
        '--theme-p1': activeTheme.p1,
        '--theme-p2': activeTheme.p2
      }}
    >
      <motion.div
        className="game-modal-content"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="game-modal-close frutiger-button circle" onClick={onClose}>
          <FaTimes size={20} color="#ffffff" style={{ display: 'block' }} />
        </button>

        <div ref={wrapperRef} className={`game-iframe-wrapper${isItchEmbed ? ' is-itch-embed' : ''}`}>
          <iframe
            className="game-iframe"
            src={game.playEmbedUrl}
            title={game.title}
            frameBorder="0"
            allow="autoplay; fullscreen; encrypted-media"
            allowFullScreen
            style={
              isItchEmbed && itchScale < 0.999
                ? {
                    width: '1366px',
                    height: '788px',
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: `translate(-50%, -50%) scale(${itchScale})`,
                    transformOrigin: 'center center'
                  }
                : undefined
            }
          ></iframe>
        </div>
      </motion.div>
    </motion.div>
  );
});

function GamesView() {
  const { language } = useLanguage();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  );
  const [themeIdx, setThemeIdx] = useState(0);

  useEffect(() => {
    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
  const [themeChangeCount, setThemeChangeCount] = useState(0);
  const [fadingSky, setFadingSky] = useState(null);
  const [themePulses, setThemePulses] = useState([]);
  const themeIdxRef = useRef(0);
  const themePulseSeqRef = useRef(0);
  const pulseTimersRef = useRef([]);

  useEffect(() => () => {
    pulseTimersRef.current.forEach((id) => clearTimeout(id));
    pulseTimersRef.current = [];
  }, []);

  // Fetch user-created games from DB while keeping JAM-DOG intact as default
  const { data: dbGames = [] } = useQuery({
    queryKey: ['games'],
    queryFn: async () => {
      try {
        const res = await api.get('/games', { ignoreGlobalError: true });
        return Array.isArray(res.data) ? res.data : [];
      } catch {
        return [];
      }
    }
  });

  const gamesList = useMemo(() => {
    if (!dbGames || dbGames.length === 0) return [DEFAULT_JAM_DOG];
    const hasCustomJamDog = dbGames.some(
      (g) => g.title && g.title.trim().toLowerCase() === 'jam-dog'
    );
    return hasCustomJamDog ? dbGames : [DEFAULT_JAM_DOG, ...dbGames];
  }, [dbGames]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [screenIndex, setScreenIndex] = useState(0);
  const [slideDir, setSlideDir] = useState(1);
  // CRT iMac screen power state: 'on' | 'power-off' | 'off' | 'power-on'
  const [crtPhase, setCrtPhase] = useState('on');
  const crtTimersRef = useRef([]);

  const clearCrtTimers = useCallback(() => {
    crtTimersRef.current.forEach((id) => clearTimeout(id));
    crtTimersRef.current = [];
  }, []);

  useEffect(() => () => clearCrtTimers(), [clearCrtTimers]);

  // Keep indices safely clamped if gamesList updates
  const safeActiveIdx = activeIndex < gamesList.length ? activeIndex : 0;
  const safeScreenIdx = screenIndex < gamesList.length ? screenIndex : 0;
  const activeGame = gamesList[safeActiveIdx] || DEFAULT_JAM_DOG;
  const screenGame = gamesList[safeScreenIdx] || DEFAULT_JAM_DOG;

  const activeTheme = THEMES[themeIdx];
  const ThemeIcon = activeTheme.icon;

  // Generate randomized razor-thin light rays
  const rapidRays = useMemo(() => {
    return Array.from({ length: 6 }).map(() => ({
      top: `${Math.random() * 100}%`,
      duration: `${Math.random() * 6 + 4}s`,
      delay: `${Math.random() * 8}s`,
      rotate: `${Math.random() * -30 - 15}deg`,
      opacity: Math.random() * 0.5 + 0.3
    }));
  }, []);

  // Generate stable bubbles so they don't scramble on re-render
  const aeroBubbles = useMemo(() => {
    return Array.from({ length: 15 }).map(() => {
      const size = `${Math.random() * 60 + 20}px`;
      return {
        size,
        left: `${Math.random() * 100}%`,
        duration: `${Math.random() * 10 + 10}s`,
        delay: `-${Math.random() * 10}s`,
        iriRot: `${Math.random() * 360}deg`,
        iriHueDeg: Math.round(Math.random() * 90 - 45)
      };
    });
  }, []);

  const [iframeLoaded, setIframeLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIframeLoaded(true);
    }, 1800);
    return () => clearTimeout(timer);
  }, []);

  const triggerThemeTransition = useCallback((nextThemeIdx, dir = 1) => {
    const nextTheme = THEMES[nextThemeIdx];
    if (!nextTheme) return;

    const prevTheme = THEMES[themeIdxRef.current];
    themeIdxRef.current = nextThemeIdx;
    setThemeIdx(nextThemeIdx);

    const pulseId = themePulseSeqRef.current + 1;
    themePulseSeqRef.current = pulseId;
    setThemeChangeCount(pulseId);

    if (prevTheme) {
      setFadingSky({ id: pulseId, theme: prevTheme });
    }

    const nextPulse = {
      id: pulseId,
      dir: dir >= 0 ? 1 : -1,
      c2: nextTheme.c2,
      c3: nextTheme.c3,
      c4: nextTheme.c4,
      p1: nextTheme.p1,
      p2: nextTheme.p2,
      bubbles: createTransitionBubbles(dir)
    };

    setThemePulses((prev) => [...prev.slice(-1), nextPulse]);

    const cleanupTimer = setTimeout(() => {
      setThemePulses((prev) => prev.filter((pulse) => pulse.id !== pulseId));
      setFadingSky((prev) => (prev && prev.id === pulseId ? null : prev));
    }, 1180);
    pulseTimersRef.current.push(cleanupTimer);
  }, []);

  const cycleTheme = useCallback(() => {
    const nextIdx = (themeIdxRef.current + 1) % THEMES.length;
    triggerThemeTransition(nextIdx, 1);
  }, [triggerThemeTransition]);

  // Switch slide: animate info + smoothly shift to a random Frutiger Aero theme + power off/on iMac CRT
  const switchSlide = useCallback(
    (delta) => {
      if (gamesList.length <= 1) return;
      clearCrtTimers();
      const nextIdx = (safeActiveIdx + delta + gamesList.length) % gamesList.length;
      const dir = delta >= 0 ? 1 : -1;

      setSlideDir(dir);
      setActiveIndex(nextIdx);
      setCrtPhase('power-off');

      const nextThemeIdx = pickRandomThemeIdx(themeIdxRef.current);
      triggerThemeTransition(nextThemeIdx, dir);

      // 1. After CRT collapses to dot & powers off, swap the preview video on the dark tube
      crtTimersRef.current.push(
        setTimeout(() => {
          setCrtPhase('off');
          setScreenIndex(nextIdx);

          // 2. Brief black tube pause, then power CRT back on with the new preview video
          crtTimersRef.current.push(
            setTimeout(() => {
              setCrtPhase('power-on');

              // 3. Settle cleanly to steady 'on' state
              crtTimersRef.current.push(
                setTimeout(() => {
                  setCrtPhase('on');
                }, 460)
              );
            }, 190)
          );
        }, 350)
      );
    },
    [gamesList.length, safeActiveIdx, clearCrtTimers, triggerThemeTransition]
  );

  // Keyboard arrow navigation when multiple games exist
  useEffect(() => {
    if (gamesList.length <= 1 || isModalOpen) return;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        switchSlide(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        switchSlide(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gamesList.length, isModalOpen, switchSlide]);

  const [clutterItems] = useState(buildClutterItems);
  const [graphicItems] = useState(buildGraphicItems);
  const crtVideoRef = useRef(null);

  useEffect(() => {
    const vid = crtVideoRef.current;
    if (!vid) return;
    if (isModalOpen || isTabHidden) {
      vid.pause();
    } else {
      vid.play().catch(() => {});
    }
  }, [isModalOpen, isTabHidden]);

  const previewMedia = useMemo(
    () => parsePreviewMedia(screenGame.previewVideoUrl),
    [screenGame.previewVideoUrl]
  );

  const genreLabel =
    language === 'EN'
      ? activeGame.genreEn || activeGame.genreEs
      : activeGame.genreEs || activeGame.genreEn;

  const descriptionText =
    language === 'EN'
      ? activeGame.descriptionEn || activeGame.descriptionEs
      : activeGame.descriptionEs || activeGame.descriptionEn;

  const mobileHref = activeGame.externalUrl || activeGame.playEmbedUrl;
  const mobileLabel =
    language === 'EN'
      ? activeGame.externalLabelEn || (mobileHref?.includes('unity.com') ? 'Go to Unity' : 'Play Game')
      : activeGame.externalLabelEs || (mobileHref?.includes('unity.com') ? 'Ir a Unity' : 'Jugar');

  const slideCounter = `${String(safeActiveIdx + 1).padStart(2, '0')} / ${String(gamesList.length).padStart(2, '0')}`;

  return (
    <PageWrapper className="games-page">
      <BackButton />
      <div
        className={`games-wall${isModalOpen || isTabHidden ? ' games-paused' : ''}`}
        style={{
          '--theme-c1': activeTheme.c1,
          '--theme-c2': activeTheme.c2,
          '--theme-c3': activeTheme.c3,
          '--theme-c4': activeTheme.c4,
          '--theme-p1': activeTheme.p1,
          '--theme-p2': activeTheme.p2
        }}
      >
        <div className="games-fullbleed-bg">
          {/* GPU opacity crossfade between rasterized sky + blur(80px) mesh orb layers (zero per-frame blur repaints) */}
          <GamesThemeSky key={`sky-active-${activeTheme.id}`} theme={activeTheme} />
          {fadingSky && (
            <GamesThemeSky
              key={`sky-fade-${fadingSky.id}`}
              theme={fadingSky.theme}
              isCrossfadeOut
            />
          )}

          <GamesAmbientLayers rapidRays={rapidRays} aeroBubbles={aeroBubbles} />

          {/* GPU-composited Frutiger Aero liquid-glass aurora wave & caustic bloom on theme transitions */}
          {themePulses.map((pulse) => (
            <AeroThemePulse key={`theme-pulse-${pulse.id}`} pulse={pulse} />
          ))}
        </div>

        {/* Theme Cycler */}
        <motion.button
          className="theme-cycler-btn frutiger-button"
          onClick={cycleTheme}
          style={{ zIndex: 20 }}
          initial={{ opacity: 0, scale: 0.8, filter: 'blur(10px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1, delay: 0.8, type: 'spring', bounce: 0.5 }}
          aria-label={`Change theme. Current vibe: ${activeTheme.name}`}
        >
          {themeChangeCount > 0 && (
            <motion.span
              key={`sheen-${themeChangeCount}`}
              className="theme-btn-sheen"
              aria-hidden="true"
              initial={{ x: '-140%', opacity: 0 }}
              animate={{ x: '170%', opacity: [0, 0.9, 0] }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            />
          )}
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={activeTheme.id}
              className="theme-btn-content"
              initial={{ opacity: 0, y: slideDir * 7, scale: 0.9, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: slideDir * -7, scale: 0.9, filter: 'blur(4px)' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <ThemeIcon className="theme-icon" />
              <span className="theme-text">Vibe: {activeTheme.name}</span>
            </motion.span>
          </AnimatePresence>
        </motion.button>

        {/* Background Clutter (Skeuomorphic Devices) */}
        <GamesClutter items={clutterItems} />

        {/* Y2K Graphic Elements */}
        <GamesGraphics items={graphicItems} />

        <div className="games-container">
          <div className="games-info">
            <div className="games-title-slot">
              <AnimatePresence mode="wait">
                <motion.h1
                  key={`title-${activeGame._id || activeGame.title}`}
                  className="games-title"
                  initial={{ opacity: 0, x: slideDir * 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: slideDir * -24 }}
                  transition={{ duration: 0.32, ease: 'easeOut' }}
                  style={{ willChange: 'transform, opacity' }}
                >
                  {activeGame.title}
                </motion.h1>
              </AnimatePresence>
            </div>

            <div className="games-body-slot">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeGame._id || activeGame.title}
                  initial={{ opacity: 0, x: slideDir * 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: slideDir * -24 }}
                  transition={{ duration: 0.32, ease: 'easeOut' }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '1rem', willChange: 'transform, opacity' }}
                >
                  <div className="games-text-content">
                    <div className="games-desc">
                      {genreLabel && (
                        <div className="games-genre-tag">
                          <FaGamepad style={{ marginRight: '0.5rem', fontSize: '1.1em', verticalAlign: 'text-bottom' }} />
                          {genreLabel}
                        </div>
                      )}
                      <p>{descriptionText}</p>
                    </div>
                  </div>

                  <div className="games-actions-row">
                    {activeGame.playEmbedUrl ? (
                      <button
                        className="games-play-btn desktop-play-btn frutiger-button"
                        onClick={() => setIsModalOpen(true)}
                      >
                        <FaPlay style={{ fontSize: '0.9em' }} /> {language === 'EN' ? 'Play Now' : 'Jugar Ahora'}
                      </button>
                    ) : activeGame.externalUrl ? (
                      <a
                        href={activeGame.externalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="games-play-btn desktop-play-btn frutiger-button"
                        style={{ textDecoration: 'none' }}
                      >
                        <FaPlay style={{ fontSize: '0.9em' }} /> {language === 'EN' ? 'Play Now' : 'Jugar Ahora'}
                      </a>
                    ) : null}

                    {mobileHref && (
                      <a
                        href={mobileHref}
                        target="_blank"
                        rel="noreferrer"
                        className="games-play-btn mobile-play-btn frutiger-button"
                        style={{ textDecoration: 'none' }}
                      >
                        <FaPlay style={{ fontSize: '0.9em' }} /> {mobileLabel}
                      </a>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Slide Navigator (below play button on desktop; directly below game title on mobile/narrow) */}
            {gamesList.length > 1 && (
              <div className="games-slide-nav" aria-label="Game slide navigation">
                <button
                  type="button"
                  className="games-nav-arrow frutiger-button circle"
                  onClick={() => switchSlide(-1)}
                  aria-label="Previous game"
                >
                  <FaChevronLeft size={14} />
                </button>
                <span className="games-slide-counter">{slideCounter}</span>
                <button
                  type="button"
                  className="games-nav-arrow frutiger-button circle"
                  onClick={() => switchSlide(1)}
                  aria-label="Next game"
                >
                  <FaChevronRight size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="imac-container">
            <motion.div
              className="imac-wrapper"
              initial={{ opacity: 0, rotateY: -30, rotateX: 10, scale: 0.8, filter: 'blur(15px)' }}
              animate={{ opacity: 1, rotateY: 0, rotateX: 0, scale: 1, filter: 'blur(0px)' }}
              transition={{ duration: 1.5, delay: 0.3, type: 'spring', bounce: 0.4 }}
              style={{ willChange: 'transform' }}
            >
              {/* Fallback box if imacg3.webp is missing. */}
              <div className="imac-image-placeholder">
                <img
                  src="/games/imacg3.webp"
                  alt="iMac G3"
                  fetchPriority="high"
                  decoding="async"
                  className="imac-image"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.classList.add('missing-img');
                  }}
                />
              </div>

              <div className={`imac-screen crt-phase-${crtPhase}`}>
                <div className="crt-tube-stage">
                  {previewMedia.type === 'youtube' ? (
                    iframeLoaded && !isModalOpen ? (
                      <iframe
                        key={previewMedia.src}
                        className="crt-video"
                        src={previewMedia.src}
                        title={`${screenGame.title} Trailer`}
                        frameBorder="0"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      ></iframe>
                    ) : null
                  ) : previewMedia.type === 'video' ? (
                    <video
                      ref={crtVideoRef}
                      key={previewMedia.src}
                      className="crt-video"
                      src={previewMedia.src}
                      preload="metadata"
                      autoPlay
                      muted
                      loop
                      playsInline
                    />
                  ) : (
                    <div className="crt-no-signal">NO SIGNAL</div>
                  )}
                </div>

                {/* CRT phosphor collapse / bloom beam during power-off and power-on */}
                <div className="crt-power-beam" aria-hidden="true" />
                <div className="crt-glass"></div>
                <div className="crt-glare"></div>
                <div className="crt-static"></div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && activeGame.playEmbedUrl && (
          <GamePlayModal
            game={activeGame}
            activeTheme={activeTheme}
            onClose={() => setIsModalOpen(false)}
          />
        )}
      </AnimatePresence>
    </PageWrapper>
  );
}

export default React.memo(GamesView);
