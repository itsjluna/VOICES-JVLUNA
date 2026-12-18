import React, { useMemo } from 'react';

const PROD_EMOTICONS = [
  '(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧', '(✿◠‿◠)', '(♡μ_μ)', '(☆ω☆)', '(⌐■_■)', 'ʕ•ᴥ•ʔ',
  '(´・ω・`)', '(✯◡✯)', '( ˘▽˘)っ♨', '(*^‿^*)', 'ᕙ(⇀‸↼‶)ᕗ', '( ˶ˆ꒳ˆ˵ )',
  '(~˘▾˘)~', '〜(꒪꒳꒪)〜', '(*¯︶¯*)', '(°◡°♡)'
];

const DJ_EMOTICONS = [
  'ヾ(⌐■_■)ノ♪', '┏(･o･)┛♪', '└(ﾟдﾟ)┐', '┌(・。・)┘♪', 'ƪ(˘⌣˘)ʃ',
  '〜(꒪꒳꒪)〜', '♪┏(・o･)┛♪', '(⌐■_■)♪', 'ヽ(°〇°)ﾉ', '(ﾉ≧∀≦)ﾉ♪'
];

export const MusicGraphics = React.memo(({ color, mode = 'production' }) => {
  const Equalizer = () => {
    const bars = useMemo(() => {
      const b = [];
      for (let i = 0; i < 40; i++) {
        b.push({
          id: `bar-${i}`,
          x: 20 + i * 48,
          h1: Math.random() * 100 + 20,
          h2: Math.random() * 200 + 50,
          h3: Math.random() * 50 + 10,
          dur: Math.random() * 2.0 + 1.5
        });
      }
      return b;
    }, []);

    return (
      <svg className="music-accent-element" style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: '50%', willChange: 'transform' }} preserveAspectRatio="none" viewBox="0 0 1920 400">
        <defs>
          <linearGradient id="eq-grad" x1="0" y1="400" x2="0" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={color || 'var(--text-color)'} stopOpacity="0" />
            <stop offset="50%" stopColor={color || 'var(--text-color)'} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color || 'var(--text-color)'} stopOpacity="0.6" />
          </linearGradient>
        </defs>
        {bars.map(bar => (
          <line 
            key={bar.id} 
            x1={bar.x} 
            y1="400" 
            x2={bar.x} 
            y2="400" 
            stroke="url(#eq-grad)" 
            strokeWidth="30" 
            strokeDasharray="20 10" 
            strokeLinecap="butt"
          >
            <animate 
              attributeName="y2" 
              values={`400; ${400 - bar.h1}; ${400 - bar.h2}; ${400 - bar.h3}; 400`} 
              dur={`${bar.dur}s`} 
              repeatCount="indefinite" 
              calcMode="spline"
              keySplines="0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1; 0.4 0 0.2 1"
            />
          </line>
        ))}
      </svg>
    );
  };

  const BouncingLogo = () => {
    return (
      <div style={{
        position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'hidden'
      }}>
        <div style={{
          animation: 'bounceX 13s linear infinite alternate',
          position: 'absolute', top: 0, left: 0,
        }}>
          <div style={{
            animation: 'bounceY 9s linear infinite alternate',
            position: 'absolute', top: 0, left: 0,
          }}>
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
              transition: 'all 0.5s ease',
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
        <style>
          {`
            @keyframes bounceX {
              0% { transform: translateX(0px); }
              100% { transform: translateX(calc(100vw - 180px)); }
            }
            @keyframes bounceY {
              0% { transform: translateY(0px); }
              100% { transform: translateY(calc(100vh - 60px)); }
            }
          `}
        </style>
      </div>
    );
  };

  const RisingEmoticons = ({ currentMode }) => {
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
            className="music-accent-element"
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
        <style>
          {`
            @keyframes riseUp {
              0% { transform: translateY(0) scale(0.8); opacity: 0; }
              5% { opacity: 0.5; }
              80% { opacity: 0.5; }
              100% { transform: translateY(-110vh) scale(1.1); opacity: 0; }
            }
          `}
        </style>
      </div>
    );
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', overflow: 'hidden', pointerEvents: 'none', zIndex: -1 }}>
      {/* Main Background Image */}
      <div 
        className="music-bg-img"
        style={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          width: '100%', 
          height: '100%', 
          backgroundImage: 'url(/media/backgroundmusicthing.png)', 
          backgroundSize: 'cover', 
          backgroundPosition: 'center', 
          transition: 'all 0.5s ease'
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
        <BouncingLogo />
        <RisingEmoticons currentMode={mode} />
        <Equalizer />
        <div style={{ position: 'absolute', top: '2rem', right: '2rem', fontFamily: 'monospace', fontSize: '0.75rem', color: color || 'var(--text-color)', opacity: 0.7, textAlign: 'right', transition: 'color 0.5s ease' }}>
          {mode === 'djing' ? 'SYS_M: DECK_A_B' : 'SYS_M: AUDIO_LIB'}<br />
          {mode === 'djing' ? 'T_MODE: TURNTABLE // DJ' : 'T_MODE: CASSETTE // PROD'}<br />
          VIOLET/A
        </div>
      </div>
    </div>
  );
});

