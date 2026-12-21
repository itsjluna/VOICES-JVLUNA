import React, { useEffect, useState, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { FaPlane, FaTrain, FaBus } from 'react-icons/fa';
import api from '../api';
import IntermissionPolaroid from './IntermissionPolaroid';
import IntermissionSouvenir from './IntermissionSouvenir';
import { TravelGraphics } from './TravelGraphics';

import { useLanguage } from '../contexts/LanguageContext';
import { FaLanguage } from 'react-icons/fa';
import PageWrapper from './PageWrapper';
import BackButton from './BackButton';

const ticketTypes = ['plane', 'train', 'train-cherry', 'bus'];

const souvenirs = [
  { src: '/souvenirs/conepine.webp', titleEn: 'Fallen Pinecone', titleEs: 'Cono de Pino Caído', descEn: 'A dry pinecone.', descEs: 'Un cono de pino seco.' },
  { src: '/souvenirs/mapleleaf.webp', titleEn: 'Autumn Maple Leaf', titleEs: 'Hoja de Arce de Otoño', descEn: 'A crisp red leaf.', descEs: 'Una hoja roja crujiente.' },
  { src: '/souvenirs/marquesitayucateca.webp', titleEn: 'Marquesita Yucateca', titleEs: 'Marquesita Yucateca', descEn: 'Crispy crepe with cheese.', descEs: 'Crepa crujiente con queso.' },
  { src: '/souvenirs/incakola.webp', titleEn: 'Inca Kola', titleEs: 'Inca Kola', descEn: 'Golden carbonated beverage.', descEs: 'Bebida dorada carbonatada.' },
  { src: '/souvenirs/macarronargentino.webp', titleEn: 'Macarrón Argentino', titleEs: 'Macarrón Argentino', descEn: 'Sweet macaron.', descEs: 'Macarrón dulce.' }
];

const POLAROID_CONTAINER_STYLE = { margin: 0, boxShadow: '0 20px 40px rgba(0,0,0,0.3)', position: 'relative', zIndex: 1 };
const SOUVENIR_STYLE = {
  position: 'absolute',
  bottom: '-40px',
  right: '-60px',
  width: '140px',
  zIndex: 20
};

function IntermissionView() {
  const { id } = useParams();
  
  const { data: intermission } = useQuery({
    queryKey: ['intermission', id],
    queryFn: async () => {
      const res = await api.get(`/chapters/${id}`);
      return res.data;
    },
    enabled: !!id,
  });

  const [passenger, setPassenger] = useState(() => {
    try {
      const cached = sessionStorage.getItem('visitor_ip_label');
      if (cached) return cached;
    } catch {}
    return 'WANDERING SOUL';
  });

  const { language } = useLanguage();
  const [intermissionLanguage, setIntermissionLanguage] = useState(language);

  const randomSouvenir = useMemo(() => {
    const picked = souvenirs[Math.floor(Math.random() * souvenirs.length)];
    const rotate = Math.random() * 40 - 20;
    return {
      ...picked,
      initialAnimation: {
        initial: { opacity: 0, scale: 0.8, rotate, x: 20 },
        animate: { opacity: 1, scale: 1, x: 0 },
        transition: { delay: 1, duration: 0.8 }
      }
    };
  }, [id]);

  useEffect(() => {
    setIntermissionLanguage(language);
  }, [language]);
  
  const ticketType = useMemo(() => {
    if (intermission?.theme && ticketTypes.includes(intermission.theme)) {
      return intermission.theme;
    }
    if (!id) return 'plane';
    const sum = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return ticketTypes[sum % ticketTypes.length];
  }, [id, intermission]);

  const accentColor = useMemo(() => {
    switch (ticketType) {
      case 'plane': return '#8ecae6';
      case 'train': 
      case 'train-cherry': return '#e63946';
      case 'bus': return '#e9c46a';
      default: return '#f4a261';
    }
  }, [ticketType]);

  const hasIntermission = Boolean(intermission);

  // Defer external IP lookup until intermission entry loads so primary content gets priority bandwidth
  useEffect(() => {
    if (!hasIntermission) return;
    try {
      if (sessionStorage.getItem('visitor_ip_label')) return;
    } catch {}
    let cancelled = false;
    async function fetchIp() {
      try {
        const res = await fetch('https://api.ipify.org?format=json');
        const data = await res.json();
        const label = `IP: ${data.ip}`;
        try { sessionStorage.setItem('visitor_ip_label', label); } catch {}
        if (!cancelled) setPassenger(label);
      } catch {
        if (!cancelled) setPassenger('UNKNOWN TRAVELER');
      }
    }

    fetchIp();
    return () => { cancelled = true; };
  }, [hasIntermission]);

  return (
    <PageWrapper 
      isLoading={!intermission}
      loadingTextEn="Opening intermission..."
      loadingTextEs="Abriendo intermedio..."
      style={{ flex: 1, paddingBottom: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}
    >
      {intermission && (
        <>
      <TravelGraphics type={ticketType} />
      <BackButton />

      <div className="intermission-collage">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }}
          className={`ticket-container ticket-${ticketType}`}
          style={{ borderLeft: `8px solid ${accentColor}` }}
        >
          <div className="passport-stamp" style={{ borderColor: accentColor, color: accentColor }}>
            {language === 'EN' ? 'BOARDED' : 'ABORDADO'}
            <br />
            {id.toUpperCase().slice(-4)}
          </div>
          <div className="ticket-header" style={{ background: accentColor, color: '#fff' }}>
            <span className="ticket-logo" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {ticketType === 'plane' && <><FaPlane /> {language === 'EN' ? 'AIRWAYS BOARDING PASS' : 'TARJETA DE EMBARQUE'}</>}
              {ticketType.startsWith('train') && <><FaTrain /> {language === 'EN' ? 'RAILWAY EXPRESS TICKET' : 'BOLETO DE TREN EXPRÉS'}</>}
              {ticketType === 'bus'   && <><FaBus /> {language === 'EN' ? 'INTERCITY COACH PASS' : 'PASE DE AUTOBÚS'}</>}
            </span>
            <span className="ticket-class">{language === 'EN' ? 'FIRST CLASS' : 'PRIMERA CLASE'}</span>
          </div>
          
          <div className="ticket-body">
            <div className="ticket-info">
              <div className="ticket-field">
                <label>{language === 'EN' ? 'PASSENGER' : 'PASAJERO'}</label>
                <div className="value">{passenger}</div>
              </div>
              <div className="ticket-field">
                <label style={{ color: accentColor }}>{language === 'EN' ? 'DESTINATION' : 'DESTINO'}</label>
                <div className="value">{(intermissionLanguage === 'EN' && intermission.titleEn ? intermission.titleEn : intermission.title).toUpperCase()}</div>
              </div>
            </div>

            <div className="ticket-content">
              <div className="entry-header" style={{ marginBottom: '1rem' }}>
                <h1 className="intermission-title" style={{ margin: 0 }}>
                  {intermissionLanguage === 'EN' && intermission.titleEn ? intermission.titleEn : intermission.title}
                </h1>
                <button 
                  onClick={() => setIntermissionLanguage(prev => prev === 'EN' ? 'ES' : 'EN')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: 'transparent',
                    border: '1px solid #333',
                    color: '#333',
                    padding: '0.4rem 0.8rem',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontFamily: 'monospace',
                    fontSize: '0.8rem',
                    opacity: 0.8
                  }}
                >
                  <FaLanguage size={16} />
                  {intermissionLanguage === 'EN' ? 'EN' : 'ES'}
                </button>
              </div>
              <div className="poem-text" dangerouslySetInnerHTML={{ __html: (intermissionLanguage === 'EN' && intermission.contentEn ? intermission.contentEn : intermission.content) || '' }} />
            </div>
          </div>
          
          <div className="ticket-stub">
            <div className="barcode"></div>
            <div className="stub-text" style={{ color: accentColor }}>{id.toUpperCase().slice(-8)}</div>
          </div>
        </motion.div>

        {intermission.image && (
          <motion.div 
            initial={{ opacity: 0, x: 50 }} 
            animate={{ opacity: 1, x: 0 }} 
            transition={{ duration: 1, delay: 0.6 }}
            className="intermission-polaroid"
          >
            <IntermissionPolaroid src={intermission.image} alt={intermission.title} credit={intermission.imageCredit} containerStyle={POLAROID_CONTAINER_STYLE} />
            
            {/* Metallic Paperclip (Clipping to the ticket on the left) */}
            <svg 
              viewBox="0 0 120 200" 
              style={{ 
                position: 'absolute', 
                top: '20px', 
                left: '-20px', 
                width: '35px', 
                height: '70px', 
                transform: 'rotate(-25deg)',
                zIndex: 10,
                filter: 'drop-shadow(2px 4px 3px rgba(0,0,0,0.3))'
              }}
            >
              <path d="M45,45 L45,150 A15,15 0 0,0 75,150 L75,30 A25,25 0 0,0 25,30 L25,160 A35,35 0 0,0 95,160 L95,55" fill="none" stroke="#bdc3c7" strokeWidth="8" strokeLinecap="round" />
              <path d="M45,45 L45,150 A15,15 0 0,0 75,150 L75,30 A25,25 0 0,0 25,30 L25,160 A35,35 0 0,0 95,160 L95,55" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.5" transform="translate(-1, -1)" />
            </svg>
            
            {randomSouvenir && (
              <IntermissionSouvenir 
                src={randomSouvenir.src}
                title={language === 'EN' ? randomSouvenir.titleEn : randomSouvenir.titleEs}
                description={language === 'EN' ? randomSouvenir.descEn : randomSouvenir.descEs}
                draggable={false}
                initialAnimation={randomSouvenir.initialAnimation}
                style={SOUVENIR_STYLE}
              />
            )}
          </motion.div>
        )}
      </div>
      </>
      )}
    </PageWrapper>
  );
}

export default React.memo(IntermissionView);

