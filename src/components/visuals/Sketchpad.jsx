import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { FaTimes, FaTrash, FaPen, FaDownload } from 'react-icons/fa';
import './Sketchpad.css';

const SKETCH_COLORS = [
  '#111111', '#ffffff', '#ef4444', '#f97316', '#eab308',
  '#22c55e', '#3b82f6', '#a855f7', '#ec4899'
];

function Sketchpad({ onClose }) {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const rectRef = useRef(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const [color, setColor] = useState('#111111');
  const [brushSize, setBrushSize] = useState(5);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctxRef.current = ctx;
    rectRef.current = canvas.getBoundingClientRect();

    let resizeTimer = null;
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const snapshot = document.createElement('canvas');
        snapshot.width = canvas.width;
        snapshot.height = canvas.height;
        snapshot.getContext('2d').drawImage(canvas, 0, 0);

        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        ctx.drawImage(snapshot, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        rectRef.current = canvas.getBoundingClientRect();
        snapshot.width = 0;
        snapshot.height = 0;
      }, 100);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const getCoordinates = (e) => {
    const rect = rectRef.current || canvasRef.current.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const startDrawing = (e) => {
    if (!e.isPrimary) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    rectRef.current = canvasRef.current.getBoundingClientRect();
    const pt = getCoordinates(e);
    isDrawingRef.current = true;
    lastPointRef.current = pt;

    const ctx = ctxRef.current || canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, brushSize / 2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };

  const draw = (e) => {
    if (!isDrawingRef.current || !e.isPrimary) return;
    const pt = getCoordinates(e);
    const prev = lastPointRef.current || pt;
    const ctx = ctxRef.current || canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.stroke();
    lastPointRef.current = pt;
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current || canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const downloadCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    
    // Create a temporary canvas to draw a background
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    
    // Fill with background color matching the Sketchpad theme
    const isDark = document.documentElement.classList.contains('dark');
    tempCtx.fillStyle = isDark ? '#161618' : '#f4f4f0';
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    
    // Draw the drawing on top
    tempCtx.drawImage(canvas, 0, 0);
    
    // Export and download
    const dataUrl = tempCanvas.toDataURL('image/png');
    tempCanvas.width = 0;
    tempCanvas.height = 0;
    const link = document.createElement('a');
    link.download = `my-sketch-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  }, []);

  return (
    <motion.div 
      className="sketchpad-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <canvas
        ref={canvasRef}
        className="sketchpad-canvas"
        onPointerDown={startDrawing}
        onPointerMove={draw}
        onPointerUp={stopDrawing}
        onPointerCancel={stopDrawing}
        onPointerOut={stopDrawing}
      />
      
      <div className="sketchpad-toolbar">
        <div className="sketchpad-colors">
          {SKETCH_COLORS.map(c => (
            <button
              key={c}
              className={`sketchpad-color-btn ${color === c ? 'active' : ''}`}
              style={{ backgroundColor: c }}
              onClick={() => setColor(c)}
              title={c}
            />
          ))}
        </div>
        
        <div className="sketchpad-slider-container">
          <FaPen size={14} style={{ opacity: 0.7 }} />
          <input 
            type="range" 
            min="1" 
            max="50" 
            value={brushSize} 
            onChange={(e) => setBrushSize(parseInt(e.target.value, 10))} 
          />
        </div>

        <div className="sketchpad-actions" style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="sketchpad-action-btn" onClick={downloadCanvas} title="Download Drawing">
            <FaDownload />
          </button>
          <button className="sketchpad-action-btn" onClick={clearCanvas} title="Clear Canvas">
            <FaTrash />
          </button>
        </div>
      </div>

      <button className="sketchpad-close" onClick={onClose} title="Close Studio">
        <FaTimes size={20} />
      </button>
    </motion.div>
  );
}

export default React.memo(Sketchpad);


