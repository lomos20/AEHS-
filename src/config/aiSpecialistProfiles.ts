export type SpecialistCategory =
  | 'gestion_finance'
  | 'langues'
  | 'sciences_tech'
  | 'droit_citoyennete';

export interface AiSpecialistProfile {
  id: string;
  category: SpecialistCategory;
  label: string;
  providerPriority: Array<'gemini' | 'openai' | 'deepseek' | 'openrouter'>;
  method: string;
  objectives: string[];
  evaluationCriteria: string[];
  humanReviewRequired: boolean;
}

export const AI_SPECIALIST_PROFILES: AiSpecialistProfile[] = [
  {
    id: 'prof_gestion_finance',
    category: 'gestion_finance',
    label: 'Professeur Gestion, Comptabilité & Finance',
    providerPriority: ['gemini', 'deepseek', 'openai', 'openrouter'],
    method: 'Raisonnement chiffré, cas SYSCOHADA/OHADA, vérification des unités puis synthèse centrale.',
    objectives: ['Maîtriser les calculs', 'Appliquer les normes', 'Expliquer les arbitrages'],
    evaluationCriteria: ['Exactitude', 'Traçabilité', 'Application', 'Résistance à l’oubli'],
    humanReviewRequired: true,
  },
  {
    id: 'prof_langues',
    category: 'langues',
    label: 'Professeur Français & Anglais',
    providerPriority: ['gemini', 'openai', 'deepseek', 'openrouter'],
    method: 'Compréhension orale/écrite, reformulation, dictée, conversation contextualisée et correction progressive.',
    objectives: ['Comprendre', 'Répondre', 'Présenter', 'Rédiger professionnellement'],
    evaluationCriteria: ['Clarté', 'Correction', 'Vocabulaire', 'Prononciation'],
    humanReviewRequired: false,
  },
  {
    id: 'prof_sciences_tech',
    category: 'sciences_tech',
    label: 'Professeur Sciences, Mathématiques & Technologies',
    providerPriority: ['gemini', 'deepseek', 'openai', 'openrouter'],
    method: 'Hypothèses, démonstration, simulation, expérience virtuelle et résolution vérifiable.',
    objectives: ['Modéliser', 'Expérimenter', 'Analyser', 'Corriger les erreurs'],
    evaluationCriteria: ['Démarche', 'Résultat', 'Réfutabilité', 'Autonomie'],
    humanReviewRequired: true,
  },
  {
    id: 'prof_droit_citoyennete',
    category: 'droit_citoyennete',
    label: 'Professeur Droit, Économie & Gouvernance',
    providerPriority: ['gemini', 'openrouter', 'deepseek', 'openai'],
    method: 'Lecture des sources, arbitrage éthique, simulation institutionnelle et contre-évaluation indépendante.',
    objectives: ['Respecter la légalité', 'Analyser les risques', 'Rendre compte', 'Décider avec transparence'],
    evaluationCriteria: ['Sources', 'Éthique', 'Responsabilité', 'Revue humaine'],
    humanReviewRequired: true,
  },
];
