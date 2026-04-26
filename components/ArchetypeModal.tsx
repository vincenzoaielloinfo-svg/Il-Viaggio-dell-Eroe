
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Archetype } from '../types';
import { ARCHETYPES } from '../constants';
import ImageLightbox from './ImageLightbox';

/** 
 * ========================================================================
 * PARAMETRI DI CONFIGURAZIONE MANUALE
 * ========================================================================
 */

/** 
 * Larghezza massima della modale.
 */
const MODAL_MAX_WIDTH = '1100px';

/** 
 * Dimensione del font per il testo dell'approfondimento (Deep Dive).
 */
const DEEP_DIVE_FONT_CLASSES = "text-[0.9rem] md:text-[0.95rem] lg:text-[1.05rem] xl:text-[1.1rem]";

/** 
 * Limite massimo di caratteri per ogni pagina dell'approfondimento. 
 */
const TARGET_CHARS_PER_PAGE = 1100;

/** 
 * Limite minimo di caratteri prima di forzare una nuova pagina.
 */
const MIN_CHARS_BEFORE_SPLIT = 200;

/** ======================================================================== */

interface Props {
  archetype: Archetype;
  allArchetypes: Archetype[];
  onClose: () => void;
}

const ArchetypeModal: React.FC<Props> = ({ archetype: initialArchetype, allArchetypes, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(() => 
    allArchetypes.findIndex(a => a.id === initialArchetype.id)
  );
  const [fullscreenImg, setFullscreenImg] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [viewMode, setViewMode] = useState<'summary' | 'deep'>('summary');
  const [readingPage, setReadingPage] = useState(0);
  
  const [hasReadCurrentPage, setHasReadCurrentPage] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  
  const [isFullscreen, setIsFullscreen] = useState(false);
  const resettingScroll = useRef(false);
  
  const textContainerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const currentArchetype = allArchetypes[currentIndex];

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

  const paragraphs = useMemo(() => {
    const rawText = currentArchetype.deepDive || "Contenuto in arrivo...";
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

    if (currentChunk.trim()) {
      pages.push(currentChunk.trim());
    }

    return pages.length > 0 ? pages : [rawText];
  }, [currentIndex, currentArchetype.deepDive]);

  const safePage = Math.max(0, Math.min(readingPage, paragraphs.length - 1));

  const currentDisplayImg = useMemo(() => {
    if (viewMode === 'deep' && !imageError && currentArchetype.deepDiveImages?.[safePage]) {
      return currentArchetype.deepDiveImages[safePage];
    }
    return currentArchetype.img;
  }, [currentArchetype, safePage, viewMode, imageError]);

  /**
   * LOGICA DI PRECARICAMENTO IMMAGINI
   * Anticipa il download delle immagini probabili per una navigazione istantanea.
   */
  useEffect(() => {
    // 1. Precarica archetipo successivo e precedente
    const nextIdx = (currentIndex + 1) % allArchetypes.length;
    const prevIdx = (currentIndex - 1 + allArchetypes.length) % allArchetypes.length;
    
    [allArchetypes[nextIdx].img, allArchetypes[prevIdx].img].forEach(src => {
      const img = new Image();
      img.src = src;
    });

    // 2. Precarica l'immagine della pagina successiva nel deep dive
    if (viewMode === 'deep' && safePage < paragraphs.length - 1) {
      const nextPageImg = currentArchetype.deepDiveImages?.[safePage + 1];
      if (nextPageImg) {
        const img = new Image();
        img.src = nextPageImg;
      }
    }
  }, [currentIndex, safePage, viewMode, currentArchetype.deepDiveImages, paragraphs.length]);

  const handleScroll = () => {
    if (!textContainerRef.current || hasReadCurrentPage || resettingScroll.current) return;
    const { scrollTop, scrollHeight, clientHeight } = textContainerRef.current;
    if (scrollTop + clientHeight >= scrollHeight - 10) {
      setHasReadCurrentPage(true);
    }
  };

  useEffect(() => {
    setIsVisible(true);
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'unset'; };
  }, []);

  useEffect(() => {
    setReadingPage(0);
    setHasReadCurrentPage(false);
    setImageError(false);
    if (textContainerRef.current) textContainerRef.current.scrollTop = 0;
  }, [currentIndex, viewMode]);

  useEffect(() => {
    if (viewMode === 'deep' && textContainerRef.current) {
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
  }, [safePage, viewMode]);

  useEffect(() => {
    if (imgRef.current?.complete) setImgLoaded(true);
    else setImgLoaded(false);
    setImageError(false);
  }, [currentDisplayImg]);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(onClose, 500);
  };

  const navigate = (direction: 'next' | 'prev') => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setTimeout(() => {
      if (direction === 'next') setCurrentIndex((prev) => (prev + 1) % allArchetypes.length);
      else setCurrentIndex((prev) => (prev - 1 + allArchetypes.length) % allArchetypes.length);
      setReadingPage(0);
      setIsTransitioning(false);
    }, 250);
  };

  const getGrammarInfo = (name: string) => {
    if (name.startsWith("L'")) return { prep: "dell'", cleanName: name.substring(2) };
    if (name.startsWith("Il ")) return { prep: "del ", cleanName: name.substring(3) };
    return { prep: "del ", cleanName: name };
  };

  const { prep, cleanName } = getGrammarInfo(currentArchetype.name);

  const renderTextWithDropCap = (text: string, isFirstPage: boolean) => {
    if (!isFirstPage) return text;
    const trimmed = text.trim();
    if (trimmed.startsWith("L'")) {
      return (
        <>
          <span className="text-6xl font-serif font-bold text-myth-gold mr-1 float-left leading-[0.85]">L'</span>
          {trimmed.substring(2)}
        </>
      );
    }
    return (
      <span className="first-letter:text-6xl first-letter:font-serif first-letter:font-bold first-letter:text-myth-gold first-letter:mr-3 first-letter:float-left first-letter:leading-[0.85]">
        {trimmed}
      </span>
    );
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
            {viewMode === 'deep' && (
              <div className="flex flex-col items-center flex-grow min-w-0">
                <div className="text-[8px] text-myth-gold font-serif tracking-[0.2em] font-bold uppercase mb-1.5 opacity-90 whitespace-nowrap">
                  {currentArchetype.name.split(' ').pop()} • {safePage + 1}/{paragraphs.length}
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
            )}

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
                  alt={currentArchetype.name} 
                  onLoad={() => setImgLoaded(true)}
                  onError={() => setImageError(true)}
                  fetchPriority="high"
                  decoding="async"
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
                 <button onClick={(e) => { e.stopPropagation(); setViewMode(viewMode === 'summary' ? 'deep' : 'summary'); }} className="mb-4 px-6 py-2.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-myth-gold text-myth-dark hover:bg-white transition-all shadow-xl flex items-center gap-2 pointer-events-auto active:scale-95">
                   <span className="material-symbols-outlined text-sm">{viewMode === 'summary' ? 'auto_stories' : 'visibility'}</span>
                   {viewMode === 'summary' ? 'Approfondimento' : 'Sintesi'}
                 </button>
                 <h3 className="text-3xl lg:text-5xl font-serif text-white font-bold leading-none uppercase drop-shadow-2xl">{currentArchetype.name}</h3>
              </div>
            </div>

            <div className="lg:w-7/12 h-[65%] lg:h-full flex flex-col bg-slate-950/40 relative">
              <div className="flex-grow flex flex-col p-4 md:p-10 lg:p-12 xl:p-16 overflow-hidden">
                {viewMode === 'summary' ? (
                  <div className="overflow-y-auto space-y-4 md:space-y-6 pr-2 pb-12">
                    <p className="text-lg md:text-2xl text-myth-gold italic font-serif leading-relaxed text-center lg:text-left">"{currentArchetype.motto}"</p>
                    <div className="space-y-3 md:space-y-4">
                      <div className="border-l-2 border-slate-800 pl-4">
                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest block mb-1">Desiderio</span>
                        <p className="text-[15px] md:text-lg text-slate-200 font-light leading-snug">{currentArchetype.desire}</p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                        <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
                          <span className="text-[9px] text-emerald-500 font-bold uppercase tracking-widest block mb-1">Luce (Dono)</span>
                          <p className="text-sm text-slate-300 leading-snug">{currentArchetype.gift}</p>
                        </div>
                        <div className="p-4 bg-rose-500/5 border border-rose-500/10 rounded-2xl">
                          <span className="text-[9px] text-rose-500 font-bold uppercase tracking-widest block mb-1">Ombra</span>
                          <p className="text-sm text-slate-300 leading-snug">{currentArchetype.shadow}</p>
                        </div>
                      </div>
                      <div className="p-5 md:p-6 bg-slate-900 border border-myth-gold/10 rounded-3xl space-y-4 shadow-xl">
                        <div>
                          <span className="text-[9px] text-rose-400 font-bold uppercase tracking-widest block mb-1">Paura</span>
                          <p className="text-sm text-slate-300 leading-snug">{currentArchetype.fear}</p>
                        </div>
                        <div className="h-[1px] bg-white/5"></div>
                        <div>
                          <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest block mb-1">Risposta Ordinaria</span>
                          <p className="text-xs md:text-sm text-slate-400 font-medium leading-tight">{currentArchetype.ordinaryResponse}</p>
                        </div>
                        <div className="h-[1px] bg-white/5"></div>
                        <div>
                          <span className="text-[9px] text-myth-gold font-bold uppercase tracking-widest block mb-1">Risposta Straordinaria</span>
                          <p className="text-[15px] md:text-lg text-white font-bold leading-tight">{currentArchetype.straordinariaResponse}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col h-full overflow-hidden">
                    <div className="flex-shrink-0 mb-4 md:mb-6">
                      {safePage === 0 && <h4 className="text-lg md:text-2xl font-serif text-white uppercase border-l-4 border-myth-gold pl-4 animate-fade-in-up">L'Evoluzione {prep} <span className="text-myth-gold">{cleanName}</span></h4>}
                    </div>
                    <div ref={textContainerRef} onScroll={handleScroll} className="flex-grow overflow-y-auto pr-2 md:pr-4 relative pb-10">
                      <div key={`${currentIndex}-${safePage}`} className="animate-fade-in-up">
                        <p className={`text-slate-200 font-sans font-light leading-[1.6] whitespace-pre-wrap px-1 md:px-0 ${DEEP_DIVE_FONT_CLASSES}`}>
                          {renderTextWithDropCap(paragraphs[safePage], safePage === 0)}
                        </p>
                      </div>
                    </div>
                    <div className="flex-shrink-0 pt-4 pb-6 border-t border-white/5 flex items-center justify-between mt-2">
                      <button onClick={() => setViewMode('summary')} className="text-[10px] font-bold text-slate-500 md:hover:text-myth-gold active:text-myth-gold transition-colors duration-150 uppercase tracking-widest flex items-center gap-2 group shrink-0">
                        <span className="material-symbols-outlined text-sm md:group-hover:-translate-x-1 active:-translate-x-1 transition-transform">west</span> SINTESI
                      </button>

                      {/* Pag Navigator - Desktop Version */}
                      <div 
                        key={`page-counter-desktop-${safePage}`} 
                        className="hidden md:flex flex-col items-center bg-black/40 backdrop-blur-md px-4 py-2 rounded-[1.2rem] border border-white/5 shadow-2xl animate-fade-in group/pill mx-1"
                      >
                        <div className="text-[8px] text-myth-gold font-serif tracking-[0.2em] font-bold uppercase mb-1.5 opacity-80 whitespace-nowrap">
                          {currentArchetype.name.split(' ').pop()} • {safePage + 1}/{paragraphs.length}
                        </div>
                        <div className="flex gap-1.5 px-0.5">
                          {paragraphs.map((_, idx) => (
                            <div key={idx} className="relative group/dot">
                              <button 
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
                              CHIUDI
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      {fullscreenImg && <ImageLightbox src={fullscreenImg} alt={currentArchetype.name} onClose={() => setFullscreenImg(null)} />}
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

export default ArchetypeModal;
