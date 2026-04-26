
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { JourneyStage } from '../types';
import { JOURNEY } from '../constants';
import ImageLightbox from './ImageLightbox';

/** 
 * ========================================================================
 * PARAMETRI DI CONFIGURAZIONE MANUALE (COERENTI CON ARCHETIPIMODAL)
 * ========================================================================
 */
const MODAL_MAX_WIDTH = '1100px';
const DEEP_DIVE_FONT_CLASSES = "text-[0.9rem] md:text-[0.95rem] lg:text-[1.05rem] xl:text-[1.1rem]";
const TARGET_CHARS_PER_PAGE = 1000; // Leggermente meno per il viaggio per dare più respiro
const MIN_CHARS_BEFORE_SPLIT = 200;

interface Props {
  stage: JourneyStage;
  allStages: JourneyStage[];
  initialDisplayMode: 'narrative' | 'psychological';
  onClose: () => void;
}

const JourneyModal: React.FC<Props> = ({ stage: initialStage, allStages, initialDisplayMode, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(() => 
    allStages.findIndex(s => s.step === initialStage.step)
  );
  const [fullscreenImg, setFullscreenImg] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [displayMode, setDisplayMode] = useState<'narrative' | 'psychological'>(initialDisplayMode);
  const [readingPage, setReadingPage] = useState(0);
  const [hasReadCurrentPage, setHasReadCurrentPage] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  
  const [isFullscreen, setIsFullscreen] = useState(false);
  const resettingScroll = useRef(false);
  
  const textContainerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const currentStage = allStages[currentIndex];

  useEffect(() => {
    const handleFullscreenChange = () => {
      const doc = document as any;
      setIsFullscreen(!!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Logica di paginazione dinamica basata sul contenuto selezionato
  const paragraphs = useMemo(() => {
    const rawText = displayMode === 'narrative' ? (currentStage.deepNarrative || "") : (currentStage.deepPsychological || "");
    if (!rawText) return ["Contenuto in arrivo..."];

    const sentences = rawText.match(/[^.!?]+[.!?]+(?:\s+|$)|.+/g) || [rawText];
    const pages: string[] = [];
    let currentChunk = "";

    sentences.forEach((sentence) => {
      if ((currentChunk + sentence).length > TARGET_CHARS_PER_PAGE && currentChunk.length > MIN_CHARS_BEFORE_SPLIT) {
        pages.push(currentChunk.trim());
        currentChunk = sentence;
      } else {
        currentChunk += sentence;
      }
    });

    if (currentChunk.trim()) pages.push(currentChunk.trim());
    return pages.length > 0 ? pages : [rawText];
  }, [currentIndex, displayMode, currentStage.deepNarrative, currentStage.deepPsychological]);

  const safePage = Math.max(0, Math.min(readingPage, paragraphs.length - 1));

  const currentDisplayImg = useMemo(() => {
    if (!imageError && currentStage.deepImages?.[safePage]) {
      return currentStage.deepImages[safePage];
    }
    return currentStage.img;
  }, [currentStage, safePage, imageError]);

  useEffect(() => {
    setIsVisible(true);
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'unset'; };
  }, []);

  const handleScroll = () => {
    if (!textContainerRef.current || hasReadCurrentPage || resettingScroll.current) return;
    const { scrollTop, scrollHeight, clientHeight } = textContainerRef.current;
    if (scrollTop + clientHeight >= scrollHeight - 10) {
      setHasReadCurrentPage(true);
    }
  };

  useEffect(() => {
    setReadingPage(0);
    setHasReadCurrentPage(false);
    if (textContainerRef.current) textContainerRef.current.scrollTop = 0;
  }, [currentIndex, displayMode]);

  useEffect(() => {
    if (textContainerRef.current) {
      const container = textContainerRef.current;
      
      // Stop any current scroll and jump to top
      container.style.scrollBehavior = 'auto';
      container.scrollTop = 0;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const { scrollHeight, clientHeight } = container;
          if (scrollHeight <= clientHeight + 10) {
            setHasReadCurrentPage(true);
          }
          resettingScroll.current = false;
        });
      });
    }
  }, [safePage]);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(onClose, 500);
  };

  const navigate = (direction: 'next' | 'prev') => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setTimeout(() => {
      if (direction === 'next') setCurrentIndex((prev) => (prev + 1) % allStages.length);
      else setCurrentIndex((prev) => (prev - 1 + allStages.length) % allStages.length);
      setIsTransitioning(false);
    }, 250);
  };

  return (
    <>
      <div 
        className={`fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md p-2 md:p-6 lg:p-10 transition-all duration-500 ease-in-out ${isVisible ? 'opacity-100' : 'opacity-0'}`}
        onClick={handleClose}
      >
        <div 
          style={{ maxWidth: MODAL_MAX_WIDTH }}
          className={`bg-slate-900 border border-white/10 w-full h-[96vh] md:h-full md:max-h-[92vh] rounded-[1.5rem] md:rounded-[3rem] shadow-2xl relative overflow-hidden flex flex-col transition-all duration-700 ease-out ${isVisible ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-16 opacity-0 scale-95'}`}
          onClick={e => e.stopPropagation()}
        >
          {/* Header Controls */}
          {/* Desktop specific buttons (hidden on mobile) */}
          <div className="hidden md:flex absolute top-6 right-6 z-[70] items-center gap-4">
            <button 
              onClick={handleClose} 
              className="text-white/40 hover:text-white bg-black/40 p-3 rounded-full border border-white/5 transition-all group shadow-xl"
              aria-label="Chiudi"
            >
              <span className="material-symbols-outlined text-2xl group-hover:rotate-90 transition-transform duration-300">close</span>
            </button>
          </div>

          {/* Mobile Specific Header Controls */}
          <div className="md:hidden flex items-center justify-between p-3 flex-shrink-0 bg-slate-950/80 backdrop-blur-xl border-b border-myth-gold/10 gap-2">
            <button 
              onClick={(e) => {
                const doc = document as any;
                const docElm = document.documentElement as any;
                if (!isFullscreen) {
                  const req = docElm.requestFullscreen || docElm.webkitRequestFullscreen || docElm.msRequestFullscreen;
                  req?.call(docElm);
                } else {
                  const exit = doc.exitFullscreen || doc.webkitExitFullscreen || doc.msExitFullscreen;
                  exit?.call(doc);
                }
              }}
              className="w-10 h-10 flex-shrink-0 flex items-center justify-center text-myth-gold bg-myth-gold/5 rounded-xl border border-myth-gold/20 active:scale-90"
            >
              <span className="material-symbols-outlined text-2xl">
                {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
              </span>
            </button>

            {/* Page Navigator (Mobile Only) - Moved here from footer */}
            <div className="flex flex-col items-center flex-grow min-w-0">
              <div className="text-[8px] text-myth-gold font-serif tracking-[0.2em] font-bold uppercase mb-1.5 opacity-90 whitespace-nowrap">
                FASE {currentStage.step} • {safePage + 1}/{paragraphs.length}
              </div>
              <div className="flex gap-1.5 px-0.5 justify-center flex-wrap max-w-full">
                {paragraphs.map((_, idx) => (
                  <button 
                    key={idx}
                    onClick={() => setReadingPage(idx)}
                    className="focus:outline-none p-1 -m-1"
                  >
                    <div className={`h-1 rounded-full transition-all duration-500 ${idx === safePage ? 'w-4 bg-myth-gold shadow-[0_0_8px_rgba(212,175,55,0.8)]' : 'w-1 bg-slate-700'}`} />
                  </button>
                ))}
              </div>
            </div>

            <button 
              onClick={handleClose}
              className="w-10 h-10 flex-shrink-0 flex items-center justify-center text-white bg-white/5 rounded-xl border border-white/10 active:scale-90"
            >
              <span className="material-symbols-outlined text-2xl">close</span>
            </button>
          </div>

          <div className={`flex flex-col lg:flex-row h-full min-h-0 flex-grow transition-opacity duration-300 ${isTransitioning ? 'opacity-0' : 'opacity-100'}`}>
            <div className="lg:w-5/12 h-[35%] lg:h-full relative overflow-hidden flex-shrink-0 cursor-zoom-in group/img" onClick={() => setFullscreenImg(currentDisplayImg)}>
              <div className="absolute inset-0 bg-slate-950 flex items-center justify-center">
                {!imgLoaded && !imageError && (
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 animate-shimmer bg-[length:200%_100%]"></div>
                )}
                <img 
                  ref={imgRef}
                  key={currentDisplayImg}
                  src={currentDisplayImg} 
                  alt={currentStage.title} 
                  onLoad={() => setImgLoaded(true)}
                  onError={() => setImageError(true)}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-out ${imgLoaded ? 'opacity-100' : 'opacity-0'}`} 
                />
              </div>
              <div className="absolute inset-y-0 left-0 w-16 z-30 flex items-center justify-center">
                <button onClick={(e) => { e.stopPropagation(); navigate('prev'); }} className="p-2 bg-black/60 md:bg-black/40 md:hover:bg-myth-gold text-white rounded-full transition-all duration-150 active:scale-95 active:bg-myth-gold md:opacity-0 md:group-hover/img:opacity-100 md:translate-x-[-10px] md:group-hover/img:translate-x-0 opacity-100 translate-x-0 border border-white/10 md:border-none">
                  <span className="material-symbols-outlined">chevron_left</span>
                </button>
              </div>
              <div className="absolute inset-y-0 right-0 w-16 z-30 flex items-center justify-center">
                <button onClick={(e) => { e.stopPropagation(); navigate('next'); }} className="p-2 bg-black/60 md:bg-black/40 md:hover:bg-myth-gold text-white rounded-full transition-all duration-150 active:scale-95 active:bg-myth-gold md:opacity-0 md:group-hover/img:opacity-100 md:translate-x-[10px] md:group-hover/img:translate-x-0 opacity-100 translate-x-0 border border-white/10 md:border-none">
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent pointer-events-none"></div>
              <div className="absolute bottom-6 left-6 lg:bottom-12 lg:left-10 z-20 pointer-events-none">
                 <div className="mb-4 flex gap-2 pointer-events-auto">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setDisplayMode('narrative'); }} 
                      className={`px-5 py-2 rounded-full text-[9px] font-bold uppercase tracking-widest transition-all ${displayMode === 'narrative' ? 'bg-myth-gold text-myth-dark' : 'bg-black/40 text-white/60 hover:text-white'}`}
                    >
                      Narrativo
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setDisplayMode('psychological'); }} 
                      className={`px-5 py-2 rounded-full text-[9px] font-bold uppercase tracking-widest transition-all ${displayMode === 'psychological' ? 'bg-myth-gold text-myth-dark' : 'bg-black/40 text-white/60 hover:text-white'}`}
                    >
                      Psicologico
                    </button>
                 </div>
                 <h3 className="text-3xl lg:text-5xl font-serif text-white font-bold leading-none uppercase drop-shadow-2xl">{currentStage.title}</h3>
              </div>
            </div>

            <div className="lg:w-7/12 h-[65%] lg:h-full flex flex-col bg-slate-950/40 relative">
              <div className="flex-grow flex flex-col p-4 md:p-10 lg:p-12 xl:p-16 overflow-hidden">
                <div className="flex-shrink-0 mb-4 md:mb-6">
                  {safePage === 0 && <h4 className="text-lg md:text-2xl font-serif text-white uppercase border-l-4 border-myth-gold pl-4 animate-fade-in-up">L'Approfondimento <span className="text-myth-gold">{displayMode === 'narrative' ? 'Narrativo' : 'Psicologico'}</span></h4>}
                </div>
                
                <div ref={textContainerRef} onScroll={handleScroll} className="flex-grow overflow-y-auto pr-2 md:pr-4 relative pb-10">
                  <div key={`${currentIndex}-${safePage}-${displayMode}`} className="animate-fade-in-up">
                    <p className={`text-slate-200 font-sans font-light leading-[1.6] whitespace-pre-wrap px-1 md:px-0 ${DEEP_DIVE_FONT_CLASSES}`}>
                      {paragraphs[safePage]}
                    </p>
                  </div>
                </div>

                <div className="flex-shrink-0 pt-4 pb-6 border-t border-white/5 flex items-center justify-between mt-2">
                  <button onClick={handleClose} className="text-[10px] font-bold text-slate-500 md:hover:text-myth-gold active:text-myth-gold transition-colors duration-150 uppercase tracking-widest flex items-center gap-2 group shrink-0">
                    <span className="material-symbols-outlined text-sm md:group-hover:-translate-x-1 active:-translate-x-1 transition-transform">west</span> TORNA ALLA MAPPA
                  </button>

                  {/* Pag Navigator - Desktop Version */}
                  <div 
                    key={`page-counter-desktop-${currentIndex}-${safePage}`} 
                    className="hidden md:flex flex-col items-center bg-black/40 backdrop-blur-md px-4 py-2 rounded-[1.2rem] border border-white/5 shadow-2xl animate-fade-in group/pill mx-1"
                  >
                    <div className="text-[8px] text-myth-gold font-serif tracking-[0.2em] font-bold uppercase mb-1.5 opacity-80 whitespace-nowrap">
                      FASE {currentStage.step} • {safePage + 1}/{paragraphs.length}
                    </div>
                    <div className="flex gap-1.5 px-0.5">
                      {paragraphs.map((_, idx) => (
                        <div key={idx} className="relative group/dot">
                          <button 
                            key={idx}
                            onClick={() => setReadingPage(idx)}
                            className="focus:outline-none transition-transform hover:scale-125 active:scale-95 p-1 -m-1"
                          >
                            <div className={`h-1.5 rounded-full transition-all duration-500 ${idx === safePage ? 'w-5 bg-myth-gold shadow-[0_0_15px_rgba(212,175,55,0.6)]' : 'w-1 bg-slate-700'}`} />
                          </button>
                          {/* Tooltip */}
                          <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900/90 text-myth-gold text-[9px] py-1 px-2 rounded border border-myth-gold/30 opacity-0 group-hover/dot:opacity-100 transition-opacity pointer-events-none whitespace-nowrap font-serif z-[100] shadow-2xl backdrop-blur-sm">
                            Pag {idx + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 md:gap-4 shrink-0 h-10">
                    {safePage > 0 && (
                      <button onClick={() => setReadingPage(p => p - 1)} className="w-8 h-8 md:w-10 md:h-10 rounded-full border border-white/10 flex items-center justify-center text-white hover:bg-white/5 transition-all active:scale-90">
                        <span className="material-symbols-outlined text-sm md:text-base">chevron_left</span>
                      </button>
                    )}
                    <div className={`mr-4 md:mr-8 transform transition-all duration-300 ${hasReadCurrentPage ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
                      {safePage < paragraphs.length - 1 ? (
                        <button 
                          onClick={() => { 
                            resettingScroll.current = true;
                            setHasReadCurrentPage(false); 
                            setReadingPage(p => p + 1); 
                          }} 
                          className="px-5 md:px-6 py-2 md:py-2.5 bg-myth-gold text-myth-dark rounded-full font-bold uppercase tracking-[0.2em] text-[10px] md:hover:bg-white active:bg-white active:text-myth-dark transition-colors duration-200 shadow-xl flex items-center gap-2 group active:scale-95 animate-pulse-gold-button whitespace-nowrap"
                        >
                          PROSEGUI <span className="material-symbols-outlined text-sm md:group-hover:translate-x-1 active:translate-x-1 transition-transform">east</span>
                        </button>
                      ) : (
                        <button 
                          onClick={handleClose} 
                          className="px-6 md:px-7 py-2 md:py-2.5 bg-white text-myth-dark rounded-full font-bold uppercase tracking-[0.2em] text-[10px] md:hover:bg-myth-gold md:hover:text-white active:bg-myth-gold active:text-white transition-colors duration-200 shadow-xl active:scale-95 whitespace-nowrap"
                        >
                          ESCI
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {fullscreenImg && <ImageLightbox src={fullscreenImg} alt={currentStage.title} onClose={() => setFullscreenImg(null)} />}
      <style>{`
        @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        .animate-shimmer { animation: shimmer 2.5s infinite linear; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in-up { animation: fadeInUp 0.5s ease-out forwards; }
        @keyframes pulse-gold-button {
          0%, 100% { transform: scale(1); box-shadow: 0 0 0 rgba(212, 175, 55, 0); }
          50% { transform: scale(1.03); box-shadow: 0 0 20px rgba(212, 175, 55, 0.4); }
        }
        .animate-pulse-gold-button { animation: pulse-gold-button 2s ease-in-out infinite; }
      `}</style>
    </>
  );
};

export default JourneyModal;
