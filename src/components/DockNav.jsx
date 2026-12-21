import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaSun, FaMoon, FaHome, FaBookOpen, FaFilm, FaGamepad, FaPalette, FaMusic, FaImage, FaTerminal, FaUser } from 'react-icons/fa';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useViewTransitionActions } from '../contexts/ViewTransitionContext';

function DockNav() {
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || 
           (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });
  
  const { navigateWithTransition, prefetchRoute } = useViewTransitionActions();
  const location = useLocation();
  const { language, toggleLanguage } = useLanguage();
  
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = (e) => {
      setIsHidden(e.detail);
    };
    window.addEventListener('video-fullscreen-change', handleFullscreenChange);
    return () => window.removeEventListener('video-fullscreen-change', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const [isArtMenuOpen, setIsArtMenuOpen] = useState(false);
  const popupRef = useRef(null);

  // Close popup when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (e.target.closest('.palette-toggle-btn')) return;
      if (popupRef.current && !popupRef.current.contains(e.target)) {
        setIsArtMenuOpen(false);
      }
    };
    if (isArtMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isArtMenuOpen]);

  const activeColor = isDark ? '#121212' : '#fdfdf8';
  const inactiveColor = isDark ? '#fdfdf8' : '#121212';

  return (
    <motion.div 
      initial={{ y: 50, opacity: 0, x: '-50%' }}
      animate={{ y: isHidden ? 150 : 0, opacity: isHidden ? 0 : 1, x: '-50%' }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      style={{
        position: 'fixed',
        bottom: '2rem',
        left: '50%',
        zIndex: 5000,
        pointerEvents: isHidden ? 'none' : 'auto'
      }}
    >
      <div 
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.5rem',
          borderRadius: '35px',
          background: isDark ? 'rgba(30, 30, 30, 0.6)' : 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(15px)',
          WebkitBackdropFilter: 'blur(15px)',
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
          boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
        }}
      >
        <DockButton 
          icon={<FaHome size={20} color={location.pathname === '/' ? activeColor : inactiveColor} />} 
          label="Home"
          active={location.pathname === '/'} 
          onClick={() => { navigateWithTransition('/'); setIsArtMenuOpen(false); }} 
          isDark={isDark}
        />
        <div style={{ width: '1px', height: '24px', background: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)', flexShrink: 0 }} />
        <div className="palette-toggle-btn">
          <DockButton 
            icon={<FaPalette size={20} color={isArtMenuOpen ? activeColor : inactiveColor} />} 
            label="Art Collection"
            active={isArtMenuOpen} 
            onClick={() => setIsArtMenuOpen(!isArtMenuOpen)} 
            isDark={isDark}
          />
        </div>
        <DockButton 
          icon={<FaUser size={18} color={location.pathname === '/about' ? activeColor : inactiveColor} />} 
          label={language === 'EN' ? 'About' : 'Acerca'}
          active={location.pathname === '/about'} 
          onClick={() => { navigateWithTransition('/about'); setIsArtMenuOpen(false); }} 
          onPrefetch={() => prefetchRoute('/about')}
          isDark={isDark}
        />
        <div style={{ width: '1px', height: '24px', background: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)', flexShrink: 0 }} />
        <DockButton 
          icon={isDark ? <FaSun size={20} color={inactiveColor} /> : <FaMoon size={20} color={inactiveColor} />} 
          label={isDark ? 'Light Mode' : 'Dark Mode'}
          active={false} 
          onClick={() => { setIsDark(!isDark); setIsArtMenuOpen(false); }} 
          isDark={isDark}
        />
        
        <DockButton 
          icon={<div style={{ fontSize: '14px', fontWeight: 'bold', color: inactiveColor }}>{language}</div>} 
          label="Toggle Language"
          active={false} 
          onClick={() => { toggleLanguage(); setIsArtMenuOpen(false); }} 
          isDark={isDark}
        />
      </div>

      <AnimatePresence>
        {isArtMenuOpen && (
          <motion.div
            ref={popupRef}
            initial={{ opacity: 0, y: 20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 20, x: '-50%' }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            style={{
              position: 'absolute',
              bottom: 'calc(100% + 20px)',
              left: '50%',
              background: isDark ? 'rgba(30, 30, 30, 0.6)' : 'rgba(255, 255, 255, 0.7)',
              backdropFilter: 'blur(15px)',
              WebkitBackdropFilter: 'blur(15px)',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
              boxShadow: '0 15px 40px rgba(0,0,0,0.3)',
              borderRadius: '25px',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              minWidth: '200px',
              width: 'max-content',
              maxHeight: '72vh',
              overflowY: 'auto',
              zIndex: 5001
            }}
          >
            <div style={{ padding: '0 0.5rem 0.5rem', borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`, marginBottom: '0.5rem', fontSize: '0.8rem', letterSpacing: '2px', textTransform: 'uppercase', opacity: 0.6, fontWeight: 600, textAlign: 'center' }}>
              Paths
            </div>
            <MenuButton 
              icon={<FaBookOpen size={16} />} 
              label={language === 'EN' ? "Letters" : "Letras"}
              active={location.pathname === '/index'} 
              onClick={() => { navigateWithTransition('/index'); setIsArtMenuOpen(false); }} 
              onPrefetch={() => prefetchRoute('/index')}
              isDark={isDark}
              status="available"
              language={language}
            />
            <MenuButton 
              icon={<FaImage size={16} />} 
              label={language === 'EN' ? "Visuals" : "Visuales"}
              active={location.pathname === '/visuals'} 
              onClick={() => { navigateWithTransition('/visuals'); setIsArtMenuOpen(false); }} 
              onPrefetch={() => prefetchRoute('/visuals')}
              isDark={isDark}
              status="available"
              language={language}
            />
            <MenuButton 
              icon={<FaFilm size={16} />} 
              label={language === 'EN' ? "Videos" : "Videos"}
              active={location.pathname === '/video'} 
              onClick={() => { navigateWithTransition('/video'); setIsArtMenuOpen(false); }} 
              onPrefetch={() => prefetchRoute('/video')}
              isDark={isDark}
              status="available"
              language={language}
            />
            <MenuButton 
              icon={<FaGamepad size={16} />} 
              label={language === 'EN' ? "Games" : "Juegos"}
              active={location.pathname === '/gamedev'} 
              onClick={() => { navigateWithTransition('/gamedev'); setIsArtMenuOpen(false); }} 
              onPrefetch={() => prefetchRoute('/gamedev')}
              isDark={isDark}
              status="available"
              language={language}
            />
            <MenuButton 
              icon={<FaTerminal size={16} />} 
              label="Dev"
              active={location.pathname === '/dev'} 
              onClick={() => { navigateWithTransition('/dev'); setIsArtMenuOpen(false); }} 
              onPrefetch={() => prefetchRoute('/dev')}
              isDark={isDark}
              status="available"
              language={language}
            />
            <MenuButton 
              icon={<FaMusic size={16} />} 
              label={language === 'EN' ? "Music" : "Música"}
              active={location.pathname === '/music'} 
              onClick={() => { navigateWithTransition('/music'); setIsArtMenuOpen(false); }} 
              onPrefetch={() => prefetchRoute('/music')}
              isDark={isDark}
              status="available"
              language={language}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

const DockButton = React.memo(function DockButton({ icon, active, onClick, onPrefetch, label, isDark }) {
  const activeBg = isDark ? '#fdfdf8' : '#121212';
  const inactiveBg = 'transparent';

  return (
    <motion.button
      onClick={onClick}
      onMouseEnter={onPrefetch}
      onFocus={onPrefetch}
      whileHover={{ scale: 1.15 }}
      whileTap={{ scale: 0.9 }}
      title={label}
      style={{
        width: '45px',
        height: '45px',
        borderRadius: '50%',
        border: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        background: active ? activeBg : inactiveBg,
        color: active ? (isDark ? '#121212' : '#fdfdf8') : (isDark ? '#fdfdf8' : '#121212'),
        transition: 'background 0.2s ease-in-out, color 0.2s ease-in-out',
        padding: 0,
        fontSize: '20px',
        flexShrink: 0
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>
        {icon}
      </div>
    </motion.button>
  );
});
const MenuButton = React.memo(function MenuButton({ icon, label, active, onClick, onPrefetch, isDark, status, language }) {
  const activeBg = isDark ? '#fdfdf8' : '#121212';
  const inactiveBg = 'transparent';
  
  const renderStatusBadge = () => {
    if (!status) return null;
    if (status === 'available') {
      return (
        <span style={{ fontSize: '0.6rem', letterSpacing: '1px', padding: '0.2rem 0.4rem', border: '1px solid currentColor', borderRadius: '8px', opacity: 0.8, marginLeft: 'auto' }}>
          {language === 'EN' ? 'EXPLORE' : 'EXPLORAR'}
        </span>
      );
    } else {
      return (
        <span style={{ fontSize: '0.6rem', letterSpacing: '1px', padding: '0.2rem 0.4rem', border: '1px dashed currentColor', borderRadius: '8px', opacity: 0.5, marginLeft: 'auto' }}>
          {language === 'EN' ? 'IN THE MAKING' : 'EN PROCESO'}
        </span>
      );
    }
  };

  return (
    <motion.button
      onClick={onClick}
      onMouseEnter={onPrefetch}
      onFocus={onPrefetch}
      whileHover={{ scale: 1.02, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }}
      whileTap={{ scale: 0.98 }}
      style={{
        width: '100%',
        padding: '0.8rem 1rem',
        borderRadius: '15px',
        border: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        textAlign: 'left',
        gap: '0.8rem',
        cursor: 'pointer',
        background: active ? activeBg : inactiveBg,
        color: active ? (isDark ? '#121212' : '#fdfdf8') : (isDark ? '#fdfdf8' : '#121212'),
        transition: 'all 0.2s ease-in-out',
        fontSize: '0.9rem',
        fontFamily: 'inherit',
        fontWeight: active ? 600 : 400
      }}
    >
      <div style={{ opacity: active ? 1 : 0.7 }}>{icon}</div>
      <span style={{ flexShrink: 0 }}>{label}</span>
      {renderStatusBadge()}
    </motion.button>
  );
});

export default React.memo(DockNav);

