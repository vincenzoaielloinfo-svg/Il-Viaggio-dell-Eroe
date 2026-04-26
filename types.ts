
export interface Archetype {
  id: string;
  name: string;
  motto: string;
  desire: string;
  fear: string;
  gift: string;
  shadow: string;
  strategy: string;
  ordinaryResponse: string;
  straordinariaResponse: string;
  img: string;
  deepDive: string;
  // Immagini opzionali per ogni pagina del deep dive
  deepDiveImages?: string[]; 
}

export interface JourneyStage {
  step: number;
  title: string;
  act: string;
  narrative: string;
  psychological: string;
  deepNarrative: string;
  deepPsychological: string;
  archetype: string;
  img: string;
  // Immagini opzionali per l'approfondimento
  deepImages?: string[];
}

export type ViewMode = 'archetypes' | 'journey';
