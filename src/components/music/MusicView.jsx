import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { FaSlidersH, FaCompactDisc } from 'react-icons/fa';
import PageWrapper from '../PageWrapper';
import BackButton from '../BackButton';
import CassetteItem from './CassetteItem';
import VinylDeckItem from './VinylDeckItem';
import { MusicGraphics } from './MusicGraphics';
import { useLanguage } from '../../contexts/LanguageContext';
import api from '../../api';
import './MusicView.css';

const COLORS = [
  { name: 'purple', value: '#b566ff' },
  { name: 'green', value: '#10ff70' },
  { name: 'red', value: '#ff4040' },
  { name: 'yellow', value: '#ffe600' },
  { name: 'blue', value: '#1ab3ff' },
  { name: 'orange', value: '#ff8800' }
];

const MODE_QUOTES = {
  production: '/ FluXXX final_final_v9.wav',
  djing: "this one's for the gays..m3u8"
};

function MusicView() {
  const { language } = useLanguage();
  const [animColor, setAnimColor] = useState(COLORS[0].value);
  const [mode, setMode] = useState('production'); // 'production' | 'djing'

  const { data: tracks = [], isLoading } = useQuery({
    queryKey: ['tracks'],
    queryFn: async () => {
      const res = await api.get('/tracks');
      return Array.isArray(res.data) ? res.data : [];
    }
  });

  const handleModeChange = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
  };

  const toggleMode = () => {
    handleModeChange(mode === 'production' ? 'djing' : 'production');
  };

  const filteredTracks = useMemo(() => {
    return tracks.filter((t) => {
      const cat = t.category === 'djing' ? 'djing' : 'production';
      return cat === mode;
    });
  }, [tracks, mode]);

  const currentQuip = MODE_QUOTES[mode];

  return (
    <PageWrapper
      isLoading={isLoading}
      loadingTextEn="Loading tracks..."
      loadingTextEs="Cargando pistas..."
      style={{ minHeight: '100vh', paddingBottom: '4rem', '--music-accent': animColor }}
    >
      <MusicGraphics color={animColor} mode={mode} />
      <BackButton />

      <div style={{ width: '100%', maxWidth: '1400px', margin: '0 auto', padding: '1rem 1rem 2rem', boxSizing: 'border-box' }}>
        <div style={{ marginBottom: '1.5rem', textAlign: 'center', color: 'var(--text-color)' }}>
          <h1 style={{ fontSize: 'clamp(2.2rem, 6vw, 3rem)', fontFamily: 'var(--font-serif)', marginBottom: '0.5rem' }}>
            {mode === 'djing'
              ? language === 'EN'
                ? 'DJ Booth & Sets'
                : 'Cabina & Sets DJ'
              : language === 'EN'
                ? 'Music Library'
                : 'Biblioteca Musical'}
          </h1>
          <p style={{ opacity: 0.75, fontFamily: 'monospace', marginBottom: '1.25rem' }}>
            {mode === 'djing'
              ? language === 'EN'
                ? 'Spin a deck to listen to a set'
                : 'Haz girar un deck para escuchar un set'
              : language === 'EN'
                ? 'Select a cassette to play'
                : 'Selecciona un casete para reproducir'}
          </p>

          {/* Ambient Accent Color Picker */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.8rem' }}>
            {COLORS.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setAnimColor(c.value)}
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  backgroundColor: c.value,
                  border: animColor === c.value ? '2px solid var(--text-color)' : '2px solid transparent',
                  cursor: 'pointer',
                  transition: 'transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
                  padding: 0,
                  boxShadow: animColor === c.value ? '0 0 10px rgba(0,0,0,0.2)' : 'none'
                }}
                title={c.name}
              />
            ))}
          </div>

          {/* Avant-Garde Icon-Based Crossfader Selector (Production <-> DJing) */}
          <div className="music-mode-switcher" style={{ '--music-accent': animColor }}>
            <div className="crossfader-console" role="tablist" aria-label="Music category selector">
              <motion.button
                type="button"
                role="tab"
                aria-selected={mode === 'production'}
                className={`deck-pad-btn ${mode === 'production' ? 'active' : ''}`}
                whileTap={{ scale: 0.94 }}
                onClick={() => handleModeChange('production')}
                title={language === 'EN' ? 'Production' : 'Producción'}
              >
                <span className="deck-pad-ch">A</span>
                <span className="deck-pad-icon">
                  <FaSlidersH />
                </span>
                <span className="deck-pad-tag">
                  {language === 'EN' ? 'PROD' : 'PROD'}
                </span>
              </motion.button>

              <button
                type="button"
                className="crossfader-rail-btn"
                onClick={toggleMode}
                aria-label="Toggle between Production and DJing"
                title="Slam crossfader"
              >
                <div className={`crossfader-slot ${mode === 'djing' ? 'is-dj' : ''}`}>
                  <div className="crossfader-ticks" aria-hidden="true">
                    <span /><span /><span /><span /><span /><span /><span />
                  </div>
                  <motion.div
                    layout
                    className="crossfader-knob"
                    transition={{ type: 'spring', stiffness: 520, damping: 28 }}
                  />
                </div>
              </button>

              <motion.button
                type="button"
                role="tab"
                aria-selected={mode === 'djing'}
                className={`deck-pad-btn ${mode === 'djing' ? 'active' : ''}`}
                whileTap={{ scale: 0.94 }}
                onClick={() => handleModeChange('djing')}
                title="DJing"
              >
                <span className="deck-pad-ch">B</span>
                <span className="deck-pad-icon">
                  <FaCompactDisc />
                </span>
                <span className="deck-pad-tag">DJING</span>
              </motion.button>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                className="crossfader-quip"
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.22 }}
              >
                {currentQuip}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Kinetic Screen Swap between Production (Cassettes) & DJing (Vinyl Decks) */}
        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={{ opacity: 0, x: mode === 'djing' ? 36 : -36, rotate: mode === 'djing' ? 0.6 : -0.6, filter: 'blur(6px)' }}
            animate={{ opacity: 1, x: 0, rotate: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: mode === 'djing' ? -36 : 36, rotate: mode === 'djing' ? -0.6 : 0.6, filter: 'blur(6px)' }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="music-grid"
          >
            {filteredTracks.map((track) =>
              mode === 'djing' ? (
                <VinylDeckItem key={track._id} track={track} animColor={animColor} />
              ) : (
                <CassetteItem key={track._id} track={track} animColor={animColor} />
              )
            )}

            {!isLoading && filteredTracks.length === 0 && (
              <div
                style={{
                  gridColumn: '1 / -1',
                  textAlign: 'center',
                  padding: '2.5rem 1.5rem',
                  fontFamily: 'monospace',
                  opacity: 0.72,
                  background: 'rgba(0,0,0,0.28)',
                  backdropFilter: 'blur(10px)',
                  borderRadius: '16px',
                  border: '1px dashed rgba(255,255,255,0.2)',
                  color: '#fff'
                }}
              >
                {mode === 'djing'
                  ? language === 'EN'
                    ? 'Deck B is empty... cueing up sets soon (⌐■_■)♪'
                    : 'Deck B vacío... preparando sets pronto (⌐■_■)♪'
                  : language === 'EN'
                    ? 'No production tracks found yet.'
                    : 'No se encontraron pistas de producción todavía.'}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </PageWrapper>
  );
}

export default React.memo(MusicView);
