import type { VirtualLifeState } from '../types/virtualLife.ts';
import type { AcademicStage } from '../data/curriculumData.ts';

export interface CompetencyRequirement {
  id: string;
  title: string;
  domain: string;
  category:
    | 'stage_observation'
    | 'pratique_pro'
    | 'stage_pro'
    | 'projet_tutoriel'
    | 'simulateur_joindre'
    | 'simulateur_creer'
    | 'outil_pro'
    | 'laboratoire'
    | 'republique';
  minStageOrder: number;
  skills: {
    langage?: number;
    logique?: number;
    economie?: number;
    social?: number;
  };
  minCompletedPractices?: number;
  minCompletedCourses?: number;
  humbleUnlockProposal: string;
}

export interface CompatibilityCheckResult {
  compatible: boolean;
  pct: number;
  missingSkills: Array<{ name: string; current: number; required: number }>;
  missingRequirements: string[];
  humbleProposal: string;
  domain: string;
}

const STAGE_ORDER_MAP: Record<string, number> = {
  stage_m1: 1,
  stage_m2: 2,
  stage_m3: 3,
  stage_p1: 4,
  stage_p2: 5,
  stage_p3: 6,
  stage_s1: 7,
  stage_s2: 8,
  stage_s3: 9,
  stage_u0: 10,
  stage_u1: 11,
  stage_u2: 12,
  stage_u3: 13,
  stage_m_prof: 14,
  stage_doc: 15,
  stage_pro: 16,
};

export function getStageOrderFromId(stageId: string): number {
  return STAGE_ORDER_MAP[stageId] || 1;
}

export function getLearnerEffectiveOrder(life: VirtualLifeState): number {
  const current = getStageOrderFromId(life.currentStageId);
  const unlocked = (life.unlockedStageIds || []).map(getStageOrderFromId);
  return Math.max(current, ...unlocked, 1);
}

// 1. Requirements for Academic Stage Workshops (Observation, Pratique & Stage Pro)
export const STAGE_WORKSHOP_REQUIREMENTS: Record<string, CompetencyRequirement> = {
  stage_m1: {
    id: 'stage_m1',
    title: 'Stage d’Éveil & Découverte Sensorielle',
    domain: 'Éveil, Motricité & Socialisation Précoce',
    category: 'stage_observation',
    minStageOrder: 1,
    skills: { langage: 0, logique: 0 },
    humbleUnlockProposal:
      'L’Académie accueille l’apprenant en 1re Maternelle : l’accès au stage d’éveil sensoriel est ouvert en toute humilité.',
  },
  stage_m2: {
    id: 'stage_m2',
    title: 'Stage d’Observation du Milieu & Autonomie',
    domain: 'Langage oral & Autonomie en petite enfance',
    category: 'stage_observation',
    minStageOrder: 2,
    skills: { langage: 8, social: 8 },
    humbleUnlockProposal:
      'Vos acquis en expression orale et en partage social vous rendent désormais compatible pour observer les dynamiques collectives.',
  },
  stage_m3: {
    id: 'stage_m3',
    title: 'Stage d’Observation Pré-Lecture & Tri Logique',
    domain: 'Graphisme, Logique de classement & Récit',
    category: 'stage_observation',
    minStageOrder: 3,
    skills: { langage: 12, logique: 12 },
    humbleUnlockProposal:
      'Vos compétences de classification logique et de motricité fine permettent d’exercer l’atelier pratique pré-élémentaire.',
  },
  stage_p1: {
    id: 'stage_p1',
    title: 'Stage d’Observation Civique & Échanges Usuels',
    domain: 'Calcul Fondamental, Monnaie & Règles de Vie',
    category: 'stage_observation',
    minStageOrder: 4,
    skills: { logique: 16, langage: 16 },
    humbleUnlockProposal:
      'Vos bases en calcul élémentaire et en lecture vous qualifient avec humilité pour l’observation des règles civiques et commerciales de base.',
  },
  stage_p2: {
    id: 'stage_p2',
    title: 'Stage Pratique d’Application : Mini-Coopérative Scolaire',
    domain: 'Échanges, Petite Tenue de Caisse & Éthique',
    category: 'pratique_pro',
    minStageOrder: 5,
    skills: { langage: 22, logique: 20, economie: 15 },
    humbleUnlockProposal:
      'Votre maîtrise de l’addition commerciale et du respect déontologique valide votre compatibilité pour la pratique de mini-coopérative.',
  },
  stage_p3: {
    id: 'stage_p3',
    title: 'Stage Pratique : Budget de Classe & Mesures d’Atelier',
    domain: 'Arithmétique pratique & Organisation d’équipe',
    category: 'pratique_pro',
    minStageOrder: 6,
    skills: { logique: 28, economie: 22, langage: 25 },
    humbleUnlockProposal:
      'Vos compétences en calcul arithmétique et en gestion d’atelier confirment votre aptitude pour cette pratique professionnelle scolaire.',
  },
  stage_s1: {
    id: 'stage_s1',
    title: 'Stage Pratique d’Observation en Entreprise Locale (PME)',
    domain: 'Organisation d’Atelier, Vente & Règles Hygiène',
    category: 'pratique_pro',
    minStageOrder: 7,
    skills: { logique: 32, langage: 30, economie: 25 },
    humbleUnlockProposal:
      'Votre raisonnement logique et vos bases économiques démontrent que vous êtes prêt(e) pour observer une PME en activité réelle.',
  },
  stage_s2: {
    id: 'stage_s2',
    title: 'Stage Pratique Commercial : Facturation & Tenue de Journal',
    domain: 'Facturation Commerciale, SYSCOHADA & Stocks',
    category: 'pratique_pro',
    minStageOrder: 8,
    skills: { economie: 38, logique: 35, langage: 35 },
    humbleUnlockProposal:
      'Vos compétences en pièces justificatives comptables et en relation client vous rendent compatible à exercer la pratique de facturation.',
  },
  stage_s3: {
    id: 'stage_s3',
    title: 'Stage d’Immersion PME : Analyse de Rentabilité & Déclaration DGI',
    domain: 'Gestion Financière, TVA RDC & Conformité DGI',
    category: 'stage_pro',
    minStageOrder: 9,
    skills: { economie: 46, logique: 42, social: 35 },
    humbleUnlockProposal:
      'Votre consolidation en TVA et en calcul de marge permet d’aborder avec rigueur et humilité ce stage d’immersion en PME.',
  },
  stage_u0: {
    id: 'stage_u0',
    title: 'Stage Méthodologique Année Préparatoire AEHS : Analyse de Cas Commercial',
    domain: 'Microéconomie, Étude de Marché & Synthèse AEHS',
    category: 'pratique_pro',
    minStageOrder: 10,
    skills: { logique: 52, langage: 50, economie: 48 },
    humbleUnlockProposal:
      'Vos aptitudes en modélisation mathématique et synthèse managériale valident votre accès au stage intensif d’Année Préparatoire AEHS.',
  },
  stage_u1: {
    id: 'stage_u1',
    title: 'Stage Professionnel L1 : Assistant Comptable & Contrôle Interne',
    domain: 'SYSCOHADA Révisé, Bilan, Rapprochement Bancaire',
    category: 'stage_pro',
    minStageOrder: 11,
    skills: { economie: 58, logique: 55, langage: 48 },
    humbleUnlockProposal:
      'Votre progression universitaire et vos scores en comptabilité SYSCOHADA vous ouvrent légitimement le stage professionnel junior.',
  },
  stage_u2: {
    id: 'stage_u2',
    title: 'Stage Professionnel L2 : Analyste Financier & Fiscalité des Sociétés',
    domain: 'FRNG, BFR, Trésorerie Nette & Liasses Fiscales IBP',
    category: 'stage_pro',
    minStageOrder: 12,
    skills: { economie: 65, logique: 62, langage: 54 },
    humbleUnlockProposal:
      'Votre compréhension de l’équilibre financier et du SYSCOHADA avancé vous qualifie pour exercer le stage d’analyste financier.',
  },
  stage_u3: {
    id: 'stage_u3',
    title: 'Stage Professionnel L3 : Auditeur Junior & Direction de Succursale',
    domain: 'Audit Financier, Risques Opérationnels & Management',
    category: 'stage_pro',
    minStageOrder: 13,
    skills: { economie: 72, logique: 68, social: 52 },
    humbleUnlockProposal:
      'Vos compétences d’analyse critique et d’audit interne attestent de votre compatibilité pour ce stage d’audit opérationnel.',
  },
  stage_m_prof: {
    id: 'stage_m_prof',
    title: 'Stage Professionnel Cadre : Direction Administrative & Financière',
    domain: 'Ingénierie Financière, Gouvernance & Financement Bancaire',
    category: 'stage_pro',
    minStageOrder: 14,
    skills: { economie: 78, logique: 74, social: 65 },
    humbleUnlockProposal:
      'Votre expertise en gouvernance d’entreprise et montage de financements justifie pleinement ce stage de cadre dirigeant.',
  },
  stage_doc: {
    id: 'stage_doc',
    title: 'Stage Doctoral de Recherche : Économétrie & Thèse Appliquée',
    domain: 'Recherche Économique, Économétrie & Publications',
    category: 'stage_pro',
    minStageOrder: 15,
    skills: { economie: 85, logique: 82, langage: 75 },
    humbleUnlockProposal:
      'Vos travaux d’analyse approfondie et de modélisation vous rendent apte à mener des recherches doctorales de pointe.',
  },
  stage_pro: {
    id: 'stage_pro',
    title: 'Immersion Haute Gouvernance : PDG & Stratégie d’État',
    domain: 'Leadership National, Arbitrage Économique & Réformes',
    category: 'stage_pro',
    minStageOrder: 16,
    skills: { economie: 90, social: 85, logique: 85, langage: 80 },
    humbleUnlockProposal:
      'Votre parcours complet couronne une préparation d’exception : vous êtes humblement proposé(e) à la haute direction stratégique.',
  },
};

// 2. Requirements for Guided Tutorial Projects (Paliers 1 to 16)
export function getTutorialProjectRequirement(
  stageIdOrOrder: string | number,
  maybeStageOrder?: number
): CompetencyRequirement {
  let stageId: string;
  let stageOrder: number;
  if (typeof stageIdOrOrder === 'number') {
    stageOrder = stageIdOrOrder;
    stageId = `stage_${stageOrder}`;
  } else {
    stageId = stageIdOrOrder;
    stageOrder = typeof maybeStageOrder === 'number' ? maybeStageOrder : getStageOrderFromId(stageIdOrOrder);
  }

  if (stageOrder === 1) {
    return {
      id: `tut_${stageId}`,
      title: 'Projet Tutoriel Palier 1 : Découverte & Éveil',
      domain: 'Méthodologie d’Éveil & Création Personnelle',
      category: 'projet_tutoriel',
      minStageOrder: 1,
      skills: { langage: 0, logique: 0 },
      humbleUnlockProposal:
        'Le premier projet tutoriel est ouvert dès l’inscription pour vous familiariser avec la démarche pas à pas.',
    };
  }

  // Progressive skill thresholds per academic order
  const minLang = Math.min(80, Math.round(stageOrder * 5));
  const minLog = Math.min(80, Math.round(stageOrder * 5.2));
  const minEco = stageOrder <= 4 ? 0 : Math.min(85, Math.round((stageOrder - 3) * 6.5));

  return {
    id: `tut_${stageId}`,
    title: `Projet Tutoriel Palier ${stageOrder}`,
    domain: stageOrder <= 6 ? 'Apprentissages Fondamentaux' : stageOrder <= 10 ? 'Gestion & Sciences Économiques' : 'Finance & Gouvernance Universitaire',
    category: 'projet_tutoriel',
    minStageOrder: stageOrder,
    skills: {
      langage: minLang,
      logique: minLog,
      ...(minEco > 0 ? { economie: minEco } : {}),
    },
    humbleUnlockProposal: `En toute humilité, vos compétences acquises au palier précédent valident votre compatibilité pour aborder le Projet Tutoriel du Palier ${stageOrder}.`,
  };
}

// 3. Requirements for Enterprise Simulator Templates (Joining a Sector)
export const ENTERPRISE_TEMPLATE_REQUIREMENTS: Record<string, CompetencyRequirement> = {
  commerce_distrib: {
    id: 'commerce_distrib',
    title: 'Commerce Général & PME de Distribution',
    domain: 'Commerce de Détail, BFR & Caisse',
    category: 'simulateur_joindre',
    minStageOrder: 7,
    skills: { economie: 25, logique: 20 },
    humbleUnlockProposal:
      'Vos compétences de base en calcul commercial et flux de marchandises vous rendent apte à gérer une entreprise commerciale de distribution.',
  },
  ind_agro: {
    id: 'ind_agro',
    title: 'Industrie Agro-Alimentaire & Transformation',
    domain: 'Production, Coûts Fixes & Rendement Agricole',
    category: 'simulateur_joindre',
    minStageOrder: 8,
    skills: { economie: 35, logique: 30 },
    humbleUnlockProposal:
      'Votre compréhension des coûts fixes et des rendements vous rend compatible pour piloter cette unité agro-industrielle.',
  },
  telecom_rdc: {
    id: 'telecom_rdc',
    title: 'Opérateur Télécom & Mobile Money',
    domain: 'Infrastructure Réseau, Fintech & Abonnement Récurrent',
    category: 'simulateur_joindre',
    minStageOrder: 9,
    skills: { logique: 45, langage: 40, economie: 35 },
    humbleUnlockProposal:
      'Vos compétences en modélisation et en flux technologiques vous qualifient pour gérer la simulation télécom et fintech.',
  },
  banque_com: {
    id: 'banque_com',
    title: 'Banque Commerciale & Microfinance',
    domain: 'Intermédiation Bancaire, Risque de Crédit & Solvabilité',
    category: 'simulateur_joindre',
    minStageOrder: 11,
    skills: { economie: 55, logique: 50 },
    humbleUnlockProposal:
      'Votre maîtrise des équilibres financiers et du taux de solvabilité valide votre compatibilité pour la direction bancaire.',
  },
  cabinet_audit: {
    id: 'cabinet_audit',
    title: 'Cabinet d’Audit & Expertise SYSCOHADA',
    domain: 'Contrôle Légal, SYSCOHADA Révisé & Certification des Comptes',
    category: 'simulateur_joindre',
    minStageOrder: 12,
    skills: { economie: 65, logique: 58 },
    humbleUnlockProposal:
      'Vos connaissances approfondies en comptabilité générale et en audit vous rendent apte à piloter un cabinet d’expertise comptable.',
  },
  societe_miniere: {
    id: 'societe_miniere',
    title: 'Société Minière & Exportations RDC',
    domain: 'Hautes Exportations, RSE, Fiscalité Minière & Logistique',
    category: 'simulateur_joindre',
    minStageOrder: 13,
    skills: { economie: 70, social: 50, logique: 62 },
    humbleUnlockProposal:
      'Votre vision macroéconomique et votre rigueur en gestion des ressources naturelles vous rendent compatible pour ce secteur stratégique.',
  },
  ong_developpement: {
    id: 'ong_developpement',
    title: 'ONG Internationale & Projets de Développement',
    domain: 'Bailleurs de Fonds, Éthique Humanitaire & Rapports d’Impact',
    category: 'simulateur_joindre',
    minStageOrder: 9,
    skills: { social: 45, langage: 45, economie: 30 },
    humbleUnlockProposal:
      'Votre sensibilité aux projets d’impact social et votre sens de la reddition de comptes vous ouvrent la gestion d’ONG.',
  },
};

// 4. Requirement for Creating a Custom Simulated Enterprise
export const CUSTOM_ENTERPRISE_CREATION_REQUIREMENT: CompetencyRequirement = {
  id: 'custom_enterprise_creation',
  title: 'Création d’Entreprise Test Personnalisée',
  domain: 'Entrepreneuriat Réel, Modélisation & Gestion Globale',
  category: 'simulateur_creer',
  minStageOrder: 9,
  skills: { economie: 40, logique: 35 },
  minCompletedPractices: 1,
  humbleUnlockProposal:
    'Félicitations en toute humilité : Votre profil a débloqué les compétences économiques et logiques requises. Vous disposez de la maturité nécessaire pour fonder et tester votre propre entreprise personnalisée.',
};

// Compatibility calculation engine
export function checkCompetencyCompatibility(
  req: CompetencyRequirement,
  life: VirtualLifeState,
  currentStage?: AcademicStage
): CompatibilityCheckResult {
  const learnerOrder = getLearnerEffectiveOrder(life);
  const skills = life.skills || { langage: 0, logique: 0, economie: 0, social: 0 };
  const missingSkills: Array<{ name: string; current: number; required: number }> = [];
  const missingRequirements: string[] = [];

  let totalWeight = 0;
  let fulfilledWeight = 0;

  // 1. Stage Order check
  const orderWeight = 30;
  totalWeight += orderWeight;
  if (learnerOrder >= req.minStageOrder) {
    fulfilledWeight += orderWeight;
  } else {
    const diff = Math.max(0, req.minStageOrder - learnerOrder);
    fulfilledWeight += Math.max(0, orderWeight - diff * 8);
    missingRequirements.push(`Niveau d'étude : Palier ${req.minStageOrder} requis (Palier actuel : ${learnerOrder})`);
  }

  // 2. Specific Skills check
  const skillEntries = Object.entries(req.skills) as Array<[keyof typeof skills, number]>;
  if (skillEntries.length > 0) {
    const perSkillWeight = 50 / skillEntries.length;
    for (const [skillKey, requiredVal] of skillEntries) {
      totalWeight += perSkillWeight;
      const currentVal = skills[skillKey] ?? 0;
      if (currentVal >= requiredVal) {
        fulfilledWeight += perSkillWeight;
      } else {
        const ratio = currentVal / Math.max(1, requiredVal);
        fulfilledWeight += perSkillWeight * ratio;
        const labels: Record<string, string> = {
          langage: 'Langage & Communication',
          logique: 'Logique & Calcul',
          economie: 'Économie & Gestion',
          social: 'Social & Éthique',
        };
        missingSkills.push({
          name: labels[skillKey] || skillKey,
          current: currentVal,
          required: requiredVal,
        });
        missingRequirements.push(
          `${labels[skillKey] || skillKey} : ${currentVal} / ${requiredVal}`
        );
      }
    }
  }

  // 3. Minimum Completed Practices
  if (req.minCompletedPractices && req.minCompletedPractices > 0) {
    totalWeight += 20;
    const count = (life.completedPracticeIds || []).length + (life.completedWorkshopIds || []).length;
    if (count >= req.minCompletedPractices) {
      fulfilledWeight += 20;
    } else {
      missingRequirements.push(
        `Au moins ${req.minCompletedPractices} cas pratique ou stage validé requis (${count} validé)`
      );
    }
  }

  const rawPct = Math.min(100, Math.round((fulfilledWeight / Math.max(1, totalWeight)) * 100));
  const isCompatible = missingRequirements.length === 0 && rawPct >= 100;

  return {
    compatible: isCompatible,
    pct: isCompatible ? 100 : Math.min(95, rawPct),
    missingSkills,
    missingRequirements,
    humbleProposal: req.humbleUnlockProposal,
    domain: req.domain,
  };
}

// Detection of newly compatible opportunities to notify the user with humility
export interface NewlyUnlockedOpportunity {
  id: string;
  title: string;
  domain: string;
  categoryLabel: string;
  humbleMessage: string;
}

export function detectNewlyCompatibleOpportunities(
  previousLife: VirtualLifeState | null,
  currentLife: VirtualLifeState
): NewlyUnlockedOpportunity[] {
  if (!previousLife) return [];

  const newlyUnlocked: NewlyUnlockedOpportunity[] = [];

  // Check stage workshops
  for (const [stageId, req] of Object.entries(STAGE_WORKSHOP_REQUIREMENTS)) {
    const was = checkCompetencyCompatibility(req, previousLife).compatible;
    const now = checkCompetencyCompatibility(req, currentLife).compatible;
    if (!was && now) {
      newlyUnlocked.push({
        id: `workshop_${stageId}`,
        title: req.title,
        domain: req.domain,
        categoryLabel: 'Stage Pratique',
        humbleMessage: req.humbleUnlockProposal,
      });
    }
  }

  // Check enterprise creation
  const wasCustom = checkCompetencyCompatibility(CUSTOM_ENTERPRISE_CREATION_REQUIREMENT, previousLife).compatible;
  const nowCustom = checkCompetencyCompatibility(CUSTOM_ENTERPRISE_CREATION_REQUIREMENT, currentLife).compatible;
  if (!wasCustom && nowCustom) {
    newlyUnlocked.push({
      id: 'custom_enterprise_creation',
      title: CUSTOM_ENTERPRISE_CREATION_REQUIREMENT.title,
      domain: CUSTOM_ENTERPRISE_CREATION_REQUIREMENT.domain,
      categoryLabel: 'Simulateur d’Entreprise',
      humbleMessage: CUSTOM_ENTERPRISE_CREATION_REQUIREMENT.humbleUnlockProposal,
    });
  }

  // Check enterprise templates
  for (const [tplId, req] of Object.entries(ENTERPRISE_TEMPLATE_REQUIREMENTS)) {
    const was = checkCompetencyCompatibility(req, previousLife).compatible;
    const now = checkCompetencyCompatibility(req, currentLife).compatible;
    if (!was && now) {
      newlyUnlocked.push({
        id: `template_${tplId}`,
        title: req.title,
        domain: req.domain,
        categoryLabel: 'Secteur d’Entreprise',
        humbleMessage: req.humbleUnlockProposal,
      });
    }
  }

  return newlyUnlocked;
}
