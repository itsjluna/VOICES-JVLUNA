import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { IndexScatter } from './IndexScatter';
import { useLanguage } from '../contexts/LanguageContext';
import { useViewTransitionActions } from '../contexts/ViewTransitionContext';
import PageWrapper from './PageWrapper';

const WELCOME_SECTIONS = [
  { id: 'index', path: '/index', labelEN: 'Letters', labelES: 'Letras', status: 'available' },
  { id: 'visuals', path: '/visuals', labelEN: 'Visuals', labelES: 'Visuales', status: 'available' },
  { id: 'video', path: '/video', labelEN: 'Videos', labelES: 'Videos', status: 'available' },
  { id: 'gamedev', path: '/gamedev', labelEN: 'Games', labelES: 'Juegos', status: 'available' },
  { id: 'dev', path: '/dev', labelEN: 'Dev', labelES: 'Dev', status: 'available' },
  { id: 'music', path: '/music', labelEN: 'Music', labelES: 'Música', status: 'available' }
];

function WelcomeScreen() {
  const { navigateWithTransition, prefetchRoute } = useViewTransitionActions();
  const { language } = useLanguage();
  const [showSections, setShowSections] = useState(false);

  const sections = WELCOME_SECTIONS;

  const renderStatusBadge = (status) => {
    if (status === 'available') {
      return (
        <span style={{ fontSize: '0.6rem', letterSpacing: '2px', padding: '0.2rem 0.5rem', border: '1px solid currentColor', borderRadius: '12px', opacity: 0.8 }}>
          {language === 'EN' ? 'EXPLORE' : 'EXPLORAR'}
        </span>
      );
    } else {
      return (
        <span style={{ fontSize: '0.6rem', letterSpacing: '2px', padding: '0.2rem 0.5rem', border: '1px dashed currentColor', borderRadius: '12px', opacity: 0.5 }}>
          {language === 'EN' ? 'IN THE MAKING' : 'EN PROCESO'}
        </span>
      );
    }
  };

  return (
    <PageWrapper 
      style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', position: 'relative' }}
    >
      {/* Background Scatter */}
      <IndexScatter />

      <motion.div 
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0, duration: 1.5, ease: "easeInOut" }}
        className="glass-panel"
        style={{
          padding: 'clamp(2rem, 5vw, 4rem) clamp(2rem, 8vw, 5rem)',
          textAlign: 'center',
          maxWidth: '90%',
          width: '600px',
          position: 'relative',
          zIndex: 10
        }}
      >
        <div style={{ fontSize: '0.8rem', letterSpacing: '4px', opacity: 0.5, marginBottom: '2rem', fontFamily: 'monospace' }}>PATHS BY J VIOLET LUNA - FIRST EDITION VER1.0.0</div>
        
        <h1 style={{ fontSize: 'clamp(2rem, 6vw, 3.5rem)', letterSpacing: '0.15em', marginBottom: '2rem', textTransform: 'uppercase', lineHeight: '1.2' }}>PATHS</h1>
        
        <p style={{ fontStyle: 'italic', marginBottom: '3rem', fontSize: 'clamp(0.9rem, 2vw, 1.1rem)', opacity: 0.8, lineHeight: '1.8' }}>
          {language === 'EN' 
            ? 'The only way out is art.'
            : 'La única salida es el arte.'
          }
        </p>

        <AnimatePresence mode="wait">
          {!showSections ? (
            <motion.button 
              key="enter-btn"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              whileHover={{ scale: 1.05, backgroundColor: 'var(--text-color)', color: 'var(--bg-color)' }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowSections(true)}
              style={{
                background: 'transparent',
                color: 'var(--text-color)',
                border: '1px solid var(--text-color)',
                padding: '1rem clamp(1.5rem, 4vw, 3rem)',
                fontSize: '0.9rem',
                letterSpacing: '3px',
                textTransform: 'uppercase',
                cursor: 'pointer',
                transition: 'background 0.3s ease, color 0.3s ease'
              }}
            >
              {language === 'EN' ? 'Enter' : 'Entrar'}
            </motion.button>
          ) : (
            <motion.div
              key="sections-list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', width: '100%', maxWidth: '400px', margin: '0 auto' }}
            >
              {sections.map((sec, i) => (
                <motion.button
                  key={sec.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.1, duration: 0.3 }}
                  whileHover={{ backgroundColor: 'rgba(128,128,128,0.1)' }}
                  onClick={() => navigateWithTransition(sec.path)}
                  onMouseEnter={() => prefetchRoute(sec.path)}
                  onFocus={() => prefetchRoute(sec.path)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'transparent',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-color)',
                    padding: '1rem',
                    fontSize: '0.85rem',
                    letterSpacing: '2px',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    transition: 'background-color 0.2s ease',
                    textAlign: 'left',
                    borderRadius: '8px'
                  }}
                >
                  <span>{language === 'EN' ? sec.labelEN : sec.labelES}</span>
                  {renderStatusBadge(sec.status)}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <div style={{
          marginTop: '2.25rem',
          paddingTop: '1.25rem',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '1.5rem',
          flexWrap: 'wrap',
          fontSize: '0.78rem',
          letterSpacing: '2px',
          textTransform: 'uppercase',
          fontFamily: 'var(--font-sans)'
        }}>
          <Link
            to="/about"
            onMouseEnter={() => prefetchRoute('/about')}
            onFocus={() => prefetchRoute('/about')}
            style={{
              fontSize: 'inherit',
              letterSpacing: 'inherit',
              opacity: 0.8
            }}
          >
            {language === 'EN' ? 'Who is J Violet Luna?' : '¿Quién es J Violet Luna?'}
          </Link>
        </div>
      </motion.div>
      
      {/* Decorative Marginalia */}
      <div className="editorial-margin left" style={{ opacity: 0.5 }}>{language === 'EN' ? 'ARCHIVE ENTRY — SEASONS' : 'ENTRADA DE ARCHIVO — TEMPORADAS'}</div>
      <div className="editorial-margin right" style={{ opacity: 0.5 }}>{language === 'EN' ? 'EDITION ONE' : 'EDICIÓN UNO'}</div>
    </PageWrapper>
  );
}

export default React.memo(WelcomeScreen);

