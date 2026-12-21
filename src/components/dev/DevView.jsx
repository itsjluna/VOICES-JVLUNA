import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { FaTimes } from 'react-icons/fa';
import api from '../../api';
import { useLanguage } from '../../contexts/LanguageContext';
import BackButton from '../BackButton';
import DevCurvedScreen from './DevCurvedScreen';
import DevDitherTransition from './DevDitherTransition';
import './DevView.css';

const PRESET_COLORS = [
  { name: 'Phosphor Green', hex: '#39ff6e' },
  { name: 'Amber', hex: '#ffb000' },
  { name: 'Cyan', hex: '#38e8ff' },
  { name: 'Violet', hex: '#c98bff' },
  { name: 'Monochrome White', hex: '#e8f0e8' },
  { name: 'Crimson', hex: '#ff5c72' }
];

const DEMO_SLIDES = [
  {
    _id: 'demo-1',
    isDemo: true,
    titleEn: 'PATHS // ANTHOLOGY ENGINE',
    titleEs: 'PATHS // MOTOR DE ANTOLOGÍA',
    command: './open --app paths-anthology',
    descriptionEn:
      'Full-stack multimedia art anthology built with React, Vite, Express, MongoDB, and Supabase Storage. Features bespoke visual rooms for poetry, illustrations, video feeds, interactive games, music, and this concave Linux terminal showcase.',
    descriptionEs:
      'Antología artística multimedia full-stack construida con React, Vite, Express, MongoDB y Supabase Storage. Incluye salas visuales dedicadas para poesía, ilustraciones, video, juegos interactivos, música y esta terminal Linux cóncava.',
    techStack: 'React, Vite, Express, MongoDB, Supabase',
    year: '2026',
    liveUrl: 'https://www.jviolet.art',
    repoUrl: '',
    image: ''
  },
  {
    _id: 'demo-2',
    isDemo: true,
    titleEn: 'WEB_APP // PROJECT 02',
    titleEs: 'APP_WEB // PROYECTO 02',
    command: 'cat ./projects/web-app-02.md && ./preview',
    descriptionEn:
      'Press Enter to transition between slides with a live terminal command typing animation. Add your own web apps, briefs, and screenshots from /admin under the Dev tab.',
    descriptionEs:
      'Presiona Enter para cambiar entre diapositivas con animación de comando en terminal. Agrega tus propias apps, descripciones y capturas desde /admin en la pestaña Dev.',
    techStack: 'TypeScript, Node.js, REST API',
    year: '2026',
    liveUrl: '',
    repoUrl: '',
    image: ''
  },
  {
    _id: 'demo-3',
    isDemo: true,
    titleEn: 'SOFTWARE // PROJECT 03',
    titleEs: 'SOFTWARE // PROYECTO 03',
    command: './mount --preview screenshot_03.png',
    descriptionEn:
      'Each slide pairs a concise project brief on the left with a clean screenshot space on the right, rendered across a full-bleed concave curved screen.',
    descriptionEs:
      'Cada diapositiva combina una breve explicación del proyecto a la izquierda con un espacio limpio para capturas a la derecha, sobre una pantalla cóncava curva.',
    techStack: 'Linux, CLI, Full-Stack',
    year: '2026',
    liveUrl: '',
    repoUrl: '',
    image: ''
  }
];

function hexToRgbString(hex) {
  if (!hex || typeof hex !== 'string') return '57, 255, 110';
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    clean = clean.split('').map((ch) => ch + ch).join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '57, 255, 110';
  const num = parseInt(clean, 16);
  return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
}

function slugifyTitle(title) {
  return (title || 'project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'project';
}

function buildSlideCommand(slide, language) {
  if (slide.command && slide.command.trim()) {
    return slide.command.trim();
  }
  const title = language === 'ES' && slide.titleEs ? slide.titleEs : slide.titleEn;
  return `./open "${slugifyTitle(title)}"`;
}

const BACK_BTN_STYLE = { marginTop: 0, marginBottom: 0 };

function DevView() {
  const { language } = useLanguage();

  const { data: dbProjects = [], isLoading } = useQuery({
    queryKey: ['dev-projects'],
    queryFn: async () => {
      const res = await api.get('/dev-projects');
      return Array.isArray(res.data) ? res.data : [];
    }
  });

  const slides = useMemo(
    () => (dbProjects.length > 0 ? dbProjects : DEMO_SLIDES),
    [dbProjects]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [userColor, setUserColor] = useState(() => {
    try {
      return localStorage.getItem('dev_terminal_color') || '';
    } catch {
      return '';
    }
  });
  const [lightboxImage, setLightboxImage] = useState(null);
  const [transitionSeq, setTransitionSeq] = useState(0);
  const [transitionDir, setTransitionDir] = useState(1);

  // Typewriting command + title animation state
  const [typedCommand, setTypedCommand] = useState('');
  const [typedTitle, setTypedTitle] = useState('');
  const [animPhase, setAnimPhase] = useState('idle'); // 'typing-cmd' | 'typing-title' | 'idle'
  const [contentVisible, setContentVisible] = useState(true);

  const timersRef = useRef([]);
  const activeSlideIndexRef = useRef(0);
  const hasBootedRef = useRef(false);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const safeIndex = activeIndex < slides.length ? activeIndex : 0;
  const currentSlide = slides[safeIndex] || DEMO_SLIDES[0];

  const activeTitle =
    language === 'ES' && currentSlide.titleEs
      ? currentSlide.titleEs
      : currentSlide.titleEn || 'UNTITLED PROJECT';

  const activeDescription =
    language === 'ES' && currentSlide.descriptionEs
      ? currentSlide.descriptionEs
      : currentSlide.descriptionEn || '';

  const effectiveColor = userColor || currentSlide.terminalColor || '#39ff6e';
  const effectiveRgb = useMemo(() => hexToRgbString(effectiveColor), [effectiveColor]);

  const handleSelectColor = (hex) => {
    setUserColor(hex);
    try {
      localStorage.setItem('dev_terminal_color', hex);
    } catch {
      // ignore storage errors
    }
  };

  const runSlideTransition = useCallback(
    (targetIdx, list, lang) => {
      clearTimers();
      const slide = list[targetIdx];
      if (!slide) return;

      const fullCmd = buildSlideCommand(slide, lang);
      const fullTitle =
        lang === 'ES' && slide.titleEs ? slide.titleEs : slide.titleEn || 'UNTITLED PROJECT';

      setActiveIndex(targetIdx);
      activeSlideIndexRef.current = targetIdx;
      setTypedCommand('');
      setTypedTitle('');
      setContentVisible(false);
      setAnimPhase('typing-cmd');

      let cmdChar = 0;
      const cmdSpeed = Math.max(14, Math.min(28, Math.floor(440 / Math.max(fullCmd.length, 1))));

      const typeCmdNext = () => {
        cmdChar += 1;
        setTypedCommand(fullCmd.slice(0, cmdChar));
        if (cmdChar < fullCmd.length) {
          timersRef.current.push(setTimeout(typeCmdNext, cmdSpeed));
        } else {
          timersRef.current.push(
            setTimeout(() => {
              setContentVisible(true);
              setAnimPhase('typing-title');

              let titleChar = 0;
              const titleSpeed = Math.max(16, Math.min(34, Math.floor(400 / Math.max(fullTitle.length, 1))));

              const typeTitleNext = () => {
                titleChar += 1;
                setTypedTitle(fullTitle.slice(0, titleChar));
                if (titleChar < fullTitle.length) {
                  timersRef.current.push(setTimeout(typeTitleNext, titleSpeed));
                } else {
                  setAnimPhase('idle');
                }
              };

              timersRef.current.push(setTimeout(typeTitleNext, 45));
            }, 85)
          );
        }
      };

      timersRef.current.push(setTimeout(typeCmdNext, 35));
    },
    [clearTimers]
  );

  useEffect(() => {
    if (isLoading) return;
    if (!hasBootedRef.current) {
      hasBootedRef.current = true;
      runSlideTransition(0, slides, language);
    } else {
      const idx = Math.min(activeSlideIndexRef.current, slides.length - 1);
      const slide = slides[idx];
      if (slide) {
        setTypedCommand(buildSlideCommand(slide, language));
        setTypedTitle(language === 'ES' && slide.titleEs ? slide.titleEs : slide.titleEn || '');
        setContentVisible(true);
        setAnimPhase('idle');
      }
    }
  }, [isLoading, slides, language, runSlideTransition]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const goToSlide = useCallback(
    (nextIdx, dir = 1) => {
      if (slides.length === 0) return;
      const wrapped = ((nextIdx % slides.length) + slides.length) % slides.length;
      setTransitionDir(dir);
      setTransitionSeq((n) => n + 1);
      runSlideTransition(wrapped, slides, language);
    },
    [slides, language, runSlideTransition]
  );

  const handleNextSlide = useCallback(() => {
    goToSlide(activeSlideIndexRef.current + 1, 1);
  }, [goToSlide]);

  const handlePrevSlide = useCallback(() => {
    goToSlide(activeSlideIndexRef.current - 1, -1);
  }, [goToSlide]);

  // Press ENTER to enter next slide with typewriting command animation (Shift+Enter / Arrows also supported)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'Escape' && lightboxImage) {
        e.preventDefault();
        setLightboxImage(null);
        return;
      }

      if (lightboxImage) return;

      if (e.key === 'Enter') {
        if (tag === 'a' || tag === 'button') return;
        e.preventDefault();
        if (e.shiftKey) {
          handlePrevSlide();
        } else {
          handleNextSlide();
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextSlide();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevSlide();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNextSlide, handlePrevSlide, lightboxImage]);

  const metaParts = useMemo(() => {
    const parts = [];
    if (currentSlide.year) parts.push(currentSlide.year);
    if (currentSlide.techStack) {
      const stackText = currentSlide.techStack
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .join(' / ');
      if (stackText) parts.push(stackText);
    }
    return parts.join('  ·  ');
  }, [currentSlide.year, currentSlide.techStack]);

  const slideCounter = `${String(safeIndex + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;

  const handleZoomImage = useCallback((url) => setLightboxImage(url), []);

  return (
    <div
      className="dev-viewport"
      style={{
        '--term-color': effectiveColor,
        '--term-rgb': effectiveRgb
      }}
    >
      {/* Top interactive bar (BackButton + square color selector tiles + native hex picker) */}
      <header className="dev-header">
        <div className="dev-header-left">
          <BackButton
            className="dev-back-button"
            style={BACK_BTN_STYLE}
          />
          <span className="dev-host-path">violet@paths:~/dev</span>
        </div>

        <div className="dev-color-controls" role="group" aria-label="Terminal text color">
          {PRESET_COLORS.map((preset) => {
            const isActive = effectiveColor.toLowerCase() === preset.hex.toLowerCase();
            return (
              <button
                key={preset.hex}
                type="button"
                className={`dev-color-tile ${isActive ? 'active' : ''}`}
                style={{ backgroundColor: preset.hex, color: preset.hex }}
                title={preset.name}
                aria-label={`Set terminal color to ${preset.name}`}
                onClick={() => handleSelectColor(preset.hex)}
              />
            );
          })}
          <label className="dev-color-custom" title="Custom terminal color">
            <span>{effectiveColor.toUpperCase()}</span>
            <input
              type="color"
              className="dev-color-native"
              value={effectiveColor}
              onChange={(e) => handleSelectColor(e.target.value)}
              aria-label="Custom terminal color picker"
            />
          </label>
        </div>
      </header>

      {/* Cross-browser WebGL Concave Curved Terminal Screen (identical curvature on desktop & mobile) */}
      <div className="dev-canvas-stage">
        <DevCurvedScreen
          isLoading={isLoading}
          language={language}
          typedCommand={typedCommand}
          typedTitle={typedTitle}
          activeTitle={activeTitle}
          animPhase={animPhase}
          contentVisible={contentVisible}
          metaParts={metaParts}
          description={activeDescription}
          liveUrl={currentSlide.liveUrl}
          repoUrl={currentSlide.repoUrl}
          imageUrl={currentSlide.image}
          slideCounter={slideCounter}
          termColor={effectiveColor}
          termRgb={effectiveRgb}
          slideKey={`${currentSlide._id || safeIndex}-${safeIndex}`}
          onPrevSlide={handlePrevSlide}
          onNextSlide={handleNextSlide}
          onZoomImage={handleZoomImage}
        />

        {/* On-demand Radial Bayer 8x8 Dither Transition Canvas (recycled from HydroTopologyCanvas) */}
        <DevDitherTransition
          triggerKey={transitionSeq}
          direction={transitionDir}
          rgbString={effectiveRgb}
        />
      </div>

      {/* Screen-reader accessible mirror */}
      <div className="dev-sr-only" aria-live="polite">
        <h1>{activeTitle}</h1>
        <p>{activeDescription}</p>
      </div>

      {/* Unwarped Fullscreen Lightbox for Inspecting Screenshots */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            className="dev-lightbox-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxImage(null)}
          >
            <motion.div
              className="dev-lightbox-inner"
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="dev-lightbox-bar">
                <span>{activeTitle}</span>
                <button
                  type="button"
                  className="dev-lightbox-close"
                  onClick={() => setLightboxImage(null)}
                >
                  <FaTimes size={10} />
                  <span>ESC</span>
                </button>
              </div>
              <img src={lightboxImage} alt={activeTitle} decoding="async" className="dev-lightbox-img" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default React.memo(DevView);
