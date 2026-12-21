import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { FaPlay, FaPause, FaStepBackward, FaStepForward } from 'react-icons/fa';

const EXTRUSION_INDICES = [0, 1, 2, 3, 4, 5];

const CassetteModal = ({ layoutIdId, track, animColor, onClose }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rectRef = useRef(null);
  
  const rotateX = useTransform(y, [-100, 100], [15, -15]);
  const rotateY = useTransform(x, [-100, 100], [-15, 15]);

  const waveBars = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        key: `wave-${i}`,
        s1: ((10 + Math.random() * 10) / 20).toFixed(3),
        s2: ((12 + Math.random() * 8) / 20).toFixed(3),
        duration: `${(0.5 + (i % 3) * 0.1).toFixed(2)}s`
      })),
    []
  );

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

  const audioRef = useRef(null);
  const lastProgressRef = useRef(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    if (isPlaying) {
      audio.play().catch(e => console.log('Autoplay prevented:', e));
    } else {
      audio.pause();
    }
    return undefined;
  }, [isPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (audio) audio.pause();
    };
  }, []);

  const handleTimeUpdate = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const dur = audio.duration;
    if (!dur || !Number.isFinite(dur)) return;
    const next = (audio.currentTime / dur) * 100;
    if (Math.abs(next - lastProgressRef.current) >= 0.25 || next === 0 || next >= 99.8) {
      lastProgressRef.current = next;
      setProgress(next);
    }
  }, []);

  const handleSeek = useCallback((e) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration || !Number.isFinite(audio.duration)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audio.currentTime = percent * audio.duration;
    const next = percent * 100;
    lastProgressRef.current = next;
    setProgress(next);
  }, []);

  const handleModalClick = useCallback((e) => {
    e.stopPropagation();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      onClick={onClose}
      onMouseEnter={handleMouseEnter}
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
        onClick={handleModalClick}
        style={{
          position: 'relative',
          width: '500px',
          maxWidth: '90vw',
          pointerEvents: 'auto',
          zIndex: 100000,
          rotateX: rotateX,
          rotateY: rotateY,
          transformStyle: 'preserve-3d',
          filter: 'drop-shadow(0 25px 50px rgba(0,0,0,0.7))'
        }}
      >
        {/* 3D Extrusion Layers for depth */}
        {EXTRUSION_INDICES.map((i) => (
          <img 
            key={i}
            src="/media/cassette.webp" 
            alt="" 
            decoding="async"
            style={{ 
              position: 'absolute', 
              top: 0, 
              left: 0, 
              width: '100%', 
              transform: `translateZ(-${(i + 1) * 2}px)`, 
              filter: 'brightness(0.2) contrast(1.2)' 
            }} 
            draggable="false"
          />
        ))}
        
        <img 
          src="/media/cassette.webp" 
          alt="Cassette Tape" 
          decoding="async"
          style={{ width: '100%', display: 'block', position: 'relative', zIndex: 1, transform: 'translateZ(0px)' }} 
        />
        <div style={{
          position: 'absolute',
          top: '16.5%',
          left: '17%',
          width: '66%',
          height: '24%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          fontFamily: '"Permanent Marker", cursive',
          color: '#111',
          textAlign: 'center',
          padding: '0.5rem',
          boxSizing: 'border-box',
          transform: 'translateZ(15px)',
          zIndex: 2,
          whiteSpace: 'nowrap'
        }}>
          <span style={{ display: 'block', width: '100%', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '1.4rem' }}>{track.title} - {track.artist}</span>
        </div>
      </motion.div>
      
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        onClick={handleModalClick}
        style={{ 
          marginTop: '2rem',
          background: 'rgba(255, 255, 255, 0.12)',
          backdropFilter: 'blur(30px)',
          WebkitBackdropFilter: 'blur(30px)',
          border: '1px solid rgba(255, 255, 255, 0.25)',
          borderRadius: '24px',
          padding: '1.5rem 2rem',
          width: '90%',
          maxWidth: '420px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1rem',
          zIndex: 100000,
          color: '#fff',
          boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{track.title}</h3>
            <p style={{ margin: 0, fontSize: '0.9rem', opacity: 0.7 }}>{track.artist}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            <div style={{ display: 'flex', gap: '3px', height: '20px', alignItems: 'flex-end' }}>
              {waveBars.map((bar) => (
                <div
                  key={bar.key}
                  className={`music-accent-element cassette-wave-bar${isPlaying ? ' is-playing' : ''}`}
                  style={{
                    background: animColor || '#fff',
                    '--cw-s1': bar.s1,
                    '--cw-s2': bar.s2,
                    '--cw-dur': bar.duration
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div 
          onClick={handleSeek}
          style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.2)', borderRadius: '3px', cursor: 'pointer', position: 'relative', overflow: 'hidden', margin: '0.5rem 0' }}
        >
          <div className="music-accent-element" style={{ position: 'absolute', top: 0, left: 0, height: '100%', width: '100%', transformOrigin: 'left center', transform: `scaleX(${Math.max(0, Math.min(1, (progress || 0) / 100))})`, background: animColor || '#fff', borderRadius: '3px', transition: 'transform 0.1s linear' }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
          <button style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', opacity: 0.7, padding: '10px' }}><FaStepBackward size={20} /></button>
          
          <button 
            onClick={() => setIsPlaying(!isPlaying)}
            style={{ 
              background: animColor ? `${animColor}40` : 'rgba(255,255,255,0.2)', 
              border: `1px solid ${animColor || 'rgba(255,255,255,0.3)'}`, 
              color: '#fff', 
              width: '64px', 
              height: '64px', 
              borderRadius: '32px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s',
              boxShadow: `0 4px 15px ${animColor ? `${animColor}40` : 'rgba(0,0,0,0.2)'}`
            }}
          >
            {isPlaying ? <FaPause size={22} /> : <FaPlay size={22} style={{ marginLeft: '4px' }} />}
          </button>
          
          <button style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', opacity: 0.7, padding: '10px' }}><FaStepForward size={20} /></button>
        </div>

        {track.mixUrl && (
          <a
            href={track.mixUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              marginTop: '0.25rem',
              padding: '0.45rem 1rem',
              borderRadius: '999px',
              border: `1px solid ${animColor || 'rgba(255,255,255,0.35)'}`,
              color: '#fff',
              fontSize: '0.78rem',
              fontFamily: 'monospace',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              textDecoration: 'none'
            }}
          >
            Open Full Set ↗
          </a>
        )}
      </motion.div>
      
      {track.audioUrl && (
        <audio 
          ref={audioRef}
          src={track.audioUrl} 
          preload="metadata"
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => setIsPlaying(false)}
        />
      )}
    </motion.div>
  );
};

export default React.memo(CassetteModal);

