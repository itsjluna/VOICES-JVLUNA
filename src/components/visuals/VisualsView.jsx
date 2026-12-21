import React, { useEffect, useState, useMemo, useCallback, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '../../contexts/LanguageContext';
import PageWrapper from '../PageWrapper';
import BackButton from '../BackButton';
import { FaTimes, FaPencilAlt, FaHandPointDown } from 'react-icons/fa';
import api from '../../api';
import './VisualsView.css';

const Sketchpad = React.lazy(() => import('./Sketchpad'));

const EMPTY_VISUALS = [];
const FRAME_COLORS = ['frame-gold', 'frame-silver', 'frame-wood'];
const SOUVENIRS = [
  { src: '/souvenirs/conepine.webp', style: { top: '10%', left: '5%', '--rot': '-15deg', width: '80px', '--float-duration': '6s' } },
  { src: '/souvenirs/mapleleaf.webp', style: { top: '30%', right: '8%', '--rot': '25deg', width: '90px', '--float-duration': '8s' } },
  { src: '/souvenirs/marquesitayucateca.webp', style: { top: '60%', left: '12%', '--rot': '-5deg', width: '120px', '--float-duration': '7s' } },
  { src: '/souvenirs/conepine.webp', style: { top: '80%', right: '15%', '--rot': '45deg', width: '60px', '--float-duration': '9s' } }
];

const MuseumBackground = React.memo(function MuseumBackground({ watercolorBlooms }) {
  return (
    <div className="museum-wall">
      {watercolorBlooms.map(bloom => (
        <div
          key={bloom.id}
          className="watercolor-bloom"
          style={{
            left: bloom.left,
            top: bloom.top,
            width: bloom.width,
            height: bloom.height,
            '--bloom-color': bloom.color,
            borderRadius: bloom.borderRadius,
            '--duration': bloom.duration,
            animationDelay: bloom.delay
          }}
        />
      ))}
      {SOUVENIRS.map((sov, idx) => (
        <img key={idx} src={sov.src} loading="lazy" decoding="async" className="souvenir-bg" style={sov.style} alt="" />
      ))}
    </div>
  );
});

function getInitialColumns() {
  if (typeof window === 'undefined') return 3;
  if (window.innerWidth >= 1024) return 3;
  if (window.innerWidth >= 640) return 2;
  return 1;
}

function VisualsView() {
  const { language } = useLanguage();
  const { data: visuals = EMPTY_VISUALS, isLoading } = useQuery({
    queryKey: ['visuals'],
    queryFn: async () => {
      const res = await api.get('/visuals');
      return Array.isArray(res.data) ? res.data : [];
    }
  });
  const [selectedVisual, setSelectedVisual] = useState(null);
  const [columnsCount, setColumnsCount] = useState(getInitialColumns);
  const [isSketchpadOpen, setIsSketchpadOpen] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  );
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
  const [showTapHint, setShowTapHint] = useState(() => {
    try {
      return localStorage.getItem('voices_visuals_hint_seen') !== 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const handleArtworkClick = useCallback((visual) => {
    setSelectedVisual(visual);
    setShowTapHint((prev) => {
      if (prev) {
        try { localStorage.setItem('voices_visuals_hint_seen', 'true'); } catch {}
      }
      return false;
    });
  }, []);

  // Update columns count based on window resize (debounced + passive)
  useEffect(() => {
    let timer = null;
    const updateColumns = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        setColumnsCount(getInitialColumns());
      }, 120);
    };
    window.addEventListener('resize', updateColumns, { passive: true });
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('resize', updateColumns);
    };
  }, []);

  useEffect(() => {
    if (!showTapHint) return;
    
    const dismissHint = () => {
      setShowTapHint(false);
      try { localStorage.setItem('voices_visuals_hint_seen', 'true'); } catch {}
    };

    window.addEventListener('scroll', dismissHint, { passive: true });
    window.addEventListener('touchstart', dismissHint, { passive: true });
    window.addEventListener('mousedown', dismissHint, { passive: true });

    return () => {
      window.removeEventListener('scroll', dismissHint);
      window.removeEventListener('touchstart', dismissHint);
      window.removeEventListener('mousedown', dismissHint);
    };
  }, [showTapHint]);

  const closeModal = useCallback(() => setSelectedVisual(null), []);
  const closeSketchpad = useCallback(() => setIsSketchpadOpen(false), []);

  // Distribute items into columns (bulletproof masonry)
  const activeCols = Math.max(1, Math.min(visuals.length, columnsCount));
  const columnData = useMemo(() => {
    const cols = Array.from({ length: activeCols }, () => []);
    visuals.forEach((visual, index) => {
      cols[index % activeCols].push(visual);
    });
    return cols;
  }, [visuals, activeCols]);

  // Watercolor Blooms for background - smaller, more liquid and varied
  const watercolorBlooms = useMemo(() => {
    const bloomColors = [
      'rgba(173, 216, 230, 0.5)', 
      'rgba(255, 182, 193, 0.5)', 
      'rgba(152, 251, 152, 0.4)', 
      'rgba(255, 239, 150, 0.5)', 
      'rgba(221, 160, 221, 0.5)', 
      'rgba(255, 204, 153, 0.5)', 
    ];
    return Array.from({ length: 12 }).map((_, i) => {
      const br1 = Math.floor(40 + Math.random() * 20);
      const br2 = Math.floor(40 + Math.random() * 20);
      const br3 = Math.floor(40 + Math.random() * 20);
      const br4 = Math.floor(40 + Math.random() * 20);
      const size = (Math.random() * 100 + 100) * 1.45; // Expanded to match soft radial watercolor spread without GPU blur pass
      return {
        id: i,
        left: `${Math.random() * 90 + 5}vw`,
        top: `${Math.random() * 90 + 5}vh`,
        width: `${size}px`,
        height: `${size * (0.8 + Math.random() * 0.4)}px`,
        color: bloomColors[i % bloomColors.length],
        duration: `${Math.random() * 15 + 15}s`,
        delay: `${Math.random() * 15}s`,
        borderRadius: `${br1}% ${100-br1}% ${br2}% ${100-br2}% / ${br3}% ${br4}% ${100-br4}% ${100-br3}%`
      };
    });
  }, []);

  const isPaused = Boolean(selectedVisual) || isSketchpadOpen || isTabHidden;

  return (
    <div className={isPaused ? 'visuals-page-root visuals-paused' : 'visuals-page-root'} style={{ minHeight: '100vh', position: 'relative' }}>
      <PageWrapper 
        isLoading={isLoading} 
        loadingTextEn="Preparing gallery..." 
        loadingTextEs="Preparando galería..."
        style={{ minHeight: '100vh' }}
      >
        <MuseumBackground watercolorBlooms={watercolorBlooms} />
        
        <BackButton />

        <div className="visuals-container">
          
          <div style={{ marginBottom: '2rem', textAlign: 'center', color: 'var(--text-color)', position: 'relative', zIndex: 10 }}>
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              style={{ fontSize: '3rem', fontFamily: 'var(--font-serif)', marginBottom: '0.5rem', fontWeight: 'normal', letterSpacing: 'normal', textTransform: 'none' }}
            >
              {language === 'EN' ? 'Visual Arts' : 'Artes Visuales'}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              style={{ opacity: 0.7, fontFamily: 'monospace', fontSize: '1rem', marginBottom: '1.5rem', letterSpacing: 'normal' }}
            >
              {language === 'EN' ? 'Paintings, Drawings & Digital Illustrations' : 'Pinturas, Dibujos e Ilustraciones Digitales'}
            </motion.p>
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              style={{ display: 'flex', justifyContent: 'center', marginTop: '2rem' }}
            >
              <button 
                className="studio-btn-sketch"
                onClick={() => setIsSketchpadOpen(true)}
              >
                <div className="studio-btn-sketch-inner">
                  <FaPencilAlt size={18} style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }} />
                  <span>{language === 'EN' ? 'Take your pencil' : 'Toma tu lápiz'}</span>
                </div>
              </button>
            </motion.div>
          </div>

          {visuals.length === 0 && !isLoading && (
            <div style={{ textAlign: 'center', opacity: 0.5, marginTop: '4rem' }}>
              {language === 'EN' ? 'No artworks on display yet.' : 'Aún no hay obras en exhibición.'}
            </div>
          )}

          <div className="visuals-masonry-flex">
            {columnData.map((col, colIndex) => (
              <div key={colIndex} className="visuals-masonry-col">
                {col.map((visual, index) => {
                  // Calculate a staggered delay based on total index for a nice wave entry
                  const totalIndex = (index * activeCols) + colIndex;
                  const isFirst = totalIndex === 0;
                  const isAboveFold = totalIndex < activeCols;
                  // Frame styles logic
                  const frameColor = FRAME_COLORS[totalIndex % FRAME_COLORS.length];
                  
                  return (
                  <motion.div 
                      key={visual._id} 
                      className="visuals-masonry-item"
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ scale: 1.02, zIndex: 10 }}
                      transition={{ duration: 0.6, delay: 0.1 + (totalIndex * 0.1) }}
                      onClick={() => handleArtworkClick(visual)}
                      style={{ zIndex: (showTapHint && isFirst) ? 9999991 : 'auto', position: 'relative' }}
                    >
                      <div className={`artwork-frame-wrapper ${frameColor}`}>
                        <div className="frame-border"></div>
                        <div className="frame-matte">
                          <img
                            src={visual.image}
                            alt={language === 'EN' ? visual.titleEn : visual.titleEs}
                            className="artwork-image"
                            loading={isAboveFold ? 'eager' : 'lazy'}
                            fetchPriority={isAboveFold ? 'high' : 'auto'}
                            decoding="async"
                          />
                        </div>
                        <AnimatePresence>
                          {showTapHint && isFirst && (
                            <motion.div 
                              className="tutorial-pointer"
                              initial={{ opacity: 0, scale: 0.8, x: "-50%", y: "-50%" }}
                              animate={{ opacity: 1, scale: 1, x: "-50%", y: "-50%" }}
                              exit={{ opacity: 0, scale: 0.8, x: "-50%", y: "-50%" }}
                            >
                                <FaHandPointDown className="tap-hint-icon" />
                              <p>{language === 'EN' ? 'Tap to view details' : 'Toca para ver detalles'}</p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <AnimatePresence>
          {selectedVisual && (
            <motion.div 
              className="visual-modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
            >
              <motion.div 
                className="visual-modal-content"
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                onClick={e => e.stopPropagation()}
                style={{
                  background: isDark ? 'rgba(30, 30, 30, 0.65)' : 'rgba(255, 255, 255, 0.65)',
                  backdropFilter: 'blur(25px)',
                  WebkitBackdropFilter: 'blur(25px)',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid rgba(255, 255, 255, 0.8)',
                  boxShadow: isDark 
                    ? '0 30px 60px -15px rgba(0, 0, 0, 0.8), inset 0 0 0 1px rgba(255,255,255,0.05)' 
                    : '0 30px 60px -15px rgba(0, 0, 0, 0.3)',
                }}
              >
                <button className="visual-modal-close" onClick={closeModal}><FaTimes size={16} /></button>
                <div className="visual-modal-image-container">
                  <img src={selectedVisual.image} alt="Artwork" decoding="async" />
                </div>
                <div className="visual-modal-info">
                  <h2>{language === 'EN' ? (selectedVisual.titleEn || selectedVisual.titleEs) : (selectedVisual.titleEs || selectedVisual.titleEn)}</h2>
                  
                  <div className="meta-row">
                    <span>{language === 'EN' ? 'Author' : 'Autor'}</span>
                    <span>{selectedVisual.author}</span>
                  </div>
                  <div className="meta-row">
                    <span>{language === 'EN' ? 'Technique' : 'Técnica'}</span>
                    <span>{language === 'EN' ? (selectedVisual.techniqueEn || selectedVisual.techniqueEs) : (selectedVisual.techniqueEs || selectedVisual.techniqueEn)}</span>
                  </div>
                  <div className="meta-row">
                    <span>{language === 'EN' ? 'Year' : 'Año'}</span>
                    <span>{selectedVisual.year}</span>
                  </div>
                  
                  <p>
                    {language === 'EN' ? (selectedVisual.descriptionEn || selectedVisual.descriptionEs) : (selectedVisual.descriptionEs || selectedVisual.descriptionEn)}
                  </p>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>



        <AnimatePresence>
          {isSketchpadOpen && (
            <Suspense fallback={null}>
              <Sketchpad onClose={closeSketchpad} />
            </Suspense>
          )}
        </AnimatePresence>
      </PageWrapper>
    </div>
  );
}

export default React.memo(VisualsView);




