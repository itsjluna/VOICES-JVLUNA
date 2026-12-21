import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  FaPenFancy,
  FaTimes,
  FaIdCard,
  FaArrowRight,
  FaPlay
} from 'react-icons/fa';
import { FiHeart, FiMessageCircle, FiShare2 } from 'react-icons/fi';
import api from '../../api';
import { PERF_LITE } from '../../perf';
import { useLanguage } from '../../contexts/LanguageContext';
import PageWrapper from '../PageWrapper';
import BackButton from '../BackButton';
import Polaroid from '../Polaroid';
import PostIt from '../PostIt';
import CDJewelCase from '../CDJewelCase';
import ScatteredItem from '../ScatteredItem';
import './AboutView.css';

const isHoverSupported = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;

const BELOVED_ARTISTS = [
  { name: 'Low Roar', id: 475538413 },
  { name: 'Chappell Roan', id: 1264818718 },
  { name: 'Laufey', id: 1504424880 },
  { name: 'Clairo', id: 1187613837 },
  { name: 'Charli XCX', id: 432942256 },
  { name: 'Lorde', id: 602767352 },
  { name: 'Lana Del Rey', id: 464296584 },
  { name: 'Susanne Sundfør', id: 203460080 },
  { name: 'Alice Phoebe Lou', id: 670236358 },
  { name: 'Midnight Generation', id: 1036865731 },
  { name: 'Taylor Swift', id: 159260351 },
  { name: 'Lady Gaga', id: 277293880 }
];

const CURATED_DESK_ITEMS = [
  { file: 'camera.webp', titleEn: 'Sony DSC-V1', titleEs: 'Sony DSC-V1', descEn: 'Vintage digital camera.', descEs: 'Cámara digital antigua.', scaleMod: 0.9 },
  { file: 'coffee.webp', titleEn: 'Black Coffee', titleEs: 'Café Negro', descEn: 'Fuel for late-night writing.', descEs: 'Combustible para escribir de madrugada.', scaleMod: 0.85 },
  { file: 'dualsense.webp', titleEn: 'DualSense', titleEs: 'DualSense', descEn: 'Game design inspiration.', descEs: 'Inspiración de diseño de juegos.', scaleMod: 0.9 },
  { file: 'pen.webp', titleEn: 'Zebra Pen', titleEs: 'Pluma Zebra', descEn: 'Steel ballpoint ink.', descEs: 'Tinta de bolígrafo de acero.', scaleMod: 0.85 },
  { file: 'vynilplayer.webp', titleEn: 'Record Player', titleEs: 'Tocadiscos', descEn: 'Turntable and needle.', descEs: 'Plato y aguja.', scaleMod: 0.9 },
  { file: 'hummingbird.webp', titleEn: 'Hummingbird', titleEs: 'Colibrí', descEn: 'Iridescent green feathers.', descEs: 'Plumas verdes iridiscentes.', scaleMod: 0.85 },
  { file: 'magnolia.webp', titleEn: 'Magnolia', titleEs: 'Magnolia', descEn: 'Smooth white petals.', descEs: 'Pétalos blancos suaves.', scaleMod: 0.85 },
  { file: 'origami.webp', titleEn: 'Origami Bunny', titleEs: 'Conejito de Origami', descEn: 'Folded paper edges.', descEs: 'Bordes de papel doblado.', scaleMod: 0.85 },
  { file: 'lgbtflag.webp', titleEn: 'Pride Flag', titleEs: 'Bandera del Orgullo', descEn: 'Colored fabric.', descEs: 'Tela de colores.', scaleMod: 0.85 },
  { file: 'rubik.webp', titleEn: "Rubik's Cube", titleEs: 'Cubo Rubik', descEn: 'Colored plastic squares.', descEs: 'Cuadrados de plástico de colores.', scaleMod: 0.8 }
];

const ABOUT_QUOTES_1 = [
  { quoteEn: 'The only way out is art.', quoteEs: 'La única salida es el arte.', author: 'PATHS' },
  { quoteEn: 'I want to create things that people will remember forever.', quoteEs: 'Quiero crear cosas que la gente recuerde para siempre.', author: 'Hideo Kojima' }
];

const ABOUT_QUOTES_2 = [
  { quoteEn: 'Building the future and keeping the past alive are one and the same thing.', quoteEs: 'Construir el futuro y mantener vivo el pasado son la misma cosa.', author: 'Hideo Kojima' },
  { quoteEn: 'Everything is art, even the scattered fragments left on a desk.', quoteEs: 'Todo es arte, incluso los fragmentos dispersos sobre un escritorio.', author: 'J Violet Luna' }
];

const DEFAULT_ABOUT = {
  titleEn: 'Who is J Violet Luna?',
  titleEs: '¿Quién es J Violet Luna?',
  subtitleEn: 'Writer, visual artist, video editor, game maker, software developer & musician.',
  subtitleEs: 'Escritora, artista visual, editora de video, desarrolladora de juegos, programadora y música.',
  bioEn: `<p>Welcome to my desk. I am <strong>J Violet Luna</strong>, a multidisciplinary artist and software builder exploring memory, emotion, and identity through whatever medium demands to be used next.</p><p><strong>PATHS</strong> began as a poetry anthology and grew into a living mixed-media archive — each room shaped with its own visual language so the container mirrors the work inside it. You can edit this biography and project summary directly from <code>/admin</code> under the <em>About</em> tab.</p>`,
  bioEs: `<p>Te doy la bienvenida a mi escritorio. Soy <strong>J Violet Luna</strong>, artista multidisciplinaria y desarrolladora de software explorando la memoria, la emoción y la identidad a través del medio que cada idea pida.</p><p><strong>PATHS</strong> nació como una antología poética y creció hasta convertirse en un archivo vivo de técnica mixta — cada sala con su propia propuesta estética para reflejar la obra que habita en ella. Puedes editar esta biografía y resumen de proyectos directamente desde <code>/admin</code> en la pestaña <em>About</em>.</p>`,
  projectsIntroEn: `<p>Here is everything I make across writing, visual art, video editing, game development, software, and music. Explore each project directly below.</p>`,
  projectsIntroEs: `<p>Aquí vive todo lo que creo entre escritura, arte visual, edición de video, videojuegos, software y música. Explora cada proyecto directamente abajo.</p>`,
  portraitImage: '',
  portraitCredit: 'J.V.L.',
  writersNoteEn: 'Every section of this site is a piece of the same conversation. Thanks for wandering through the collage.',
  writersNoteEs: 'Cada sección de este sitio es parte de la misma conversación. Gracias por perderte en este collage.',
  projectBlurbs: {
    lettersEn: 'Poetry chapters, intermissions, and personal vents written across changing seasons.',
    lettersEs: 'Capítulos de poesía, intermedios y desahogos personales escritos a través de distintas temporadas.',
    visualsEn: 'Digital paintings, drawings, and illustrations.',
    visualsEs: 'Pinturas digitales, dibujos e ilustraciones.',
    videoEn: 'My work as a video editor.',
    videoEs: 'Mi trabajo como editora de video.',
    gamesEn: 'My work in game dev, interactive experiments, and an artistic approach to the medium.',
    gamesEs: 'Mi trabajo en desarrollo de videojuegos, experimentos interactivos y un enfoque artístico hacia el medio.',
    devEn: 'Full-stack web apps, creative tools, and software engineering projects.',
    devEs: 'Aplicaciones web full-stack, herramientas creativas y proyectos de ingeniería de software.',
    musicEn: 'Original music production, singles, sound experiments, and DJ sets.',
    musicEs: 'Producción musical original, sencillos, experimentos sonoros y sets de DJ.'
  }
};

const CD_JEWEL_ANIM = {
  initial: { opacity: 0, y: 32, rotate: -28 },
  animate: { opacity: 1, y: 0, rotate: -14 },
  transition: { delay: 0.7, duration: 0.6 }
};
const POLAROID_CONTAINER_STYLE = { margin: 0, position: 'relative', zIndex: 6 };
const EARBUDS_ANIM = {
  initial: { opacity: 0, scale: 0.85, rotate: 22 },
  animate: { opacity: 1, scale: 1, rotate: 22 },
  transition: { delay: 1.0, duration: 0.5 }
};
const POSTIT_1_STYLE = { zIndex: 8 };
const POSTIT_2_STYLE = { zIndex: 9 };

function formatRichText(text) {
  if (!text || typeof text !== 'string') return '';
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (/<[a-z][\s\S]*>/i.test(trimmed)) return trimmed;
  return trimmed
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\n/g, '<br/>')}</p>`)
    .join('');
}

function buildEmbedPreviewUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  if (!rawUrl.includes('youtube.com/embed')) return rawUrl;
  try {
    const u = new URL(rawUrl);
    u.searchParams.set('autoplay', '1');
    u.searchParams.set('mute', '1');
    u.searchParams.set('controls', '0');
    u.searchParams.set('playsinline', '1');
    u.searchParams.set('loop', '1');
    const id = u.pathname.split('/').pop();
    if (id) u.searchParams.set('playlist', id);
    return u.toString();
  } catch {
    return rawUrl;
  }
}

const AboutMixedMediaBackdrop = React.memo(function AboutMixedMediaBackdrop({ isPaused }) {
  const blooms = useMemo(() => [
    { id: 'b1', left: '14vw', top: '20vh', width: '280px', height: '240px', color: 'rgba(181, 102, 255, 0.38)', dur: '18s', delay: '0s', br: '48% 52% 57% 43% / 44% 55% 45% 56%' },
    { id: 'b2', left: '84vw', top: '26vh', width: '300px', height: '260px', color: 'rgba(135, 206, 235, 0.4)', dur: '22s', delay: '-5s', br: '55% 45% 42% 58% / 52% 48% 52% 48%' },
    { id: 'b3', left: '22vw', top: '76vh', width: '260px', height: '240px', color: 'rgba(255, 182, 193, 0.38)', dur: '20s', delay: '-9s', br: '45% 55% 50% 50% / 58% 42% 58% 42%' },
    { id: 'b4', left: '80vw', top: '78vh', width: '290px', height: '250px', color: 'rgba(152, 251, 152, 0.3)', dur: '24s', delay: '-12s', br: '50% 50% 45% 55% / 48% 52% 48% 52%' }
  ], []);

  const bubbles = useMemo(() => [
    { id: 'bub1', left: '8%', size: '34px', dur: '17s', delay: '-3s', rot: '35deg', hue: 10 },
    { id: 'bub2', left: '24%', size: '22px', dur: '21s', delay: '-11s', rot: '110deg', hue: 55 },
    { id: 'bub3', left: '52%', size: '28px', dur: '19s', delay: '-7s', rot: '75deg', hue: 140 },
    { id: 'bub4', left: '76%', size: '40px', dur: '23s', delay: '-15s', rot: '20deg', hue: 200 },
    { id: 'bub5', left: '91%', size: '24px', dur: '16s', delay: '-2s', rot: '150deg', hue: 290 }
  ], []);

  const eqBars = useMemo(() => Array.from({ length: 28 }, (_, i) => ({
    id: `eq-${i}`,
    s1: (0.18 + ((i * 37) % 35) / 100).toFixed(2),
    s2: (0.35 + ((i * 53) % 55) / 100).toFixed(2),
    s3: (0.12 + ((i * 19) % 28) / 100).toFixed(2),
    dur: (1.7 + ((i * 29) % 18) / 10).toFixed(2)
  })), []);

  if (PERF_LITE) return null;

  return (
    <div className={`about-backdrop ${isPaused ? 'about-paused' : ''}`} aria-hidden="true">
      {blooms.map((b) => (
        <div
          key={b.id}
          className="about-watercolor-bloom"
          style={{ left: b.left, top: b.top, width: b.width, height: b.height, borderRadius: b.br, '--bloom-color': b.color, '--dur': b.dur, animationDelay: b.delay }}
        />
      ))}
      {bubbles.map((bub) => (
        <div
          key={bub.id}
          className="about-aero-bubble"
          style={{ left: bub.left, width: bub.size, height: bub.size, '--dur': bub.dur, animationDelay: bub.delay, '--iri-rot': bub.rot, '--iri-hue': bub.hue }}
        />
      ))}
      <img src="/games/graphics/y2kstar.webp" alt="" loading="lazy" decoding="async" className="about-y2k-charm" style={{ top: '14%', right: '5%', width: '56px', '--rot': '14deg', '--dur': '8s' }} />
      <img src="/games/graphics/y2kshine.webp" alt="" loading="lazy" decoding="async" className="about-y2k-charm" style={{ bottom: '22%', left: '4%', width: '48px', '--rot': '-18deg', '--dur': '10s' }} />
      <div className="about-social-bubble is-blue" style={{ top: '28%', left: '3%', '--rot': '-6deg', '--dur': '11s' }}>
        the only way out is art
      </div>
      <div className="about-social-bubble is-gray" style={{ bottom: '28%', right: '4%', '--rot': '5deg', '--dur': '13s' }}>
        mixed media archive ✨
      </div>
      <div className="about-eq-stage">
        <div className="about-eq-fade">
          {eqBars.map((bar) => (
            <div key={bar.id} className="about-eq-bar" style={{ '--s1': bar.s1, '--s2': bar.s2, '--s3': bar.s3, '--dur': `${bar.dur}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
});

function generateAboutDesk() {
  const pool = [...CURATED_DESK_ITEMS].sort(() => Math.random() - 0.5).slice(0, 3);
  const q1 = ABOUT_QUOTES_1[Math.floor(Math.random() * ABOUT_QUOTES_1.length)];
  const q2 = ABOUT_QUOTES_2[Math.floor(Math.random() * ABOUT_QUOTES_2.length)];
  return { pool, q1, q2 };
}

function AboutView() {
  const { language } = useLanguage();
  const [showNote, setShowNote] = useState(false);
  const [albumDecoration, setAlbumDecoration] = useState(null);
  const [isMobileView, setIsMobileView] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 960);
  const [isTabHidden, setIsTabHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  const [visualPreviewIdx, setVisualPreviewIdx] = useState(0);
  const [videoPreviewIdx, setVideoPreviewIdx] = useState(0);

  const { data: aboutData, isLoading } = useQuery({
    queryKey: ['about'],
    queryFn: async () => {
      const res = await api.get('/about', { ignoreGlobalError: true });
      return res.data || {};
    },
    retry: false
  });

  const { data: visualsList = [] } = useQuery({
    queryKey: ['visuals'],
    queryFn: async () => {
      const res = await api.get('/visuals', { ignoreGlobalError: true });
      return Array.isArray(res.data) ? res.data : [];
    },
    retry: false
  });

  const { data: videosList = [] } = useQuery({
    queryKey: ['videos'],
    queryFn: async () => {
      const res = await api.get('/videos', { ignoreGlobalError: true });
      return Array.isArray(res.data) ? res.data : [];
    },
    retry: false
  });

  // Shuffle visuals & videos once when loaded so previews start random and loop cleanly
  const shuffledVisuals = useMemo(() => {
    const valid = visualsList.filter((v) => v && v.image);
    return [...valid].sort(() => Math.random() - 0.5);
  }, [visualsList]);

  const shuffledVideos = useMemo(() => {
    const valid = videosList.filter((v) => v && v.url);
    return [...valid].sort(() => Math.random() - 0.5);
  }, [videosList]);

  useEffect(() => {
    if (shuffledVisuals.length <= 1 || isTabHidden) return;
    const interval = setInterval(() => {
      setVisualPreviewIdx((prev) => (prev + 1) % shuffledVisuals.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [shuffledVisuals.length, isTabHidden]);

  useEffect(() => {
    if (shuffledVideos.length <= 1 || isTabHidden) return;
    const interval = setInterval(() => {
      setVideoPreviewIdx((prev) => (prev + 1) % shuffledVideos.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [shuffledVideos.length, isTabHidden]);

  const currentVisual = shuffledVisuals.length > 0 ? shuffledVisuals[visualPreviewIdx % shuffledVisuals.length] : null;
  const currentVideo = shuffledVideos.length > 0 ? shuffledVideos[videoPreviewIdx % shuffledVideos.length] : null;

  const deskSeed = useMemo(() => generateAboutDesk(), []);

  useEffect(() => {
    let timer = null;
    const handleResize = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setIsMobileView(window.innerWidth <= 960), 120);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    const onVis = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const deskItems = useMemo(() => {
    const presets = isMobileView
      ? [
          { top: '-20px', right: '-26px', width: 76, rotate: 14, zIndex: 11 },
          { bottom: '28px', left: '-30px', width: 78, rotate: -14, zIndex: 10 },
          { bottom: '-26px', left: '20px', width: 72, rotate: 8, zIndex: 12 }
        ]
      : [
          { top: '-26px', right: '-44px', width: 100, rotate: 16, zIndex: 11 },
          { bottom: '44px', left: '-54px', width: 108, rotate: -18, zIndex: 10 },
          { bottom: '-42px', left: '16px', width: 92, rotate: 10, zIndex: 12 }
        ];

    return deskSeed.pool.map((item, idx) => {
      const slot = presets[idx];
      const scaledWidth = Math.round(slot.width * (item.scaleMod || 1));
      return {
        src: `/${item.file}`,
        titleEn: item.titleEn,
        titleEs: item.titleEs,
        descEn: item.descEn,
        descEs: item.descEs,
        style: {
          position: 'absolute',
          ...(slot.top !== undefined ? { top: slot.top } : {}),
          ...(slot.bottom !== undefined ? { bottom: slot.bottom } : {}),
          ...(slot.left !== undefined ? { left: slot.left } : {}),
          ...(slot.right !== undefined ? { right: slot.right } : {}),
          width: `${scaledWidth}px`,
          zIndex: slot.zIndex
        },
        initialAnimation: {
          initial: { opacity: 0, scale: 0.82, rotate: slot.rotate },
          animate: { opacity: 1, scale: 1, rotate: slot.rotate },
          transition: { delay: 0.8 + idx * 0.14, duration: 0.5 }
        }
      };
    });
  }, [deskSeed, isMobileView]);

  const cdJewelStyle = useMemo(() => (
    isMobileView
      ? { zIndex: 14, top: '-26px', left: '-28px', transform: 'rotate(-14deg)', width: '104px', height: '104px' }
      : { zIndex: 14, top: '-36px', left: '-46px', transform: 'rotate(-14deg)', width: '132px', height: '132px' }
  ), [isMobileView]);

  const earbudsStyle = useMemo(() => (
    isMobileView
      ? { position: 'absolute', bottom: '-26px', right: '-26px', width: '88px', zIndex: 20 }
      : { position: 'absolute', bottom: '-34px', right: '-38px', width: '112px', zIndex: 20 }
  ), [isMobileView]);

  useEffect(() => {
    if (PERF_LITE) return;
    let cancelled = false;
    async function fetchRandomCD() {
      try {
        const artist = BELOVED_ARTISTS[Math.floor(Math.random() * BELOVED_ARTISTS.length)];
        const res = await api.get(`/itunes/lookup?id=${artist.id}&entity=album&limit=15`, { ignoreGlobalError: true });
        if (cancelled) return;
        const albums = (res.data?.results || []).filter((a) => {
          if (a.wrapperType !== 'collection') return false;
          const n = (a.collectionName || '').toLowerCase();
          return !n.includes('karaoke') && !n.includes('instrumental') && !n.includes('tribute');
        });
        if (albums.length === 0) return;
        const picked = albums[Math.floor(Math.random() * Math.min(albums.length, 6))];
        let previewUrl = '';
        try {
          const tracksRes = await api.get(`/itunes/lookup?id=${picked.collectionId}&entity=song`, { ignoreGlobalError: true });
          const playable = (tracksRes.data?.results || []).filter((t) => t.wrapperType === 'track' && t.previewUrl);
          if (playable.length > 0) {
            previewUrl = playable[Math.floor(Math.random() * playable.length)].previewUrl;
          }
        } catch {}
        if (!cancelled) {
          setAlbumDecoration({ ...picked, previewUrl });
        }
      } catch {
        // Non-critical decoration
      }
    }
    fetchRandomCD();
    return () => { cancelled = true; };
  }, []);

  const about = useMemo(() => {
    const d = aboutData || {};
    return {
      titleEn: d.titleEn || DEFAULT_ABOUT.titleEn,
      titleEs: d.titleEs || DEFAULT_ABOUT.titleEs,
      subtitleEn: d.subtitleEn || DEFAULT_ABOUT.subtitleEn,
      subtitleEs: d.subtitleEs || DEFAULT_ABOUT.subtitleEs,
      bioEn: d.bioEn || DEFAULT_ABOUT.bioEn,
      bioEs: d.bioEs || DEFAULT_ABOUT.bioEs,
      projectsIntroEn: d.projectsIntroEn || DEFAULT_ABOUT.projectsIntroEn,
      projectsIntroEs: d.projectsIntroEs || DEFAULT_ABOUT.projectsIntroEs,
      portraitImage: d.portraitImage || '',
      portraitCredit: d.portraitCredit || DEFAULT_ABOUT.portraitCredit,
      writersNoteEn: d.writersNoteEn || DEFAULT_ABOUT.writersNoteEn,
      writersNoteEs: d.writersNoteEs || DEFAULT_ABOUT.writersNoteEs,
      projectBlurbs: {
        ...DEFAULT_ABOUT.projectBlurbs,
        ...(d.projectBlurbs || {})
      }
    };
  }, [aboutData]);

  const postIt1Anim = useMemo(() => ({
    initial: { opacity: 0, scale: 0.85, rotate: 8, y: 0 },
    animate: { opacity: 1, scale: 1, rotate: -5, y: isMobileView ? 0 : -15 },
    transition: { delay: 0.9, duration: 0.5 }
  }), [isMobileView]);

  const postIt2Anim = useMemo(() => ({
    initial: { opacity: 0, scale: 0.85, rotate: -8, y: 0, x: 0 },
    animate: { opacity: 1, scale: 1, rotate: 6, y: isMobileView ? 12 : 95, x: isMobileView ? 0 : -28 },
    transition: { delay: 1.1, duration: 0.5 }
  }), [isMobileView]);

  const activeTitle = language === 'EN' ? about.titleEn : (about.titleEs || about.titleEn);
  const activeSubtitle = language === 'EN' ? about.subtitleEn : (about.subtitleEs || about.subtitleEn);
  const activeBioHtml = formatRichText(language === 'EN' ? about.bioEn : (about.bioEs || about.bioEn));
  const activeProjectsIntroHtml = formatRichText(language === 'EN' ? about.projectsIntroEn : (about.projectsIntroEs || about.projectsIntroEn));
  const activeWritersNote = language === 'EN' ? about.writersNoteEn : (about.writersNoteEs || about.writersNoteEn);

  const blurb = (key) => {
    const en = about.projectBlurbs[`${key}En`] || DEFAULT_ABOUT.projectBlurbs[`${key}En`];
    const es = about.projectBlurbs[`${key}Es`] || about.projectBlurbs[`${key}En`] || DEFAULT_ABOUT.projectBlurbs[`${key}Es`];
    return language === 'EN' ? en : es;
  };

  return (
    <div className="about-page-root">
      <PageWrapper
        isLoading={isLoading}
        loadingTextEn="Assembling dossier..."
        loadingTextEs="Armando dossier..."
        style={{ flex: 1, position: 'relative' }}
      >
        <AboutMixedMediaBackdrop isPaused={isTabHidden} />

        <div className="editorial-margin left">
          {language === 'EN' ? 'DOSSIER 00 — WHO IS J VIOLET LUNA' : 'DOSSIER 00 — QUIÉN ES J VIOLET LUNA'}
        </div>
        <div className="editorial-margin right">
          {language === 'EN' ? 'MIXED MEDIA — EDITION ONE' : 'TÉCNICA MIXTA — EDICIÓN UNO'}
        </div>

        <BackButton />

        <div className="book-layout">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="book-content"
            style={{ position: 'relative' }}
          >
            <h1 className="about-hero-title">{activeTitle}</h1>
            {activeSubtitle && <p className="about-hero-subtitle">{activeSubtitle}</p>}

            {/* Chapter-Style Uncropped Desk Scatter + Bio Entry */}
            <div className="about-hero-grid">
              <motion.div
                initial={{ opacity: 0, x: isMobileView ? 0 : 18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.9, delay: 0.2 }}
                className="about-book-media"
              >
                {albumDecoration && (
                  <CDJewelCase
                    coverUrl={albumDecoration.artworkUrl100}
                    artist={albumDecoration.artistName}
                    albumName={albumDecoration.collectionName}
                    previewUrl={albumDecoration.previewUrl}
                    style={cdJewelStyle}
                    initialAnimation={CD_JEWEL_ANIM}
                  />
                )}

                {about.portraitImage ? (
                  <Polaroid
                    src={about.portraitImage}
                    alt="J Violet Luna"
                    credit={about.portraitCredit}
                    containerStyle={POLAROID_CONTAINER_STYLE}
                  />
                ) : (
                  <div className="about-fallback-polaroid">
                    <div className="staple" />
                    <div className="about-fallback-frame">
                      <img src="/hummingbird.webp" alt="J Violet Luna emblem" className="about-fallback-art" />
                      <div className="about-fallback-monogram">J VIOLET LUNA</div>
                      <div className="about-fallback-caption">
                        {language === 'EN' ? 'MULTIDISCIPLINARY ARCHIVE' : 'ARCHIVO MULTIDISCIPLINARIO'}
                      </div>
                    </div>
                    {about.portraitCredit && (
                      <div className="about-polaroid-credit">{about.portraitCredit}</div>
                    )}
                  </div>
                )}

                <ScatteredItem
                  src="/earbuds.webp"
                  alt="Nothing Ear"
                  title="Nothing Ear"
                  description={language === 'EN' ? 'Transparent wireless audio.' : 'Audio inalámbrico transparente.'}
                  initialAnimation={EARBUDS_ANIM}
                  style={earbudsStyle}
                />

                {deskItems.map((dec, idx) => (
                  <ScatteredItem
                    key={dec.src + idx}
                    src={dec.src}
                    alt={(language === 'EN' ? dec.titleEn : dec.titleEs) || 'Desk object'}
                    title={language === 'EN' ? dec.titleEn : dec.titleEs}
                    description={language === 'EN' ? dec.descEn : dec.descEs}
                    initialAnimation={dec.initialAnimation}
                    style={dec.style}
                  />
                ))}

                <PostIt
                  quote={language === 'EN' ? deskSeed.q1.quoteEn : deskSeed.q1.quoteEs}
                  author={deskSeed.q1.author}
                  color="#fdfd96"
                  style={POSTIT_1_STYLE}
                  initialAnimation={postIt1Anim}
                />
                <PostIt
                  quote={language === 'EN' ? deskSeed.q2.quoteEn : deskSeed.q2.quoteEs}
                  author={deskSeed.q2.author}
                  color="#ffb7b2"
                  style={POSTIT_2_STYLE}
                  initialAnimation={postIt2Anim}
                />
              </motion.div>

              {/* Main Biography Glass Panel — Clean Description Only */}
              <motion.section
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.3 }}
                className="glass-panel about-bio-panel"
              >
                <div className="paper-texture" />
                <div
                  className="about-prose drop-cap"
                  dangerouslySetInnerHTML={{ __html: activeBioHtml }}
                />
              </motion.section>
            </div>

            {/* Entry 2: All My Projects — Clean Intro + Handcrafted Artifacts */}
            <motion.section
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="about-projects-section"
            >
              <div className="glass-panel about-projects-intro">
                <div className="paper-texture" />
                <div
                  className="about-prose"
                  dangerouslySetInnerHTML={{ __html: activeProjectsIntroHtml }}
                />
              </div>

              <div className="about-artifacts-grid">
                {/* 1. LETTERS — Boarding Pass + Book TOC Slip */}
                <Link to="/index" className="artifact-link">
                  <article className="artifact-letters">
                    <div className="staple" />
                    <div className="artifact-letters-body">
                      <div className="artifact-toc-row">
                        <span className="artifact-toc-num">01.</span>
                        <h3 className="artifact-toc-title">{language === 'EN' ? 'Letters' : 'Letras'}</h3>
                      </div>
                      <p className="artifact-letters-desc">{blurb('letters')}</p>
                      <div className="artifact-letters-stamp" aria-hidden="true">
                        FIRST<br />EDITION
                      </div>
                    </div>
                    <div className="artifact-letters-stub">
                      <div className="artifact-mini-barcode" aria-hidden="true" />
                      <span className="artifact-stub-cta">
                        {language === 'EN' ? 'OPEN INDEX' : 'ABRIR ÍNDICE'} <FaArrowRight size={11} />
                      </span>
                    </div>
                  </article>
                </Link>

                {/* 2. VISUALS — Real Ornate Museum Frame + Looping Random Artwork */}
                <Link to="/visuals" className="artifact-link">
                  <article className="artifact-visuals">
                    <div className="artifact-museum-frame">
                      <div className="artifact-museum-border" aria-hidden="true" />
                      <div className="artifact-museum-canvas">
                        <AnimatePresence mode="wait">
                          {currentVisual ? (
                            <motion.img
                              key={currentVisual._id || currentVisual.image}
                              src={currentVisual.image}
                              alt={language === 'EN' ? (currentVisual.titleEn || 'Artwork preview') : (currentVisual.titleEs || 'Vista previa de obra')}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.7 }}
                              className="artifact-museum-artwork"
                              loading="lazy"
                              decoding="async"
                            />
                          ) : null}
                        </AnimatePresence>
                        {currentVisual && <div className="artifact-museum-scrim" aria-hidden="true" />}
                        <h3 className={`artifact-museum-title ${currentVisual ? 'has-art' : ''}`}>
                          {language === 'EN' ? 'Visuals' : 'Visuales'}
                        </h3>
                        {!currentVisual && (
                          <img
                            src="/souvenirs/mapleleaf.webp"
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="artifact-museum-leaf"
                          />
                        )}
                      </div>
                    </div>
                    <div className="artifact-museum-plaque">
                      <p className="artifact-plaque-desc">{blurb('visuals')}</p>
                      <span className="artifact-plaque-cta">{language === 'EN' ? 'ENTER →' : 'ENTRAR →'}</span>
                    </div>
                  </article>
                </Link>

                {/* 3. VIDEOS — Vertical Social Feed Card + Looping Random Video Preview */}
                <Link to="/video" className="artifact-link">
                  <article className="artifact-video">
                    {currentVideo ? (
                      currentVideo.url.includes('youtube.com/embed') ? (
                        <iframe
                          key={currentVideo._id || currentVideo.url}
                          src={buildEmbedPreviewUrl(currentVideo.url)}
                          title="Video preview"
                          loading="lazy"
                          allow="autoplay; encrypted-media"
                          className="artifact-video-media"
                        />
                      ) : (
                        <video
                          key={currentVideo._id || currentVideo.url}
                          src={currentVideo.url}
                          autoPlay
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          className="artifact-video-media"
                        />
                      )
                    ) : null}
                    <div className="artifact-video-scrim" aria-hidden="true" />
                    <div className="artifact-video-main">
                      <div className="artifact-video-caption">
                        <span className="artifact-video-comment">
                          <strong>jvluna_fan:</strong> it&apos;s so peak 🥀
                        </span>
                        <h3 className="artifact-video-handle">Videos</h3>
                        <p className="artifact-video-desc">{blurb('video')}</p>
                      </div>
                      <div className="artifact-video-rail" aria-hidden="true">
                        <div className="artifact-video-action">
                          <FiHeart size={20} />
                          <span>999</span>
                        </div>
                        <div className="artifact-video-action">
                          <FiMessageCircle size={20} />
                          <span>42</span>
                        </div>
                        <div className="artifact-video-action">
                          <FiShare2 size={19} />
                          <span>Share</span>
                        </div>
                      </div>
                    </div>
                  </article>
                </Link>

                {/* 4. GAMES — Frutiger Aero iMac G3 Showcase (No Frutiger Aero Tag) */}
                <Link to="/gamedev" className="artifact-link">
                  <article className="artifact-games">
                    <div className="artifact-games-stage">
                      <h3 className="artifact-games-heading">{language === 'EN' ? 'Games' : 'Juegos'}</h3>
                      <img
                        src="/games/imacg3.webp"
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="artifact-games-imac"
                      />
                    </div>
                    <div className="artifact-games-glass-box">{blurb('games')}</div>
                    <div className="artifact-games-foot">
                      <span className="artifact-aero-btn">
                        <FaPlay size={10} />
                        <span>{language === 'EN' ? 'Play Now' : 'Jugar Ahora'}</span>
                      </span>
                      <img
                        src="/games/graphics/y2kstar.webp"
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="artifact-games-star"
                      />
                    </div>
                  </article>
                </Link>

                {/* 5. DEV — Clean Flat Linux Terminal Pane (No Glow, No Tech Stack Footer) */}
                <Link to="/dev" className="artifact-link">
                  <article className="artifact-dev">
                    <div className="artifact-dev-bar">
                      <span>jviolet@paths:~/dev</span>
                      <span>TTY1</span>
                    </div>
                    <div className="artifact-dev-body">
                      <div className="artifact-dev-cmd">$ ./open --showcase dev-projects</div>
                      <h3 className="artifact-dev-title">Software Dev</h3>
                      <p className="artifact-dev-desc">{blurb('dev')}</p>
                    </div>
                    <div className="artifact-dev-foot">
                      <span className="artifact-dev-enter">ENTER ↵</span>
                    </div>
                  </article>
                </Link>

                {/* 6. MUSIC — Tactile Cassette + Spinning Vinyl Deck (No Crossfader) */}
                <Link to="/music" className="artifact-link">
                  <article className="artifact-music">
                    <div className="artifact-music-deck">
                      <div className="artifact-cassette-wrap">
                        <img src="/media/cassette.webp" alt="" loading="lazy" decoding="async" />
                        <div className="artifact-cassette-label">VIOLET/A — PATHS</div>
                      </div>
                      <div className="artifact-vinyl-disc" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="artifact-music-title">{language === 'EN' ? 'Music & DJ Booth' : 'Música y Cabina DJ'}</h3>
                      <p className="artifact-music-desc">{blurb('music')}</p>
                    </div>
                  </article>
                </Link>
              </div>
            </motion.section>

            {/* Cross-link to /card (No Admit One // Card tag) */}
            <Link to="/card" className="about-card-cta">
              <div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.15rem, 2.5vw, 1.45rem)', marginBottom: '0.25rem' }}>
                  {language === 'EN' ? 'Looking for all my links?' : '¿Buscas todos mis enlaces?'}
                </div>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.88rem', opacity: 0.76 }}>
                  {language === 'EN'
                    ? 'Visit my calling card for socials, platforms, and contact links.'
                    : 'Visita mi tarjeta para redes sociales, plataformas y enlaces de contacto.'}
                </div>
              </div>
              <span className="about-card-cta-pill">
                <FaIdCard size={14} />
                <span>{language === 'EN' ? 'Open Card' : 'Abrir Tarjeta'}</span>
                <FaArrowRight size={11} />
              </span>
            </Link>

            {/* Author's Note Toggle */}
            {activeWritersNote && (
              <div style={{ marginTop: '3rem', display: 'flex', justifyContent: 'center', position: 'relative', zIndex: 20 }}>
                <motion.button
                  whileHover={isHoverSupported ? { scale: 1.05 } : undefined}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowNote(!showNote)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: 'transparent',
                    border: `1px solid ${showNote ? 'var(--text-color)' : 'var(--border-color)'}`,
                    color: 'var(--text-color)',
                    padding: '0.8rem 1.5rem',
                    borderRadius: '25px',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.9rem',
                    letterSpacing: '0.05em',
                    transition: 'border-color 0.3s ease, color 0.3s ease, background-color 0.3s ease'
                  }}
                >
                  {showNote ? <FaTimes size={14} /> : <FaPenFancy size={14} />}
                  {language === 'EN'
                    ? (showNote ? 'Hide Note' : "Author's Note")
                    : (showNote ? 'Ocultar Nota' : 'Nota del Autor')}
                </motion.button>
              </div>
            )}

            <AnimatePresence>
              {showNote && activeWritersNote && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: '2rem' }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  style={{ overflow: 'hidden', position: 'relative', zIndex: 20 }}
                >
                  <div
                    className="glass-panel"
                    style={{
                      padding: '2rem',
                      borderLeft: '4px solid var(--about-accent)',
                      fontStyle: 'italic',
                      lineHeight: '1.8'
                    }}
                  >
                    {activeWritersNote}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
          <div style={{ clear: 'both' }} />
        </div>
      </PageWrapper>
    </div>
  );
}

export default React.memo(AboutView);
