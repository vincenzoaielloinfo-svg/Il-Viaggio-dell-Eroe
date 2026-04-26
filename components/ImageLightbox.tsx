
import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'motion/react';

interface Props {
  src: string;
  alt: string;
  onClose: () => void;
}

const ImageLightbox: React.FC<Props> = ({ src, alt, onClose }) => {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleZoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    setScale(prev => Math.min(prev + 0.5, 4));
  };

  const handleZoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newScale = Math.max(scale - 0.5, 1);
    setScale(newScale);
    if (newScale === 1) setPosition({ x: 0, y: 0 });
  };

  const resetZoom = (e: React.MouseEvent) => {
    e.stopPropagation();
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  // Logica semplice per il panning manuale quando zoomato
  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale > 1) {
      setIsPanning(true);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning && scale > 1) {
      setPosition(prev => ({
        x: prev.x + e.movementX,
        y: prev.y + e.movementY
      }));
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
    
    // Fattore di zoom
    const zoomIntensity = 0.1;
    const delta = -e.deltaY;
    const factor = delta > 0 ? (1 + zoomIntensity) : (1 - zoomIntensity);
    
    const newScale = Math.min(Math.max(scale * factor, 1), 5);
    
    if (newScale === scale) return;

    // Logica per centrare lo zoom sul mouse
    if (newScale > 1) {
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        // Posizione del mouse rispetto al centro dell'immagine
        const mouseX = e.clientX - (rect.left + rect.width / 2);
        const mouseY = e.clientY - (rect.top + rect.height / 2);
        
        // Calcolo dello spostamento necessario per mantenere il punto sotto il mouse
        const ratio = newScale / scale;
        setPosition(prev => ({
          x: prev.x - (mouseX * (ratio - 1)),
          y: prev.y - (mouseY * (ratio - 1))
        }));
      }
    } else {
      setPosition({ x: 0, y: 0 });
    }
    
    setScale(newScale);
  };

  return (
    <div 
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/95 backdrop-blur-xl transition-all duration-500 overflow-hidden"
      onClick={onClose}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
    >
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/40 via-transparent to-black/60"
      />

      {/* Controlli UI */}
      <div className="absolute top-8 right-8 z-[220] flex items-center gap-4">
        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-full px-4 py-2 border border-white/10">
          <button 
            onClick={handleZoomOut}
            className="text-white/70 hover:text-white transition-colors"
            title="Zoom Out"
          >
            <span className="material-symbols-outlined text-2xl">zoom_out</span>
          </button>
          <div className="w-[1px] h-4 bg-white/20" />
          <span className="text-white/60 text-[10px] font-bold w-12 text-center uppercase tracking-widest">{Math.round(scale * 100)}%</span>
          <div className="w-[1px] h-4 bg-white/20" />
          <button 
            onClick={handleZoomIn}
            className="text-white/70 hover:text-white transition-colors"
            title="Zoom In"
          >
            <span className="material-symbols-outlined text-2xl">zoom_in</span>
          </button>
        </div>

        <button 
          className="text-white/50 hover:text-white bg-white/10 backdrop-blur-md p-2 rounded-full border border-white/10 transition-all hover:rotate-90"
          onClick={onClose}
        >
          <span className="material-symbols-outlined text-3xl">close</span>
        </button>
      </div>

      {scale > 1 && (
        <button 
          onClick={resetZoom}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 z-[220] bg-white text-black px-6 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-2xl hover:bg-myth-gold transition-colors animate-fade-in"
        >
          Resetta Zoom
        </button>
      )}

      <motion.div 
        ref={containerRef}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ 
          scale: scale,
          x: position.x,
          y: position.y,
          opacity: 1 
        }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className={`relative cursor-${scale > 1 ? (isPanning ? 'grabbing' : 'grab') : 'default'} select-none`}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
        onMouseDown={handleMouseDown}
      >
        <img 
          src={src} 
          alt={alt} 
          className="max-w-[85vw] max-h-[85vh] object-contain shadow-[0_0_100px_rgba(0,0,0,0.8)] border border-white/10 pointer-events-none"
          draggable={false}
        />
      </motion.div>

    </div>
  );
};

export default ImageLightbox;
