import React, { useEffect, useRef, useState } from 'react';
import { PERF_LITE } from '../../perf';

/**
 * Lightweight on-demand radial Bayer 8x8 disintegration transition engine
 * recycled from HydroTopologyCanvas.tsx.
 *
 * - Idle cost: zero (no rAF loop, hidden canvas).
 * - Active cost: single low-res Uint32Array pass (<1ms/frame) upscaled
 *   with nearest-neighbor crisp pixel rendering, tinted to the active terminal color.
 */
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

function parseRgbTuple(rgbString) {
  const parts = (rgbString || '57, 255, 110').split(',').map((v) => parseInt(v.trim(), 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return [57, 255, 110];
  }
  return parts;
}

function buildPalette(rgbString) {
  const [r, g, b] = parseRgbTuple(rgbString);
  const mix = (f, add = 0) => [
    Math.min(255, Math.round(r * f + add)),
    Math.min(255, Math.round(g * f + add)),
    Math.min(255, Math.round(b * f + add))
  ];

  const [d1r, d1g, d1b] = mix(0.14, 4);
  const [d2r, d2g, d2b] = mix(0.24, 6);
  const [m1r, m1g, m1b] = mix(0.42, 8);
  const [m2r, m2g, m2b] = mix(0.58, 12);
  const [s1r, s1g, s1b] = mix(0.85, 24);
  const [s2r, s2g, s2b] = mix(0.65, 85);

  return {
    voidCol: packRgba(4, 6, 5, 250),
    charcoal: packRgba(d1r, d1g, d1b, 238),
    deep: packRgba(d2r, d2g, d2b, 228),
    mid: packRgba(m1r, m1g, m1b, 214),
    bright: packRgba(m2r, m2g, m2b, 200),
    sparks: [
      packRgba(r, g, b, 235),
      packRgba(s1r, s1g, s1b, 225),
      packRgba(s2r, s2g, s2b, 220),
      packRgba(232, 240, 235, 205)
    ]
  };
}

const WAVE_LUT_SIZE = 256;
const WAVE_THRESHOLD_LUT = Float32Array.from(
  { length: WAVE_LUT_SIZE + 1 },
  (_, i) => Math.pow(1 - i / WAVE_LUT_SIZE, 0.74) * 1.06
);

function DevDitherTransition({ triggerKey, direction = 1, rgbString = '57, 255, 110' }) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [isActive, setIsActive] = useState(false);

  const rgbRef = useRef(rgbString);
  rgbRef.current = rgbString;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maskCanvas = document.createElement('canvas');
    const maskCtx = maskCanvas.getContext('2d');
    if (!maskCtx) return;

    const DURATION = 640;
    let width = 1;
    let height = 1;
    let maskW = 1;
    let maskH = 1;
    let rafId = 0;

    let radialField = new Float32Array(1);
    let bayerField = new Float32Array(1);
    let grainField = new Float32Array(1);
    let blockField = new Float32Array(1);
    let macroField = new Float32Array(1);

    let outImgData = maskCtx.createImageData(1, 1);
    let outU32 = new Uint32Array(1);

    const syncSize = () => {
      const parent = canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
      const nw = Math.max(1, Math.floor(rect.width));
      const nh = Math.max(1, Math.floor(rect.height));
      if (nw === width && nh === height) return;

      width = nw;
      height = nh;
      canvas.width = width;
      canvas.height = height;

      // Adaptive cell size keeps total cells <= ~55k for rock-solid 60fps on any screen
      const targetUnit = Math.max(4, Math.ceil(Math.sqrt((width * height) / 52000)));
      maskW = Math.max(16, Math.ceil(width / targetUnit));
      maskH = Math.max(16, Math.ceil(height / targetUnit));
      maskCanvas.width = maskW;
      maskCanvas.height = maskH;

      const total = maskW * maskH;
      radialField = new Float32Array(total);
      bayerField = new Float32Array(total);
      grainField = new Float32Array(total);
      blockField = new Float32Array(total);
      macroField = new Float32Array(total);

      const halfW = maskW * 0.5;
      const halfH = maskH * 0.5;
      const maxR = Math.hypot(halfW, halfH) || 1;

      for (let y = 0; y < maskH; y++) {
        const dy = y - halfH;
        const rowOff = y * maskW;
        for (let x = 0; x < maskW; x++) {
          const idx = rowOff + x;
          radialField[idx] = Math.hypot(x - halfW, dy) / maxR;
          bayerField[idx] = (BAYER_8X8[y & 7][x & 7] + 0.5) / 64;
          grainField[idx] = hashCell(x, y, 17);
          blockField[idx] = hashCell(x >> 2, y >> 2, 53);
          macroField[idx] = hashCell(x >> 3, y >> 3, 131);
        }
      }

      outImgData = maskCtx.createImageData(maskW, maskH);
      outU32 = new Uint32Array(outImgData.data.buffer);
    };

    const run = (dir) => {
      cancelAnimationFrame(rafId);

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced || PERF_LITE) {
        ctx.clearRect(0, 0, width, height);
        setIsActive(false);
        return;
      }

      syncSize();
      if (width <= 1 || height <= 1) return;

      const palette = buildPalette(rgbRef.current);
      const sparks = palette.sparks;
      const sparksLen = sparks.length;

      setIsActive(true);
      const start = performance.now() - 16;
      const fromCenter = dir >= 0;
      const total = maskW * maskH;

      const step = (now) => {
        const raw = Math.min(1, (now - start) / DURATION);
        if (raw >= 1) {
          ctx.clearRect(0, 0, width, height);
          setIsActive(false);
          rafId = 0;
          return;
        }

        const progress = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
        const sweepCursor = progress * 1.48 - 0.24;

        for (let i = 0; i < total; i++) {
          const r = radialField[i];
          const radialWave = fromCenter ? r : 1 - r;
          const bayer = bayerField[i];
          const grain = grainField[i];
          const mid = blockField[i];
          const macro = macroField[i];

          const threshold =
            radialWave * 0.44 + bayer * 0.24 + mid * 0.14 + macro * 0.12 + grain * 0.06;
          const delta = sweepCursor - threshold;

          let pixel = 0;

          if (delta >= -0.30 && delta <= 0.30) {
            const bandDist = Math.abs(delta) / 0.30;
            const multiPattern = bayer * 0.56 + grain * 0.24 + mid * 0.2;
            const waveThreshold = WAVE_THRESHOLD_LUT[Math.min(WAVE_LUT_SIZE, (bandDist * WAVE_LUT_SIZE) | 0)];

            if (multiPattern < waveThreshold) {
              if (bandDist < 0.34) {
                pixel = palette.voidCol;
              } else if (bandDist < 0.58) {
                pixel = grain > 0.5 ? palette.charcoal : palette.deep;
              } else if (macro > 0.64) {
                pixel = mid > 0.5 ? palette.mid : palette.bright;
              } else if (mid > 0.42) {
                pixel = palette.mid;
              } else {
                pixel = palette.deep;
              }
            }
          }

          if (delta >= -0.11 && delta <= 0.10) {
            const distFromWave = Math.abs(delta) / 0.11;
            const sparkDensity = (1 - distFromWave) * 0.16;
            if (bayer < sparkDensity && grain > 0.72) {
              const colorIdx = Math.floor(((grain * 7 + macro * 5 + mid * 3) % 1) * sparksLen);
              pixel = sparks[colorIdx];
            }
          }

          outU32[i] = pixel;
        }

        maskCtx.putImageData(outImgData, 0, 0);
        ctx.clearRect(0, 0, width, height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(maskCanvas, 0, 0, width, height);

        rafId = requestAnimationFrame(step);
      };

      step(performance.now());
    };

    engineRef.current = run;

    return () => {
      engineRef.current = null;
      cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (triggerKey > 0) {
      engineRef.current?.(direction);
    }
  }, [triggerKey, direction]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`dev-dither-canvas ${isActive ? 'is-active' : ''}`}
    />
  );
}

export default React.memo(DevDitherTransition);
