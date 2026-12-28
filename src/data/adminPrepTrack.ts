import type { VirtualLifeState } from '../types/virtualLife.ts';
import { getStageOrderFromId } from '../utils/competencyGating.ts';

export interface AdminPrepStageModule {
  id: string;
  order: number;
  title: string;
  category: 'stage_prep' | 'pratique_admin' | 'projet_gouvernance';
  minStageOrder: number;
  requiredPreviousPrepId: string | null;
  domain: string;
  summary: string;
  deliverablePrompt: string;
  targetRolesUnlocked: string[];
  drillQuestion: string;
  drillOptions: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  xpReward: number;
}

/**
 * Parcours séquentiel strict (Palier 6 -> Palier 13) de stages, pratiques et projets
 * qui préparent l'utilisateur étape par étape avant d'être éligible aux postes d'administration.
 * Aucun palier ne peut être sauté : le module N exige le Palier requis ET le module N-1 validé.
 */
export const ADMIN_PREP_MODULES: AdminPrepStageModule[] = [
  {
    id: 'prep_adm_01',
    order: 1,
    title: 'Pré-Stage 1 : Discipline, Rigueur & Journal d’Exécution',
    category: 'stage_prep',
    minStageOrder: 6,
    requiredPreviousPrepId: null,
    domain: 'Organisation & Déontologie de base',
    summary:
      'Apprendre à exécuter une consigne sans raccourci, tenir un registre chronologique fiable et vérifier ses propres calculs avant remise.',
    deliverablePrompt:
      'Rédigez une fiche de contrôle en 4 points pour éviter toute omission lors de la clôture d’une journée d’activité.',
    targetRolesUnlocked: ['Prêt pour l’étape suivante de préparation'],
    drillQuestion:
      'Lorsqu’un collaborateur constate une erreur de saisie de la veille dans un registre officiel AEHS, quelle règle s’applique ?',
    drillOptions: [
      'Effacer silencieusement la ligne pour que personne ne voie l’erreur',
      'Conserver la trace originale et passer une écriture de rectification motivée et horodatée',
      'Attendre la fin de l’année pour corriger tous les chiffres d’un seul coup',
      'Demander à un autre apprenant d’effacer le journal',
    ],
    correctIndex: 1,
    explanation:
      'La traçabilité immuable interdit toute suppression silencieuse : toute correction est ajoutée avec motif et horodatage.',
    xpReward: 30,
  },
  {
    id: 'prep_adm_02',
    order: 2,
    title: 'Pratique 2 : Contrôle Qualité & Modération Bienveillante',
    category: 'pratique_admin',
    minStageOrder: 7,
    requiredPreviousPrepId: 'prep_adm_01',
    domain: 'Support Communauté & Analyse de Preuves',
    summary:
      'Distinguer un incident technique bénin (ex. Wi-Fi partagé d’école) d’une anomalie avérée, et formuler des retours factuels et respectueux.',
    deliverablePrompt:
      'Expliquez comment traiter un signalement entre deux utilisateurs sans sanctionner à l’aveugle.',
    targetRolesUnlocked: ['community_support_assistant', 'support_moderator'],
    drillQuestion:
      'Douze comptes étudiants se connectent depuis la même adresse IP universitaire. Quelle décision est conforme aux règles AEHS ?',
    drillOptions: [
      'Bannir immédiatement les 12 comptes pour multi-compte automatique',
      'Placer en observation consultative sans sanction automatique et vérifier l’autonomie réelle des parcours',
      'Confisquer définitivement leurs certificats historiques',
      'Modifier leurs notes d’examen à 0/20 sans explication',
    ],
    correctIndex: 1,
    explanation:
      'Un Wi-Fi partagé n’est jamais une preuve automatique de fraude ; toute mesure grave exige une vérification humaine motivée.',
    xpReward: 35,
  },
  {
    id: 'prep_adm_03',
    order: 3,
    title: 'Stage Pratique 3 : Assistanat Opérationnel & Rédaction Bureau',
    category: 'stage_prep',
    minStageOrder: 8,
    requiredPreviousPrepId: 'prep_adm_02',
    domain: 'Secrétariat Exécutif & Coordination',
    summary:
      'Préparer des ordres du jour précis, suivre les délais de dossiers et respecter strictement le périmètre d’un poste non permanent.',
    deliverablePrompt:
      'Structurez un compte rendu de réunion administrative avec actions, responsables, échéances et limites de compétence.',
    targetRolesUnlocked: ['executive_assistant', 'hr_recruitment_coordinator'],
    drillQuestion:
      'Un(e) Assistant(e) Exécutif(ve) Non Permanent(e) peut-il(elle) s’attribuer un salaire fixe mensuel ou modifier le budget de réserve ?',
    drillOptions: [
      'Oui, dès qu’il(elle) termine ses 10 premières tâches',
      'Non : les assistants et collaborateurs non permanents n’ont pas de salaire fixe permanent et ne modifient jamais les règles financières',
      'Oui, avec l’accord d’un autre assistant non permanent',
      'Oui, si personne ne regarde le journal le week-end',
    ],
    correctIndex: 1,
    explanation:
      'Chaque poste a une limite stricte : les assistants/collaborateurs non permanents ne perçoivent pas de salaire fixe et n’ont aucun pouvoir financier.',
    xpReward: 40,
  },
  {
    id: 'prep_adm_04',
    order: 4,
    title: 'Projet 4 : Équilibre Budgétaire, Trésorerie & Solvabilité Prudente',
    category: 'projet_gouvernance',
    minStageOrder: 9,
    requiredPreviousPrepId: 'prep_adm_03',
    domain: 'Trésorerie & Prévention des Abus',
    summary:
      'Dimensionner les primes et rémunérations selon les recettes réelles encaissées et un plancher de sécurité intangible afin de protéger la faible trésorerie.',
    deliverablePrompt:
      'Calculez le plafond soutenable de masse salariale mensuelle quand la trésorerie disponible est de 140 USD avec plancher de sécurité de 50 USD.',
    targetRolesUnlocked: ['partnerships_scout', 'treasury_budget_controller'],
    drillQuestion:
      'La trésorerie disponible affiche 140 USD (plancher intouchable : 50 USD) et la règle plafonne la paie à 35 % de l’excédent distribuable. Quel est le budget maximal autorisé pour la paie admin ?',
    drillOptions: [
      '140,00 USD (tout dépenser chaque mois)',
      '31,50 USD (= 35 % de 90 USD au-dessus du plancher de 50 USD)',
      '90,00 USD sans aucune réserve',
      '200,00 USD à crédit sur les recettes futures espérées',
    ],
    correctIndex: 1,
    explanation:
      'Excédent distribuable = 140 - 50 = 90 USD. Plafond strict (35 %) = 31,50 USD, garantissant l’équilibre sans jamais puiser dans le plancher vital.',
    xpReward: 45,
  },
  {
    id: 'prep_adm_05',
    order: 5,
    title: 'Stage Avancé 5 : Audit d’Intégrité, Anti-Fraude & Contrôle Total',
    category: 'stage_prep',
    minStageOrder: 10,
    requiredPreviousPrepId: 'prep_adm_04',
    domain: 'Surveillance Activités & Discipline',
    summary:
      'Auditer la traçabilité complète des actions utilisateurs, détecter les contournements et appliquer la séparation enquête / décision.',
    deliverablePrompt:
      'Décrivez la séparation entre enquêteur junior non permanent, analyste permanent et voie d’appel.',
    targetRolesUnlocked: ['integrity_junior_investigator', 'fraud_analyst'],
    drillQuestion:
      'Si un enquêteur découvre un soupçon sérieux sur un compte, quelle règle déontologique s’impose ?',
    drillOptions: [
      'L’enquêteur prononce seul la suppression définitive dans la minute',
      'L’enquêteur documente les preuves factuelles ; une autorité humaine distincte statue avec motivation écrite et voie de recours ouverte',
      'L’IA finalise la sanction grave automatiquement',
      'On ignore le dossier si le compte est bien classé',
    ],
    correctIndex: 1,
    explanation:
      'La séparation enquête/décision et l’interdiction d’une sanction grave décidée par l’IA seule garantissent l’équité et la traçabilité.',
    xpReward: 50,
  },
  {
    id: 'prep_adm_06',
    order: 6,
    title: 'Pratique 6 : Pédagogie Active, Critères de Rétrogradation & Jurys',
    category: 'pratique_admin',
    minStageOrder: 11,
    requiredPreviousPrepId: 'prep_adm_05',
    domain: 'Pédagogie & Qualité Académique',
    summary:
      'Concevoir des grilles d’évaluation justes, appliquer les règles exactes de rétrogradation en cas d’inefficacité et accompagner le rattrapage.',
    deliverablePrompt:
      'Justifiez pourquoi un élève accumulant 2 échecs de jury ou 4 points d’inefficacité doit redescendre d’un palier tout en conservant son historique.',
    targetRolesUnlocked: ['pedagogical_collaborator', 'pedagogical_director', 'exams_certifications'],
    drillQuestion:
      'Lorsqu’un utilisateur est rétrogradé de Palier 5 vers Palier 2 pour inefficacité sévère, qu’arrive-t-il à ses anciens accomplissements historiques ?',
    drillOptions: [
      'Tout son passé est effacé de la base de données',
      'Les classes supérieures sont reverrouillées pour remise à niveau réelle, mais ses acquis historiques passés restent archivés et intacts',
      'Il peut continuer d’ouvrir les examens du Palier 6 sans repasser les bases',
      'Il devient automatiquement administrateur par compensation',
    ],
    correctIndex: 1,
    explanation:
      'La rétrogradation reverrouille l’accès actif aux paliers supérieurs jusqu’à reconsolidation, tout en préservant la mémoire historique authentique.',
    xpReward: 55,
  },
  {
    id: 'prep_adm_07',
    order: 7,
    title: 'Projet 7 : Conformité Légale RDC/OHADA, RH & Marché de l’Emploi',
    category: 'projet_gouvernance',
    minStageOrder: 12,
    requiredPreviousPrepId: 'prep_adm_06',
    domain: 'Conformité Pays, Mineurs & Insertion Pro',
    summary:
      'Évaluer la conformité CV par rapport aux exigences réelles d’entreprises et vérifier la protection légale des mineurs.',
    deliverablePrompt:
      'Analysez une offre réelle de cabinet d’audit en RDC et déduisez 3 formations AEHS obligatoires pour rendre le profil conforme.',
    targetRolesUnlocked: ['compliance_officer', 'career_placement_director', 'hr_talent_director'],
    drillQuestion:
      'Quelle exigence est obligatoire pour tout utilisateur mineur protégé sur AEHS ?',
    drillOptions: [
      'Publication publique automatique de son profil et nom d’utilisateur',
      'Désactivation des classements publics/portfolios publics et respect strict de l’autorisation parentale selon le pays',
      'Accès libre aux fonctions de finance et d’administration centrale',
      'Suppression de tous les contrôles de confidentialité',
    ],
    correctIndex: 1,
    explanation:
      'La protection des mineurs (Code du numérique RDC & RGPD) interdit toute exposition publique automatique et exige l’encadrement légal.',
    xpReward: 60,
  },
  {
    id: 'prep_adm_08',
    order: 8,
    title: 'Projet Exécutif 8 : Gouvernance Bureau, Votes & Décision Souveraine',
    category: 'projet_gouvernance',
    minStageOrder: 13,
    requiredPreviousPrepId: 'prep_adm_07',
    domain: 'Haute Direction & Bureau d’Administration',
    summary:
      'Maîtriser le règlement d’ordre intérieur (ROI), la pondération des votes Permanent / Non Permanent, le test d’aptitude et la souveraineté finale du Super Admin.',
    deliverablePrompt:
      'Démontrez comment le Bureau évalue le maintien en poste (rétention) d’un cadre permanent rémunéré face à un KPI en baisse.',
    targetRolesUnlocked: [
      'secretary_general',
      'operations_director',
      'finance_manager',
      'security_it',
      'quality_accreditation_lead',
    ],
    drillQuestion:
      'Si un membre Permanent n’atteint pas son seuil d’effort mensuel vérifié (KPI) tout en demandant le déblocage de son salaire fixe, que décide le règlement ?',
    drillOptions: [
      'Le salaire fixe est versé d’office même sans travail accompli',
      'Le salaire fixe reste bloqué tant que l’effort vérifié et l’équilibre trésorerie ne sont pas atteints ; une réévaluation/rétrogradation peut être engagée',
      'Un assistant non permanent paie à sa place',
      'La trésorerie emprunte sans limite pour verser des primes',
    ],
    correctIndex: 1,
    explanation:
      'Même pour les cadres permanents, le salaire fixe mensuel se débloque uniquement par l’effort réel vérifié et dans la limite stricte de l’équilibre budgétaire.',
    xpReward: 75,
  },
];

export function getCompletedAdminPrepIds(life: VirtualLifeState): string[] {
  const fromMeta = Array.isArray(life.progressionRecords?.completedAdminPrepIds)
    ? life.progressionRecords!.completedAdminPrepIds!
    : [];
  const fromLegacy = Array.isArray(life.completedPrepTrainingIds)
    ? life.completedPrepTrainingIds.filter((id) => id.startsWith('prep_adm_'))
    : [];
  return Array.from(new Set([...fromMeta, ...fromLegacy]));
}

export function getAdminPrepModuleAccess(
  mod: AdminPrepStageModule,
  life: VirtualLifeState,
  options?: { founderUnlimited?: boolean }
): {
  unlocked: boolean;
  completed: boolean;
  reason?: string;
} {
  const completedIds = getCompletedAdminPrepIds(life);
  const completed = completedIds.includes(mod.id);
  if (options?.founderUnlimited) {
    return { unlocked: true, completed };
  }
  const learnerOrder = getStageOrderFromId(life.currentStageId);
  if (learnerOrder < mod.minStageOrder) {
    return {
      unlocked: false,
      completed,
      reason: `Palier ${mod.minStageOrder} requis (votre classe actuelle : Palier ${learnerOrder}).`,
    };
  }
  if (mod.requiredPreviousPrepId && !completedIds.includes(mod.requiredPreviousPrepId)) {
    const prevMod = ADMIN_PREP_MODULES.find((m) => m.id === mod.requiredPreviousPrepId);
    return {
      unlocked: false,
      completed,
      reason: `Validez d’abord l’étape précédente dans l’ordre strict : « ${prevMod?.title || mod.requiredPreviousPrepId} ».`,
    };
  }
  return { unlocked: true, completed };
}
