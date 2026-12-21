import React, { useMemo, useState, useEffect } from 'react';
import { PERF_LITE } from '../../perf';

const GEN_Z_ITEMS = [
  "fr fr", "no cap", "slay", "valid", "literally", "bruh",
  "main character energy", "rent free", "sus", "periodt",
  "body so tea", "spill the tea", "i'm so delulu fr",
  "i'm just like him fr", "bro thinks he's him", "she's just like me",
  "girl like", "it's giving video", "lowkey cringe", "hear me out",
  "btw means by the way btw", "fuck it we ball", "it's so over",
  "in my flop era", "what is bro yapping about", "mejor mierda",
  "💀", "😭", "✨", "👀", "🔥", "💅", "🚩", "W", "L",
  "🥀", "🫠", "👄", "🙏", "💁‍♀️"
];

const BUBBLE_BASE_STYLE = {
  padding: '8px 16px',
  borderRadius: '20px',
  boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
  whiteSpace: 'normal',
  textAlign: 'left',
  maxWidth: '200px',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  fontSize: '0.9rem',
  lineHeight: '1.2'
};

function SocialBackground() {
  const [isPaused, setIsPaused] = useState(() => typeof document !== 'undefined' && document.hidden);

  useEffect(() => {
    let tabHidden = document.hidden;
    let fullscreen = false;
    const sync = () => setIsPaused(tabHidden || fullscreen);

    const onVis = () => {
      tabHidden = document.hidden;
      sync();
    };
    const onFs = (e) => {
      fullscreen = Boolean(e.detail);
      sync();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('video-fullscreen-change', onFs);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('video-fullscreen-change', onFs);
    };
  }, []);

  const floatingItems = useMemo(() => {
    if (PERF_LITE) return [];
    const count = typeof window !== 'undefined' && window.innerWidth <= 767 ? 28 : 42;
    return Array.from({ length: count }).map((_, i) => {
      const isMeme = Math.random() > 0.75;
      let item;
      let scale;
      let isBlueBubble;

      if (isMeme) {
        const randomMemeIndex = Math.floor(Math.random() * 24) + 1;
        item = `/socialmedia/meme${randomMemeIndex}.webp`;
        scale = 0.6 + Math.random() * 0.4;
        isBlueBubble = false;
      } else {
        item = GEN_Z_ITEMS[Math.floor(Math.random() * GEN_Z_ITEMS.length)];
        const isIcon = item.length <= 2;
        scale = isIcon ? 1.5 + Math.random() * 1.5 : 0.8 + Math.random() * 1;
        isBlueBubble = Math.random() > 0.5;
      }

      const sxNum = Math.random() * 100;
      const exNum = Math.random() * 100;
      const mxNum = (sxNum + exNum) * 0.5;
      const duration = 15 + Math.random() * 20;
      const delay = -(Math.random() * duration); // negative delay populates screen immediately on enter

      return {
        id: i,
        item,
        isImage: isMeme,
        isBlueBubble,
        style: {
          '--sx': `${sxNum.toFixed(1)}vw`,
          '--mx': `${mxNum.toFixed(1)}vw`,
          '--ex': `${exNum.toFixed(1)}vw`,
          '--sy': `${(100 + Math.random() * 18).toFixed(1)}vh`,
          '--ey': `${-(20 + Math.random() * 18).toFixed(1)}vh`,
          '--sc': scale.toFixed(2),
          '--op': isMeme ? '0.6' : '0.8',
          '--r1': `${(Math.random() * 20 - 10).toFixed(1)}deg`,
          '--r2': `${(Math.random() * -20 + 10).toFixed(1)}deg`,
          '--dur': `${duration.toFixed(1)}s`,
          '--delay': `${delay.toFixed(1)}s`
        }
      };
    });
  }, []);

  if (PERF_LITE) return null;

  return (
    <div className={`social-bg-root ${isPaused ? 'social-bg-paused' : ''}`} aria-hidden="true">
      {floatingItems.map((cfg) => (
        <div key={cfg.id} className="social-bg-item" style={cfg.style}>
          {cfg.isImage ? (
            <img
              src={cfg.item}
              alt=""
              loading="lazy"
              decoding="async"
              style={{ width: '150px', height: 'auto', borderRadius: '10px', filter: 'grayscale(30%)' }}
            />
          ) : cfg.item.length <= 2 ? (
            <span style={{ fontSize: '2rem' }}>{cfg.item}</span>
          ) : (
            <div
              style={{
                ...BUBBLE_BASE_STYLE,
                backgroundColor: cfg.isBlueBubble ? '#0b93f6' : '#e5e5ea',
                color: cfg.isBlueBubble ? '#ffffff' : '#000000',
                borderBottomRightRadius: cfg.isBlueBubble ? '4px' : '20px',
                borderBottomLeftRadius: cfg.isBlueBubble ? '20px' : '4px'
              }}
            >
              {cfg.item}
            </div>
          )}
        </div>
      ))}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at center, transparent 0%, var(--bg-color) 80%)',
          pointerEvents: 'none',
          zIndex: 1
        }}
      />
    </div>
  );
}

export default React.memo(SocialBackground);
