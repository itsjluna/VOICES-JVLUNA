import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';

const CD_DRAG_CONSTRAINTS = { left: -100, right: 100, top: -100, bottom: 100 };

const CDJewelCase = React.memo(({ coverUrl, artist, albumName, previewUrl, initialAnimation, style }) => {
  const [isOpen, setIsOpen] = useState(false);
  const hasOpened = React.useRef(false);
  const layoutIdId = `cd-${albumName}-${artist}`.replace(/\s+/g, '-'); 
  
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  
  if (isOpen) hasOpened.current = true;

  useEffect(() => {
    if (!isOpen) return undefined;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  const handleOpen = () => {
    setIsOpen(true);
  };

  return (
    <>
      <motion.div
        initial={hasOpened.current ? false : initialAnimation.initial}
        animate={initialAnimation.animate}
        transition={{ 
          ...initialAnimation.transition, 
          delay: hasOpened.current ? 0 : (initialAnimation.transition?.delay || 0)
        }}
        style={{ 
          cursor: 'grab',
          width: '120px',
          height: '120px',
          position: 'absolute',
          ...style,
          x: dragX,
          y: dragY
        }}
        drag
        dragConstraints={CD_DRAG_CONSTRAINTS}
        dragElastic={0.2}
        whileDrag={{ scale: 1.1, cursor: 'grabbing', filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.5))' }}
        onClick={handleOpen}
      >
        <motion.div 
          layoutId={layoutIdId}
          transition={{ layout: { type: "spring", stiffness: 1000, damping: 35 } }}
          className="cd-jewel-case"
          style={{ 
            width: '100%',
            height: '100%',
            boxShadow: '2px 5px 15px rgba(0,0,0,0.3)',
            borderRadius: '2px',
            backgroundColor: '#111',
            pointerEvents: 'none'
          }}
        >
          <img 
            src={coverUrl ? coverUrl.replace('100x100bb', '300x300bb') : ''} 
            alt={`${albumName} by ${artist}`} 
            loading="lazy"
            decoding="async"
            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '2px' }} 
            draggable="false"
          />
          <JewelCaseOverlay />
        </motion.div>
      </motion.div>

      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {isOpen && (
            <CDModal 
              layoutIdId={layoutIdId} 
              coverUrl={coverUrl} 
              artist={artist} 
              albumName={albumName} 
              previewUrl={previewUrl}
              onClose={() => setIsOpen(false)} 
            />
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
});

// Extracted Modal component to manage 3D mouse state cleanly
const CDModal = ({ layoutIdId, coverUrl, artist, albumName, previewUrl, onClose }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const audioRef = useRef(null);
  const vpRef = useRef({
    hw: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 1,
    hh: typeof window !== 'undefined' ? window.innerHeight * 0.5 : 1
  });

  useEffect(() => {
    const audio = audioRef.current;
    const onResize = () => {
      vpRef.current = { hw: window.innerWidth * 0.5 || 1, hh: window.innerHeight * 0.5 || 1 };
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      if (audio) audio.pause();
    };
  }, []);
  
  // Perspective transforms based on mouse position
  const rotateX = useTransform(y, [-100, 100], [15, -15]);
  const rotateY = useTransform(x, [-100, 100], [-15, 15]);
  


  const handleMouseMove = (event) => {
    const { hw, hh } = vpRef.current;
    x.set(((event.clientX - hw) / hw) * 100);
    y.set(((event.clientY - hh) / hh) * 100);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      onClick={onClose}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.85)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        cursor: 'pointer',
        perspective: '1000px'
      }}
    >
      <motion.div 
        layoutId={layoutIdId}
        transition={{ type: "spring", stiffness: 1000, damping: 35 }}
        className="cd-jewel-case"
        style={{
          position: 'relative',
          width: '400px',
          height: '400px',
          maxWidth: '90vw',
          maxHeight: '90vw',
          pointerEvents: 'auto',
          boxShadow: '0 25px 50px rgba(0,0,0,0.7)',
          zIndex: 100000,
          borderRadius: '4px',
          backgroundColor: '#111',
          rotateX: rotateX,
          rotateY: rotateY,
          transformStyle: 'preserve-3d'
        }}
      >
        <img 
          src={coverUrl ? coverUrl.replace('100x100bb', '600x600bb') : ''} // Request high res from iTunes API
          alt={`${albumName} by ${artist}`} 
          decoding="async"
          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px', transform: 'translateZ(10px)' }} 
        />
        <JewelCaseOverlay translateZ="20px" />
      </motion.div>
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        style={{ textAlign: 'center', color: '#fff', marginTop: '2rem', fontFamily: 'var(--font-sans)', letterSpacing: '1px', zIndex: 100000 }}
      >
        <strong style={{ fontSize: '1.2rem' }}>{albumName}</strong><br/>
        <span style={{ opacity: 0.7 }}>{artist}</span>
        {previewUrl && <div style={{ fontSize: '0.8rem', marginTop: '0.5rem', opacity: 0.8 }}>Now Playing Preview... 🎵</div>}
      </motion.div>
      
      {previewUrl && <audio ref={audioRef} src={previewUrl} autoPlay />}
    </motion.div>
  );
};

const JewelCaseOverlay = ({ translateZ = '0px' }) => (
  <img 
    src="/jewelcase.png"
    alt=""
    loading="lazy"
    decoding="async"
    style={{
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      objectFit: 'fill',
      transform: translateZ !== '0px' ? `translateZ(${translateZ})` : 'none'
    }}
  />
);

export default CDJewelCase;

