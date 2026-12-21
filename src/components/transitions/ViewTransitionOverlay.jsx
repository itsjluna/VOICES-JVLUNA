import React, { useEffect, useRef, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useViewTransitionState } from '../../contexts/ViewTransitionContext';
import { useLanguage } from '../../contexts/LanguageContext';
import './ViewTransitionOverlay.css';

/* ============================================================
   1. DEV — TWO-PHASE RADIAL BAYER 8x8 DITHER CURTAIN
   Adapted directly from DevDitherTransition.jsx
   ============================================================ */
const BAYER_8X8 = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21]
];

function packRgba(r, g, b, a) {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

function hashCell(bx, by, seed) {
  let n =
    Math.imul(bx + 19, 374761393) +
    Math.imul(by + 7, 668265263) +
    Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function hexToRgbTuple(hex) {
  if (!hex || typeof hex !== 'string') return [57, 255, 110];
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [57, 255, 110];
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const DevDitherCurtain = React.memo(function DevDitherCurtain({ swapAtMs, totalMs }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maskCanvas = document.createElement('canvas');
    const maskCtx = maskCanvas.getContext('2d');
    if (!maskCtx) return;

    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    canvas.width = width;
    canvas.height = height;

    const targetUnit = Math.max(4, Math.ceil(Math.sqrt((width * height) / 46000)));
    const maskW = Math.max(16, Math.ceil(width / targetUnit));
    const maskH = Math.max(16, Math.ceil(height / targetUnit));
    maskCanvas.width = maskW;
    maskCanvas.height = maskH;

    const total = maskW * maskH;
    const radialField = new Float32Array(total);
    const bayerField = new Float32Array(total);
    const grainField = new Float32Array(total);
    const blockField = new Float32Array(total);

    const halfW = maskW * 0.5;
    const halfH = maskH * 0.5;
    const maxR = Math.hypot(halfW, halfH) || 1;

    for (let y = 0; y < maskH; y++) {
      const dy = y - halfH;
      const row = y * maskW;
      for (let x = 0; x < maskW; x++) {
        const i = row + x;
        radialField[i] = Math.hypot(x - halfW, dy) / maxR;
        bayerField[i] = (BAYER_8X8[y & 7][x & 7] + 0.5) / 64;
        grainField[i] = hashCell(x, y, 17);
        blockField[i] = hashCell(x >> 2, y >> 2, 53);
      }
    }

    let savedColor = '#39ff6e';
    try {
      savedColor = localStorage.getItem('dev_terminal_color') || '#39ff6e';
    } catch {}
    const [r, g, b] = hexToRgbTuple(savedColor);

    const voidCol = packRgba(4, 6, 5, 255);
    const deepCol = packRgba(Math.round(r * 0.2), Math.round(g * 0.2), Math.round(b * 0.2), 245);
    const midCol = packRgba(Math.round(r * 0.55), Math.round(g * 0.55), Math.round(b * 0.55), 240);
    const sparkCol = packRgba(r, g, b, 250);

    const outImgData = maskCtx.createImageData(maskW, maskH);
    const outU32 = new Uint32Array(outImgData.data.buffer);

    const start = performance.now();
    const enterDur = Math.max(120, swapAtMs);
    const holdEnd = swapAtMs + 60;
    const exitDur = Math.max(160, totalMs - holdEnd);
    let rafId = 0;

    const step = (now) => {
      const elapsed = now - start;
      if (elapsed >= totalMs) {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      const isEnter = elapsed < enterDur;
      const isHold = elapsed >= enterDur && elapsed < holdEnd;

      if (isHold) {
        outU32.fill(voidCol);
      } else if (isEnter) {
        const t = elapsed / enterDur;
        const ease = t * t * (3 - 2 * t);
        const cursor = ease * 1.28 - 0.1;

        for (let i = 0; i < total; i++) {
          const threshold = (1 - radialField[i]) * 0.48 + bayerField[i] * 0.34 + blockField[i] * 0.12 + grainField[i] * 0.06;
          const delta = cursor - threshold;
          if (delta > 0.18) {
            outU32[i] = voidCol;
          } else if (delta > 0.06) {
            outU32[i] = grainField[i] > 0.55 ? deepCol : voidCol;
          } else if (delta > 0) {
            outU32[i] = grainField[i] > 0.72 ? sparkCol : midCol;
          } else {
            outU32[i] = 0;
          }
        }
      } else {
        const t = Math.min(1, (elapsed - holdEnd) / exitDur);
        const ease = t * t * (3 - 2 * t);
        const cursor = ease * 1.32 - 0.12;

        for (let i = 0; i < total; i++) {
          const threshold = radialField[i] * 0.48 + bayerField[i] * 0.34 + blockField[i] * 0.12 + grainField[i] * 0.06;
          const delta = cursor - threshold;
          if (delta < -0.02) {
            outU32[i] = voidCol;
          } else if (delta < 0.09) {
            outU32[i] = grainField[i] > 0.65 ? sparkCol : midCol;
          } else if (delta < 0.17) {
            outU32[i] = grainField[i] > 0.5 ? deepCol : 0;
          } else {
            outU32[i] = 0;
          }
        }
      }

      maskCtx.putImageData(outImgData, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(maskCanvas, 0, 0, width, height);

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [swapAtMs, totalMs]);

  return <canvas ref={canvasRef} className="vt-dither-canvas" aria-hidden="true" />;
});

/* ============================================================
   2. GAMES — FRUTIGER AERO WAVE + BLOOM + BUBBLES
   ============================================================ */
const GamesAeroCurtain = React.memo(function GamesAeroCurtain() {
  const bubbles = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        id: i,
        size: 22 + ((i * 19) % 44),
        left: 6 + ((i * 8.3) % 86),
        top: 22 + ((i * 23) % 62),
        dx: ((i % 2 === 0 ? 1 : -1) * (18 + (i * 7) % 38)),
        dy: -(95 + ((i * 29) % 90)),
        delay: i * 24,
        dur: 760 + ((i * 41) % 160)
      })),
    []
  );

  return (
    <div className="vt-games-stage" aria-hidden="true">
      <div className="vt-games-veil" />
      <div className="vt-games-sweep" />
      {bubbles.map((b) => (
        <div
          key={b.id}
          className="vt-games-bubble"
          style={{
            width: `${b.size}px`,
            height: `${b.size}px`,
            left: `${b.left}%`,
            top: `${b.top}%`,
            '--dx': `${b.dx}px`,
            '--dy': `${b.dy}px`,
            '--delay': `${b.delay}ms`,
            '--dur': `${b.dur}ms`
          }}
        />
      ))}
      <img
        src="/games/graphics/y2kstar.webp"
        alt=""
        decoding="async"
        className="vt-games-charm"
        style={{ left: '22%', top: '56%', '--dx': '-28px', '--dy': '-130px' }}
      />
      <img
        src="/games/graphics/y2kshine.webp"
        alt=""
        decoding="async"
        className="vt-games-charm"
        style={{ right: '20%', top: '44%', '--dx': '30px', '--dy': '-120px' }}
      />
    </div>
  );
});

/* ============================================================
   3. MUSIC — SINGLE SLOW DYNAMIC TRANSLUCENT SOUNDBARS WAVE
   ============================================================ */
const MusicSoundbarsCurtain = React.memo(function MusicSoundbarsCurtain() {
  const bars = useMemo(() => {
    const count = typeof window !== 'undefined' && window.innerWidth <= 767 ? 22 : 34;
    const mid = (count - 1) / 2;
    return Array.from({ length: count }, (_, i) => {
      const dist = Math.abs(i - mid) / Math.max(1, mid);
      const peak = (0.52 + (1 - dist * 0.32) * 0.26 + Math.random() * 0.24).toFixed(2);
      const delay = Math.round(dist * 70 + Math.random() * 45);
      const dur = Math.round(800 + (1 - dist) * 80);
      return { id: i, peak, delay, dur };
    });
  }, []);

  return (
    <div className="vt-music-stage" aria-hidden="true">
      <div className="vt-music-veil" />
      <div className="vt-music-eq-curtain">
        {bars.map((bar) => (
          <div
            key={bar.id}
            className="vt-music-eq-bar"
            style={{
              '--peak': bar.peak,
              '--delay': `${bar.delay}ms`,
              '--dur': `${bar.dur}ms`
            }}
          />
        ))}
      </div>
      <div className="vt-music-badge-wrap">
        <div className="vt-music-dvd-logo">VIOLET/A</div>
      </div>
    </div>
  );
});

/* ============================================================
   4. VIDEO — MEMES FLYING UP-SCREEN + BUFFERING RING
   ============================================================ */
const VIDEO_SLANG = ["it's giving video", 'fr fr', 'top 10 videos', 'main character energy', 'no cap'];

const VideoMemeBufferCurtain = React.memo(function VideoMemeBufferCurtain({ language }) {
  const flyers = useMemo(() => {
    const memeIndices = Array.from({ length: 24 }, (_, i) => i + 1)
      .sort(() => Math.random() - 0.5)
      .slice(0, 7);

    const memeFlyers = memeIndices.map((num, idx) => ({
      id: `m-${num}`,
      kind: 'meme',
      src: `/socialmedia/meme${num}.webp`,
      left: `${5 + ((idx * 14 + Math.random() * 6) % 78)}%`,
      width: `${110 + ((idx * 17) % 45)}px`,
      delay: `${idx * 45}ms`,
      dur: `${760 + ((idx * 37) % 160)}ms`,
      dx: `${(idx % 2 === 0 ? 1 : -1) * (15 + (idx * 9) % 35)}px`,
      r0: `${(idx % 2 === 0 ? -1 : 1) * (6 + (idx * 3) % 10)}deg`,
      r1: `${(idx % 2 === 0 ? 1 : -1) * (8 + (idx * 5) % 12)}deg`
    }));

    const bubbleFlyers = VIDEO_SLANG.slice(0, 4).map((text, idx) => ({
      id: `b-${idx}`,
      kind: 'bubble',
      text,
      isBlue: idx % 2 === 0,
      left: `${12 + idx * 21}%`,
      delay: `${60 + idx * 70}ms`,
      dur: `${800 + idx * 35}ms`,
      dx: `${(idx % 2 === 0 ? -1 : 1) * 20}px`,
      r0: `${idx % 2 === 0 ? -5 : 5}deg`,
      r1: `${idx % 2 === 0 ? 6 : -6}deg`
    }));

    return [...memeFlyers, ...bubbleFlyers];
  }, []);

  return (
    <div className="vt-video-stage" aria-hidden="true">
      <div className="vt-video-veil" />
      {flyers.map((f) => (
        <div
          key={f.id}
          className="vt-video-flyer"
          style={{
            left: f.left,
            '--delay': f.delay,
            '--dur': f.dur,
            '--dx': f.dx,
            '--r0': f.r0,
            '--r1': f.r1
          }}
        >
          {f.kind === 'meme' ? (
            <img
              src={f.src}
              alt=""
              decoding="async"
              className="vt-video-meme-img"
              style={{ '--w': f.width }}
            />
          ) : (
            <div className={`vt-video-bubble ${f.isBlue ? 'is-blue' : 'is-gray'}`}>
              {f.text}
            </div>
          )}
        </div>
      ))}
      <div className="vt-video-buffer-wrap">
        <div className="vt-video-spinner" />
        <div className="vt-video-buffer-label">
          {language === 'EN' ? 'Buffering feed...' : 'Cargando feed...'}
        </div>
      </div>
    </div>
  );
});

/* ============================================================
   5. VISUALS — MUSEUM GALLERY SPOTLIGHT & GROWING WATERCOLOR BLOOMS
   Reuses the VisualsView museum-wall light + blurred organic paint blooms
   ============================================================ */
const VISUALS_BLOOM_COLORS = [
  'rgba(173, 216, 230, 0.58)',
  'rgba(255, 182, 193, 0.58)',
  'rgba(152, 251, 152, 0.48)',
  'rgba(255, 239, 150, 0.58)',
  'rgba(221, 160, 221, 0.58)',
  'rgba(255, 204, 153, 0.58)'
];

const VisualsMuseumBloomCurtain = React.memo(function VisualsMuseumBloomCurtain() {
  const blooms = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const br1 = Math.floor(40 + Math.random() * 20);
        const br2 = Math.floor(40 + Math.random() * 20);
        const br3 = Math.floor(40 + Math.random() * 20);
        const br4 = Math.floor(40 + Math.random() * 20);
        const size = Math.round(140 + Math.random() * 140);
        return {
          id: i,
          left: `${12 + ((i * 11 + Math.random() * 12) % 76)}vw`,
          top: `${14 + ((i * 23 + Math.random() * 14) % 72)}vh`,
          width: `${size}px`,
          height: `${Math.round(size * (0.8 + Math.random() * 0.4))}px`,
          color: VISUALS_BLOOM_COLORS[i % VISUALS_BLOOM_COLORS.length],
          delay: `${i * 32}ms`,
          borderRadius: `${br1}% ${100 - br1}% ${br2}% ${100 - br2}% / ${br3}% ${br4}% ${100 - br4}% ${100 - br3}%`
        };
      }),
    []
  );

  return (
    <div className="vt-visuals-stage" aria-hidden="true">
      <div className="vt-visuals-wall" />
      <div className="vt-visuals-spotlight" />
      {blooms.map((b) => (
        <div
          key={b.id}
          className="vt-visuals-bloom"
          style={{
            left: b.left,
            top: b.top,
            width: b.width,
            height: b.height,
            backgroundColor: b.color,
            borderRadius: b.borderRadius,
            '--delay': b.delay
          }}
        />
      ))}
    </div>
  );
});

/* ============================================================
   6. LETTERS — DESK CLUTTER SCATTER + TYPEWRITER TRANSITION
   ============================================================ */
const LETTERS_PROPS = [
  { id: 'pen', kind: 'img', src: '/pen.webp', width: '110px', style: { top: '12%', left: '8%' }, fromX: '-60px', fromY: '-40px', toX: '-50px', toY: '-50px', r0: '-28deg', r1: '-14deg', r2: '-4deg', delay: '20ms' },
  { id: 'coffee', kind: 'img', src: '/coffee.webp', width: '115px', style: { bottom: '12%', right: '8%' }, fromX: '60px', fromY: '50px', toX: '50px', toY: '60px', r0: '18deg', r1: '6deg', r2: '-8deg', delay: '55ms' },
  { id: 'origami', kind: 'img', src: '/origami.webp', width: '92px', style: { top: '16%', right: '11%' }, fromX: '55px', fromY: '-45px', toX: '60px', toY: '-35px', r0: '24deg', r1: '10deg', r2: '22deg', delay: '40ms' },
  { id: 'sticker', kind: 'img', src: '/sticker/flower.webp', width: '82px', style: { bottom: '20%', left: '10%' }, fromX: '-50px', fromY: '45px', toX: '-45px', toY: '55px', r0: '-20deg', r1: '-8deg', r2: '10deg', delay: '70ms' },
  { id: 'postit', kind: 'postit', text: 'everything is art', style: { top: '62%', left: '18%' }, fromX: '-40px', fromY: '55px', toX: '-35px', toY: '40px', r0: '-16deg', r1: '-7deg', r2: '5deg', delay: '35ms' },
  { id: 'ticket', kind: 'ticket', style: { top: '22%', left: '64%' }, fromX: '45px', fromY: '-40px', toX: '50px', toY: '-50px', r0: '14deg', r1: '6deg', r2: '-6deg', delay: '60ms' },
  { id: 'washi', kind: 'washi', style: { bottom: '26%', right: '22%' }, fromX: '40px', fromY: '40px', toX: '45px', toY: '35px', r0: '-12deg', r1: '-4deg', r2: '8deg', delay: '50ms' }
];

const LettersDeskTypewriterCurtain = React.memo(function LettersDeskTypewriterCurtain({ language }) {
  const fullText = language === 'EN' ? 'Opening letters...' : 'Abriendo letras...';
  const [typed, setTyped] = useState('');

  useEffect(() => {
    let idx = 0;
    setTyped('');
    const interval = setInterval(() => {
      idx += 1;
      setTyped(fullText.slice(0, idx));
      if (idx >= fullText.length) clearInterval(interval);
    }, 30);
    return () => clearInterval(interval);
  }, [fullText]);

  return (
    <div className="vt-letters-stage" aria-hidden="true">
      <div className="vt-letters-paper" />

      {LETTERS_PROPS.map((item) => (
        <div
          key={item.id}
          className="vt-letters-clutter"
          style={{
            ...item.style,
            '--from-x': item.fromX,
            '--from-y': item.fromY,
            '--to-x': item.toX,
            '--to-y': item.toY,
            '--r0': item.r0,
            '--r1': item.r1,
            '--r2': item.r2,
            '--delay': item.delay
          }}
        >
          {item.kind === 'img' && (
            <img src={item.src} alt="" decoding="async" style={{ width: item.width, height: 'auto', display: 'block', filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.18))' }} />
          )}
          {item.kind === 'postit' && <div className="vt-letters-postit">{item.text}</div>}
          {item.kind === 'ticket' && (
            <div className="vt-letters-ticket">
              <div style={{ fontWeight: 'bold', color: '#e63946', letterSpacing: '1px' }}>ADMIT ONE</div>
              <div style={{ letterSpacing: '2px' }}>NO. 2026</div>
            </div>
          )}
          {item.kind === 'washi' && <div className="vt-letters-washi" />}
        </div>
      ))}

      <div className="vt-letters-typewriter">
        <span>{typed}</span>
        <span className="vt-letters-cursor" />
      </div>
    </div>
  );
});

/* ============================================================
   OVERLAY PORTAL HOST
   ============================================================ */
function ViewTransitionOverlay() {
  const transition = useViewTransitionState();
  const { language } = useLanguage();
  if (!transition || typeof document === 'undefined') return null;

  return createPortal(
    <div
      key={transition.id}
      className={`vt-overlay-root phase-${transition.phase}`}
      aria-hidden="true"
    >
      {transition.type === 'letters' && <LettersDeskTypewriterCurtain language={language} />}
      {transition.type === 'dev' && (
        <DevDitherCurtain swapAtMs={transition.swapAtMs} totalMs={transition.totalMs} />
      )}
      {transition.type === 'games' && <GamesAeroCurtain />}
      {transition.type === 'music' && <MusicSoundbarsCurtain />}
      {transition.type === 'video' && <VideoMemeBufferCurtain language={language} />}
      {transition.type === 'visuals' && <VisualsMuseumBloomCurtain />}
    </div>,
    document.body
  );
}

export default React.memo(ViewTransitionOverlay);
