import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';

const isHoverSupported = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;
const EMPTY_STYLE = {};

const Polaroid = React.memo(({ src, alt, credit, containerStyle = EMPTY_STYLE, wrapperClass = "", polaroidClass = "", children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [rotation] = useState(() => (Math.random() * 8) - 4); // Random between -4 and 4 degrees
  const rectRef = useRef(null);
  
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  
  const rotateX = useTransform(y, [-100, 100], [15, -15]);
  const rotateY = useTransform(x, [-100, 100], [-15, 15]);
  
  const layoutIdId = `polaroid-${src}`;

  const handleMouseEnter = (event) => {
    rectRef.current = event.currentTarget.getBoundingClientRect();
  };
  
  const handleMouseMove = (event) => {
    const rect = rectRef.current || event.currentTarget.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    x.set((mouseX - centerX) / centerX * 100);
    y.set((mouseY - centerY) / centerY * 100);
  };

  const handleMouseLeave = () => {
    rectRef.current = null;
    x.set(0);
    y.set(0);
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  return (
    <>
      <div 
        className={wrapperClass}
        onClick={() => setIsOpen(true)}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ cursor: 'pointer', perspective: '1000px', ...containerStyle }}
      >
        <motion.div 
          layoutId={layoutIdId}
          className={`polaroid-container ${polaroidClass}`}
          style={{ 
            rotate: rotation,
            rotateX: rotateX,
            rotateY: rotateY,
            transformStyle: 'preserve-3d',
            transition: 'transform 0.1s ease-out',
            opacity: imgLoaded ? 1 : 0
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: imgLoaded ? 1 : 0 }}
          transition={{ duration: 0.6 }}
          whileHover={isHoverSupported ? { scale: 1.05, zIndex: 50 } : undefined} whileTap={{ scale: 0.95 }}
        >
          <img 
            src={src} 
            alt={alt} 
            className="polaroid-img" 
            style={{ transform: 'translateZ(10px)' }} 
            fetchPriority="high"
            decoding="async" 
            onLoad={() => setImgLoaded(true)}
          />
          {credit && (
            <div style={{
              position: 'absolute',
              bottom: '5%',
              right: '5%',
              fontFamily: '"Permanent Marker", cursive',
              fontSize: '1rem',
              color: '#ff1493',
              transform: 'rotate(-3deg) translateZ(15px)',
              opacity: 0.9,
              zIndex: 10
            }}>
              {credit}
            </div>
          )}
          {children}
          <div className="staple" style={{ transform: 'translateZ(15px)' }}></div>
        </motion.div>
      </div>

      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {isOpen && (
            <PolaroidModal src={src} alt={alt} credit={credit} layoutIdId={layoutIdId} onClose={() => setIsOpen(false)} />
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
});

const PolaroidModal = ({ src, alt, credit, layoutIdId, onClose }) => {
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
        className="polaroid-container"
        style={{
          rotateX: rotateX,
          rotateY: rotateY,
          transformStyle: 'preserve-3d',
          pointerEvents: 'auto',
          background: '#fff',
          padding: '10px',
          display: 'inline-block',
          width: 'auto',
          boxShadow: '0 30px 60px rgba(0,0,0,0.5)',
          maxWidth: '90vw',
          maxHeight: '90vh'
        }}
      >
        <motion.div 
          layoutId={layoutIdId}
          transition={{ type: "spring", stiffness: 500, damping: 25, mass: 0.8 }}
          style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
          <img 
            src={src}
            alt={alt}
            decoding="async"
            style={{
              width: 'auto',
              height: 'auto',
              maxWidth: '100%',
              maxHeight: 'calc(90vh - 4rem)',
              display: 'block'
            }}
          />
          {credit && (
            <div style={{
              position: 'absolute',
              bottom: '1rem',
              left: 0,
              right: 0,
              textAlign: 'center',
              fontFamily: '"Permanent Marker", cursive',
              fontSize: '1.2rem',
              color: '#ff1493',
              transform: 'translateZ(10px)'
            }}>
              {credit}
            </div>
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default Polaroid;
