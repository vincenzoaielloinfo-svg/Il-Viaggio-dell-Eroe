
import React, { useState, useEffect } from 'react';
import { ViewMode, Archetype, JourneyStage } from './types';
import ArchetypeGrid from './components/ArchetypeGrid';
import JourneyView from './components/JourneyView';
import ArchetypeModal from './components/ArchetypeModal';
import AdminPanel from './components/AdminPanel';
import { ARCHETYPES as INITIAL_ARCHETYPES, JOURNEY as INITIAL_JOURNEY } from './constants';

import { auth, db, googleProvider } from './src/lib/firebase';
import { onAuthStateChanged, signInWithPopup } from 'firebase/auth';
import { collection, onSnapshot, doc, setDoc, query, orderBy } from 'firebase/firestore';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ViewMode | null>(null);
  const [selectedArchetypeId, setSelectedArchetypeId] = useState<string | null>(null);
  const [isJourneyModalOpen, setIsJourneyModalOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);
  const [isIframe, setIsIframe] = useState(false);
  const [user, setUser] = useState(auth.currentUser);
  const [loading, setLoading] = useState(true);

  // Lifted state for management
  const [archetypes, setArchetypes] = useState<Archetype[]>(INITIAL_ARCHETYPES);
  const [journey, setJourney] = useState<JourneyStage[]>(INITIAL_JOURNEY);

  // Sync with Firebase
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });

    const archetypesRef = collection(db, 'archetypes');
    const unsubArchetypes = onSnapshot(archetypesRef, (snapshot) => {
      console.log(`Firebase: Ricevuti ${snapshot.size} archetipi`);
      const fbArchetypes = snapshot.docs.map(doc => doc.data() as Archetype);
      setArchetypes(prev => {
        const merged = [...INITIAL_ARCHETYPES];
        fbArchetypes.forEach(fbArch => {
          const idx = merged.findIndex(a => a.id === fbArch.id);
          if (idx !== -1) {
            console.log(`Firebase: Aggiorno archetipo ${fbArch.id} con dati remoti`);
            merged[idx] = fbArch;
          } else {
            merged.push(fbArch);
          }
        });
        return merged;
      });
    }, (error) => {
      console.error("Firebase Archetypes Sync Error:", error);
    });

    const journeyRef = query(collection(db, 'journey'), orderBy('step', 'asc'));
    const unsubJourney = onSnapshot(journeyRef, (snapshot) => {
      console.log(`Firebase: Ricevute ${snapshot.size} tappe del viaggio`);
      const fbJourney = snapshot.docs.map(doc => doc.data() as JourneyStage);
      setJourney(prev => {
        const merged = [...INITIAL_JOURNEY];
        fbJourney.forEach(stage => {
          const idx = merged.findIndex(s => s.step === stage.step);
          if (idx !== -1) {
            console.log(`Firebase: Aggiorno tappa ${stage.step} con dati remoti`);
            merged[idx] = stage;
          }
        });
        return merged;
      });
      setLoading(false);
    }, (error) => {
      console.error("Firebase Journey Sync Error:", error);
      setLoading(false);
    });

    return () => {
      unsubAuth();
      unsubArchetypes();
      unsubJourney();
    };
  }, []);

  const isAdmin = user?.email === 'vincenzoaiello.info@gmail.com';

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await auth.signOut();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const updateArchetype = async (updatedArchetype: Archetype) => {
    try {
      if (!isAdmin) {
        alert("Devi essere admin per salvare.");
        return;
      }
      await setDoc(doc(db, 'archetypes', updatedArchetype.id), updatedArchetype);
    } catch (error) {
       console.error("Firebase Update Error:", error);
       alert("Errore nel salvataggio su Firebase. Verifica i permessi.");
    }
  };

  const updateJourney = async (updatedStage: JourneyStage) => {
    try {
      if (!isAdmin) {
        alert("Devi essere admin per salvare.");
        return;
      }
      await setDoc(doc(db, 'journey', `step${updatedStage.step}`), updatedStage);
    } catch (error) {
       console.error("Firebase Update Error:", error);
       alert("Errore nel salvataggio su Firebase. Verifica i permessi.");
    }
  };

  useEffect(() => {
    setIsIframe(window.self !== window.top);
    
    const handleFullscreenChange = () => {
      const doc = document as any;
      setIsFullscreen(!!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement));
    };

    const handleFirstClick = () => {
      const doc = document as any;
      const docElm = document.documentElement as any;
      const isEnabled = doc.fullscreenEnabled || doc.webkitFullscreenEnabled || doc.mozFullScreenEnabled || doc.msFullscreenEnabled;
      
      if (isEnabled) {
        const requestFullscreen = docElm.requestFullscreen || docElm.webkitRequestFullscreen || docElm.mozRequestFullScreen || docElm.msRequestFullscreen;
        const isCurrentlyFullscreen = !!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement);

        if (!isCurrentlyFullscreen && requestFullscreen) {
          requestFullscreen.call(docElm).catch((err: any) => {
            console.warn("Fullscreen request failed:", err);
          });
        }
      }
      window.removeEventListener('click', handleFirstClick);
    };

    window.addEventListener('click', handleFirstClick);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    
    return () => {
      window.removeEventListener('click', handleFirstClick);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFullscreenError(null);
    
    const doc = document as any;
    const docElm = document.documentElement as any;
    
    const isEnabled = doc.fullscreenEnabled || doc.webkitFullscreenEnabled || doc.mozFullScreenEnabled || doc.msFullscreenEnabled;
    
    if (!isEnabled) {
      const message = isIframe 
        ? "Lo schermo intero è limitato nell'anteprima. Clicca l'icona 'Apri in una nuova scheda' in alto a destra per attivarlo."
        : "La modalità schermo intero non è supportata dal tuo browser.";
      setFullscreenError(message);
      setTimeout(() => setFullscreenError(null), 6000);
      return;
    }

    const isCurrentlyFullscreen = !!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement);

    if (!isCurrentlyFullscreen) {
      const requestFullscreen = docElm.requestFullscreen || docElm.webkitRequestFullscreen || docElm.mozRequestFullScreen || docElm.msRequestFullscreen;
      if (requestFullscreen) {
        requestFullscreen.call(docElm).catch((err: any) => {
          const message = isIframe 
            ? "L'anteprima blocca lo schermo intero. Aprilo in una nuova scheda per la modalità immersiva."
            : "Errore nell'attivazione dello schermo intero.";
          setFullscreenError(message);
          setTimeout(() => setFullscreenError(null), 6000);
          console.error("Fullscreen error:", err);
        });
      }
    } else {
      const exitFullscreen = doc.exitFullscreen || doc.webkitExitFullscreen || doc.mozCancelFullScreen || doc.msExitFullscreen;
      if (exitFullscreen) {
        exitFullscreen.call(doc);
      }
    }
  };

  const navigateTo = (mode: ViewMode) => {
    setActiveTab(mode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectedArchetype = selectedArchetypeId 
    ? archetypes.find(a => a.id === selectedArchetypeId) 
    : null;

  return (
    <div className="flex flex-col min-h-screen bg-myth-dark text-slate-200 selection:bg-myth-gold selection:text-myth-dark">
      
      {/* 1. LANDING PAGE */}
      {!activeTab ? (
        <div className="relative min-h-screen w-full flex items-center justify-center overflow-x-hidden py-20 px-4 md:px-8">
          <div className="fixed inset-0 z-0">
            <img 
              src="https://images.unsplash.com/photo-1465925508512-1e7052bb62e6?q=80&w=2000&auto=format&fit=crop" 
              alt="Monomyth Background" 
              className="w-full h-full object-cover opacity-20 scale-105 blur-[2px] animate-pulse-slow"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-myth-dark/20 via-myth-dark/80 to-myth-dark"></div>
          </div>

          <div className="relative z-10 max-w-7xl w-full text-center animate-fade-in">
            <h1 className="text-4xl sm:text-5xl md:text-8xl font-serif font-bold text-myth-gold mb-6 md:mb-8 gold-glow tracking-[0.1em] md:tracking-[0.15em] leading-tight">
              UN VIAGGIO UNICO
            </h1>
            <div className="w-16 md:w-24 h-1 bg-myth-gold/30 mx-auto mb-6 md:mb-8 rounded-full"></div>
            
            <div className="max-w-7xl mx-auto mb-10 md:mb-12">
              <p className="text-lg md:text-3xl text-slate-300 font-light italic leading-relaxed mb-6 text-center px-2 md:px-6">
                "Non si è mai soli nel viaggio, eppure il cammino insegna a brillare come Soli. <br className="hidden md:block" />
                E poichè un Sole non splende mai unicamente per se stesso, ogni Coscienza riverbera sempre per interi mondi che si creano liberamente.."
              </p>
              <div className="text-right pr-2 md:pr-6">
                <span className="text-[10px] md:text-xs font-serif tracking-[0.2em] text-myth-gold/70 not-italic uppercase font-medium">
                  — Vincenzo Aiello —
                </span>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row justify-center items-center gap-6 mt-8 md:mt-12">
              <button 
                onClick={() => navigateTo('archetypes')}
                className="w-full sm:w-auto group relative px-10 py-4 bg-transparent border border-myth-gold/40 text-myth-gold overflow-hidden transition-all duration-500 md:hover:border-myth-gold active:bg-myth-gold/20 active:border-myth-gold"
              >
                <div className="absolute inset-0 bg-myth-gold/10 translate-y-full md:group-hover:translate-y-0 transition-transform duration-500"></div>
                <span className="relative font-serif tracking-[0.3em] uppercase text-sm z-10">I 12 Archetipi</span>
              </button>
              
              <button 
                onClick={() => navigateTo('journey')}
                className="w-full sm:w-auto group relative px-12 py-5 bg-myth-gold text-myth-dark overflow-hidden transition-all duration-500 md:hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] active:scale-95 active:shadow-inner"
              >
                <span className="relative font-serif font-bold tracking-[0.3em] uppercase text-sm z-10">Il Viaggio</span>
              </button>
            </div>
          </div>

          <div className="hidden sm:block absolute top-12 left-12 w-20 md:w-32 h-20 md:h-32 border-l border-t border-myth-gold/10"></div>
          <div className="hidden sm:block absolute bottom-12 right-12 w-20 md:w-32 h-20 md:h-32 border-r border-b border-myth-gold/10"></div>
        </div>
      ) : (
        <div className="flex flex-col min-h-screen animate-fade-in">
          <nav className={`sticky top-0 z-50 bg-slate-900/90 backdrop-blur-xl border-b border-slate-800/50 shadow-2xl transition-all duration-500 ${isJourneyModalOpen ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0'}`}>
            <div className="max-w-[1600px] mx-auto px-4 md:px-6 flex justify-between items-center h-16">
              <div className="flex items-center gap-1 md:gap-3">
                <button 
                  onClick={() => setActiveTab(null)}
                  className="flex items-center gap-1 md:gap-3 group"
                >
                  <span className="material-symbols-outlined text-myth-gold p-1 pr-0 transition-transform duration-700 group-hover:rotate-180">settings_suggest</span>
                  <span className="hidden md:block font-serif text-sm tracking-[0.2em] text-white/80 group-hover:text-myth-gold transition-colors uppercase">VIAGGIO UNICO</span>
                </button>
                
                {/* Fullscreen Button Mobile (Affiancato all'ingranaggio) */}
                <button 
                  onClick={toggleFullscreen}
                  className="md:hidden w-8 h-8 rounded-full flex items-center justify-center bg-slate-800/50 border border-myth-gold/30 text-myth-gold ml-1 active:scale-90 transition-transform"
                >
                  <span className="material-symbols-outlined text-xl">
                    {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
                  </span>
                </button>
              </div>

              <div className="flex gap-2 md:gap-8 h-full">
                <button 
                  onClick={() => navigateTo('archetypes')}
                  className={`px-3 md:px-4 font-serif text-[9px] md:text-xs tracking-[0.2em] border-b-2 transition-all active:text-myth-gold ${activeTab === 'archetypes' ? 'border-myth-gold text-myth-gold' : 'border-transparent text-slate-500 md:hover:text-slate-300'}`}
                >
                  ARCHETIPI
                </button>
                <button 
                  onClick={() => navigateTo('journey')}
                  className={`px-3 md:px-4 font-serif text-[9px] md:text-xs tracking-[0.2em] border-b-2 transition-all active:text-myth-gold ${activeTab === 'journey' ? 'border-myth-gold text-myth-gold' : 'border-transparent text-slate-500 md:hover:text-slate-300'}`}
                >
                  IL VIAGGIO
                </button>
              </div>

              <div className="hidden md:block">
                {/* Fullscreen button will be positioned absolutely or here */}
              </div>
            </div>
          </nav>

          <main className="flex-grow w-full max-w-[1600px] mx-auto px-6 py-8 relative">
            {activeTab === 'archetypes' && <ArchetypeGrid archetypes={archetypes} onSelect={(a) => setSelectedArchetypeId(a.id)} />}
            {activeTab === 'journey' && (
              <JourneyView journey={journey} onModalToggle={(open) => setIsJourneyModalOpen(open)} />
            )}
          </main>

          <footer className="bg-slate-950/50 border-t border-slate-900 py-6 px-8 mt-auto">
            <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row items-center justify-between text-slate-600">
               <p className="text-[10px] tracking-widest uppercase italic">Approfondimento Mitologico e Psicologico</p>
               <div className="flex items-center gap-6 my-4 md:my-0">
                  {isAdmin && (
                    <button 
                      onClick={() => setIsAdminPanelOpen(true)}
                      className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-myth-gold/80 hover:text-myth-gold transition-colors font-medium border border-myth-gold/20 px-3 py-1 rounded-full bg-myth-gold/5"
                    >
                      <span className="material-symbols-outlined text-lg">admin_panel_settings</span>
                      <span>Gestione Contenuti</span>
                    </button>
                  )}
                  
                  <button 
                    onClick={user ? handleLogout : handleLogin}
                    className="flex items-center gap-2 text-[10px] tracking-widest uppercase hover:text-slate-300 transition-colors"
                  >
                    <span className="material-symbols-outlined text-lg">{user ? 'logout' : 'login'}</span>
                    <span>{user ? 'Esci' : 'Accedi come Admin'}</span>
                  </button>

                  <span className="material-symbols-outlined text-lg hover:text-myth-gold cursor-help transition-colors">info</span>
               </div>
               <p className="text-[10px] tracking-widest uppercase">© 2025 Vincenzo Aiello</p>
            </div>
          </footer>
        </div>
      )}

      {/* Pulsante Fullscreen Desktop */}
      <div className={`fixed top-6 right-8 z-[9999] hidden md:flex flex-col items-end gap-3 pointer-events-none transition-transform duration-500 ${isJourneyModalOpen ? 'translate-x-[150%] opacity-0' : 'translate-x-0'}`}>
        {fullscreenError && (
          <div className="bg-red-900/90 backdrop-blur-md text-white text-[11px] px-5 py-3 rounded-xl border border-red-500/50 animate-fade-in max-w-[250px] text-center shadow-[0_0_30px_rgba(255,0,0,0.3)] pointer-events-auto">
            {fullscreenError}
          </div>
        )}
        <button 
          onClick={toggleFullscreen}
          title={isFullscreen ? "Esci da schermo intero" : "Entra in schermo intero"}
          className={`w-10 h-10 rounded-full flex items-center justify-center bg-slate-900/80 backdrop-blur-lg border-2 border-myth-gold/40 text-myth-gold shadow-[0_0_20px_rgba(0,0,0,0.5)] transition-all duration-500 hover:scale-110 active:scale-95 group overflow-hidden pointer-events-auto ${!isFullscreen ? 'animate-pulse-glow' : ''}`}
        >
          <div className="absolute inset-0 bg-myth-gold/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <span className="material-symbols-outlined text-2xl pointer-events-none relative z-10">
            {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
          </span>
        </button>
      </div>

      {/* Admin Panel */}
      {isAdminPanelOpen && (
        <AdminPanel 
          archetypes={archetypes}
          journey={journey}
          onUpdateArchetype={updateArchetype}
          onUpdateJourney={updateJourney}
          onClose={() => setIsAdminPanelOpen(false)} 
        />
      )}

      {/* Modal */}
      {selectedArchetype && (
        <ArchetypeModal 
          archetype={selectedArchetype} 
          allArchetypes={archetypes}
          onClose={() => setSelectedArchetypeId(null)} 
        />
      )}

      <style>{`
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.15; transform: scale(1.05); }
          50% { opacity: 0.25; transform: scale(1.1); }
        }
        .animate-pulse-slow {
          animation: pulse-slow 15s ease-in-out infinite;
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 10px rgba(212, 175, 55, 0.2); border-color: rgba(212, 175, 55, 0.3); }
          50% { box-shadow: 0 0 25px rgba(212, 175, 55, 0.4); border-color: rgba(212, 175, 55, 0.6); }
        }
        .animate-pulse-glow {
          animation: pulse-glow 3s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default App;
