import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  FaChevronLeft,
  FaChevronRight,
  FaExternalLinkAlt,
  FaCodeBranch,
  FaTimes
} from 'react-icons/fa';
import api from '../../api';
import { useLanguage } from '../../contexts/LanguageContext';
import BackButton from '../BackButton';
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

/**
 * Generates a mathematically symmetrical concave (pincushion) SVG displacement map.
 * Red channel = horizontal pull inward at middle height (dx = nx * (1 - ny^2))
 * Green channel = vertical pull inward at middle width (dy = ny * (1 - nx^2))
 * Corners remain anchored outward while all four edges bow symmetrically inward.
 */
function createConcaveDisplacementDataUrl(size = 256) {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = (size - 1) / 2;

  for (let y = 0; y < size; y++) {
    const ny = (y - half) / half; // -1..1
    const ny2 = ny * ny;
    for (let x = 0; x < size; x++) {
      const nx = (x - half) / half; // -1..1
      const nx2 = nx * nx;

      // Symmetrical concave pincushion warp
      const dx = nx * (1 - ny2);
      const dy = ny * (1 - nx2);

      const r = Math.max(0, Math.min(255, Math.round(127.5 + dx * 127.5)));
      const g = Math.max(0, Math.min(255, Math.round(127.5 + dy * 127.5)));

      const idx = (y * size + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

export default function DevView() {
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
  const warpedLayerRef = useRef(null);
  const scrollCanvasRef = useRef(null);
  const [warpDims, setWarpDims] = useState(() => {
    if (typeof window === 'undefined') return { w: 1540, h: 860, scale: 36 };
    const isMobile = window.innerWidth <= 960;
    const w = Math.round(window.innerWidth * (isMobile ? 1 : 1.07));
    const h = Math.round(window.innerHeight * (isMobile ? 1 : 1.07) - 80);
    return {
      w,
      h,
      scale: isMobile ? Math.max(28, Math.round(Math.min(w, h) * 0.08)) : 36
    };
  });

  // Generate high-res symmetrical concave displacement map once for smooth anti-aliased edges
  const displacementMapUrl = useMemo(() => createConcaveDisplacementDataUrl(512), []);

  useEffect(() => {
    const el = warpedLayerRef.current;
    if (!el) return;

    const syncWarpDims = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const isMobile = window.innerWidth <= 960;
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        setWarpDims({
          w,
          h,
          scale: isMobile ? Math.max(28, Math.round(Math.min(w, h) * 0.08)) : 36
        });
      }
    };

    syncWarpDims();
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncWarpDims);
      ro.observe(el);
    }
    window.addEventListener('resize', syncWarpDims);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', syncWarpDims);
    };
  }, []);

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
      if (scrollCanvasRef.current) {
        scrollCanvasRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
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

  return (
    <div
      className="dev-viewport"
      style={{
        '--term-color': effectiveColor,
        '--term-rgb': effectiveRgb
      }}
    >
      {/* Mathematical Concave Pincushion Displacement Filter applied to whole view */}
      <svg
        className="dev-svg-defs"
        xmlns="http://www.w3.org/2000/svg"
        xmlnsXlink="http://www.w3.org/1999/xlink"
        aria-hidden="true"
      >
        <defs>
          <filter
            id="dev-concave-warp"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            filterUnits="objectBoundingBox"
            primitiveUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            {displacementMapUrl && (
              <>
                <feImage
                  href={displacementMapUrl}
                  xlinkHref={displacementMapUrl}
                  x="0"
                  y="0"
                  width={warpDims.w}
                  height={warpDims.h}
                  preserveAspectRatio="none"
                  result="concaveMap"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="concaveMap"
                  scale={warpDims.scale}
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </>
            )}
          </filter>
        </defs>
      </svg>

      {/* Overscanned Curved Concave Screen Shell (borderless, morphs full view) */}
      <div className="concave-screen-shell">
        {/* Unwarped top interactive bar so Back button and square color tiles click with pinpoint accuracy */}
        <header className="dev-header">
          <div className="dev-header-left">
            <BackButton
              className="dev-back-button"
              style={{ marginTop: 0, marginBottom: 0 }}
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

        {/* Content layer morphed by the symmetrical concave warp */}
        <div ref={warpedLayerRef} className="concave-warped-layer">
          <div ref={scrollCanvasRef} className="dev-terminal-canvas">
            {/* Unified Minimal Terminal Body */}
            {isLoading ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', opacity: 0.75 }}>
                <span>
                  {language === 'EN' ? '$ loading dev...' : '$ cargando dev...'}
                  <span className="dev-cursor" />
                </span>
              </div>
            ) : (
              <main className="dev-body">
                {/* Area 1: Terminal Prompt & Animated Project Title */}
                <section className="dev-head-area" aria-live="polite">
                  <div className="dev-prompt-block">
                    <div className="dev-prompt-active">
                      <span className="dev-prompt-prefix">violet@paths:~/dev$</span>
                      <span className="dev-cmd-typed">
                        {typedCommand}
                        {animPhase === 'typing-cmd' && <span className="dev-cursor typing" />}
                      </span>
                    </div>
                  </div>

                  <h1 className="dev-slide-title">
                    {typedTitle || (animPhase === 'idle' ? activeTitle : '\u00A0')}
                    {animPhase !== 'typing-cmd' && (
                      <span className={`dev-cursor ${animPhase === 'typing-title' ? 'typing' : ''}`} />
                    )}
                  </h1>
                </section>

                {/* Area 2: Stack/Year, Brief, Links (desktop live + source), and Minimal Pager */}
                <section className="dev-details-area">
                  <AnimatePresence mode="wait">
                    {contentVisible && (
                      <motion.div
                        key={`${currentSlide._id}-${language}`}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
                      >
                        {metaParts && <div className="dev-meta-line">{metaParts}</div>}

                        <div className="dev-description">
                          {activeDescription ||
                            (language === 'EN'
                              ? 'Add a brief description for this project in /admin.'
                              : 'Agrega una breve descripción de este proyecto en /admin.')}
                        </div>

                        {(currentSlide.liveUrl || currentSlide.repoUrl) && (
                          <div className="dev-links">
                            {currentSlide.liveUrl && (
                              <a
                                href={currentSlide.liveUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="dev-link-item dev-link-primary dev-desktop-live-link"
                              >
                                <FaExternalLinkAlt size={10} />
                                <span>{language === 'EN' ? 'live' : 'ver app'}</span>
                              </a>
                            )}
                            {currentSlide.repoUrl && (
                              <a
                                href={currentSlide.repoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="dev-link-item"
                              >
                                <FaCodeBranch size={11} />
                                <span>{language === 'EN' ? 'source' : 'código'}</span>
                              </a>
                            )}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Minimal Navigation: Only Arrows & Slide Number Indicator */}
                  <div className="dev-pager" aria-label="Slide navigation">
                    <button
                      type="button"
                      className="dev-arrow-btn"
                      onClick={handlePrevSlide}
                      aria-label="Previous slide"
                    >
                      <FaChevronLeft size={12} />
                    </button>
                    <span className="dev-slide-count">{slideCounter}</span>
                    <button
                      type="button"
                      className="dev-arrow-btn"
                      onClick={handleNextSlide}
                      aria-label="Next slide"
                    >
                      <FaChevronRight size={12} />
                    </button>
                  </div>
                </section>

                {/* Area 3: Screenshot Space (with mobile-only floating live/ver app button) */}
                <section className="dev-media-area">
                  <div className={`dev-media-slot ${currentSlide.image ? 'has-image' : 'empty'}`}>
                    <AnimatePresence mode="wait">
                      {contentVisible && (
                        <motion.div
                          key={`img-${currentSlide._id}`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.25 }}
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          {currentSlide.image ? (
                            <img
                              src={currentSlide.image}
                              alt={activeTitle}
                              className="dev-screenshot-img"
                              onClick={() => setLightboxImage(currentSlide.image)}
                            />
                          ) : (
                            <span className="dev-empty-label">
                              {language === 'EN' ? '[ screenshot ]' : '[ captura ]'}
                            </span>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {contentVisible && currentSlide.liveUrl && (
                      <a
                        href={currentSlide.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="dev-link-item dev-link-primary dev-mobile-live-fab"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <FaExternalLinkAlt size={10} />
                        <span>{language === 'EN' ? 'live' : 'ver app'}</span>
                      </a>
                    )}
                  </div>
                </section>
              </main>
            )}
          </div>
        </div>

        {/* On-demand Radial Bayer 8x8 Dither Transition Canvas (recycled from HydroTopologyCanvas) */}
        <DevDitherTransition
          triggerKey={transitionSeq}
          direction={transitionDir}
          rgbString={effectiveRgb}
        />

        {/* Subtle Optical Concave Depth Vignette (no visible curved borders) */}
        <div className="concave-depth-vignette" aria-hidden="true" />

        {/* Clean Noise Texture */}
        <div className="dev-noise-layer" aria-hidden="true" />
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
              <img src={lightboxImage} alt={activeTitle} className="dev-lightbox-img" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
