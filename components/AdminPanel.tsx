
import React, { useState } from 'react';
import { ARCHETYPES, JOURNEY } from '../constants';
import { Archetype, JourneyStage } from '../types';

interface AdminPanelProps {
  archetypes: Archetype[];
  journey: JourneyStage[];
  onUpdateArchetype: (a: Archetype) => void;
  onUpdateJourney: (j: JourneyStage) => void;
  onClose: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ archetypes: initialArchetypes, journey: initialJourney, onUpdateArchetype, onUpdateJourney, onClose }) => {
  const [activeTab, setActiveTab] = useState<'archetypes' | 'journey'>('archetypes');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error', message: string, details?: string[] } | null>(null);
  
  // Local copies for editing
  const [localArchetypes, setLocalArchetypes] = useState<Archetype[]>(initialArchetypes);
  const [localJourney, setLocalJourney] = useState<JourneyStage[]>(initialJourney);
  
  const [modifiedItems, setModifiedItems] = useState<{ archetypes: Set<string>, journey: Set<number> }>({ 
    archetypes: new Set(), 
    journey: new Set() 
  });

  const handleUpdateArchetype = (id: string, field: keyof Archetype, value: string) => {
    setLocalArchetypes(prev => prev.map(a => a.id === id ? { ...a, [field]: value } : a));
    
    setModifiedItems(prev => {
      const next = new Set(prev.archetypes);
      next.add(id);
      return { ...prev, archetypes: next };
    });
  };

  const handleUpdateJourney = (step: number, field: keyof JourneyStage, value: string) => {
    setLocalJourney(prev => prev.map(s => s.step === step ? { ...s, [field]: value } : s));
    
    setModifiedItems(prev => {
      const next = new Set(prev.journey);
      next.add(step);
      return { ...prev, journey: next };
    });
  };

  const handleSave = async () => {
    if (modifiedItems.archetypes.size === 0 && modifiedItems.journey.size === 0) {
      setSaveStatus({ type: 'error', message: 'Nessuna modifica rilevata.' });
      return;
    }

    setIsSaving(true);
    setSaveStatus(null);
    try {
      const archetypePromises = Array.from(modifiedItems.archetypes).map(id => {
        const arch = localArchetypes.find(a => a.id === id);
        return arch ? onUpdateArchetype(arch) : Promise.resolve();
      });

      const journeyPromises = Array.from(modifiedItems.journey).map(step => {
        const stage = localJourney.find(s => s.step === step);
        return stage ? onUpdateJourney(stage) : Promise.resolve();
      });

      await Promise.all([...archetypePromises, ...journeyPromises]);
      
      setSaveStatus({ 
        type: 'success', 
        message: 'Modifiche inviate a Firebase!', 
        details: [
          `Archetipi: ${modifiedItems.archetypes.size}`,
          `Tappe: ${modifiedItems.journey.size}`
        ]
      });
      
      setModifiedItems({ archetypes: new Set(), journey: new Set() });
      setTimeout(() => setSaveStatus(null), 3000);

    } catch (error) {
      setSaveStatus({ type: 'error', message: error instanceof Error ? error.message : 'Errore nel salvataggio.' });
      setTimeout(() => setSaveStatus(null), 5000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportData = () => {
    const data = {
      archetypes: localArchetypes,
      journey: localJourney,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `viaggio-unico-export-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const currentArchetype = localArchetypes[currentIndex];
  const currentStage = localJourney[currentIndex];
  const totalItems = activeTab === 'archetypes' ? localArchetypes.length : localJourney.length;

  const next = () => setCurrentIndex(prev => (prev + 1) % totalItems);
  const prev = () => setCurrentIndex(prev => (prev - 1 + totalItems) % totalItems);

  const switchTab = (tab: 'archetypes' | 'journey') => {
    setActiveTab(tab);
    setCurrentIndex(0);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col animate-fade-in overflow-hidden">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 p-3 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-4">
          <h2 className="text-myth-gold font-serif text-lg tracking-[0.2em] uppercase">Manager</h2>
          <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
            <button 
              onClick={() => switchTab('archetypes')}
              className={`px-4 py-1.5 text-[9px] font-serif tracking-[0.2em] rounded transition-all ${activeTab === 'archetypes' ? 'bg-myth-gold text-myth-dark font-bold' : 'text-slate-500 hover:text-white'}`}
            >
              ARCHETIPI
            </button>
            <button 
              onClick={() => switchTab('journey')}
              className={`px-4 py-1.5 text-[9px] font-serif tracking-[0.2em] rounded transition-all ${activeTab === 'journey' ? 'bg-myth-gold text-myth-dark font-bold' : 'text-slate-500 hover:text-white'}`}
            >
              IL VIAGGIO
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 absolute left-1/2 -translate-x-1/2">
          {/* Dropdown Selector */}
          <select 
            value={currentIndex}
            onChange={(e) => setCurrentIndex(parseInt(e.target.value))}
            className="bg-slate-950 border border-slate-700 text-myth-gold font-serif text-[11px] tracking-widest px-6 py-2 rounded-lg outline-none focus:border-myth-gold transition-all cursor-pointer uppercase min-w-[240px]"
          >
            {(activeTab === 'archetypes' ? localArchetypes : localJourney).map((item, index) => (
              <option key={index} value={index}>
                {activeTab === 'archetypes' ? (item as Archetype).name : `Tappa ${index + 1}: ${(item as JourneyStage).title}`}
              </option>
            ))}
          </select>

          {/* Export Button */}
          <button 
            onClick={handleExportData}
            title="Esporta i dati per sincronizzare il codice locale"
            className="flex items-center justify-center p-2 bg-slate-950 border border-slate-800 text-slate-500 hover:text-myth-gold hover:border-myth-gold/30 rounded-lg transition-all group"
          >
            <span className="material-symbols-outlined text-xl group-hover:scale-110 transition-transform">download</span>
          </button>
        </div>
        
        <div className="flex gap-4 items-center">
          {saveStatus && (
            <div className={`flex flex-col items-end`}>
              <span className={`text-[9px] font-serif tracking-widest uppercase px-3 py-1 rounded ${saveStatus.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                {saveStatus.message}
              </span>
              {saveStatus.details && (
                <div className="flex gap-2 mt-1">
                  {saveStatus.details.map((d, i) => (
                    <span key={i} className="text-[7px] text-slate-500 uppercase tracking-tighter">{d}</span>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="relative group">
            {modifiedItems.archetypes.size + modifiedItems.journey.size > 0 && !isSaving && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3 z-20">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-myth-gold opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-myth-gold text-[7px] items-center justify-center text-myth-dark font-bold">
                  {modifiedItems.archetypes.size + modifiedItems.journey.size}
                </span>
              </span>
            )}
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="relative bg-myth-gold text-myth-dark px-6 py-2 rounded-sm font-serif font-bold text-[10px] tracking-[0.2em] uppercase hover:shadow-[0_0_20px_rgba(212,175,55,0.3)] transition-all disabled:opacity-50"
            >
              <span className="relative z-10">{isSaving ? 'SALVATAGGIO...' : 'SALVA TUTTO'}</span>
            </button>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
             <span className="material-symbols-outlined text-2xl">close</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col overflow-hidden relative">
        
        {/* Navigation Buttons (Floating Sides) */}
        <div className="absolute inset-y-0 left-0 w-16 flex items-center justify-center z-10 pointer-events-none">
          <button 
            onClick={prev}
            className="w-12 h-24 bg-slate-900/60 hover:bg-slate-900 border border-l-0 border-myth-gold/30 text-myth-gold transition-all flex items-center justify-center group pointer-events-auto rounded-r-xl"
          >
            <span className="material-symbols-outlined text-4xl group-hover:-translate-x-1 transition-transform">chevron_left</span>
          </button>
        </div>
        <div className="absolute inset-y-0 right-0 w-16 flex items-center justify-center z-10 pointer-events-none">
          <button 
            onClick={next}
            className="w-12 h-24 bg-slate-900/60 hover:bg-slate-900 border border-r-0 border-myth-gold/30 text-myth-gold transition-all flex items-center justify-center group pointer-events-auto rounded-l-xl"
          >
            <span className="material-symbols-outlined text-4xl group-hover:translate-x-1 transition-transform">chevron_right</span>
          </button>
        </div>

        {/* Editor Body */}
        <div 
          /* LAYOUT: Padding globale e spazio verticale tra gli elementi principali */
          className="flex-grow overflow-y-auto px-4 py-1 md:px-12 md:py-1 mx-auto w-full space-y-2 animate-fade-in custom-scrollbar-hide" 
          key={`${activeTab}-${currentIndex}`}
        >
          <style>{`
            .custom-scrollbar-hide::-webkit-scrollbar { display: none; }
            .custom-scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
          `}</style>
          {activeTab === 'archetypes' ? (
            /* LAYOUT: Padding interno della scheda e bordi */
            <div className="bg-slate-900/30 border border-slate-800 p-4 rounded-2xl shadow-2xl">
              {/* LAYOUT: Margine inferiore dell'intestazione interna */}
              <div className="flex justify-between items-end border-b border-myth-gold/20 pb-2 mb-3">
                <div>
                  <p className="text-myth-gold/50 font-serif text-[9px] tracking-[0.4em] uppercase mb-0.5">Archetipo {currentIndex + 1} di 12</p>
                  <h3 className="text-myth-gold font-serif text-2xl tracking-widest uppercase">{currentArchetype.name}</h3>
                </div>
                <span className="text-slate-700 font-mono text-[9px] mb-1">{currentArchetype.id}</span>
              </div>
              
              {/* LAYOUT: Griglia dei campi (gap-x = spazio orizzontale, gap-y = spazio verticale) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2">
                 {/* LAYOUT: Spazio tra etichetta e input (space-y-1) */}
                 <div className="space-y-1">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Motto</label>
                    <input 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-200 rounded-lg focus:border-myth-gold outline-none transition-all"
                      value={currentArchetype.motto}
                      onChange={(e) => handleUpdateArchetype(currentArchetype.id, 'motto', e.target.value)}
                    />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Desiderio</label>
                    <input 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-200 rounded-lg focus:border-myth-gold outline-none transition-all"
                      value={currentArchetype.desire}
                      onChange={(e) => handleUpdateArchetype(currentArchetype.id, 'desire', e.target.value)}
                    />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Paura</label>
                    <input 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-200 rounded-lg focus:border-myth-gold outline-none transition-all"
                      value={currentArchetype.fear}
                      onChange={(e) => handleUpdateArchetype(currentArchetype.id, 'fear', e.target.value)}
                    />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Luce (Dono)</label>
                    <input 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-200 rounded-lg focus:border-myth-gold outline-none transition-all"
                      value={currentArchetype.gift}
                      onChange={(e) => handleUpdateArchetype(currentArchetype.id, 'gift', e.target.value)}
                    />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Ombra</label>
                    <input 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-200 rounded-lg focus:border-myth-gold outline-none transition-all"
                      value={currentArchetype.shadow}
                      onChange={(e) => handleUpdateArchetype(currentArchetype.id, 'shadow', e.target.value)}
                    />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Strategia</label>
                    <input 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-200 rounded-lg focus:border-myth-gold outline-none transition-all"
                      value={currentArchetype.strategy}
                      onChange={(e) => handleUpdateArchetype(currentArchetype.id, 'strategy', e.target.value)}
                    />
                 </div>
                 <div className="space-y-1 lg:col-span-1">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Risposta Ordinaria</label>
                    <textarea 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-300 rounded-lg focus:border-myth-gold outline-none min-h-[90px] transition-all"
                      value={currentArchetype.ordinaryResponse}
                      onChange={(e) => handleUpdateArchetype(currentArchetype.id, 'ordinaryResponse', e.target.value)}
                    />
                 </div>
                 <div className="space-y-1 lg:col-span-2">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Risposta Straordinaria</label>
                    <textarea 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-300 rounded-lg focus:border-myth-gold outline-none min-h-[90px] transition-all"
                      value={currentArchetype.straordinariaResponse}
                      onChange={(e) => handleUpdateArchetype(currentArchetype.id, 'straordinariaResponse', e.target.value)}
                    />
                 </div>
              </div>

              {/* LAYOUT: Margine e padding del separatore Deep Dive (mt-4 pt-2) */}
              <div className="space-y-1 mt-4 pt-2 border-t border-slate-800">
                  <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Approfondimento Completo (Deep Dive)</label>
                  <textarea 
                    className="w-full bg-slate-950 border border-slate-800 p-3 text-xs text-slate-300 rounded-xl focus:border-myth-gold outline-none min-h-[300px] leading-relaxed transition-all"
                    value={currentArchetype.deepDive}
                    onChange={(e) => handleUpdateArchetype(currentArchetype.id, 'deepDive', e.target.value)}
                  />
              </div>
            </div>
          ) : (
            /* LAYOUT: Journey Stage Section */
            <div className="bg-slate-900/30 border border-slate-800 p-4 rounded-2xl shadow-2xl">
              <div className="flex justify-between items-end border-b border-myth-gold/20 pb-2 mb-3">
                <div>
                  <p className="text-myth-gold/50 font-serif text-[9px] tracking-[0.4em] uppercase mb-0.5">Tappa {currentStage.step} di 12</p>
                  <h3 className="text-myth-gold font-serif text-2xl tracking-widest uppercase">{currentStage.title}</h3>
                </div>
                <span className="text-slate-700 font-serif text-[9px] tracking-widest uppercase mb-1">{currentStage.act}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2">
                 <div className="space-y-1">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Titolo</label>
                    <input 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-200 rounded-lg focus:border-myth-gold outline-none transition-all"
                      value={currentStage.title}
                      onChange={(e) => handleUpdateJourney(currentStage.step, 'title', e.target.value)}
                    />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Correlazione Archetipo</label>
                    <input 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-200 rounded-lg focus:border-myth-gold outline-none transition-all"
                      value={currentStage.archetype}
                      onChange={(e) => handleUpdateJourney(currentStage.step, 'archetype', e.target.value)}
                    />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Fase (Atto)</label>
                    <input 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-400 rounded-lg outline-none cursor-not-allowed"
                      value={currentStage.act}
                      disabled
                    />
                 </div>
                 
                 <div className="space-y-1 lg:col-span-1">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Narrativa Breve</label>
                    <textarea 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-200 rounded-lg focus:border-myth-gold outline-none min-h-[90px] transition-all"
                      value={currentStage.narrative}
                      onChange={(e) => handleUpdateJourney(currentStage.step, 'narrative', e.target.value)}
                    />
                 </div>
                 <div className="space-y-1 lg:col-span-2">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Narrativa Approfondita</label>
                    <textarea 
                      className="w-full bg-slate-950 border border-slate-800 p-3 text-xs text-slate-300 rounded-xl focus:border-myth-gold outline-none min-h-[90px] leading-relaxed transition-all"
                      value={currentStage.deepNarrative}
                      onChange={(e) => handleUpdateJourney(currentStage.step, 'deepNarrative', e.target.value)}
                    />
                 </div>

                 <div className="space-y-1 lg:col-span-1">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Psicologia Breve</label>
                    <textarea 
                      className="w-full bg-slate-950 border border-slate-800 p-1.5 text-xs text-slate-200 rounded-lg focus:border-myth-gold outline-none min-h-[90px] transition-all"
                      value={currentStage.psychological}
                      onChange={(e) => handleUpdateJourney(currentStage.step, 'psychological', e.target.value)}
                    />
                 </div>
                 <div className="space-y-1 lg:col-span-2">
                    <label className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-serif bg-slate-950 px-2 py-0.5 inline-block rounded">Psicologia Approfondita</label>
                    <textarea 
                      className="w-full bg-slate-950 border border-slate-800 p-3 text-xs text-slate-300 rounded-xl focus:border-myth-gold outline-none min-h-[90px] leading-relaxed transition-all"
                      value={currentStage.deepPsychological}
                      onChange={(e) => handleUpdateJourney(currentStage.step, 'deepPsychological', e.target.value)}
                    />
                 </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Navigation Info */}
      <div className="bg-slate-900 border-t border-slate-800 p-3 flex justify-center items-center gap-8 shrink-0">
          <button 
            onClick={prev}
            className="flex items-center gap-2 text-myth-gold/60 hover:text-myth-gold transition-colors font-serif text-[9px] tracking-widest uppercase"
          >
            <span className="material-symbols-outlined text-sm">west</span> Precedente
          </button>
          
          <div className="h-1 w-32 bg-slate-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-myth-gold transition-all duration-500"
              style={{ width: `${((currentIndex + 1) / totalItems) * 100}%` }}
            ></div>
          </div>
          
          <button 
            onClick={next}
            className="flex items-center gap-2 text-myth-gold/60 hover:text-myth-gold transition-colors font-serif text-[9px] tracking-widest uppercase"
          >
            Successivo <span className="material-symbols-outlined text-sm">east</span>
          </button>
      </div>
    </div>
  );
};

export default AdminPanel;
