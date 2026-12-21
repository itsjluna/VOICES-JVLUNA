import React, { useEffect, useRef, useState } from 'react';
import { PERF_LITE } from '../../perf';

/**
 * Full-viewport WebGL concave curved screen renderer for DevView.
 * Uses the exact symmetrical concave inverse projection shader from CurvedHeroCanvas.jsx
 * so the curvature renders identically across desktop and mobile browsers (including iOS Safari).
 */
const CONCAVE_STRENGTH_DESKTOP = 0.075;
const CONCAVE_STRENGTH_MOBILE = 0.075;

const VERTEX_SHADER_SRC = `
attribute vec2 aPos;
varying vec2 vUv;

void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uContentTex;
uniform vec2 uResolution;
uniform float uTime;
uniform float uStrength;
uniform vec3 uTermColor;
uniform float uNoiseAmt;
uniform vec4 uCursorRect;
uniform float uCursorOn;
uniform float uCursorGlow;

// Exact symmetrical concave curved screen inverse projection (from CurvedHeroCanvas.jsx)
vec2 applyConcaveCurve(vec2 uv, float k) {
  vec2 p = uv * 2.0 - 1.0;
  float r2 = dot(p, p);
  float factor = 2.0 / (1.0 + sqrt(1.0 + 4.0 * k * r2));
  return (p * factor) * 0.5 + 0.5;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 wUv = applyConcaveCurve(vUv, uStrength);

  // Dark phosphor concave base
  vec2 centerDelta = vUv - vec2(0.5);
  float centerDist = length(centerDelta);
  vec3 bg = mix(uTermColor * 0.055 + vec3(0.015, 0.022, 0.019), vec3(0.012, 0.016, 0.014), smoothstep(0.0, 0.88, centerDist));

  vec4 content = vec4(0.0);
  if (wUv.x >= 0.0 && wUv.x <= 1.0 && wUv.y >= 0.0 && wUv.y <= 1.0) {
    content = texture2D(uContentTex, wUv);
  }

  vec3 color = content.rgb + bg * (1.0 - content.a);

  // GPU-composited blinking phosphor cursor (eliminates 2D repaints & texImage2D uploads on idle blink)
  if (uCursorOn > 0.5 && uCursorRect.z > uCursorRect.x && uCursorRect.w > uCursorRect.y) {
    vec2 pxPos = wUv * uResolution;
    vec2 cMin = uCursorRect.xy * uResolution;
    vec2 cMax = uCursorRect.zw * uResolution;
    vec2 d = max(max(cMin - pxPos, pxPos - cMax), vec2(0.0));
    float dist = length(d);
    if (dist <= 0.5) {
      color = uTermColor;
    } else if (uCursorGlow > 0.5) {
      float sigma = uCursorGlow * 0.5;
      float glow = exp(-(dist * dist) / (2.0 * sigma * sigma)) * 0.48;
      color += uTermColor * glow;
    }
  }

  // Subtle analog noise texture (curved across the screen, no scanlines or diagonal lines)
  float tStep = floor(uTime * 10.0);
  float grain = (hash12(floor(gl_FragCoord.xy * 0.85) + vec2(tStep * 17.3, tStep * 9.7)) - 0.5) * uNoiseAmt;
  color += vec3(grain);

  // Symmetrical concave optical depth shading & subtle top/bottom glass sheen (no hard borders)
  vec2 p = vUv * 2.0 - 1.0;
  float edgeDist = length(p);
  float vignette = smoothstep(0.58, 1.44, edgeDist);
  color *= (1.0 - vignette * 0.42);

  float topSheen = exp(-pow((vUv.y - 0.03) * 14.0, 2.0)) * (1.0 - abs(p.x) * 0.45) * 0.035;
  float botSheen = exp(-pow((vUv.y - 0.97) * 14.0, 2.0)) * (1.0 - abs(p.x) * 0.45) * 0.022;
  color += vec3(topSheen + botSheen);

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

// Exact JS mirror of GLSL applyConcaveCurve for pinpoint hit-testing on the warped screen
function applyConcaveCurveJS(u, v, k) {
  const px = u * 2 - 1;
  const py = v * 2 - 1;
  const r2 = px * px + py * py;
  const factor = 2 / (1 + Math.sqrt(1 + 4 * k * r2));
  return {
    x: (px * factor) * 0.5 + 0.5,
    y: (py * factor) * 0.5 + 0.5
  };
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('DevCurvedScreen shader error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error('DevCurvedScreen program error:', gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function parseRgb(rgbString) {
  const parts = (rgbString || '57, 255, 110').split(',').map((n) => parseInt(n.trim(), 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return [57, 255, 110];
  return parts;
}

function wrapLines(ctx, text, maxWidth) {
  if (!text) return [];
  const paragraphs = String(text).split(/\r?\n/);
  const out = [];
  for (const para of paragraphs) {
    if (!para.trim()) {
      out.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) out.push(current);
        // Handle single very long token cleanly
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              out.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) out.push(current);
  }
  return out;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawImageCover(ctx, img, x, y, w, h, radius = 4) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) * 0.5;
  const sy = (ih - sh) * 0.5;

  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

function DevCurvedScreen({
  isLoading,
  language,
  typedCommand,
  typedTitle,
  activeTitle,
  animPhase,
  contentVisible,
  metaParts,
  description,
  liveUrl,
  repoUrl,
  imageUrl,
  slideCounter,
  termColor,
  termRgb,
  slideKey,
  onPrevSlide,
  onNextSlide,
  onZoomImage
}) {
  const glCanvasRef = useRef(null);
  const contentCanvasRef = useRef(null);
  const canvasRectRef = useRef(null);
  const hitRegionsRef = useRef([]);
  const hoveredIdRef = useRef(null);
  const scrollYRef = useRef(0);
  const maxScrollRef = useRef(0);
  const velocityRef = useRef(0);
  const isPointerDownRef = useRef(false);
  const dragMovedRef = useRef(false);
  const startPointerYRef = useRef(0);
  const lastPointerYRef = useRef(0);
  const lastPointerTimeRef = useRef(0);
  const dirtyRef = useRef(true);
  const loadedImageRef = useRef({ url: '', img: null, status: 'idle' });
  const fontLoadedTickRef = useRef(0);
  const [fontsVersion, setFontsVersion] = useState(0);
  const [imageVersion, setImageVersion] = useState(0);

  // Latest props snapshot for the draw routine
  const propsRef = useRef(null);
  propsRef.current = {
    isLoading,
    language,
    typedCommand,
    typedTitle,
    activeTitle,
    animPhase,
    contentVisible,
    metaParts,
    description,
    liveUrl,
    repoUrl,
    imageUrl,
    slideCounter,
    termColor,
    termRgb,
    onPrevSlide,
    onNextSlide,
    onZoomImage
  };

  // Mark texture dirty whenever props change
  useEffect(() => {
    dirtyRef.current = true;
  }, [
    isLoading,
    language,
    typedCommand,
    typedTitle,
    activeTitle,
    animPhase,
    contentVisible,
    metaParts,
    description,
    liveUrl,
    repoUrl,
    imageUrl,
    slideCounter,
    termColor,
    termRgb,
    fontsVersion,
    imageVersion
  ]);

  // Reset scroll to top on slide change
  useEffect(() => {
    scrollYRef.current = 0;
    velocityRef.current = 0;
    dirtyRef.current = true;
  }, [slideKey]);

  // Ensure JetBrains Mono regular/medium/bold weights download and trigger crisp canvas repaint
  useEffect(() => {
    if (typeof document !== 'undefined' && document.fonts) {
      Promise.allSettled([
        document.fonts.load('400 16px "JetBrains Mono"'),
        document.fonts.load('500 16px "JetBrains Mono"'),
        document.fonts.load('700 36px "JetBrains Mono"'),
        document.fonts.ready
      ]).then(() => {
        fontLoadedTickRef.current += 1;
        setFontsVersion((v) => v + 1);
      });
    }
  }, []);

  // Load current slide screenshot with CORS enabled for WebGL texture upload
  useEffect(() => {
    if (!imageUrl) {
      loadedImageRef.current = { url: '', img: null, status: 'idle' };
      setImageVersion((v) => v + 1);
      return;
    }

    if (loadedImageRef.current.url === imageUrl && loadedImageRef.current.status === 'ready') {
      return;
    }

    let cancelled = false;
    loadedImageRef.current = { url: imageUrl, img: null, status: 'loading' };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (cancelled) return;
      loadedImageRef.current = { url: imageUrl, img, status: 'ready' };
      setImageVersion((v) => v + 1);
    };
    img.onerror = () => {
      if (cancelled) return;
      loadedImageRef.current = { url: imageUrl, img: null, status: 'error' };
      setImageVersion((v) => v + 1);
    };
    img.src = imageUrl;

    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  // Main WebGL + 2D Texture Render Loop
  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    if (!glCanvas) return;

    const glOpts = { alpha: false, antialias: false, depth: false, stencil: false };
    const gl =
      glCanvas.getContext('webgl2', glOpts) ||
      glCanvas.getContext('webgl', glOpts);
    if (!gl) return;

    const program = createProgram(gl, VERTEX_SHADER_SRC, FRAGMENT_SHADER_SRC);
    if (!program) return;
    gl.useProgram(program);

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const loc = {
      uContentTex: gl.getUniformLocation(program, 'uContentTex'),
      uResolution: gl.getUniformLocation(program, 'uResolution'),
      uTime: gl.getUniformLocation(program, 'uTime'),
      uStrength: gl.getUniformLocation(program, 'uStrength'),
      uTermColor: gl.getUniformLocation(program, 'uTermColor'),
      uNoiseAmt: gl.getUniformLocation(program, 'uNoiseAmt'),
      uCursorRect: gl.getUniformLocation(program, 'uCursorRect'),
      uCursorOn: gl.getUniformLocation(program, 'uCursorOn'),
      uCursorGlow: gl.getUniformLocation(program, 'uCursorGlow')
    };

    const contentTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, contentTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(loc.uContentTex, 0);

    const contentCanvas = document.createElement('canvas');
    contentCanvasRef.current = contentCanvas;
    const ctx = contentCanvas.getContext('2d');
    if (!ctx) {
      gl.deleteTexture(contentTex);
      gl.deleteBuffer(quadBuf);
      gl.deleteProgram(program);
      return;
    }

    let disposed = false;
    let viewW = 1;
    let viewH = 1;
    let dpr = 1;
    let lastCursorVisible = false;
    let cursorState = { rect: [0, 0, 0, 0], alwaysOn: false, glow: 0, hasCursor: false };
    let sizeReady = false;
    let hasDrawnFrame = false;
    let lastNoiseStep = -1;
    let cachedRgbKey = '';
    let cachedRgb = [57, 255, 110];

    const reducedMotionMQ =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let prefersReduced = Boolean(reducedMotionMQ?.matches);
    const onReducedMotionChange = (e) => {
      prefersReduced = e.matches;
      dirtyRef.current = true;
    };
    reducedMotionMQ?.addEventListener?.('change', onReducedMotionChange);

    const onContextLost = (e) => {
      e.preventDefault();
      disposed = true;
    };
    glCanvas.addEventListener('webglcontextlost', onContextLost, false);

    const syncCanvasSize = () => {
      if (disposed) return false;
      const rect = glCanvas.getBoundingClientRect();
      canvasRectRef.current = rect;
      if (rect.width < 10 || rect.height < 10) {
        sizeReady = false;
        return false;
      }

      viewW = Math.round(rect.width);
      viewH = Math.round(rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      const pw = Math.round(viewW * dpr);
      const ph = Math.round(viewH * dpr);
      if (
        glCanvas.width !== pw ||
        glCanvas.height !== ph ||
        contentCanvas.width !== pw ||
        contentCanvas.height !== ph
      ) {
        glCanvas.width = pw;
        glCanvas.height = ph;
        contentCanvas.width = pw;
        contentCanvas.height = ph;
        gl.viewport(0, 0, gl.drawingBufferWidth || pw, gl.drawingBufferHeight || ph);
        dirtyRef.current = true;
      }
      sizeReady = true;
      return true;
    };

    const paintTerminalTexture = () => {
      const p = propsRef.current;
      if (!p || !ctx) return;

      cursorState = { rect: [0, 0, 0, 0], alwaysOn: false, glow: 0, hasCursor: false };
      const setCursor = (cx, cy, cw, ch, alwaysOn, glow) => {
        if (viewW <= 0 || viewH <= 0) return;
        cursorState = {
          rect: [cx / viewW, cy / viewH, (cx + cw) / viewW, (cy + ch) / viewH],
          alwaysOn,
          glow,
          hasCursor: true
        };
      };

      const isMobile = viewW <= 960;
      const strength = isMobile ? CONCAVE_STRENGTH_MOBILE : CONCAVE_STRENGTH_DESKTOP;
      const [r, g, b] = parseRgb(p.termRgb);
      const rgba = (a) => `rgba(${r}, ${g}, ${b}, ${a})`;
      const brightColor = `rgb(${Math.min(255, Math.round(r * 0.72 + 255 * 0.28))}, ${Math.min(255, Math.round(g * 0.72 + 255 * 0.28))}, ${Math.min(255, Math.round(b * 0.72 + 255 * 0.28))})`;
      const mono = '"JetBrains Mono", "Fira Code", "Ubuntu Mono", monospace';
      const hovered = hoveredIdRef.current;

      // Exact visible curved-safe horizontal & vertical margins matching applyConcaveCurve,
      // plus generous extra breathing room so text never overflows or clips on any screen size.
      const cornerFactor = 2 / (1 + Math.sqrt(1 + 8 * strength));
      const cornerMarginX = ((1 - cornerFactor) * 0.5) * viewW;
      const cornerMarginY = ((1 - cornerFactor) * 0.5) * viewH;

      const minPadX = isMobile
        ? Math.max(Math.ceil(cornerMarginX) + 26, Math.round(viewW * 0.105))
        : Math.max(Math.ceil(cornerMarginX) + 60, Math.round(viewW * 0.11));
      const maxContentW = isMobile ? viewW - minPadX * 2 : Math.min(viewW - minPadX * 2, 1220);
      const contentW = Math.max(180, maxContentW);
      const padX = Math.round((viewW - contentW) * 0.5);
      const padTop = isMobile
        ? Math.max(Math.ceil(cornerMarginY) + 24, 34)
        : Math.max(Math.ceil(cornerMarginY) + 32, 44);
      const padBottom = isMobile
        ? Math.max(Math.ceil(cornerMarginY) + 155, 180)
        : Math.max(Math.ceil(cornerMarginY) + 115, 130);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewW, viewH);

      const hits = [];

      if (p.isLoading) {
        ctx.font = `400 15px ${mono}`;
        ctx.fillStyle = rgba(0.8);
        ctx.textBaseline = 'middle';
        const txt = p.language === 'ES' ? '$ cargando dev...' : '$ loading dev...';
        const tw = ctx.measureText(txt).width;
        ctx.fillText(txt, (viewW - tw) * 0.5, viewH * 0.45);
        setCursor((viewW + tw) * 0.5 + 4, viewH * 0.45 - 8, 8, 16, false, 0);
        hitRegionsRef.current = hits;
        maxScrollRef.current = 0;
        ctx.restore();
        return;
      }

      const drawLinkBtn = (id, label, x, y, isPrimary, isFloating) => {
        const fontSize = isMobile ? 12.5 : 13;
        ctx.font = `${isPrimary ? 600 : 400} ${fontSize}px ${mono}`;
        const iconW = 13;
        const textW = ctx.measureText(label).width;
        const isHover = hovered === id;

        if (isPrimary) {
          const padH = 12;
          const padV = 7;
          const bw = iconW + 6 + textW + padH * 2;
          const bh = fontSize + padV * 2;

          ctx.save();
          if (isFloating) {
            ctx.fillStyle = isHover ? p.termColor : 'rgba(4, 8, 6, 0.84)';
          } else {
            ctx.fillStyle = isHover ? p.termColor : rgba(0.14);
          }
          ctx.shadowColor = rgba(isHover ? 0.65 : 0.34);
          ctx.shadowBlur = isHover ? 18 : 12;
          ctx.fillRect(x, y, bw, bh);

          ctx.strokeStyle = isHover ? p.termColor : rgba(0.85);
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1);

          ctx.shadowColor = isHover ? 'transparent' : rgba(0.65);
          ctx.shadowBlur = isHover ? 0 : 8;
          ctx.fillStyle = isHover ? '#040605' : brightColor;
          ctx.textBaseline = 'middle';
          const cy = y + bh * 0.5;
          // Crisp external-link arrow glyph
          ctx.fillText('↗', x + padH, cy + 0.5);
          ctx.fillText(label, x + padH + iconW + 4, cy + 0.5);
          ctx.restore();

          return { x, y, w: bw, h: bh };
        }

        // Secondary inline link (source)
        const bw = iconW + 4 + textW;
        const bh = fontSize + 10;
        ctx.save();
        ctx.fillStyle = isHover ? p.termColor : rgba(0.84);
        ctx.shadowColor = isHover ? rgba(0.6) : 'transparent';
        ctx.shadowBlur = isHover ? 10 : 0;
        ctx.textBaseline = 'middle';
        ctx.fillText('⌘', x, y + bh * 0.5);
        ctx.fillText(label, x + iconW + 2, y + bh * 0.5);
        ctx.strokeStyle = isHover ? p.termColor : rgba(0.38);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y + bh - 2);
        ctx.lineTo(x + bw, y + bh - 2);
        ctx.stroke();
        ctx.restore();

        return { x: x - 4, y: y - 4, w: bw + 8, h: bh + 8 };
      };

      const drawMediaSlot = (mx, my, mw, mh, includeFloatingLive) => {
        const imgState = loadedImageRef.current;
        const hasImage = Boolean(p.imageUrl && imgState.url === p.imageUrl && imgState.status === 'ready' && imgState.img);

        ctx.save();
        drawRoundedRectPath(ctx, mx, my, mw, mh, 5);
        ctx.fillStyle = hasImage ? 'rgba(0, 0, 0, 0.35)' : rgba(0.02);
        ctx.fill();

        if (p.contentVisible) {
          if (hasImage) {
            drawImageCover(ctx, imgState.img, mx, my, mw, mh, 5);
            hits.push({
              id: 'screenshot',
              x: mx,
              y: my,
              w: mw,
              h: mh,
              cursor: 'zoom-in',
              action: () => p.onZoomImage?.(p.imageUrl)
            });
          } else {
            ctx.font = `400 13px ${mono}`;
            ctx.fillStyle = rgba(0.45);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const label = p.imageUrl
              ? p.language === 'ES'
                ? '[ cargando captura... ]'
                : '[ loading screenshot... ]'
              : p.language === 'ES'
                ? '[ captura ]'
                : '[ screenshot ]';
            ctx.fillText(label, mx + mw * 0.5, my + mh * 0.5);
            ctx.textAlign = 'left';
          }
        }

        // Smooth anti-aliased subtle rim
        drawRoundedRectPath(ctx, mx + 0.5, my + 0.5, mw - 1, mh - 1, 5);
        if (!hasImage) ctx.setLineDash([5, 5]);
        ctx.strokeStyle = rgba(0.26);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Mobile-only floating live/ver app button on bottom-right of image preview card
        if (includeFloatingLive && p.contentVisible && p.liveUrl) {
          const liveLabel = p.language === 'ES' ? 'ver app' : 'live';
          ctx.font = `600 12.5px ${mono}`;
          const estW = 13 + 6 + ctx.measureText(liveLabel).width + 24;
          const estH = 12.5 + 14;
          const fx = mx + mw - estW - 12;
          const fy = my + mh - estH - 12;
          const box = drawLinkBtn('live-mobile', liveLabel, fx, fy, true, true);
          hits.push({
            id: 'live-mobile',
            ...box,
            cursor: 'pointer',
            action: () => window.open(p.liveUrl, '_blank', 'noopener,noreferrer')
          });
        }
      };

      const drawPager = (px, py) => {
        const btnSize = 36;
        const countW = 76;

        // Left arrow
        const prevHover = hovered === 'prev';
        ctx.save();
        ctx.fillStyle = prevHover ? p.termColor : 'transparent';
        ctx.strokeStyle = prevHover ? p.termColor : rgba(0.42);
        ctx.lineWidth = 1;
        drawRoundedRectPath(ctx, px + 0.5, py + 0.5, btnSize - 1, btnSize - 1, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = prevHover ? '#040605' : p.termColor;
        ctx.font = `700 15px ${mono}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('‹', px + btnSize * 0.5, py + btnSize * 0.5 + 0.5);
        ctx.restore();

        hits.push({
          id: 'prev',
          x: px - 4,
          y: py - 4,
          w: btnSize + 8,
          h: btnSize + 8,
          cursor: 'pointer',
          action: () => p.onPrevSlide?.()
        });

        // Slide counter
        ctx.save();
        ctx.font = `400 13.5px ${mono}`;
        ctx.fillStyle = rgba(0.88);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.slideCounter, px + btnSize + countW * 0.5, py + btnSize * 0.5 + 0.5);
        ctx.restore();

        // Right arrow
        const rx = px + btnSize + countW;
        const nextHover = hovered === 'next';
        ctx.save();
        ctx.fillStyle = nextHover ? p.termColor : 'transparent';
        ctx.strokeStyle = nextHover ? p.termColor : rgba(0.42);
        ctx.lineWidth = 1;
        drawRoundedRectPath(ctx, rx + 0.5, py + 0.5, btnSize - 1, btnSize - 1, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = nextHover ? '#040605' : p.termColor;
        ctx.font = `700 15px ${mono}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('›', rx + btnSize * 0.5, py + btnSize * 0.5 + 0.5);
        ctx.restore();

        hits.push({
          id: 'next',
          x: rx - 4,
          y: py - 4,
          w: btnSize + 8,
          h: btnSize + 8,
          cursor: 'pointer',
          action: () => p.onNextSlide?.()
        });

        return btnSize;
      };

      const drawPromptAndTitle = (x, startY, colW) => {
        let y = startY;

        // Prompt + typed command
        const promptSize = isMobile ? 13 : Math.min(15.5, Math.max(13, viewW * 0.011));
        const promptLH = Math.round(promptSize * 1.5);
        const prefix = 'violet@paths:~/dev$ ';
        const fullPromptLine = prefix + (p.typedCommand || '');
        ctx.font = `500 ${promptSize}px ${mono}`;
        const promptLines = wrapLines(ctx, fullPromptLine, colW - 14);

        ctx.save();
        ctx.textBaseline = 'top';
        ctx.shadowColor = rgba(0.45);
        ctx.shadowBlur = 8;
        promptLines.forEach((line, idx) => {
          if (idx === 0 && line.startsWith(prefix)) {
            ctx.fillStyle = rgba(0.65);
            ctx.fillText(prefix, x, y);
            const prefW = ctx.measureText(prefix).width;
            ctx.fillStyle = p.termColor;
            ctx.fillText(line.slice(prefix.length), x + prefW, y);
          } else {
            ctx.fillStyle = p.termColor;
            ctx.fillText(line, x, y);
          }
          if (idx === promptLines.length - 1 && p.animPhase === 'typing-cmd') {
            const lw = ctx.measureText(line).width;
            setCursor(x + lw + 3, y + 1, Math.round(promptSize * 0.55), promptSize, true, 8);
          }
          y += promptLH;
        });
        ctx.restore();

        y += isMobile ? 10 : 14;

        // Slide Title
        const titleSize = isMobile
          ? Math.min(30, Math.max(22, Math.round(viewW * 0.068)))
          : Math.min(44, Math.max(28, Math.round(viewW * 0.03)));
        const titleLH = Math.round(titleSize * 1.18);
        const shownTitle = p.typedTitle || (p.animPhase === 'idle' ? p.activeTitle : '');
        ctx.font = `700 ${titleSize}px ${mono}`;
        const titleLines = shownTitle ? wrapLines(ctx, shownTitle, colW - 18) : [''];

        ctx.save();
        ctx.textBaseline = 'top';
        ctx.fillStyle = p.termColor;
        ctx.shadowColor = rgba(0.5);
        ctx.shadowBlur = 14;
        titleLines.forEach((line, idx) => {
          ctx.fillText(line, x, y);
          if (idx === titleLines.length - 1 && p.animPhase !== 'typing-cmd') {
            const lw = ctx.measureText(line).width;
            setCursor(
              x + lw + 4,
              y + Math.round(titleSize * 0.08),
              Math.round(titleSize * 0.5),
              Math.round(titleSize * 0.88),
              p.animPhase === 'typing-title',
              14
            );
          }
          y += titleLH;
        });
        ctx.restore();

        return y;
      };

      const drawDetails = (x, startY, colW, showDesktopLive) => {
        let y = startY;

        if (p.contentVisible) {
          // Meta line (year · stack)
          if (p.metaParts) {
            const metaSize = isMobile ? 12 : 13;
            const metaLH = Math.round(metaSize * 1.5);
            ctx.font = `400 ${metaSize}px ${mono}`;
            const metaLines = wrapLines(ctx, p.metaParts, colW);
            ctx.save();
            ctx.fillStyle = rgba(0.64);
            ctx.textBaseline = 'top';
            for (const line of metaLines) {
              ctx.fillText(line, x, y);
              y += metaLH;
            }
            ctx.restore();
            y += 12;
          }

          // Description
          const descText =
            p.description ||
            (p.language === 'ES'
              ? 'Agrega una breve descripción de este proyecto en /admin.'
              : 'Add a brief description for this project in /admin.');
          const descSize = isMobile ? 14 : Math.min(16, Math.max(14, Math.round(viewW * 0.011)));
          const descLH = Math.round(descSize * 1.72);
          ctx.font = `400 ${descSize}px ${mono}`;
          const descLines = wrapLines(ctx, descText, colW);

          ctx.save();
          ctx.fillStyle = rgba(0.92);
          ctx.shadowColor = rgba(0.2);
          ctx.shadowBlur = 6;
          ctx.textBaseline = 'top';
          for (const line of descLines) {
            if (line) ctx.fillText(line, x, y);
            y += descLH;
          }
          ctx.restore();

          // Links row
          const hasLiveInline = showDesktopLive && Boolean(p.liveUrl);
          const hasRepo = Boolean(p.repoUrl);
          if (hasLiveInline || hasRepo) {
            y += 14;
            let lx = x;
            let rowH = 0;
            if (hasLiveInline) {
              const liveLabel = p.language === 'ES' ? 'ver app' : 'live';
              const box = drawLinkBtn('live-desktop', liveLabel, lx, y, true, false);
              hits.push({
                id: 'live-desktop',
                ...box,
                cursor: 'pointer',
                action: () => window.open(p.liveUrl, '_blank', 'noopener,noreferrer')
              });
              lx += box.w + 18;
              rowH = Math.max(rowH, box.h);
            }
            if (hasRepo) {
              const repoLabel = p.language === 'ES' ? 'código' : 'source';
              const repoY = hasLiveInline ? y + 4 : y;
              const box = drawLinkBtn('repo', repoLabel, lx, repoY, false, false);
              hits.push({
                id: 'repo',
                ...box,
                cursor: 'pointer',
                action: () => window.open(p.repoUrl, '_blank', 'noopener,noreferrer')
              });
              rowH = Math.max(rowH, box.h);
            }
            y += rowH;
          }
        }

        // Minimal pager (only arrows & slide counter)
        y += 22;
        const pagerH = drawPager(x, y);
        y += pagerH;

        return y;
      };

      if (isMobile) {
        // MOBILE ORDER: 1) Terminal prompt + title -> 2) Image preview card (with floating live btn) -> 3) Stack + description + source + pager
        const scrollOff = scrollYRef.current;
        let y = padTop - scrollOff;

        y = drawPromptAndTitle(padX, y, contentW);
        y += 16;

        const mediaH = Math.round(contentW * (10 / 16));
        drawMediaSlot(padX, y, contentW, mediaH, true);
        y += mediaH + 18;

        const endY = drawDetails(padX, y, contentW, false);
        const totalContentHeight = endY + scrollOff + padBottom;
        maxScrollRef.current = Math.max(0, totalContentHeight - viewH);
        if (scrollYRef.current > maxScrollRef.current) {
          scrollYRef.current = maxScrollRef.current;
        }

        // Subtle terminal scrollbar indicator on mobile when content overflows
        if (maxScrollRef.current > 8) {
          const trackTop = padTop;
          const trackH = Math.max(40, viewH - padTop - 110);
          const thumbH = Math.max(28, (viewH / totalContentHeight) * trackH);
          const thumbY = trackTop + (scrollYRef.current / maxScrollRef.current) * (trackH - thumbH);
          ctx.fillStyle = rgba(0.28);
          ctx.fillRect(viewW - Math.max(10, padX * 0.45), thumbY, 2.5, thumbH);
        }
      } else {
        // DESKTOP TWO-COLUMN LAYOUT: Left (prompt + title + stack + desc + links + pager) | Right (16:10 cover screenshot)
        const gap = Math.max(36, Math.round(contentW * 0.055));
        const leftW = Math.round((contentW - gap) * 0.48);
        const rightW = contentW - gap - leftW;
        const rightX = padX + leftW + gap;
        const mediaH = Math.min(Math.round(rightW * (10 / 16)), Math.round(viewH * 0.56));

        // Measure left height to vertically center the two-column stage cleanly
        const measureH = (() => {
          const promptSize = Math.min(15.5, Math.max(13, viewW * 0.011));
          const titleSize = Math.min(44, Math.max(28, Math.round(viewW * 0.03)));
          const descSize = Math.min(16, Math.max(14, Math.round(viewW * 0.011)));
          ctx.font = `500 ${promptSize}px ${mono}`;
          const pLines = wrapLines(ctx, 'violet@paths:~/dev$ ' + (p.typedCommand || ''), leftW - 14).length;
          ctx.font = `700 ${titleSize}px ${mono}`;
          const shownT = p.typedTitle || (p.animPhase === 'idle' ? p.activeTitle : '');
          const tLines = Math.max(1, wrapLines(ctx, shownT, leftW - 18).length);
          ctx.font = `400 ${descSize}px ${mono}`;
          const dLines = wrapLines(ctx, p.description || '', leftW).length;
          return (
            pLines * promptSize * 1.5 +
            14 +
            tLines * titleSize * 1.18 +
            (p.metaParts ? 30 : 0) +
            dLines * descSize * 1.72 +
            (p.liveUrl || p.repoUrl ? 48 : 0) +
            60
          );
        })();

        const stageH = Math.max(measureH, mediaH);
        const availH = viewH - padTop - padBottom;
        const scrollOff = scrollYRef.current;
        const topStart =
          stageH < availH
            ? padTop + Math.round((availH - stageH) * 0.45) - scrollOff
            : padTop - scrollOff;

        let leftY = drawPromptAndTitle(padX, topStart, leftW);
        leftY += 14;
        const leftEnd = drawDetails(padX, leftY, leftW, true);

        const mediaY =
          stageH < availH
            ? padTop + Math.round((availH - mediaH) * 0.45) - scrollOff
            : topStart + Math.max(0, Math.round((leftEnd - topStart - mediaH) * 0.5));
        drawMediaSlot(rightX, mediaY, rightW, mediaH, false);

        const totalContentHeight = Math.max(leftEnd, mediaY + mediaH) + scrollOff + padBottom;
        maxScrollRef.current = Math.max(0, totalContentHeight - viewH);
        if (scrollYRef.current > maxScrollRef.current) {
          scrollYRef.current = maxScrollRef.current;
        }
      }

      hitRegionsRef.current = hits;
      ctx.restore();
    };

    syncCanvasSize();
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncCanvasSize);
      ro.observe(glCanvas);
    }
    window.addEventListener('resize', syncCanvasSize, { passive: true });

    let rafId = 0;
    const startTime = performance.now();

    const renderFrame = (now) => {
      if (disposed) return;

      if (document.hidden) {
        rafId = 0;
        return;
      }

      if (!sizeReady && !syncCanvasSize()) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      // Inertial touch momentum scrolling
      if (!isPointerDownRef.current && Math.abs(velocityRef.current) > 0.25) {
        scrollYRef.current = Math.max(
          0,
          Math.min(maxScrollRef.current, scrollYRef.current + velocityRef.current)
        );
        velocityRef.current *= 0.91;
        dirtyRef.current = true;
      } else if (!isPointerDownRef.current) {
        velocityRef.current = 0;
      }

      const wasDirty = dirtyRef.current;
      if (wasDirty) {
        paintTerminalTexture();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, contentTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, contentCanvas);
        dirtyRef.current = false;
      }

      // GPU-driven blinking cursor tick (every 530ms) — zero 2D repaints or texture uploads
      const blinkOn = Math.floor((now - startTime) / 530) % 2 === 0;
      const cursorVisible = cursorState.hasCursor && (cursorState.alwaysOn || blinkOn);
      const cursorChanged = cursorVisible !== lastCursorVisible;
      if (cursorChanged) {
        lastCursorVisible = cursorVisible;
      }

      const isStaticTime = PERF_LITE || prefersReduced;
      const elapsedSec = (now - startTime) * 0.001;
      // Fragment shader quantizes uTime via floor(uTime * 10.0), so idle frames only change at 10 Hz
      const noiseStep = isStaticTime ? 0 : Math.floor(elapsedSec * 10.0);
      const noiseChanged = !isStaticTime && noiseStep !== lastNoiseStep;

      if (wasDirty || cursorChanged || !hasDrawnFrame || noiseChanged) {
        lastNoiseStep = noiseStep;
        const p = propsRef.current;
        const rgbKey = p?.termRgb || '57, 255, 110';
        if (rgbKey !== cachedRgbKey) {
          cachedRgbKey = rgbKey;
          cachedRgb = parseRgb(rgbKey);
        }
        const [r, g, b] = cachedRgb;
        const isMobile = viewW <= 960;
        const strength = isMobile ? CONCAVE_STRENGTH_MOBILE : CONCAVE_STRENGTH_DESKTOP;

        gl.uniform2f(loc.uResolution, gl.drawingBufferWidth || glCanvas.width, gl.drawingBufferHeight || glCanvas.height);
        gl.uniform1f(loc.uTime, isStaticTime ? 0.0 : elapsedSec);
        gl.uniform1f(loc.uStrength, strength);
        gl.uniform3f(loc.uTermColor, r / 255, g / 255, b / 255);
        gl.uniform1f(loc.uNoiseAmt, PERF_LITE ? 0.03 : 0.055);
        gl.uniform4f(
          loc.uCursorRect,
          cursorState.rect[0],
          cursorState.rect[1],
          cursorState.rect[2],
          cursorState.rect[3]
        );
        gl.uniform1f(loc.uCursorOn, cursorVisible ? 1.0 : 0.0);
        gl.uniform1f(loc.uCursorGlow, cursorState.glow * dpr);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        hasDrawnFrame = true;
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    const onVisibilityChange = () => {
      if (!document.hidden && !disposed && !rafId) {
        dirtyRef.current = true;
        rafId = requestAnimationFrame(renderFrame);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionMQ?.removeEventListener?.('change', onReducedMotionChange);
      glCanvas.removeEventListener('webglcontextlost', onContextLost, false);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', syncCanvasSize);
      contentCanvas.width = 0;
      contentCanvas.height = 0;
      gl.deleteTexture(contentTex);
      gl.deleteBuffer(quadBuf);
      gl.deleteProgram(program);
    };
  }, []);

  // Project a client pointer coordinate into the exact curved-screen texture pixel space
  const hitTestClientPoint = (clientX, clientY) => {
    const canvas = glCanvasRef.current;
    if (!canvas) return null;
    const rect = canvasRectRef.current || canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const u = (clientX - rect.left) / rect.width;
    const v = (clientY - rect.top) / rect.height;
    const strength = rect.width <= 960 ? CONCAVE_STRENGTH_MOBILE : CONCAVE_STRENGTH_DESKTOP;
    const wUv = applyConcaveCurveJS(u, v, strength);
    const wx = wUv.x * rect.width;
    const wy = wUv.y * rect.height;

    const hits = hitRegionsRef.current;
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      if (wx >= h.x && wx <= h.x + h.w && wy >= h.y && wy <= h.y + h.h) {
        return h;
      }
    }
    return null;
  };

  const handlePointerEnter = () => {
    const canvas = glCanvasRef.current;
    if (canvas) {
      canvasRectRef.current = canvas.getBoundingClientRect();
    }
  };

  // Pointer & wheel scrolling + pinpoint click/tap handling
  const handlePointerDown = (e) => {
    const canvas = glCanvasRef.current;
    if (canvas) {
      canvasRectRef.current = canvas.getBoundingClientRect();
    }
    if (!e.isPrimary) return;
    isPointerDownRef.current = true;
    dragMovedRef.current = false;
    velocityRef.current = 0;
    startPointerYRef.current = e.clientY;
    lastPointerYRef.current = e.clientY;
    lastPointerTimeRef.current = performance.now();
  };

  const handlePointerMove = (e) => {
    const canvas = glCanvasRef.current;
    if (!canvas) return;

    if (isPointerDownRef.current && e.isPrimary) {
      const totalDy = Math.abs(e.clientY - startPointerYRef.current);
      if (totalDy > 10) {
        dragMovedRef.current = true;
      }
      if (dragMovedRef.current && maxScrollRef.current > 0) {
        const dy = lastPointerYRef.current - e.clientY;
        scrollYRef.current = Math.max(0, Math.min(maxScrollRef.current, scrollYRef.current + dy));
        const dt = Math.max(8, performance.now() - lastPointerTimeRef.current);
        velocityRef.current = (dy / dt) * 16;
        lastPointerYRef.current = e.clientY;
        lastPointerTimeRef.current = performance.now();
        dirtyRef.current = true;
      }
      return;
    }

    // Desktop hover cursor & button highlight
    if (e.pointerType !== 'touch') {
      const hit = hitTestClientPoint(e.clientX, e.clientY);
      const nextHover = hit ? hit.id : null;
      canvas.style.cursor = hit ? hit.cursor : 'default';
      if (hoveredIdRef.current !== nextHover) {
        hoveredIdRef.current = nextHover;
        dirtyRef.current = true;
      }
    }
  };

  const handlePointerUp = (e) => {
    if (!e.isPrimary) return;
    isPointerDownRef.current = false;
  };

  const handlePointerLeave = () => {
    isPointerDownRef.current = false;
    if (hoveredIdRef.current !== null) {
      hoveredIdRef.current = null;
      dirtyRef.current = true;
    }
  };

  const handleClick = (e) => {
    if (dragMovedRef.current) {
      dragMovedRef.current = false;
      return;
    }
    const hit = hitTestClientPoint(e.clientX, e.clientY);
    if (hit && typeof hit.action === 'function') {
      hit.action();
    }
  };

  const handleWheel = (e) => {
    if (maxScrollRef.current <= 0) return;
    scrollYRef.current = Math.max(0, Math.min(maxScrollRef.current, scrollYRef.current + e.deltaY));
    velocityRef.current = 0;
    dirtyRef.current = true;
  };

  return (
    <canvas
      ref={glCanvasRef}
      className="dev-curved-webgl-canvas"
      onPointerEnter={handlePointerEnter}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      onWheel={handleWheel}
      aria-label={activeTitle}
    />
  );
}

export default React.memo(DevCurvedScreen);
