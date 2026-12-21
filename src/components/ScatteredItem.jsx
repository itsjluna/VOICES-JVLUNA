import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';

const isHoverSupported = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;
const SCATTER_DRAG_CONSTRAINTS = { left: -100, right: 100, top: -100, bottom: 100 };

const ScatteredItem = React.memo(({ src, alt, title, description, initialAnimation, style, className, draggable = true }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const hasOpened = React.useRef(false);
  const layoutId = `scattered-${src}-${title}`.replace(/[^a-zA-Z0-9]/g, '-');
  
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

  // Enhance the initial opacity animation to wait for image load
  const animatedOpacity = initialAnimation.animate?.opacity;
  const combinedAnimate = { 
    ...initialAnimation.animate, 
    opacity: imgLoaded ? (animatedOpacity !== undefined ? animatedOpacity : 1) : 0 
  };
  const combinedInitial = {
    ...initialAnimation.initial,
    opacity: 0
  };

  return (
    <>
      <motion.div
        initial={hasOpened.current ? false : combinedInitial}
        animate={combinedAnimate}
        transition={{ 
          ...initialAnimation.transition, 
          delay: hasOpened.current ? 0 : (initialAnimation.transition?.delay || 0),
          opacity: { duration: 0.6 } // Add a smooth fade specifically for opacity
        }}
        style={{ ...style, cursor: draggable ? 'grab' : 'pointer', x: dragX, y: dragY }}
        drag={draggable}
        dragConstraints={draggable ? SCATTER_DRAG_CONSTRAINTS : undefined}
        dragElastic={draggable ? 0.2 : undefined}
        whileDrag={draggable ? { scale: 1.1, cursor: 'grabbing', filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.5))' } : undefined}
        onClick={handleOpen}
        whileHover={isHoverSupported ? { scale: 1.05, filter: 'brightness(1.1)' } : undefined} whileTap={{ scale: 0.95 }}
        className={className}
      >
        <motion.img 
          layoutId={layoutId}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setImgLoaded(true)}
          transition={{ layout: { type: "spring", stiffness: 1200, damping: 30 } }}
          style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }}
        />
      </motion.div>

      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {isOpen && (
            <ScatteredModal 
              src={src} 
              alt={alt} 
              title={title}
              description={description}
              className={className} 
              onClose={() => setIsOpen(false)} 
              layoutId={layoutId}
            />
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
});

const ScatteredModal = ({ src, alt, title, description, className, onClose, layoutId }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const vpRef = useRef({
    hw: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 1,
    hh: typeof window !== 'undefined' ? window.innerHeight * 0.5 : 1
  });

  useEffect(() => {
    const onResize = () => {
      vpRef.current = { hw: window.innerWidth * 0.5 || 1, hh: window.innerHeight * 0.5 || 1 };
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);
  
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
        background: 'rgba(0,0,0,0.6)',
        backdropFilter: 'blur(15px)',
        WebkitBackdropFilter: 'blur(15px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        cursor: 'pointer',
        perspective: '1200px'
      }}
    >
      <motion.div
        style={{
          rotateX: rotateX,
          rotateY: rotateY,
          transformStyle: 'preserve-3d',
          pointerEvents: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}
      >
        <motion.div
          layoutId={layoutId}
          transition={{ type: "spring", stiffness: 1500, damping: 25 }}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
          <img 
            src={src}
            alt={alt}
            className={className}
            decoding="async"
            style={{
              maxWidth: '90vw',
              maxHeight: '75vh',
              objectFit: 'contain',
              filter: 'drop-shadow(0 30px 60px rgba(0,0,0,0.6))',
              transform: 'translateZ(20px)'
            }}
          />
          
          {(title || description) && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              style={{
                marginTop: '2rem',
                color: '#fff',
                textAlign: 'center',
                maxWidth: '400px',
                fontFamily: 'var(--font-serif)',
                transform: 'translateZ(30px)',
                textShadow: '0 2px 10px rgba(0,0,0,0.5)'
              }}
            >
              {title && <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.5rem', fontWeight: 'normal', letterSpacing: '2px', textTransform: 'uppercase' }}>{title}</h3>}
              {description && <p style={{ margin: 0, fontSize: '0.9rem', opacity: 0.8, fontStyle: 'italic', fontFamily: 'var(--font-sans)', lineHeight: '1.5' }}>{description}</p>}
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default ScatteredItem;
