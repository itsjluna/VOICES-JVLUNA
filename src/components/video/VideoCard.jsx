import React, { useRef, useState, useEffect, useMemo } from 'react';
import { motion, useAnimation, useMotionValue, useTransform, AnimatePresence } from 'framer-motion';
import { FiHeart, FiMessageCircle, FiPlay, FiShare2, FiMaximize, FiMinimize, FiVolume2, FiVolumeX } from 'react-icons/fi';
import GestureTutorial from '../GestureTutorial';
import { useLanguage } from '../../contexts/LanguageContext';

const GEN_Z_SLANG = ["oe yara", "perú es clave", "qliao x dios", "bruh", "it's so peak", "bart summer", "barf simmons", "gyatt", "whimsymaxxing with this one", "we thundering our bolts", "we edgin to this in the big 2026", "vamos cerrando el papoi", "mega 🫦", "clock it", "es trans 👏", "vetealv", "top 10 videos", "vdd", "so true", "very demure very mindful", "sybau 😭", "NMMS SI", "Soy", "cigarros de papoi", "i'm from tucuman and this is my fav video"];
const USERNAMES = ["user204", "alex_199", "sadgirl", "jvluna_fan", "the_real_one", "anon992", "vibes_only"];

function parseVideoUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return { isYoutube: false, src: '' };
  const trimmed = rawUrl.trim();
  if (!trimmed) return { isYoutube: false, src: '' };

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return {
      isYoutube: true,
      embedUrl: `https://www.youtube.com/embed/${trimmed}?autoplay=1&mute=1&loop=1&controls=0&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&playlist=${trimmed}`
    };
  }

  const ytMatch = trimmed.match(
    /(?:(?:www\.|m\.)?(?:youtube\.com|youtube-nocookie\.com)\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    const id = ytMatch[1];
    return {
      isYoutube: true,
      embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&controls=0&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&playlist=${id}`
    };
  }

  return { isYoutube: false, src: trimmed };
}

function VideoCard({ video, isTop, onSwipe, index }) {
  const { language } = useLanguage();
  const videoRef = useRef(null);
  const iframeRef = useRef(null);
  const containerRef = useRef(null);
  const media = useMemo(() => parseVideoUrl(video.url), [video.url]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const controls = useAnimation();

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-10, 10]);

  const [isMuted, setIsMuted] = useState(true);
  
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(video.likes);
  const [likeParticles, setLikeParticles] = useState([]);
  
  const [commentsCount, setCommentsCount] = useState(video.comments);
  const [isCommenting, setIsCommenting] = useState(false);
  const [liveComments, setLiveComments] = useState([]);

  const timersRef = useRef([]);
  const isFullscreenRef = useRef(false);
  isFullscreenRef.current = isFullscreen;

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current = [];
      if (isFullscreenRef.current) {
        window.dispatchEvent(new CustomEvent('video-fullscreen-change', { detail: false }));
      }
    };
  }, []);

  const handleLike = (e) => {
    e.stopPropagation();
    if (isLiked) {
      setIsLiked(false);
      setLikesCount(prev => prev - 1);
    } else {
      setIsLiked(true);
      setLikesCount(prev => prev + 1);
      const newParticles = Array.from({ length: 6 }).map((_, i) => ({
        id: Date.now() + i,
        emoji: Math.random() > 0.5 ? '🥀' : '❤️',
        x: (Math.random() - 0.5) * 60,
        y: -(Math.random() * 60 + 40),
        rotation: (Math.random() - 0.5) * 60
      }));
      setLikeParticles(prev => [...prev, ...newParticles]);
      const tid = setTimeout(() => {
        setLikeParticles(prev => prev.filter(p => !newParticles.find(np => np.id === p.id)));
      }, 1000);
      timersRef.current.push(tid);
    }
  };

  const handleComment = (e) => {
    e.stopPropagation();
    setCommentsCount(prev => prev + 1);
    setIsCommenting(true);
    const tid = setTimeout(() => setIsCommenting(false), 300);
    timersRef.current.push(tid);
    
    const newComment = {
      id: Date.now() + Math.random(),
      user: 'you',
      text: GEN_Z_SLANG[Math.floor(Math.random() * GEN_Z_SLANG.length)]
    };
    setLiveComments(prev => [...prev.slice(-2), newComment]);
  };

  useEffect(() => {
    if (!isTop || !isPlaying) return;
    const interval = setInterval(() => {
      if (document.hidden) return;
      if (Math.random() > 0.5) {
        const newComment = {
          id: Date.now(),
          user: USERNAMES[Math.floor(Math.random() * USERNAMES.length)],
          text: GEN_Z_SLANG[Math.floor(Math.random() * GEN_Z_SLANG.length)]
        };
        setLiveComments(prev => [...prev.slice(-2), newComment]);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [isTop, isPlaying]);

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num;
  };

  const [showToast, setShowToast] = useState(false);

  const handleShare = (e) => {
    e.stopPropagation();
    const url = `${window.location.origin}/video`;
    navigator.clipboard.writeText(url).then(() => {
      setShowToast(true);
      const tid = setTimeout(() => setShowToast(false), 2000);
      timersRef.current.push(tid);
    });
  };

  const sendYoutubeCommand = (func) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func, args: [] }),
        '*'
      );
    } catch {}
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    if (media.isYoutube) {
      const nextMuted = !isMuted;
      sendYoutubeCommand(nextMuted ? 'mute' : 'unMute');
      setIsMuted(nextMuted);
    } else if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
      setIsMuted(videoRef.current.muted);
    }
  };

  useEffect(() => {
    if (media.isYoutube) {
      setIsPlaying(isTop);
      setIsMuted(true);
      return;
    }
    if (isTop && videoRef.current) {
      videoRef.current.play().catch(e => console.log('Autoplay blocked', e));
      setIsPlaying(true);
    } else if (!isTop && videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }, [isTop, media.isYoutube]);

  useEffect(() => {
    if (!isTop && isFullscreen) {
      setIsFullscreen(false);
      window.dispatchEvent(new CustomEvent('video-fullscreen-change', { detail: false }));
    }
  }, [isTop, isFullscreen]);

  const toggleFullscreen = (e) => {
    e.stopPropagation();
    // Use purely CSS-based fullscreen to bypass strict mobile browser policies!
    const nextState = !isFullscreen;
    setIsFullscreen(nextState);
    window.dispatchEvent(new CustomEvent('video-fullscreen-change', { detail: nextState }));
  };

  const handleDragEnd = (event, info) => {
    const swipeThreshold = 50;
    const velocityThreshold = 400;
    
    const isRightSwipe = info.offset.x > swipeThreshold || info.velocity.x > velocityThreshold;
    const isLeftSwipe = info.offset.x < -swipeThreshold || info.velocity.x < -velocityThreshold;

    if (isRightSwipe) {
      controls.start({ x: 500, opacity: 0, transition: { duration: 0.3 } }).then(() => onSwipe(video._id, 'right'));
    } else if (isLeftSwipe) {
      controls.start({ x: -500, opacity: 0, transition: { duration: 0.3 } }).then(() => onSwipe(video._id, 'left'));
    } else {
      controls.start({ x: 0, y: 0, transition: { type: 'spring', stiffness: 300, damping: 20 } });
    }
  };

  const togglePlay = () => {
    if (media.isYoutube) {
      const nextPlaying = !isPlaying;
      sendYoutubeCommand(nextPlaying ? 'playVideo' : 'pauseVideo');
      setIsPlaying(nextPlaying);
      return;
    }
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  useEffect(() => {
    const springTransition = { type: 'spring', stiffness: 300, damping: 25 };
    controls.start(isTop 
      ? { scale: 1, y: 0, opacity: 1, x: 0, transition: springTransition } 
      : { scale: 1 - index * 0.05, y: index * 20, opacity: 1 - index * 0.2, x: 0, transition: springTransition }
    );
  }, [isTop, index, controls]);

  return (
    <motion.div
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragDirectionLock={true}
      onDragEnd={handleDragEnd}
      animate={controls}
      initial={{ scale: 0.95, y: 20, opacity: 0 }}
      exit={{ x: -500, opacity: 0 }}
      style={{
        position: isFullscreen ? 'fixed' : 'absolute',
        top: isFullscreen ? 0 : undefined,
        left: isFullscreen ? 0 : undefined,
        width: isFullscreen ? '100vw' : '100%',
        height: isFullscreen ? '100dvh' : '100%',
        backgroundColor: 'var(--bg-color)',
        border: isFullscreen ? 'none' : '1px solid var(--text-color)',
        borderRadius: isFullscreen ? '0px' : '20px',
        overflow: 'hidden',
        boxShadow: isFullscreen ? 'none' : '0 4px 15px rgba(0,0,0,0.2)',
        display: 'flex',
        flexDirection: 'column',
        cursor: isTop ? 'grab' : 'default',
        zIndex: isFullscreen ? 99999 : 100 - index,
        x,
        rotate
      }}
      whileDrag={{ cursor: 'grabbing' }}
    >
      <div 
        ref={containerRef}
        style={{ flex: 1, position: 'relative', backgroundColor: '#000', width: '100%', height: '100%' }}
        onClick={togglePlay}
      >
        {media.isYoutube ? (
          isTop ? (
            <iframe
              ref={iframeRef}
              src={media.embedUrl}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              style={{ width: '100%', height: '100%', objectFit: isFullscreen ? 'contain' : 'cover', pointerEvents: 'none', border: 'none' }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              title={video.description || video.author || 'Video'}
            />
          ) : (
            <div style={{ width: '100%', height: '100%', backgroundColor: '#000' }} />
          )
        ) : (
          index <= 1 ? (
            <video
              ref={videoRef}
              src={media.src}
              preload={isTop ? 'auto' : 'metadata'}
              style={{ width: '100%', height: '100%', objectFit: isFullscreen ? 'contain' : 'cover' }}
              loop
              playsInline
              muted={isMuted} // Muted to allow autoplay policies, toggleable
            />
          ) : (
            <div style={{ width: '100%', height: '100%', backgroundColor: '#000' }} />
          )
        )}
        
        {/* Top Right Controls */}
        <div style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          zIndex: 10
        }}>
          <div 
            onClick={toggleMute}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              color: '#fff',
              cursor: 'pointer',
              width: '44px',
              height: '44px',
              backgroundColor: 'rgba(0,0,0,0.3)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isMuted ? <FiVolumeX size={24} /> : <FiVolume2 size={24} />}
          </div>
          <div 
            onClick={toggleFullscreen}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              color: '#fff',
              cursor: 'pointer',
              width: '44px',
              height: '44px',
              backgroundColor: 'rgba(0,0,0,0.3)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isFullscreen ? <FiMinimize size={24} /> : <FiMaximize size={24} />}
          </div>
        </div>
        
        {/* Glassmorphism Toast Notification */}
        <AnimatePresence>
          {showToast && (
            <motion.div
              initial={{ opacity: 0, x: "-50%", y: "-30%", scale: 0.9 }}
              animate={{ opacity: 1, x: "-50%", y: "-50%", scale: 1 }}
              exit={{ opacity: 0, x: "-50%", y: "-30%", scale: 0.9 }}
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                padding: '12px 24px',
                background: 'rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '30px',
                color: '#fff',
                fontFamily: 'monospace',
                fontSize: '1rem',
                fontWeight: 'bold',
                textAlign: 'center',
                whiteSpace: 'nowrap',
                zIndex: 9999,
                pointerEvents: 'none',
                boxShadow: '0 4px 30px rgba(0, 0, 0, 0.1)',
                textShadow: '0px 2px 4px rgba(0,0,0,0.5)'
              }}
            >
              Link copied!
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Bottom Gradient for readability */}
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: '40%',
          background: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, transparent 100%)',
          pointerEvents: 'none'
        }} />

        {video.isTutorial && (
          <GestureTutorial
            mode="swipe"
            label={language === 'EN' ? 'Swipe to explore' : 'Desliza para explorar'}
          />
        )}

        {/* Mock social media UI overlay (Left: Info) */}
        <div style={{
          position: 'absolute',
          bottom: '20px',
          left: '15px',
          right: '80px', // leave space for right column
          color: '#fff',
          textShadow: '1px 1px 3px rgba(0,0,0,0.8)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}>
          {/* Live comments */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '4px', height: '40px', justifyContent: 'flex-end', overflow: 'hidden' }}>
            <AnimatePresence>
              {liveComments.map(c => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 0.8, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}
                >
                  <span style={{ opacity: 0.6 }}>@{c.user}:</span> {c.text}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '35px',
              height: '35px',
              borderRadius: '50%',
              backgroundColor: 'var(--text-color)',
              color: 'var(--bg-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              fontFamily: 'var(--font-serif)',
              fontSize: '1.2rem'
            }}>
              {video.author.charAt(0).toUpperCase()}
            </div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: '1.1rem' }}>@{video.author}</h3>
          </div>
          <p style={{ margin: 0, fontSize: '0.9rem', fontFamily: 'monospace', lineHeight: '1.3' }}>{video.description}</p>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontFamily: 'monospace', marginTop: '5px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '14px', flexShrink: 0 }}>
              <div className={`video-sound-bar ${isPlaying && !isMuted ? 'is-active' : ''}`} style={{ '--idle': '0.28', '--lo': '0.28', '--hi': '0.88', '--dur': '0.5s' }} />
              <div className={`video-sound-bar ${isPlaying && !isMuted ? 'is-active' : ''}`} style={{ '--idle': '0.55', '--lo': '0.28', '--hi': '0.62', '--dur': '0.6s' }} />
              <div className={`video-sound-bar ${isPlaying && !isMuted ? 'is-active' : ''}`} style={{ '--idle': '0.22', '--lo': '0.22', '--hi': '1', '--dur': '0.42s' }} />
            </div>
            <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
              Original Sound - {video.author} ✨
            </div>
          </div>
        </div>

        {/* Mock social media UI overlay (Right: Actions) */}
        <div style={{
          position: 'absolute',
          bottom: '20px',
          right: '15px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '20px',
          color: '#fff',
          textShadow: '1px 1px 3px rgba(0,0,0,0.8)'
        }}>
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }} onClick={handleLike} onPointerDown={(e) => e.stopPropagation()}>
            <div style={{ backgroundColor: 'rgba(0,0,0,0.3)', width: '44px', height: '44px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FiHeart size={24} fill={isLiked ? '#ef4444' : 'transparent'} color={isLiked ? '#ef4444' : '#fff'} />
            </div>
            <span style={{ fontSize: '0.8rem', fontFamily: 'monospace', marginTop: '4px' }}>{formatNumber(likesCount)}</span>
            
            {/* Particles */}
            <AnimatePresence>
              {likeParticles.map(p => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 1, x: 0, y: 0, scale: 0.5, rotate: 0 }}
                  animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.5, rotate: p.rotation }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  style={{ position: 'absolute', top: '10px', pointerEvents: 'none', fontSize: '1.2rem' }}
                >
                  {p.emoji}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <motion.div 
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }} 
            onClick={handleComment}
            onPointerDown={(e) => e.stopPropagation()}
            animate={isCommenting ? { scale: [1, 1.4, 1], rotate: [0, -15, 15, 0] } : {}}
            transition={{ duration: 0.3 }}
          >
            <div style={{ backgroundColor: 'rgba(0,0,0,0.3)', width: '44px', height: '44px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FiMessageCircle size={24} />
            </div>
            <span style={{ fontSize: '0.8rem', fontFamily: 'monospace', marginTop: '4px' }}>{formatNumber(commentsCount)}</span>
          </motion.div>
          <div onClick={handleShare} onPointerDown={(e) => e.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }}>
            <div style={{ backgroundColor: 'rgba(0,0,0,0.3)', width: '44px', height: '44px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FiShare2 size={24} />
            </div>
            <span style={{ fontSize: '0.8rem', fontFamily: 'monospace', marginTop: '4px' }}>Share</span>
          </div>
        </div>

        {!isPlaying && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            color: 'rgba(255,255,255,0.7)',
            pointerEvents: 'none'
          }}>
            <FiPlay size={64} />
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default React.memo(VideoCard);

