import React, { useState, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { FaExternalLinkAlt, FaPlay } from 'react-icons/fa';

const CassetteModal = React.lazy(() => import('./CassetteModal'));

const isHoverSupported =
  typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;

const VinylDeckItem = React.memo(({ track, animColor }) => {
  const [isOpen, setIsOpen] = useState(false);
  const layoutIdId = `vinyl-${track._id}`;

  const handleClick = () => {
    if (track.audioUrl) {
      setIsOpen(true);
    } else if (track.mixUrl) {
      window.open(track.mixUrl, '_blank', 'noopener,noreferrer');
    } else {
      setIsOpen(true);
    }
  };

  return (
    <>
      <motion.div
        className="vinyl-deck-card"
        style={{ '--music-accent': animColor }}
        whileHover={isHoverSupported ? { scale: 1.04 } : undefined}
        whileTap={{ scale: 0.96 }}
        onClick={handleClick}
      >
        <div className="vinyl-disc">
          <div className="vinyl-center-label">
            <span className="vinyl-label-title">{track.title}</span>
            <span className="vinyl-label-artist">{track.artist}</span>
          </div>
          <div className="vinyl-spindle" />
        </div>

        <div className="vinyl-meta">
          <span className="vinyl-meta-title">{track.title}</span>
          <span className="vinyl-meta-sub">
            {track.audioUrl ? <FaPlay size={9} /> : track.mixUrl ? <FaExternalLinkAlt size={9} /> : null}
            <span>{track.artist}</span>
          </span>
          {track.bpm && <span className="vinyl-bpm-badge">{track.bpm}</span>}
        </div>
      </motion.div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <Suspense fallback={null}>
                <CassetteModal
                  layoutIdId={layoutIdId}
                  track={track}
                  animColor={animColor}
                  onClose={() => setIsOpen(false)}
                />
              </Suspense>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
});

export default VinylDeckItem;
