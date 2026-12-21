import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  FaUser,
  FaCompass,
  FaLink,
  FaArrowRight,
  FaExternalLinkAlt,
  FaMusic,
  FaPalette,
  FaFilm,
  FaGamepad,
  FaTerminal,
  FaBookOpen,
  FaGlobe,
  FaEnvelope,
  FaInstagram,
  FaTiktok,
  FaYoutube,
  FaSpotify,
  FaSoundcloud,
  FaGithub,
  FaTwitter
} from 'react-icons/fa';
import api from '../../api';
import { useLanguage } from '../../contexts/LanguageContext';
import PageWrapper from '../PageWrapper';
import BackButton from '../BackButton';
import { IndexScatter } from '../IndexScatter';
import './CardView.css';

const ICON_MAP = {
  link: FaLink,
  user: FaUser,
  compass: FaCompass,
  music: FaMusic,
  palette: FaPalette,
  film: FaFilm,
  gamepad: FaGamepad,
  terminal: FaTerminal,
  book: FaBookOpen,
  globe: FaGlobe,
  email: FaEnvelope,
  instagram: FaInstagram,
  tiktok: FaTiktok,
  youtube: FaYoutube,
  spotify: FaSpotify,
  soundcloud: FaSoundcloud,
  github: FaGithub,
  twitter: FaTwitter
};

const DEFAULT_CARD = {
  name: 'J Violet Luna',
  handle: '@jvioletluna',
  taglineEn: 'The only way out is art. Links, socials & creative worlds in one place.',
  taglineEs: 'La única salida es el arte. Enlaces, redes y mundos creativos en un solo lugar.',
  avatarImage: '',
  footerNoteEn: 'PATHS BY J VIOLET LUNA',
  footerNoteEs: 'PATHS POR J VIOLET LUNA',
  links: [
    { titleEn: 'Who is J Violet Luna?', titleEs: '¿Quién es J Violet Luna?', url: '/about', icon: 'user', enabled: true },
    { titleEn: 'Explore PATHS Anthology', titleEs: 'Explorar Antología PATHS', url: '/', icon: 'compass', enabled: true },
    { titleEn: 'Visual Arts Gallery', titleEs: 'Galería de Arte Visual', url: '/visuals', icon: 'palette', enabled: true },
    { titleEn: 'Music & DJ Sets', titleEs: 'Música y Sets DJ', url: '/music', icon: 'music', enabled: true }
  ]
};

function isExternalUrl(url) {
  if (!url) return false;
  return /^(https?:|mailto:|tel:)/i.test(url.trim());
}

function CardView() {
  const { language } = useLanguage();

  const { data: cardData, isLoading } = useQuery({
    queryKey: ['card'],
    queryFn: async () => {
      const res = await api.get('/card', { ignoreGlobalError: true });
      return res.data || {};
    },
    retry: false
  });

  const { data: aboutData } = useQuery({
    queryKey: ['about'],
    queryFn: async () => {
      const res = await api.get('/about', { ignoreGlobalError: true });
      return res.data || {};
    },
    enabled: !isLoading && !cardData?.avatarImage,
    retry: false
  });

  const card = useMemo(() => {
    const d = cardData || {};
    const hasCustomLinks = Array.isArray(d.links) && d.links.length > 0;
    return {
      name: d.name || DEFAULT_CARD.name,
      handle: d.handle !== undefined && d.handle !== '' ? d.handle : DEFAULT_CARD.handle,
      taglineEn: d.taglineEn || DEFAULT_CARD.taglineEn,
      taglineEs: d.taglineEs || DEFAULT_CARD.taglineEs,
      avatarImage: d.avatarImage || aboutData?.portraitImage || '',
      footerNoteEn: d.footerNoteEn || DEFAULT_CARD.footerNoteEn,
      footerNoteEs: d.footerNoteEs || DEFAULT_CARD.footerNoteEs,
      links: hasCustomLinks ? d.links : DEFAULT_CARD.links
    };
  }, [cardData, aboutData]);

  const activeTagline = language === 'EN' ? card.taglineEn : (card.taglineEs || card.taglineEn);
  const activeFooter = language === 'EN' ? card.footerNoteEn : (card.footerNoteEs || card.footerNoteEn);
  const visibleLinks = useMemo(
    () => card.links.filter((l) => l && l.enabled !== false && (l.url || l.titleEn || l.titleEs)),
    [card.links]
  );

  return (
    <div className="card-page-root">
      <PageWrapper
        isLoading={isLoading}
        loadingTextEn="Loading card..."
        loadingTextEs="Cargando tarjeta..."
        style={{ flex: 1, position: 'relative' }}
      >
        <IndexScatter />
        <BackButton />

        <div className="editorial-margin left">
          {language === 'EN' ? 'CALLING CARD — LINKS' : 'TARJETA — ENLACES'}
        </div>
        <div className="editorial-margin right">{card.name.toUpperCase()}</div>

        <motion.main
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="card-shell"
        >
          <div className="glass-panel card-panel">
            <div className="paper-texture" />

            <div className="card-avatar-ring">
              <div className="card-avatar-inner">
                {card.avatarImage ? (
                  <img src={card.avatarImage} alt={card.name} decoding="async" />
                ) : (
                  <img src="/hummingbird.webp" alt={`${card.name} emblem`} decoding="async" className="is-emblem" />
                )}
              </div>
            </div>

            <div>
              {card.handle && <div className="card-kicker">{card.handle}</div>}
              <h1 className="card-name">{card.name}</h1>
            </div>

            {activeTagline && <p className="card-tagline">{activeTagline}</p>}

            <div className="card-links-stack">
              {visibleLinks.map((item, idx) => {
                const IconComp = ICON_MAP[item.icon] || FaLink;
                const label = language === 'EN'
                  ? (item.titleEn || item.titleEs || item.url)
                  : (item.titleEs || item.titleEn || item.url);
                const href = (item.url || '').trim();

                if (!href) {
                  return (
                    <div key={`${label}-${idx}`} className="card-link-row is-stub" aria-disabled="true">
                      <span className="card-link-left">
                        <IconComp size={15} />
                        <span>{label}</span>
                      </span>
                      <span className="card-stub-badge">
                        {language === 'EN' ? 'SOON' : 'PRONTO'}
                      </span>
                    </div>
                  );
                }

                if (isExternalUrl(href)) {
                  return (
                    <a
                      key={`${href}-${idx}`}
                      href={href}
                      target={href.startsWith('mailto:') ? undefined : '_blank'}
                      rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                      className="card-link-row"
                    >
                      <span className="card-link-left">
                        <IconComp size={15} />
                        <span>{label}</span>
                      </span>
                      <FaExternalLinkAlt size={11} style={{ opacity: 0.58 }} />
                    </a>
                  );
                }

                return (
                  <Link key={`${href}-${idx}`} to={href} className="card-link-row">
                    <span className="card-link-left">
                      <IconComp size={15} />
                      <span>{label}</span>
                    </span>
                    <FaArrowRight size={12} style={{ opacity: 0.6 }} />
                  </Link>
                );
              })}
            </div>

            {activeFooter && <div className="card-footer-note">{activeFooter}</div>}
          </div>
        </motion.main>
      </PageWrapper>
    </div>
  );
}

export default React.memo(CardView);
