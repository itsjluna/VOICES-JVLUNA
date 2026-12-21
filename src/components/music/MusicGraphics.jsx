import React, { useMemo, useState, useEffect } from 'react';

const PROD_EMOTICONS = [
  '(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧', '(✿◠‿◠)', '(♡μ_μ)', '(☆ω☆)', '(⌐■_■)', 'ʕ•ᴥ•ʔ',
  '(´・ω・`)', '(✯◡✯)', '( ˘▽˘)っ♨', '(*^‿^*)', 'ᕙ(⇀‸↼‶)ᕗ', '( ˶ˆ꒳ˆ˵ )',
  '(~˘▾˘)~', '〜(꒪꒳꒪)〜', '(*¯︶¯*)', '(°◡°♡)'
];

const DJ_EMOTICONS = [
  'ヾ(⌐■_■)ノ♪', '┏(･o･)┛♪', '└(ﾟдﾟ)┐', '┌(・。・)┘♪', 'ƪ(˘⌣˘)ʃ',
  '〜(꒪꒳꒪)〜', '♪┏(・o･)┛♪', '(⌐■_■)♪', 'ヽ(°〇°)ﾉ', '(ﾉ≧∀≦)ﾉ♪'
];

const Equalizer = React.memo(({ color }) => {
  const bars = useMemo(() => {
    const b = [];
    for (let i = 0; i < 40; i++) {
      b.push({
        id: `bar-${i}`,
        s1: ((Math.random() * 100 + 20) / 400).toFixed(3),
        s2: ((Math.random() * 200 + 50) / 400).toFixed(3),
        s3: ((Math.random() * 50 + 10) / 400).toFixed(3),
        dur: (Math.random() * 2.0 + 1.5).toFixed(2)
      });
    }
    return b;
  }, []);

  return (
    <div
      className="music-accent-element music-eq-stage"
      style={{ '--eq-color': color || 'var(--text-color)' }}
      aria-hidden="true"
    >
      <div className="music-eq-fade">
        {bars.map((bar) => (
          <div
            key={bar.id}
            className="music-eq-bar"
            style={{
              '--s1': bar.s1,
              '--s2': bar.s2,
              '--s3': bar.s3,
              animationDuration: `${bar.dur}s`
            }}
          />
        ))}
      </div>
    </div>
  );
});

const BouncingLogo = React.memo(({ color }) => (
  <div style={{
    position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'hidden'
  }}>
    <div
      className="music-bouncer-x"
      style={{
        animation: 'bounceX 13s linear infinite alternate',
        position: 'absolute', top: 0, left: 0,
      }}
    >
      <div
        className="music-bouncer-y"
        style={{
          animation: 'bounceY 9s linear infinite alternate',
          position: 'absolute', top: 0, left: 0,
        }}
      >
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '180px',
          height: '60px',
          color: color || 'var(--text-color)',
          fontFamily: 'monospace',
          fontWeight: 'bold',
          fontSize: '1.5rem',
          border: `2px solid ${color || 'var(--text-color)'}`,
          borderRadius: '8px',
          opacity: 0.8,
          transition: 'color 0.5s ease, border-color 0.5s ease, box-shadow 0.5s ease',
          background: 'rgba(0,0,0,0.3)',
          backdropFilter: 'blur(4px)',
          transform: 'perspective(500px) rotateX(15deg) rotateY(-20deg)',
          boxShadow: `
            1px 1px 0px ${color || 'var(--text-color)'},
            2px 2px 0px ${color || 'var(--text-color)'},
            3px 3px 0px ${color || 'var(--text-color)'},
            4px 4px 0px ${color || 'var(--text-color)'},
            5px 5px 0px ${color || 'var(--text-color)'},
            10px 10px 20px rgba(0,0,0,0.5)
          `,
          textShadow: '2px 2px 4px rgba(0,0,0,0.8)'
        }}>
          VIOLET/A
        </div>
      </div>
    </div>
  </div>
));

const RisingEmoticons = React.memo(({ currentMode, color }) => {
  const particles = useMemo(() => {
    const activeSet = currentMode === 'djing' ? DJ_EMOTICONS : PROD_EMOTICONS;
    const p = [];
    for (let i = 0; i < 15; i++) {
      p.push({
        id: i,
        emo: activeSet[i % activeSet.length],
        left: Math.random() * 90 + 5,
        delay: Math.random() * 15,
        dur: Math.random() * 15 + 15,
        size: Math.random() * 0.5 + 0.8
      });
    }
    return p;
  }, [currentMode]);

  return (
    <div style={{
      position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'hidden'
    }}>
      {particles.map(p => (
        <div
          key={p.id}
          className="music-accent-element music-rising-emo"
          style={{
            position: 'absolute',
            left: `${p.left}%`,
            bottom: '-50px',
            color: color || 'var(--text-color)',
            fontFamily: 'monospace',
            fontSize: `${p.size}rem`,
            opacity: 0,
            animation: `riseUp ${p.dur}s linear ${p.delay}s infinite`,
            whiteSpace: 'nowrap'
          }}
        >
          {p.emo}
        </div>
      ))}
    </div>
  );
});

export const MusicGraphics = React.memo(({ color, mode = 'production' }) => {
  const [isTabHidden, setIsTabHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  );

  useEffect(() => {
    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return (
    <div
      className={isTabHidden ? 'music-graphics-root music-graphics-paused' : 'music-graphics-root'}
      style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', overflow: 'hidden', pointerEvents: 'none', zIndex: -1, contain: 'strict' }}
    >
      {/* Main Background Image */}
      <div 
        className="music-bg-img"
        style={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          width: '100%', 
          height: '100%', 
          backgroundImage: 'url(/media/backgroundmusicthing.webp)', 
          backgroundSize: 'cover', 
          backgroundPosition: 'center', 
          transition: 'opacity 0.5s ease'
        }} 
      />

      {/* Dynamic Color Tint Overlay */}
      <div 
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: color || 'var(--bg-color)',
          mixBlendMode: 'color',
          opacity: 0.5,
          transition: 'background-color 0.5s ease'
        }}
      />
      
      {/* Foreground Animated Elements */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.8 }}>
        <BouncingLogo color={color} />
        <RisingEmoticons currentMode={mode} color={color} />
        <Equalizer color={color} />
        <div style={{ position: 'absolute', top: '2rem', right: '2rem', fontFamily: 'monospace', fontSize: '0.75rem', color: color || 'var(--text-color)', opacity: 0.7, textAlign: 'right', transition: 'color 0.5s ease' }}>
          {mode === 'djing' ? 'SYS_M: DECK_A_B' : 'SYS_M: AUDIO_LIB'}<br />
          {mode === 'djing' ? 'T_MODE: TURNTABLE // DJ' : 'T_MODE: CASSETTE // PROD'}<br />
          VIOLET/A
        </div>
      </div>
    </div>
  );
});

