import { AcademicStage, Course } from '../data/curriculumData';
import { VirtualLifeState } from '../types/virtualLife';

export type PrimaryTabId = 'accueil' | 'etudier' | 'ressources' | 'social' | 'defis' | 'plus';

export type StudySubView = 'classe' | 'paliers' | 'coach' | 'tutoriel' | 'archives';

export type ResourceSubTab = 'library' | 'documents' | 'notebook';

export type PlusServiceRoute =
  | 'overview'
  | 'aicoach'
  | 'labs_sciences'
  | 'labs_langues'
  | 'labs_comm'
  | 'labs_groupe'
  | 'enterprise'
  | 'integrated_passport'
  | 'tools_training_center'
  | 'tools_syscohada'
  | 'tools_calc'
  | 'tools_paie'
  | 'tools_fiscalite_rdc'
  | 'tools_business_academy'
  | 'tools_rapprochement'
  | 'tools_juridique'
  | 'tools_metiers'
  | 'career_search'
  | 'career_analyzer'
  | 'career_cv'
  | 'republic'
  | 'workshops'
  | 'journal'
  | 'paliers';

export type LearnerUIMode =
  | 'maternelle_primaire'
  | 'secondaire'
  | 'universite'
  | 'professionnel'
  | 'admin';

export interface PrimaryTabConfig {
  id: PrimaryTabId;
  label: string;
  shortLabel: string;
  description: string;
}

export const PRIMARY_TABS: PrimaryTabConfig[] = [
  {
    id: 'accueil',
    label: 'Accueil',
    shortLabel: 'Accueil',
    description: 'Tableau de bord, objectifs et reprise rapide',
  },
  {
    id: 'etudier',
    label: 'Étudier',
    shortLabel: 'Étudier',
    description: 'Classes, 16 paliers, cours, exercices et tuteurs IA',
  },
  {
    id: 'ressources',
    label: 'Ressources',
    shortLabel: 'Ressources',
    description: 'Bibliothèque SYSCOHADA, PDF/DOCX et cahier personnel',
  },
  {
    id: 'social',
    label: 'Social Media',
    shortLabel: 'Social',
    description: 'Fil officiel AEHS, classements réels et concours en direct',
  },
  {
    id: 'defis',
    label: 'Défis',
    shortLabel: 'Défis',
    description: 'Examens, quiz, jurys oraux, éloquence et certifications',
  },
  {
    id: 'plus',
    label: 'Plus',
    shortLabel: 'Plus',
    description: 'Tous les services, laboratoires, entreprises et carrière',
  },
];

export type ServiceActionId =
  | { kind: 'route'; service: PlusServiceRoute }
  | { kind: 'primary'; tab: PrimaryTabId; studyView?: StudySubView; resourceTab?: ResourceSubTab }
  | {
      kind: 'modal';
      modal:
        | 'profile'
        | 'accessibility'
        | 'director'
        | 'audit'
        | 'honors'
        | 'portfolio'
        | 'verify_cert'
        | 'eloquence'
        | 'memory'
        | 'weekly_quiz'
        | 'diagnostic'
        | 'notifications'
        | 'live_jury'
        | 'members'
        | 'vision_ia'
        | 'coworking_study';
    };

export interface FeatureServiceItem {
  id: string;
  title: string;
  subtitle: string;
  iconName: string;
  action: ServiceActionId;
  minStageOrder?: number;
  minAge?: number;
  adminOnly?: boolean;
  tone?: 'cyan' | 'amber' | 'emerald' | 'slate' | 'indigo';
}

export interface FeatureCategoryGroup {
  id: string;
  title: string;
  subtitle: string;
  adminOnly?: boolean;
  items: FeatureServiceItem[];
}

export interface ServiceAccessResult {
  allowed: boolean;
  requiredStageOrder: number;
  requiredStageTitle: string;
  reason?: string;
}

const STAGE_ORDER_BY_ID: Record<string, number> = {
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

const STAGE_LABEL_BY_ORDER: Record<number, string> = {
  1: 'Palier 1 · 1re Année Maternelle',
  2: 'Palier 2 · 2e Année Maternelle',
  3: 'Palier 3 · 3e Année Maternelle',
  4: 'Palier 4 · 1re & 2e Primaire',
  5: 'Palier 5 · 3e & 4e Primaire',
  6: 'Palier 6 · 5e & 6e Primaire',
  7: 'Palier 7 · Cycle d’Orientation',
  8: 'Palier 8 · 3e & 4e Humanités',
  9: 'Palier 9 · 5e & 6e Humanités',
  10: 'Palier 10 · Année Préparatoire',
  11: 'Palier 11 · Licence 1 (L1)',
  12: 'Palier 12 · Licence 2 (L2)',
  13: 'Palier 13 · Licence 3 (L3)',
  14: 'Palier 14 · Master Professionnel',
  15: 'Palier 15 · Doctorat (Ph.D.)',
  16: 'Palier 16 · Vie Professionnelle',
};

export function getStageLabelByOrder(order: number): string {
  return STAGE_LABEL_BY_ORDER[order] || `Palier ${order}`;
}

export function getEffectiveStageOrder(
  life: VirtualLifeState,
  currentStage?: AcademicStage
): number {
  let maxOrder = currentStage?.order ?? (STAGE_ORDER_BY_ID[life.currentStageId] || 1);
  for (const stId of life.unlockedStageIds || []) {
    const mapped = STAGE_ORDER_BY_ID[stId];
    if (mapped && mapped > maxOrder) {
      maxOrder = mapped;
    }
  }
  return maxOrder;
}

export function getLearnerUIMode(
  life: VirtualLifeState,
  currentStage: AcademicStage
): LearnerUIMode {
  if (
    !life.isMinorProtected &&
    (life.careerTrack === 'homme_etat' || currentStage.category === 'carriere')
  ) {
    return life.careerTrack === 'homme_etat' ? 'admin' : 'professionnel';
  }
  if (currentStage.category === 'maternelle' || currentStage.category === 'primaire') {
    return 'maternelle_primaire';
  }
  if (currentStage.category === 'secondaire') {
    return 'secondaire';
  }
  if (currentStage.category === 'universite') {
    return 'universite';
  }
  return 'professionnel';
}

export function canAccessAdminCategory(
  life: VirtualLifeState,
  currentStage: AcademicStage,
  serverAdminVerified?: boolean
): boolean {
  if (serverAdminVerified !== true) return false;
  if (life.isMinorProtected) return false;
  const effectiveOrder = getEffectiveStageOrder(life, currentStage);
  if (effectiveOrder < 11 && currentStage.category !== 'universite' && currentStage.category !== 'carriere') {
    return false;
  }
  return (
    currentStage.category === 'universite' ||
    currentStage.category === 'carriere' ||
    ((life.realAgeYears ?? life.age) >= 16 && effectiveOrder >= 11)
  );
}

export function getRequiredStageOrderForResourceTab(tab: ResourceSubTab): number {
  if (tab === 'notebook') return 4;
  if (tab === 'documents') return 6;
  return 8; // 'library' (SYSCOHADA Révisé classes 1-9 & Lois OHADA/DGI)
}

export type ExtendedResourceTab = ResourceSubTab | 'knowledge_center' | 'research';

export function getRequiredStageOrderForExtendedResourceTab(tab: ExtendedResourceTab): number {
  if (tab === 'knowledge_center') return 3;
  if (tab === 'research') return 7;
  return getRequiredStageOrderForResourceTab(tab);
}

export function checkExtendedResourceTabAccess(
  tab: ExtendedResourceTab,
  life: VirtualLifeState,
  currentStage?: AcademicStage,
  founderUnlimited?: boolean
): ServiceAccessResult {
  if (tab === 'library' || tab === 'documents' || tab === 'notebook') {
    return checkResourceSubTabAccess(tab, life, currentStage, founderUnlimited);
  }
  const effectiveOrder = getEffectiveStageOrder(life, currentStage);
  const requiredStageOrder = getRequiredStageOrderForExtendedResourceTab(tab);
  const requiredStageTitle = getStageLabelByOrder(requiredStageOrder);
  if (founderUnlimited) {
    return { allowed: true, requiredStageOrder, requiredStageTitle };
  }
  if (effectiveOrder < requiredStageOrder) {
    const label =
      tab === 'knowledge_center'
        ? 'AEHS Knowledge Center'
        : 'Recherche & Livres Académiques';
    return {
      allowed: false,
      requiredStageOrder,
      requiredStageTitle,
      reason: `« ${label} » se débloque au ${requiredStageTitle}. Poursuivez vos séances actuelles pour y accéder.`,
    };
  }
  return {
    allowed: true,
    requiredStageOrder,
    requiredStageTitle,
  };
}

export function checkStageThresholdAccess(
  requiredStageOrder: number,
  featureLabel: string,
  life: VirtualLifeState,
  currentStage?: AcademicStage,
  founderUnlimited?: boolean
): ServiceAccessResult {
  const effectiveOrder = getEffectiveStageOrder(life, currentStage);
  const requiredStageTitle = getStageLabelByOrder(requiredStageOrder);
  if (founderUnlimited) {
    return { allowed: true, requiredStageOrder, requiredStageTitle };
  }
  if (effectiveOrder < requiredStageOrder) {
    return {
      allowed: false,
      requiredStageOrder,
      requiredStageTitle,
      reason: `« ${featureLabel} » est verrouillé pour votre classe actuelle (${currentStage?.title || `Palier ${effectiveOrder}`}). Débloqué au ${requiredStageTitle}.`,
    };
  }
  return {
    allowed: true,
    requiredStageOrder,
    requiredStageTitle,
  };
}

export function checkResourceSubTabAccess(
  tab: ResourceSubTab,
  life: VirtualLifeState,
  currentStage?: AcademicStage,
  founderUnlimited?: boolean
): ServiceAccessResult {
  const effectiveOrder = getEffectiveStageOrder(life, currentStage);
  const requiredStageOrder = getRequiredStageOrderForResourceTab(tab);
  const requiredStageTitle = getStageLabelByOrder(requiredStageOrder);
  if (founderUnlimited) {
    return { allowed: true, requiredStageOrder, requiredStageTitle };
  }
  if (effectiveOrder < requiredStageOrder) {
    const labelMap: Record<ResourceSubTab, string> = {
      notebook: 'Cahier Personnel',
      documents: 'Analyse & Import PDF / DOCX IA',
      library: 'Bibliothèque SYSCOHADA & Lois OHADA',
    };
    return {
      allowed: false,
      requiredStageOrder,
      requiredStageTitle,
      reason: `« ${labelMap[tab]} » se débloque au ${requiredStageTitle}. Poursuivez vos séances actuelles pour y accéder.`,
    };
  }
  return {
    allowed: true,
    requiredStageOrder,
    requiredStageTitle,
  };
}

export function checkBeyondMissionsAccess(
  life: VirtualLifeState,
  currentStage?: AcademicStage
): ServiceAccessResult {
  const effectiveOrder = getEffectiveStageOrder(life, currentStage);
  const requiredStageOrder = 9;
  const requiredStageTitle = getStageLabelByOrder(requiredStageOrder);
  if (effectiveOrder < requiredStageOrder) {
    return {
      allowed: false,
      requiredStageOrder,
      requiredStageTitle,
      reason: `Les Missions d’État hors classe se débloquent au ${requiredStageTitle}.`,
    };
  }
  return { allowed: true, requiredStageOrder, requiredStageTitle };
}

export function getRequiredStageOrderForAction(action: ServiceActionId): number {
  if (action.kind === 'primary') {
    if (action.tab === 'ressources') {
      return getRequiredStageOrderForResourceTab(action.resourceTab || 'library');
    }
    if (action.tab === 'etudier' && action.studyView) {
      if (action.studyView === 'paliers' || action.studyView === 'tutoriel' || action.studyView === 'archives') {
        return 2;
      }
      return 1;
    }
    return 1;
  }
  if (action.kind === 'route') {
    switch (action.service) {
      case 'overview':
      case 'aicoach':
      case 'workshops':
      case 'integrated_passport':
      case 'tools_training_center':
        return 1;
      case 'journal':
      case 'paliers':
        return 2;
      case 'labs_langues':
        return 6;
      case 'labs_sciences':
        return 7;
      case 'tools_syscohada':
      case 'labs_comm':
      case 'labs_groupe':
        return 8;
      case 'enterprise':
        return 9;
      case 'tools_calc':
      case 'tools_rapprochement':
        return 10;
      case 'tools_paie':
      case 'tools_fiscalite_rdc':
      case 'tools_business_academy':
      case 'tools_juridique':
      case 'tools_metiers':
        return 11;
      case 'career_search':
      case 'career_analyzer':
        return 12;
      case 'career_cv':
      case 'republic':
        return 13;
      default:
        return 1;
    }
  }

  switch (action.modal) {
    case 'profile':
    case 'accessibility':
    case 'notifications':
    case 'diagnostic':
    case 'audit':
      return 1;
    case 'vision_ia':
      return 2;
    case 'members':
    case 'coworking_study':
      return 3;
    case 'memory':
    case 'weekly_quiz':
      return 4;
    case 'eloquence':
    case 'verify_cert':
      return 5;
    case 'director':
    case 'honors':
      return 7;
    case 'live_jury':
      return 9;
    case 'portfolio':
      return 13;
    default:
      return 1;
  }
}

export function checkServiceAccess(
  action: ServiceActionId,
  life: VirtualLifeState,
  currentStage: AcademicStage,
  options?: { minAge?: number; adminOnly?: boolean; founderUnlimited?: boolean; serverAdminVerified?: boolean }
): ServiceAccessResult {
  const effectiveOrder = getEffectiveStageOrder(life, currentStage);
  const requiredStageOrder = getRequiredStageOrderForAction(action);
  const requiredStageTitle = getStageLabelByOrder(requiredStageOrder);
  const realAge = life.realAgeYears ?? life.age;

  if (options?.adminOnly) {
    if (!canAccessAdminCategory(life, currentStage, options?.serverAdminVerified)) {
      return {
        allowed: false,
        requiredStageOrder: Math.max(requiredStageOrder, 11),
        requiredStageTitle: getStageLabelByOrder(Math.max(requiredStageOrder, 11)),
        reason: 'Espace Administration isolé et réservé aux comptes invités vérifiés côté serveur.',
      };
    }
    return { allowed: true, requiredStageOrder, requiredStageTitle };
  }

  if (options?.founderUnlimited) {
    return { allowed: true, requiredStageOrder, requiredStageTitle };
  }

  const minAge =
    options?.minAge ??
    (action.kind === 'modal' && action.modal === 'portfolio' ? 13 : undefined);
  if (minAge && (life.isMinorProtected || realAge < minAge)) {
    return {
      allowed: false,
      requiredStageOrder,
      requiredStageTitle,
      reason: `Protection Mode Enfant : fonctionnalité réservée aux apprenants de ${minAge} ans et plus.`,
    };
  }

  if (
    action.kind === 'modal' &&
    action.modal === 'honors' &&
    (life.isMinorProtected ||
      currentStage.id.startsWith('stage_m') ||
      currentStage.id.startsWith('stage_p'))
  ) {
    return {
      allowed: false,
      requiredStageOrder: Math.max(requiredStageOrder, 7),
      requiredStageTitle: getStageLabelByOrder(Math.max(requiredStageOrder, 7)),
      reason:
        'Protection Mode Enfant (Maternelle & Primaire) : aucun classement public n’est affiché pour ces paliers.',
    };
  }

  if (effectiveOrder < requiredStageOrder) {
    return {
      allowed: false,
      requiredStageOrder,
      requiredStageTitle,
      reason: `Fonctionnalité verrouillée pour votre classe actuelle (${currentStage.title}). Débloquée au ${requiredStageTitle}.`,
    };
  }

  // Competency skill checks for specific professional tools and labs
  const skills = life.skills || { langage: 0, logique: 0, economie: 0, social: 0 };
  if (action.kind === 'route') {
    if (action.service === 'tools_syscohada' && (skills.economie || 0) < 35) {
      return {
        allowed: false,
        requiredStageOrder,
        requiredStageTitle,
        reason: `Comptabilité SYSCOHADA : requiert le déblocage préalable des compétences en Économie (35 requis, actuel : ${skills.economie || 0}). L’Académie veille en toute humilité à votre préparation.`,
      };
    }
    if (action.service === 'tools_calc' && (skills.logique || 0) < 40) {
      return {
        allowed: false,
        requiredStageOrder,
        requiredStageTitle,
        reason: `Calculatrice Financière (VAN/TRI) : requiert 40 en Logique mathématique (actuel : ${skills.logique || 0}).`,
      };
    }
    if (action.service === 'tools_paie' && (skills.economie || 0) < 45) {
      return {
        allowed: false,
        requiredStageOrder,
        requiredStageTitle,
        reason: `Simulateur de Paie & Fiscalité : requiert 45 en Économie (actuel : ${skills.economie || 0}).`,
      };
    }
    if (action.service === 'tools_juridique' && (skills.langage || 0) < 40) {
      return {
        allowed: false,
        requiredStageOrder,
        requiredStageTitle,
        reason: `Outils Juridiques OHADA : requiert 40 en Langage & rédaction contractuelle (actuel : ${skills.langage || 0}).`,
      };
    }
    if (action.service === 'labs_sciences' && (skills.logique || 0) < 30) {
      return {
        allowed: false,
        requiredStageOrder,
        requiredStageTitle,
        reason: `Laboratoire Scientifique & Informatique : requiert 30 en Logique (actuel : ${skills.logique || 0}).`,
      };
    }
    if (action.service === 'labs_langues' && (skills.langage || 0) < 20) {
      return {
        allowed: false,
        requiredStageOrder,
        requiredStageTitle,
        reason: `Laboratoire de Langues : requiert 20 en Langage (actuel : ${skills.langage || 0}).`,
      };
    }
    if (action.service === 'republic' && (skills.social || 0) < 45) {
      return {
        allowed: false,
        requiredStageOrder,
        requiredStageTitle,
        reason: `République AEHS & Débats d’État : requiert 45 en Social & Éthique (actuel : ${skills.social || 0}).`,
      };
    }
  }

  return {
    allowed: true,
    requiredStageOrder,
    requiredStageTitle,
  };
}

export function isCourseValidated(
  course: Course,
  completedSessionIds: string[],
  completedCourseIds: string[] = []
): boolean {
  if (completedCourseIds.includes(course.id)) return true;
  if (course.sessions.length === 0) return false;
  return course.sessions.every((s) => completedSessionIds.includes(s.id));
}

export interface CourseSequentialAccessResult {
  allowed: boolean;
  courseIndex: number;
  blockingCourse?: Course;
  reason?: string;
}

export function checkCourseSequentialAccess(
  stage: AcademicStage,
  courseId: string,
  completedSessionIds: string[],
  completedCourseIds: string[] = [],
  founderUnlimited?: boolean
): CourseSequentialAccessResult {
  const courseIndex = stage.courses.findIndex((c) => c.id === courseId);
  if (founderUnlimited || courseIndex <= 0) {
    return { allowed: true, courseIndex };
  }
  const targetCourse = stage.courses[courseIndex];
  for (let i = 0; i < courseIndex; i++) {
    const prev = stage.courses[i];
    if (!isCourseValidated(prev, completedSessionIds, completedCourseIds)) {
      return {
        allowed: false,
        courseIndex,
        blockingCourse: prev,
        reason: `Vous ne pouvez pas passer au cours « ${targetCourse.name} » sans avoir validé le cours précédent : « ${prev.name} ».`,
      };
    }
  }
  return { allowed: true, courseIndex };
}

export function getStageCycleLabel(stage: AcademicStage): string {
  const id = stage.id.toLowerCase();
  const title = stage.title.toLowerCase();
  if (stage.category === 'maternelle' || id.includes('stage_m')) return 'Maternelle';
  if (title.includes('préparatoire') || title.includes('prépa') || title.includes('prepa') || id.includes('prepa') || id === 'stage_u0') return 'Année Préparatoire';
  if (stage.category === 'primaire' || /^stage_p\d/.test(id)) return 'Primaire';
  if (title.includes('orientation') || id.includes('_co')) return "Cycle d'Orientation";
  if (stage.category === 'secondaire') return 'Humanités';
  if (title.includes('licence 1') || id.includes('u1')) return 'Licence 1';
  if (title.includes('licence 2') || id.includes('u2')) return 'Licence 2';
  if (title.includes('licence 3') || id.includes('u3')) return 'Licence 3';
  if (title.includes('master')) return 'Master Professionnel';
  if (title.includes('doctorat') || stage.category === 'carriere') return 'Doctorat & Carrière';
  return 'Parcours Académique';
}

export const SERVICE_CATEGORIES: FeatureCategoryGroup[] = [
  {
    id: 'ai',
    title: 'Intelligence Artificielle',
    subtitle: 'Tuteurs personnalisés, vision caméra en direct et assistant vocal',
    items: [
      {
        id: 'ai_professors',
        title: 'Professeurs IA',
        subtitle: 'Clarisse, Mentor, Coach, Profs Finance, OHADA & Sciences',
        iconName: 'Bot',
        action: { kind: 'primary', tab: 'etudier', studyView: 'coach' },
        minStageOrder: 1,
        tone: 'cyan',
      },

      {
        id: 'ai_voice',
        title: 'Assistant Vocal & Éloquence',
        subtitle: 'Dictée vocale, lecture audio fr-FR/fr-CD et joutes oratoires',
        iconName: 'Mic',
        action: { kind: 'modal', modal: 'eloquence' },
        minStageOrder: 5,
        tone: 'indigo',
      },
      {
        id: 'ai_coach_strategique',
        title: 'Coach Stratégique & Directeur IA',
        subtitle: 'Diagnostic cognitif 7 axes et parcours personnalisé',
        iconName: 'Brain',
        action: { kind: 'modal', modal: 'director' },
        minStageOrder: 7,
        tone: 'slate',
      },
      {
        id: 'ai_vision_scan',
        title: 'Scanner Visuel IA (Cahiers & Calculs)',
        subtitle: 'Photos de cahiers, résolutions mathématiques & bilans SYSCOHADA',
        iconName: 'Camera',
        action: { kind: 'modal', modal: 'vision_ia' },
        minStageOrder: 2,
        tone: 'cyan',
      },
    ],
  },
  {
    id: 'labs',
    title: 'Laboratoires',
    subtitle: 'Ateliers scientifiques, informatiques, langues et recherches appliquées',
    items: [
      {
        id: 'lab_languages',
        title: 'Laboratoire de Langues',
        subtitle: 'Anglais des affaires, communication financière et diction',
        iconName: 'Languages',
        action: { kind: 'route', service: 'labs_langues' },
        minStageOrder: 6,
        tone: 'indigo',
      },
      {
        id: 'lab_science_it',
        title: 'Laboratoire Scientifique & Informatique',
        subtitle: 'Algorithmique, logique décisionnelle, cybersécurité et modélisation',
        iconName: 'FlaskConical',
        action: { kind: 'route', service: 'labs_sciences' },
        minStageOrder: 7,
        tone: 'cyan',
      },
      {
        id: 'lab_research',
        title: 'Recherche & Rédaction Pro',
        subtitle: 'Notes exécutives, rapports d’audit et simulations pratiques',
        iconName: 'FileEdit',
        action: { kind: 'route', service: 'labs_comm' },
        minStageOrder: 8,
        tone: 'slate',
      },
    ],
  },
  {
    id: 'entrepreneurship',
    title: 'Entrepreneuriat',
    subtitle: 'Simulateur multi-entreprises, gestion PME et business plan bancable',
    items: [
      {
        id: 'ent_tutorial_pbl',
        title: 'Incubateur & Business Plan Fil Rouge',
        subtitle: 'Projets tutoriels guidés de la Maternelle au Doctorat',
        iconName: 'Layers',
        action: { kind: 'primary', tab: 'etudier', studyView: 'tutoriel' },
        minStageOrder: 2,
        tone: 'cyan',
      },
      {
        id: 'ent_stages',
        title: 'Stages Pratiques & Missions PME',
        subtitle: 'Mises en situation réelles alignées sur votre classe',
        iconName: 'Compass',
        action: { kind: 'route', service: 'workshops' },
        minStageOrder: 1,
        tone: 'emerald',
      },
      {
        id: 'ent_multi',
        title: 'Entreprises Virtuelles & Multi-Secteurs',
        subtitle: 'Pilotez plusieurs entreprises réelles ou créez la vôtre',
        iconName: 'Building2',
        action: { kind: 'route', service: 'enterprise' },
        minStageOrder: 9,
        tone: 'amber',
      },
    ],
  },
  {
    id: 'pro_tools',
    title: 'Outils Professionnels',
    subtitle: 'Suites comptables SYSCOHADA, fiscalité DGI, paie CNSS et droit OHADA',
    items: [
      {
        id: 'integrated_passport_card',
        title: 'Passeport de compétences & Gouvernance AEHS',
        subtitle: 'Parcours unifié 7 dimensions, synchronisation serveur, Constitution (20 articles), calendrier & audit IA',
        iconName: 'ShieldCheck',
        action: { kind: 'route', service: 'integrated_passport' },
        minStageOrder: 1,
        tone: 'cyan',
      },
      {
        id: 'pro_training_center',
        title: 'Centre de Formation Pratique A→Z & Machine Virtuelle',
        subtitle: '12 pôles fusionnés (Word, Excel, Sage, IA, Code, Trading, Droit, Bible...) et 10 simulateurs réels',
        iconName: 'Monitor',
        action: { kind: 'route', service: 'tools_training_center' },
        minStageOrder: 1,
        tone: 'cyan',
      },
      {
        id: 'pro_syscohada',
        title: 'Comptabilité SYSCOHADA & Audit',
        subtitle: 'Plan comptable classes 1–9 (1 337 comptes), écritures et contrôle interne',
        iconName: 'BookOpen',
        action: { kind: 'route', service: 'tools_syscohada' },
        minStageOrder: 8,
        tone: 'cyan',
      },
      {
        id: 'pro_calc',
        title: 'Calculatrice Financière & Gestion',
        subtitle: 'VAN, TRI, Seuil de rentabilité et tableau d’emprunt',
        iconName: 'Calculator',
        action: { kind: 'route', service: 'tools_calc' },
        minStageOrder: 10,
        tone: 'slate',
      },
      {
        id: 'pro_recon',
        title: 'Rapprochement Bancaire & Trésorerie',
        subtitle: 'Pointage relevés, écarts bancaires et flux de trésorerie',
        iconName: 'FileSpreadsheet',
        action: { kind: 'route', service: 'tools_rapprochement' },
        minStageOrder: 10,
        tone: 'emerald',
      },
      {
        id: 'pro_payroll_tax',
        title: 'Simulateur de Paie & Fiscalité RDC',
        subtitle: 'Calcul brut/net, CNSS, IPR et déclarations fiscales',
        iconName: 'DollarSign',
        action: { kind: 'route', service: 'tools_paie' },
        minStageOrder: 11,
        tone: 'amber',
      },
      {
        id: 'pro_legal',
        title: 'Outils Juridiques OHADA',
        subtitle: 'Statuts SARL, CDI/CDD et bail à usage professionnel',
        iconName: 'Scale',
        action: { kind: 'route', service: 'tools_juridique' },
        minStageOrder: 11,
        tone: 'indigo',
      },
      {
        id: 'pro_fiscalite_rdc',
        title: 'Simulateur Fiscal & Social RDC (80)',
        subtitle: 'TVA, IBP, IPR progressif, CNSS, ONEM, INPP, calendrier et lois versionnées',
        iconName: 'DollarSign',
        action: { kind: 'route', service: 'tools_fiscalite_rdc' },
        minStageOrder: 11,
        tone: 'amber',
      },
      {
        id: 'pro_business_academy',
        title: 'Pôle Économique, Commerce & Pro (76–90)',
        subtitle: 'Formation continue IA, commerce, audit, supply chain, marketing RDC, conseil, projets & veille',
        iconName: 'Building2',
        action: { kind: 'route', service: 'tools_business_academy' },
        minStageOrder: 11,
        tone: 'cyan',
      },
    ],
  },
  {
    id: 'career',
    title: 'Carrière',
    subtitle: 'Orientation, offres officielles, CV, portfolio et préparation entretiens',
    items: [
      {
        id: 'car_directory',
        title: 'Répertoire des Métiers & Orientation',
        subtitle: 'Score de préparation aux postes de finance, audit, RH et direction',
        iconName: 'TrendingUp',
        action: { kind: 'route', service: 'tools_metiers' },
        minStageOrder: 11,
        tone: 'emerald',
      },
      {
        id: 'car_jobs',
        title: 'Offres d’Emploi Officielles',
        subtitle: 'Recherche en temps réel sur sites d’entreprises et institutions',
        iconName: 'Briefcase',
        action: { kind: 'route', service: 'career_search' },
        minStageOrder: 12,
        tone: 'cyan',
      },
      {
        id: 'car_analyzer',
        title: 'Analyseur CV & Prépa Entretiens',
        subtitle: 'Détecte les écarts de compétences et génère votre plan d’action',
        iconName: 'FileCheck2',
        action: { kind: 'route', service: 'career_analyzer' },
        minStageOrder: 12,
        tone: 'amber',
      },
      {
        id: 'car_cv_portfolio',
        title: 'CV Imprimable & Portfolio Vérifiable',
        subtitle: 'Lien recruteur public (13+ ans) et attestations officielles',
        iconName: 'Award',
        action: { kind: 'modal', modal: 'portfolio' },
        minStageOrder: 13,
        minAge: 13,
        tone: 'indigo',
      },
    ],
  },
  {
    id: 'community',
    title: 'Communauté',
    subtitle: 'Annuaire des membres, présence en direct, République AEHS et mentorat',
    items: [
      {
        id: 'com_members_online',
        title: 'Membres & Présence en direct',
        subtitle: 'Voir les apprenants inscrits, leur statut en ligne et rechercher par nom',
        iconName: 'Users',
        action: { kind: 'modal', modal: 'members' },
        minStageOrder: 3,
        tone: 'emerald',
      },
      {
        id: 'com_coworking_pomodoro',
        title: 'Salons Pomodoro & Forum Modéré',
        subtitle: 'Minuteur synchronisé 25 min, espaces par palier scolaire et wiki collaboratif',
        iconName: 'Users',
        action: { kind: 'modal', modal: 'coworking_study' },
        minStageOrder: 3,
        tone: 'indigo',
      },
      {
        id: 'com_clubs_cohort',
        title: 'Cohorte Réelle & Tableau d’Honneur',
        subtitle: 'Classement mérite, réalisations en direct et émulation saine',
        iconName: 'Trophy',
        action: { kind: 'modal', modal: 'honors' },
        minStageOrder: 7,
        tone: 'emerald',
      },
      {
        id: 'com_groups',
        title: 'Groupes de Travail & Mentorat IA',
        subtitle: 'Travail collaboratif en équipe pluridisciplinaire',
        iconName: 'Users',
        action: { kind: 'route', service: 'labs_groupe' },
        minStageOrder: 8,
        tone: 'cyan',
      },
      {
        id: 'com_republic',
        title: 'République AEHS, Forums & Débats',
        subtitle: 'Politiques publiques, gouvernance et conférences',
        iconName: 'Landmark',
        action: { kind: 'route', service: 'republic' },
        minStageOrder: 13,
        tone: 'amber',
      },
    ],
  },
  {
    id: 'my_space',
    title: 'Mon Espace',
    subtitle: 'Profil, progression, journal de vie, certifications et paramètres',
    items: [
      {
        id: 'me_profile',
        title: 'Mon Profil & CV AEHS',
        subtitle: 'Identité, lien Google, biographie et attestations imprimables',
        iconName: 'User',
        action: { kind: 'modal', modal: 'profile' },
        minStageOrder: 1,
        tone: 'cyan',
      },
      {
        id: 'me_paliers',
        title: 'Progression sur les 16 Paliers',
        subtitle: 'Vue complète de la Maternelle au Doctorat & Carrière',
        iconName: 'GraduationCap',
        action: { kind: 'primary', tab: 'etudier', studyView: 'paliers' },
        minStageOrder: 2,
        tone: 'slate',
      },
      {
        id: 'me_journal',
        title: 'Historique & Journal de Vie',
        subtitle: 'Chronologie complète des séances, jurys et réalisations',
        iconName: 'Calendar',
        action: { kind: 'route', service: 'journal' },
        minStageOrder: 2,
        tone: 'slate',
      },
      {
        id: 'me_certs',
        title: 'Vérifier une Certification QR',
        subtitle: 'Authentification cryptographique publique des attestations',
        iconName: 'ShieldCheck',
        action: { kind: 'modal', modal: 'verify_cert' },
        minStageOrder: 5,
        tone: 'emerald',
      },
      {
        id: 'me_settings',
        title: 'Paramètres, Thème & Accessibilité',
        subtitle: 'Mode sombre/clair, dyslexie, daltonisme, Data Léger et taille texte',
        iconName: 'SlidersHorizontal',
        action: { kind: 'modal', modal: 'accessibility' },
        minStageOrder: 1,
        tone: 'slate',
      },
      {
        id: 'me_notifs',
        title: 'Centre de Notifications',
        subtitle: 'Rattrapages académiques, bilans hebdomadaires et révisions dues',
        iconName: 'Bell',
        action: { kind: 'modal', modal: 'notifications' },
        minStageOrder: 1,
        tone: 'amber',
      },
    ],
  },
  {
    id: 'admin',
    title: 'Gouvernance IA & Qualité Académique',
    subtitle: 'Observabilité FinOps, responsabilité IA, audit des classes et pilotage institutionnel',
    adminOnly: true,
    items: [
      {
        id: 'adm_director',
        title: 'Direction IA, FinOps & Responsabilité',
        subtitle: 'Profil cognitif, observabilité coûts IA, réclamations et contestation',
        iconName: 'Activity',
        action: { kind: 'modal', modal: 'director' },
        minStageOrder: 11,
        adminOnly: true,
        tone: 'indigo',
      },
      {
        id: 'adm_audit',
        title: 'Audit des Classes & Programmes',
        subtitle: 'Contrôle de conformité des séances sur tous les paliers ouverts',
        iconName: 'ClipboardCheck',
        action: { kind: 'modal', modal: 'audit' },
        minStageOrder: 11,
        adminOnly: true,
        tone: 'amber',
      },
      {
        id: 'adm_institutions',
        title: 'Tableau de Bord Institutionnel',
        subtitle: 'Gestion publique, postes d’État et contrôle des résultats',
        iconName: 'Landmark',
        action: { kind: 'route', service: 'republic' },
        minStageOrder: 13,
        adminOnly: true,
        tone: 'cyan',
      },
    ],
  },
];

export function sanitizeTabFromUrl(search?: string): PrimaryTabId | null {
  const rawSearch =
    search !== undefined ? search : typeof window !== 'undefined' ? window.location.search : '';
  if (!rawSearch) return null;
  const params = new URLSearchParams(rawSearch);
  const t = params.get('tab');
  if (
    t === 'accueil' ||
    t === 'etudier' ||
    t === 'ressources' ||
    t === 'social' ||
    t === 'defis' ||
    t === 'plus'
  ) {
    return t;
  }
  return null;
}

export function syncTabToUrl(tab: PrimaryTabId): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('tab') === tab) return;
    url.searchParams.set('tab', tab);
    window.history.pushState({ aehsTab: tab }, '', url.toString());
  } catch {}
}
