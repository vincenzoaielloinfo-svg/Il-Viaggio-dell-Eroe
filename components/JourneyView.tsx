
import React, { useState, useEffect } from 'react';
import { JourneyStage } from '../types';
import JourneyModal from './JourneyModal';

interface Props {
  journey: JourneyStage[];
  onModalToggle?: (open: boolean) => void;
}

const JourneyView: React.FC<Props> = ({ journey, onModalToggle }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [displayMode, setDisplayMode] = useState<'narrative' | 'psychological'>('narrative');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    onModalToggle?.(isModalOpen);
  }, [isModalOpen, onModalToggle]);
  
  const currentStage = journey[currentIndex];

  useEffect(() => {
    const nextIdx = Math.min(journey.length - 1, currentIndex + 1);
    const prevIdx = Math.max(0, currentIndex - 1);
    [journey[nextIdx].img, journey[prevIdx].img].forEach(src => {
      const img = new Image();
      img.src = src;
    });
  }, [currentIndex, journey]);

  useEffect(() => {
    setImgLoaded(false);
  }, [currentStage.img]);

  const nextStage = () => setCurrentIndex(i => Math.min(journey.length - 1, i + 1));
  const prevStage = () => setCurrentIndex(i => Math.max(0, i - 1));

  return (
    <div className="animate-fade-in w-full h-full flex flex-col px-0 md:px-0 overflow-x-hidden">
      <div className="flex items-center justify-between mb-4 md:mb-4 border-b border-slate-800 pb-2 md:pb-4 px-2 md:px-0">
        <div className="flex-grow">
          <h2 className="text-sm md:text-3xl font-serif text-white uppercase tracking-wider">MAPPA DEL VIAGGIO</h2>
          <p className="hidden md:block text-slate-500 text-[10px] italic font-light">
            "Ogni storia mai raccontata segue questo sentiero segreto del cuore e della mente."
          </p>
        </div>
        
        <div className="flex items-center gap-1 md:gap-6">
          <div className="flex items-center gap-0 md:gap-4">
            <button 
              onClick={prevStage}
              disabled={currentIndex === 0}
              className="text-white/20 md:hover:text-myth-gold active:text-myth-gold transition-all duration-150 disabled:opacity-0 animate-blink-subtle active:scale-95"
            >
              <span className="material-symbols-outlined text-2xl md:text-4xl font-light">chevron_left</span>
            </button>
            <button 
              onClick={nextStage}
              disabled={currentIndex === journey.length - 1}
              className="text-white/20 md:hover:text-myth-gold active:text-myth-gold transition-all duration-150 disabled:opacity-0 animate-blink-subtle active:scale-95"
            >
              <span className="material-symbols-outlined text-2xl md:text-4xl font-light">chevron_right</span>
            </button>
          </div>
          
          <div className="text-right border-l border-slate-800 pl-2 md:pl-6 h-fit whitespace-nowrap">
            <span className="text-myth-gold font-bold text-[6px] md:text-[8px] tracking-widest uppercase block mb-0">Tappa</span>
            <span className="text-white font-serif text-xs md:text-xl tracking-tighter font-bold">{currentStage.step} / {journey.length}</span>
          </div>
        </div>
      </div>

      <div className="flex-grow grid grid-cols-1 lg:grid-cols-12 gap-6 h-auto lg:h-[calc(100vh-180px)] min-h-[500px] items-stretch pb-10 lg:pb-0">
        
        {/* Sidebar compattata - Hidden on mobile, visible on lg */}
        <div className="hidden lg:flex lg:col-span-3 xl:col-span-2 flex-col space-y-1 overflow-y-auto h-full pr-2 border-r border-slate-800/20">
          <div className="px-2 py-0.5 mb-2">
            <h3 className="text-slate-600 font-serif text-[9px] uppercase tracking-[0.3em]">Indice</h3>
          </div>
          {journey.map((stage, index) => (
            <div 
              key={stage.step}
              onClick={() => setCurrentIndex(index)}
              className={`p-2.5 border-l-2 cursor-pointer transition-all group rounded-r-xl ${
                currentIndex === index 
                  ? 'border-myth-gold bg-slate-800/30' 
                  : 'border-slate-800/10 bg-transparent hover:bg-slate-800/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className={`text-[9px] font-bold font-serif w-5 h-5 flex items-center justify-center rounded-full border transition-all ${currentIndex === index ? 'bg-myth-gold text-myth-dark border-myth-gold' : 'border-slate-800 text-slate-600'}`}>
                  {stage.step}
                </span>
                <h4 className={`font-serif text-[11px] font-bold tracking-wide truncate ${currentIndex === index ? 'text-white' : 'text-slate-600 group-hover:text-slate-500'}`}>
                  {stage.title}
                </h4>
              </div>
            </div>
          ))}
        </div>

        {/* Box Centrale compattato */}
        <div className="lg:col-span-5 xl:col-span-6 flex flex-col bg-slate-900/40 border border-slate-800/40 rounded-[2rem] p-6 lg:p-8 xl:p-10 shadow-2xl relative overflow-hidden [container-type:inline-size]">
          <div className="flex-grow flex flex-col h-full relative z-10">
            <div className="flex items-center gap-3 mb-4 lg:mb-6">
              <span className="text-myth-gold font-bold tracking-[0.4em] text-[10px] uppercase">Sintesi</span>
              <div className="h-[1px] flex-grow bg-slate-800/50"></div>
            </div>

            <h3 className="text-[7cqw] lg:text-[5.5cqw] font-serif text-white font-bold mb-6 lg:mb-8 leading-none uppercase">
              {currentStage.title}
            </h3>

            <div className="flex gap-2 bg-slate-950/80 p-1 rounded-xl border border-slate-800/50 mb-6 lg:mb-8 max-w-[280px]">
              <button 
                onClick={() => setDisplayMode('narrative')}
                className={`flex-1 py-2 rounded-lg font-bold uppercase tracking-widest text-[9px] transition-all ${displayMode === 'narrative' ? 'bg-myth-gold text-myth-dark shadow-lg' : 'text-slate-500 hover:text-white'}`}
              >
                Narrativo
              </button>
              <button 
                onClick={() => setDisplayMode('psychological')}
                className={`flex-1 py-2 rounded-lg font-bold uppercase tracking-widest text-[9px] transition-all ${displayMode === 'psychological' ? 'bg-myth-gold text-myth-dark shadow-lg' : 'text-slate-500 hover:text-white'}`}
              >
                Psicologico
              </button>
            </div>

            <div className="flex-grow overflow-y-auto pr-2 lg:pr-4 mb-4 lg:mb-8" key={`${currentIndex}-${displayMode}`}>
              <div className="animate-fade-in-up">
                <p className="text-sm md:text-base text-slate-400 leading-relaxed font-light italic font-sans px-1 pb-4">
                  {displayMode === 'narrative' ? currentStage.narrative : currentStage.psychological}
                </p>
                
                {/* Visualizzato solo su schermi grandi */}
                <div className="hidden lg:flex mt-8 p-5 bg-slate-950/50 border border-myth-gold/10 rounded-2xl items-center gap-4 group hover:border-myth-gold/30 transition-all">
                  <div className="bg-myth-gold/10 p-2.5 rounded-xl text-myth-gold">
                    <span className="material-symbols-outlined text-2xl">psychology_alt</span>
                  </div>
                  <div>
                    <h4 className="text-myth-gold/50 font-serif text-[9px] mb-0.5 uppercase tracking-[0.2em] font-bold">Archetipo di Riferimento</h4>
                    <p className="text-slate-200 text-base font-serif italic">{currentStage.archetype}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Pulsante Approfondisci Mobile */}
            <div className="lg:hidden mb-4">
              <button 
                onClick={() => setIsModalOpen(true)}
                className="w-full px-6 py-3 rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] transition-all bg-myth-gold text-myth-dark shadow-xl flex items-center justify-center gap-3 active:scale-95"
              >
                <span className="material-symbols-outlined text-lg">auto_stories</span>
                Approfondisci Tappa
              </button>
            </div>

            {/* Immagine Mobile (subito sotto il pulsante approfondisci) */}
            <div className="lg:hidden relative h-[220px] rounded-2xl overflow-hidden border border-slate-800 mb-4">
              <img src={currentStage.img} className="w-full h-full object-cover" alt={currentStage.title} />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-transparent"></div>
              <h4 className="absolute bottom-4 left-4 text-white font-serif text-lg md:text-xl uppercase tracking-widest">{currentStage.title}</h4>
            </div>

            {/* Card Archetipo Correlato Mobile (subito sotto l'immagine) */}
            <div className="lg:hidden mb-6 p-4 bg-slate-800/40 border border-myth-gold/20 rounded-2xl flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-3">
                <div className="bg-myth-gold/10 p-2 rounded-lg text-myth-gold">
                  <span className="material-symbols-outlined text-xl">psychology_alt</span>
                </div>
                <div>
                  <h4 className="text-myth-gold/50 font-serif text-[8px] mb-0 uppercase tracking-[0.2em] font-bold">Archetipo di Riferimento</h4>
                  <p className="text-white text-sm font-serif italic leading-tight">{currentStage.archetype}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-between mt-auto pt-4 md:pt-6 border-t border-slate-800/30">
            <button 
              disabled={currentIndex === 0}
              onClick={prevStage}
              className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 md:hover:text-myth-gold active:text-myth-gold transition-all duration-150 disabled:opacity-0 group active:scale-95"
            >
              <span className="material-symbols-outlined text-lg md:group-hover:-translate-x-1 active:-translate-x-1 transition-transform">west</span> Prec.
            </button>
            <button 
              disabled={currentIndex === journey.length - 1}
              onClick={nextStage}
              className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 md:hover:text-myth-gold active:text-myth-gold transition-all duration-150 disabled:opacity-0 group active:scale-95"
            >
              Succ. <span className="material-symbols-outlined text-lg md:group-hover:translate-x-1 active:translate-x-1 transition-transform">east</span>
            </button>
          </div>
        </div>

        {/* Box Immagine Desktop */}
        <div 
          className="hidden lg:block lg:col-span-4 xl:col-span-4 relative group overflow-hidden rounded-[2.5rem] border border-slate-800 shadow-2xl bg-slate-950 h-full"
        >
          <div className="absolute inset-0 bg-slate-950">
            {!imgLoaded && (
              <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 animate-shimmer bg-[length:200%_100%]"></div>
            )}
            <img 
              key={currentStage.img}
              src={currentStage.img} 
              alt={currentStage.title} 
              onLoad={() => setImgLoaded(true)}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-out ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
            />
          </div>

          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent pointer-events-none"></div>
          
          <div className="absolute bottom-6 left-6 lg:bottom-8 lg:left-8 z-20 flex flex-col items-start w-full pr-12 box-border">
             <button 
               onClick={() => setIsModalOpen(true)}
               className="mb-4 px-6 py-3 rounded-full text-[9px] font-bold uppercase tracking-[0.3em] transition-all bg-myth-gold text-myth-dark hover:bg-white hover:scale-105 active:scale-95 shadow-xl items-center gap-2 animate-pulse-subtle"
             >
               <span className="material-symbols-outlined text-base">auto_stories</span>
               Approfondisci Tappa
             </button>
             <h5 className="text-white font-serif text-lg md:text-xl uppercase tracking-[0.2em] drop-shadow-lg">{currentStage.title}</h5>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <JourneyModal 
          stage={currentStage} 
          allStages={journey}
          initialDisplayMode={displayMode}
          onClose={() => setIsModalOpen(false)} 
        />
      )}

      <style>{`
        @keyframes blink { 0%, 100% { opacity: 0.2; } 50% { opacity: 1; } }
        .animate-blink-subtle { animation: blink 2s ease-in-out infinite; }
        @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        .animate-shimmer { animation: shimmer 2.5s infinite linear; }
        @keyframes pulse-subtle {
          0%, 100% { transform: scale(1); box-shadow: 0 0 0 rgba(212, 175, 55, 0); }
          50% { transform: scale(1.03); box-shadow: 0 0 30px rgba(212, 175, 55, 0.4); }
        }
        .animate-pulse-subtle { animation: pulse-subtle 3s ease-in-out infinite; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in-up { animation: fadeInUp 0.5s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .animate-fade-in { animation: fadeIn 0.6s ease-out forwards; }
      `}</style>
    </div>
  );
};

export default JourneyView;
