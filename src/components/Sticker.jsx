import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import '../App.css';

const isHoverSupported = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;

const Sticker = React.memo(({ src, style }) => {
  const [isShiny, setIsShiny] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [entranceDelay] = useState(() => Math.random() * 0.5);
  const shineTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (shineTimerRef.current) clearTimeout(shineTimerRef.current);
    };
  }, []);

  const handleClick = () => {
    setIsShiny(false);
    if (shineTimerRef.current) clearTimeout(shineTimerRef.current);
    // trigger reflow to restart animation
    shineTimerRef.current = setTimeout(() => setIsShiny(true), 10);
  };

  return (
    <motion.div
      style={{
        position: 'absolute',
        display: 'inline-block',
        cursor: 'pointer',
        ...style
      }}
      onClick={handleClick}
      whileHover={isHoverSupported ? { scale: 1.05 } : undefined} whileTap={{ scale: 0.95 }}
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: imgLoaded ? 1 : 0, scale: imgLoaded ? 1 : 0 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20, delay: entranceDelay, opacity: { duration: 0.4 } }}
    >
      <img src={src} loading="lazy" decoding="async" onLoad={() => setImgLoaded(true)} style={{ width: '100%', height: '100%', display: 'block', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.4))' }} draggable={false} alt="sticker" />
      
      {/* Plastic Texture Overlay */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        pointerEvents: 'none',
        background: 'linear-gradient(135deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 40%, rgba(255,255,255,0) 60%, rgba(255,255,255,0.1) 100%)',
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
        maskSize: '100% 100%',
        WebkitMaskSize: '100% 100%',
      }} />

      {/* Shine Animation Layer */}
      {isShiny && (
        <div 
          className="sticker-shine-effect"
          style={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            pointerEvents: 'none',
            maskImage: `url(${src})`,
            WebkitMaskImage: `url(${src})`,
            maskSize: '100% 100%',
            WebkitMaskSize: '100% 100%',
          }}
        />
      )}
    </motion.div>
  );
});

export default Sticker;
