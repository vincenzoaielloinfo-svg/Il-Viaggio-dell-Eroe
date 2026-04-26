
import React from 'react';
import { ARCHETYPES } from '../constants';
import { Archetype } from '../types';

interface Props {
  archetypes: Archetype[];
  onSelect: (arch: Archetype) => void;
}

const ArchetypeGrid: React.FC<Props> = ({ archetypes, onSelect }) => {
  return (
    <div className="animate-fade-in">
      <div className="text-center mb-8 md:mb-16">
        <h2 className="text-xl md:text-5xl font-serif text-white mb-3 md:mb-4 uppercase tracking-wider">12 Volti della Coscienza</h2>
        <p className="text-slate-400 max-w-3xl mx-auto text-[13px] md:text-lg leading-relaxed px-4 italic md:not-italic font-light">
          Le figure che seguono sono Archetipi ricorrenti che abitano le nostre storie e la nostra psiche.<br className="hidden md:block" />
          Ogni Archetipo è una funzione. Quando "agiamo" un Archetipo, ci poniamo tra la sua Luce e l'Ombra che noi stessi produciamo. <span className="hidden md:inline">È interessante notare, nella metafora, che siamo a favore dell'Ombra solo quando diamo le spalle alla Luce. Studiare questi Archetipi dovrebbe stimolare la capacità di produrre Luce da dentro e gestire consapevolmente le Ombre che produciamo quando illuminiamo il Mondo.</span>
          <span className="md:hidden block mt-2 opacity-80">
            Nella metafora, siamo a favore dell'Ombra solo quando diamo le spalle alla Luce. Studiare questi Archetipi stimola la capacità di produrre Luce da dentro.
          </span>
        </p>
      </div>

      {/* Navigatore Rapido Mobile */}
      <div className="md:hidden flex overflow-x-auto gap-2 pb-6 px-2 no-scrollbar">
        {archetypes.map((arch) => (
          <button 
            key={`nav-${arch.id}`}
            onClick={() => {
              const el = document.getElementById(`arch-${arch.id}`);
              el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            className="flex-shrink-0 px-4 py-2 bg-slate-900 border border-slate-800 rounded-full text-[10px] text-myth-gold font-serif whitespace-nowrap active:bg-myth-gold active:text-myth-dark"
          >
            {arch.name}
          </button>
        ))}
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
        {archetypes.map((arch) => (
          <div 
            key={arch.id}
            id={`arch-${arch.id}`}
            onClick={() => onSelect(arch)}
            className="bg-slate-900/50 rounded-xl overflow-hidden border border-slate-800 cursor-pointer md:hover:border-myth-gold active:border-myth-gold group transition-all duration-500 md:hover:-translate-y-2 active:scale-[0.98] md:hover:shadow-[0_20px_50px_-20px_rgba(212,175,55,0.3)] active:shadow-none"
          >
            <div className="h-64 overflow-hidden relative">
              <img 
                src={arch.img} 
                alt={arch.name} 
                className="w-full h-full object-cover opacity-80 md:opacity-60 md:group-hover:opacity-100 active:opacity-100 md:group-hover:scale-110 transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent"></div>
              <div className="absolute bottom-4 left-6">
                <h3 className="font-serif text-2xl font-bold text-white md:group-hover:text-myth-gold active:text-myth-gold transition-colors duration-300">
                  {arch.name}
                </h3>
              </div>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <p className="text-[10px] font-bold text-myth-gold uppercase tracking-[0.2em] mb-1">Desiderio</p>
                <p className="text-sm text-slate-300 line-clamp-2 italic leading-relaxed">
                  "{arch.desire}"
                </p>
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase tracking-widest">Esplora Dettagli</span>
                <span className="material-symbols-outlined text-myth-gold text-lg md:group-hover:translate-x-1 active:translate-x-1 transition-transform">arrow_forward</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ArchetypeGrid;
