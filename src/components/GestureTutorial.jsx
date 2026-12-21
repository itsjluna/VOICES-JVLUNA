import React from 'react';
import { motion } from 'framer-motion';

/**
 * Shared gesture tutorial overlay used by both VideoView (swipe) and VisualsView (tap).
 * Pure GPU-composited CSS animations (no JS animation loops).
 */
const GestureTutorial = React.memo(function GestureTutorial({ mode = 'tap', label }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="gesture-tutorial-overlay"
      aria-hidden="true"
    >
      <div className={`gesture-tutorial-hand is-${mode}`}>👆</div>
      <div className="gesture-tutorial-label">{label}</div>
    </motion.div>
  );
});

export default GestureTutorial;
