import React, { useEffect, useRef } from 'react';
import { IS_TOUCH } from '../perf';

const FlashlightOverlay = () => {
  const overlayRef = useRef(null);

  useEffect(() => {
    if (IS_TOUCH) return;

    let animationFrameId = 0;
    let listening = false;
    let lastX = 0;
    let lastY = 0;

    const handleMouseMove = (e) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (animationFrameId) return;
      animationFrameId = requestAnimationFrame(() => {
        animationFrameId = 0;
        if (overlayRef.current) {
          overlayRef.current.style.setProperty('--x', `${lastX}px`);
          overlayRef.current.style.setProperty('--y', `${lastY}px`);
        }
      });
    };

    const syncListener = () => {
      const isDark = document.documentElement.classList.contains('dark');
      if (isDark && !listening) {
        window.addEventListener('mousemove', handleMouseMove, { passive: true });
        listening = true;
      } else if (!isDark && listening) {
        window.removeEventListener('mousemove', handleMouseMove);
        listening = false;
        if (animationFrameId) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = 0;
        }
      }
    };

    syncListener();
    const observer = new MutationObserver(syncListener);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      observer.disconnect();
      if (listening) window.removeEventListener('mousemove', handleMouseMove);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      className="flashlight-overlay"
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        pointerEvents: 'none',
        zIndex: 50, // Above desk content, below modals (which are 99999)
        background: 'radial-gradient(circle 600px at var(--x, 50%) var(--y, 50%), transparent 0%, rgba(0,0,0,0.9) 100%)',
        opacity: 0,
        transition: 'opacity 1s ease',
      }}
    />
  );
};

export default React.memo(FlashlightOverlay);

