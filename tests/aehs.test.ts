import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  sanitizeUsername,
  computeAgeFromBirthDate,
  isMinorAge,
  buildSafePublicPortfolioData,
  computeEnterprisePerformanceScore,
  maskEmailForDisplay,
} from '../src/utils/safetyGuards.ts';
import { generateVariableExercises } from '../src/utils/variableExercises.ts';
import { AcademicStage, Course, LessonSession } from '../src/data/curriculumTypes.ts';
import {
  PRIMARY_TABS,
  SERVICE_CATEGORIES,
  canAccessAdminCategory,
  checkBeyondMissionsAccess,
  checkCourseSequentialAccess,
  checkExtendedResourceTabAccess,
  checkResourceSubTabAccess,
  checkServiceAccess,
  checkStageThresholdAccess,
  getStageCycleLabel,
  isCourseValidated,
  sanitizeTabFromUrl,
} from '../src/config/navigationConfig.ts';
import { RDC_MOCK_EXAMS } from '../src/data/rdcMockExams.ts';
import {
  SYSCOHADA_CLASS_LABELS,
  SYSCOHADA_REVISED_ACCOUNTS,
  SyscohadaClassNumber,
} from '../src/data/syscohadaPlanComptable.ts';
import {
  applyAutomaticDayRollover,
  getDateKeyInTimeZone,
  getDayDeltaBetweenKeys,
} from '../src/utils/realTimeCalendar.ts';
import { VirtualLifeState } from '../src/types/virtualLife.ts';
import { generateUsernameSuggestions } from '../src/utils/safetyGuards.ts';
import {
  checkCompetencyCompatibility,
  detectNewlyCompatibleOpportunities,
  STAGE_WORKSHOP_REQUIREMENTS,
  ENTERPRISE_TEMPLATE_REQUIREMENTS,
  CUSTOM_ENTERPRISE_CREATION_REQUIREMENT,
  getTutorialProjectRequirement,
} from '../src/utils/competencyGating.ts';
import {
  formatFocusDuration,
  formatFrenchCount,
  pluralizeFrench,
} from '../src/utils/frenchGrammar.ts';
import {
  deduplicateExercises,
  generateDetailedExerciseSuite,
  normalizeExerciseOptionsKey,
  normalizeExerciseQuestionKey,
} from '../src/utils/exerciseBankGenerator.ts';
import { ACADEMIC_STAGES } from '../src/data/curriculumData.ts';
import { getDetailedLectureNotes } from '../src/utils/lectureNotesProvider.ts';
import {
  buildStageOfflineBundle,
  OfflineSyncMutation,
  resolveOfflineSyncConflicts,
} from '../src/utils/offlineCache.ts';
import {
  OFFICIAL_RDC_OHADA_REGISTRY,
  UNVERIFIED_REGULATORY_MESSAGE,
  auditFiscalRatesAgainstRegistry,
  verifyRegulatoryCitation,
} from '../src/data/rdcOhadaRegistry.ts';
import {
  WEALTH_MASTERY_TRACK,
  getStageWealthAndPrep,
  isStagePrepCompleted,
  evaluatePracticeDossier,
} from '../src/data/wealthMasteryTrack.ts';
import {
  INTERDISCIPLINARY_LINKS,
  SPIRAL_COMPETENCY_NODES,
  getLinksForStage,
  getRecommendedNextCompetency,
} from '../src/data/interdisciplinaryGraph.ts';
import {
  AEHS_SPACED_INTERVALS_DAYS,
  buildSpiralSessionPlan,
  countActiveDaysInIsoWeek,
} from '../src/utils/spiralEngine.ts';
import {
  closePeriodWithCaseDecision,
  computeDeterministicStatements,
  computeTrialBalance,
  createKinshasaPmeCaseLedger,
  postJournalEntry,
  recordStockPurchaseOnCredit,
  validateBalancedLines,
} from '../src/utils/accountingLedgerEngine.ts';
import {
  AEHS_TWELVE_LABS,
  CYBER_RANGE_SCENARIOS,
  VIRTUAL_WORLD_ROLES,
} from '../src/data/labsAndCyberData.ts';
import {
  CONTEXTUAL_DICTIONARY,
  searchContextualDictionary,
} from '../src/data/contextualDictionary.ts';
import {
  evaluateBalanceRepair,
  evaluateContractClauses,
  evaluateDecisionTreeBranch,
  evaluateNegotiationOffer,
} from '../src/components/ActiveExerciseWorkbench.tsx';

function makeStage(category: AcademicStage['category']): AcademicStage {
  return {
    id: `stage_${category}`,
    order: 1,
    title: `Classe ${category}`,
    subtitle: 'Test',
    years: '2026-2027',
    ageLabel: category === 'maternelle' ? '3 ans' : category === 'primaire' ? '9 ans' : '19 ans',
    nextAge: 10,
    totalHours: 20,
    image: '',
    teacherTitle: 'Professeur',
    category,
    description: 'Description',
    milestoneTitle: 'Brevet',
    hasJuryDefense: false,
    courses: [],
    passageExamQuestions: [],
    workshop: {
      id: 'w1',
      title: 'Atelier',
      location: 'Kinshasa',
      description: 'Desc',
      situation: 'Situation',
      tasks: ['Tâche 1'],
      reflectionPrompt: 'Réflexion',
    },
  };
}

function makeCourse(skillDomain: Course['skillDomain']): Course {
  return {
    id: `c_${skillDomain}`,
    code: 'FIN101',
    name: 'Comptabilité SYSCOHADA & Fiscalité RDC',
    description: 'Cours test',
    totalHours: 6,
    skillDomain,
    simType: 'accounting',
    keyTopics: ['TVA', 'FRNG', 'IBP'],
    sessions: [],
    quizQuestions: [],
  };
}

const dummySession: LessonSession = {
  id: 'ses_1',
  title: 'Séance 1 : TVA, Trésorerie & IBP',
  durationHours: 2,
  objective: 'Maîtriser le calcul réel',
  lessonBody: 'Corps du cours',
  concreteExample: 'Exemple concret',
  checkQuestion: 'Question ?',
  checkOptions: ['A', 'B', 'C', 'D'],
  correctIndex: 0,
  checkExplanation: 'Explication',
};

describe('Sécurité & Protection Mode Enfant (2–12 ans)', () => {
  it('bloque strictement la création de portfolio public pour les mineurs de 2 à 12 ans', () => {
    for (const age of [2, 6, 10, 12]) {
      assert.equal(isMinorAge(age, false), true);
      const res = buildSafePublicPortfolioData({
        uid: 'u_child',
        life: {
          learnerName: 'Petit Élève',
          username: 'petit_eleve',
          headline: '',
          location: 'Kinshasa',
          aehsCoins: 200,
          reputationIndices: { academique: 70, entrepreneurial: 50, leadership: 60, ethique: 90 },
          enterprisePortfolio: {},
          isMinorProtected: age <= 12,
          realAgeYears: age,
          age,
        },
        currentStageTitle: 'Maternelle',
        totalHours: 12,
        tierLabel: 'Bronze',
        attestedStages: [],
      });
      assert.equal(res.ok, false);
      assert.equal(res.payload, undefined);
    }
  });

  it('autorise et assainit le portfolio public pour un apprenant de 13 ans et plus', () => {
    assert.equal(isMinorAge(13, false), false);
    const res = buildSafePublicPortfolioData({
      uid: 'u_adult',
      life: {
        learnerName: 'Mireille Kabila',
        username: '@Mireille.Kinshasa!',
        headline: 'Analyste Financière Junior SYSCOHADA',
        location: 'Lubumbashi, RDC',
        aehsCoins: 1450,
        reputationIndices: { academique: 88, entrepreneurial: 76, leadership: 81, ethique: 95 },
        enterprisePortfolio: { commerce_distrib: {} as never, ind_agro: {} as never },
        isMinorProtected: false,
        realAgeYears: 22,
        age: 22,
      },
      currentStageTitle: 'Master Finance & Audit',
      totalHours: 320,
      tierLabel: 'Or',
      attestedStages: ['Licence Économie', 'Graduat Comptabilité'],
    });
    assert.equal(res.ok, true);
    assert.equal(res.cleanUsername, 'mireille_kinshasa');
    assert.ok(res.payload);
    assert.equal(res.payload.isMinor, false);
    assert.equal(res.payload.optIn, true);
    assert.equal(res.payload.enterpriseCount, 2);
  });

  it('nettoie strictement les noms d’utilisateur (@, espaces, symboles, longueur)', () => {
    assert.equal(sanitizeUsername('@@Jean_Luc 243!'), 'jean_luc_243');
    assert.equal(sanitizeUsername('___Test___'), 'test');
    assert.equal(sanitizeUsername('a'.repeat(50)).length, 30);
  });

  it('calcule correctement l’âge à partir de la date de naissance', () => {
    const yearNow = new Date().getFullYear();
    const ageChild = computeAgeFromBirthDate(`${yearNow - 8}-01-01`);
    assert.ok(ageChild === 8 || ageChild === 7);
    assert.equal(computeAgeFromBirthDate('invalide'), null);
  });

  it('masque strictement les adresses e-mail pour empêcher toute exposition publique', () => {
    const masked = maskEmailForDisplay('misterjois6@gmail.com');
    assert.equal(masked.includes('misterjois6'), false);
    assert.equal(masked.includes('gmail'), false);
    assert.equal(masked, 'mi••••@g•••.com');
    assert.equal(maskEmailForDisplay('a@b.cd'), 'a••••@b•••.cd');
    assert.equal(maskEmailForDisplay(null), 'Compte protégé');
    assert.equal(maskEmailForDisplay('invalide'), 'Compte protégé');
  });
});

describe('Générateur Dynamique d’Exercices (Anti-Mémorisation Mécanique)', () => {
  it('produit des exercices SYSCOHADA/TVA/IBP exacts avec 4 options uniques', () => {
    const exs = generateVariableExercises({
      course: makeCourse('economie'),
      session: dummySession,
      stage: makeStage('universite'),
      seed: 101,
      count: 3,
    });
    assert.equal(exs.length, 3);
    for (const ex of exs) {
      assert.equal(ex.options.length, 4);
      assert.equal(new Set(ex.options).size, 4);
      assert.ok(ex.correctIndex >= 0 && ex.correctIndex < 4);
      assert.ok(ex.expectedNumber !== undefined);
      const expectedFormatted = ex.expectedNumber!.toLocaleString('fr-FR');
      assert.ok(
        ex.options[ex.correctIndex].includes(expectedFormatted),
        `La bonne option "${ex.options[ex.correctIndex]}" doit contenir "${expectedFormatted}"`
      );
    }
  });

  it('varie les paramètres chiffrés selon la graine (seed) pour empêcher la répétition', () => {
    const runA = generateVariableExercises({
      course: makeCourse('economie'),
      session: dummySession,
      stage: makeStage('secondaire'),
      seed: 11,
      count: 3,
    });
    const runB = generateVariableExercises({
      course: makeCourse('economie'),
      session: dummySession,
      stage: makeStage('secondaire'),
      seed: 77,
      count: 3,
    });
    const questionsDiffer = runA.some((item, idx) => item.question !== runB[idx]?.question);
    assert.equal(questionsDiffer, true);
  });

  it('couvre Maternelle et Primaire avec des calculs exacts', () => {
    const mat = generateVariableExercises({
      course: makeCourse('logique'),
      session: dummySession,
      stage: makeStage('maternelle'),
      seed: 5,
      count: 2,
    });
    const pri = generateVariableExercises({
      course: makeCourse('logique'),
      session: dummySession,
      stage: makeStage('primaire'),
      seed: 9,
      count: 2,
    });
    assert.equal(mat.length, 2);
    assert.equal(pri.length, 2);
    assert.equal(new Set(mat[0].options).size, 4);
    assert.equal(new Set(pri[0].options).size, 4);
  });
});

function makeDummyLife(overrides: Partial<VirtualLifeState> = {}): VirtualLifeState {
  return {
    learnerName: 'Test Apprenant',
    bio: '',
    photoUrl: '',
    headline: '',
    location: 'Kinshasa, RDC',
    linkedinUrl: '',
    themePreference: 'light',
    startingAge: 2,
    age: 20,
    realAgeYears: 20,
    isMinorProtected: false,
    schoolYear: 1,
    virtualDay: 1,
    dailyEnergy: 100,
    currentStageId: 'stage_u1',
    chosenOption: 'commerciale_egpme',
    careerTrack: 'salarie',
    unlockedStageIds: ['stage_u1'],
    completedSessionIds: [],
    completedCourseIds: [],
    completedPracticeIds: [],
    completedWorkshopIds: [],
    passedJuryStageIds: [],
    skills: { langage: 50, logique: 50, economie: 50, social: 50 },
    journal: [],
    memoryReviews: [],
    lastWeeklyQuizAt: 0,
    weeklyQuizzesCompleted: 0,
    weeklyQuizHistory: [],
    eloquencePassedModes: [],
    leaderboardOptIn: false,
    enterprise: {
      companyName: 'Test SARL',
      sector: 'Commerce',
      month: 1,
      cashCdf: 1000000,
      equityCdf: 2000000,
      debtCdf: 0,
      monthlyRevenueCdf: 500000,
      monthlyCostCdf: 300000,
      employeesCount: 2,
      taxComplianceScore: 100,
      reputationScore: 80,
      lastEventSummary: 'Création',
      isBankrupt: false,
    },
    ...overrides,
  };
}

describe('Simulateur Multi-Entreprises & Score de Performance', () => {
  it('classe mieux une entreprise rentable et solvable qu’une entreprise en faillite', () => {
    const healthy = computeEnterprisePerformanceScore({
      companyName: 'Saine SARL',
      sector: 'Commerce',
      month: 6,
      cashCdf: 25000000,
      equityCdf: 30000000,
      debtCdf: 2000000,
      monthlyRevenueCdf: 12000000,
      monthlyCostCdf: 8000000,
      employeesCount: 8,
      taxComplianceScore: 95,
      reputationScore: 90,
      lastEventSummary: 'OK',
      isBankrupt: false,
    });
    const bankrupt = computeEnterprisePerformanceScore({
      companyName: 'Défaillante SARL',
      sector: 'Commerce',
      month: 6,
      cashCdf: 0,
      equityCdf: 1000000,
      debtCdf: 15000000,
      monthlyRevenueCdf: 1000000,
      monthlyCostCdf: 4000000,
      employeesCount: 2,
      taxComplianceScore: 20,
      reputationScore: 15,
      lastEventSummary: 'Faillite',
      isBankrupt: true,
    });
    assert.ok(healthy > bankrupt);
  });
});

describe('Architecture Navigation Mobile 6 Onglets & Catégories Plus', () => {
  it('définit exactement les 6 onglets principaux avec Social Media entre Ressources et Défis', () => {
    assert.deepEqual(
      PRIMARY_TABS.map((t) => t.id),
      ['accueil', 'etudier', 'ressources', 'social', 'defis', 'plus']
    );
  });

  it('regroupe toutes les fonctionnalités dans 8 catégories structurées', () => {
    assert.equal(SERVICE_CATEGORIES.length, 8);
    for (const cat of SERVICE_CATEGORIES) {
      assert.ok(cat.items.length >= 2, `Catégorie vide: ${cat.id}`);
    }
  });

  it('protège strictement la catégorie Administration contre les apprenants (même adultes non invités)', () => {
    const childLife = makeDummyLife({ isMinorProtected: true, age: 8, realAgeYears: 8 });
    assert.equal(canAccessAdminCategory(childLife, makeStage('maternelle'), false), false);
    assert.equal(canAccessAdminCategory(childLife, makeStage('universite'), true), false);

    const adultLife = makeDummyLife({ isMinorProtected: false, age: 21, realAgeYears: 21 });
    assert.equal(canAccessAdminCategory(adultLife, makeStage('universite'), false), false);
    assert.equal(canAccessAdminCategory(adultLife, makeStage('universite'), true), true);
  });

  it('classe correctement les cycles académiques et valide les paramètres URL', () => {
    const prepaStage = { ...makeStage('secondaire'), id: 'stage_prepa', title: 'Année Préparatoire Universitaire' };
    const l1Stage = { ...makeStage('universite'), id: 'stage_u1', title: 'Licence 1 Sciences Éco' };
    assert.equal(getStageCycleLabel(makeStage('maternelle')), 'Maternelle');
    assert.equal(getStageCycleLabel(makeStage('primaire')), 'Primaire');
    assert.equal(getStageCycleLabel(prepaStage), 'Année Préparatoire');
    assert.equal(getStageCycleLabel(l1Stage), 'Licence 1');
    assert.equal(sanitizeTabFromUrl('?tab=etudier'), 'etudier');
    assert.equal(sanitizeTabFromUrl('?tab=invalide'), null);
  });
});

describe('Plan Comptable SYSCOHADA Révisé Complet (Classes 1 à 9)', () => {
  it('contient toutes les 9 classes (1 à 9), au moins 1330 comptes et aucun doublon', () => {
    const classesPresent = new Set(SYSCOHADA_REVISED_ACCOUNTS.map((acc) => acc.classNumber));
    const expectedClasses: SyscohadaClassNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (const cls of expectedClasses) {
      assert.ok(classesPresent.has(cls), `Classe ${cls} manquante dans SYSCOHADA_REVISED_ACCOUNTS`);
      assert.ok(SYSCOHADA_CLASS_LABELS[cls].length > 0);
    }

    assert.ok(
      SYSCOHADA_REVISED_ACCOUNTS.length >= 1330,
      `Nombre de comptes insuffisant : ${SYSCOHADA_REVISED_ACCOUNTS.length}`
    );

    const uniqueCodes = new Set(SYSCOHADA_REVISED_ACCOUNTS.map((acc) => acc.code));
    assert.equal(uniqueCodes.size, SYSCOHADA_REVISED_ACCOUNTS.length);
  });

  it('inclut les comptes clés issus de la révision AUDCIF 2018', () => {
    const byCode = new Map(SYSCOHADA_REVISED_ACCOUNTS.map((acc) => [acc.code, acc]));
    for (const code of ['172', '246', '388', '404', '475', '55', '6314', '7015', '839', '9011', '92']) {
      assert.ok(byCode.has(code), `Compte SYSCOHADA révisé manquant : ${code}`);
    }
    assert.equal(byCode.get('475')?.isReform2018, true);
    assert.equal(byCode.get('55')?.isReform2018, true);
  });
});

describe('Changement de Jour Automatique en Temps Réel selon Fuseau Horaire', () => {
  it('ancre la date du jour sans saut artificiel au premier lancement puis reste idempotent le même jour', () => {
    const baseLife = makeDummyLife({
      virtualDay: 5,
      dailyEnergy: 60,
      timeZone: undefined,
      lastRealDateKey: undefined,
    });
    const t0 = new Date('2026-05-10T14:30:00Z');
    const firstRun = applyAutomaticDayRollover(baseLife, 'Licence 1', t0, 'Africa/Kinshasa');
    assert.equal(firstRun.hasChanges, true);
    assert.equal(firstRun.advancedDays, 0);
    assert.equal(firstRun.updatedLife.virtualDay, 5);
    assert.equal(firstRun.updatedLife.dailyEnergy, 60);
    assert.equal(firstRun.updatedLife.timeZone, 'Africa/Kinshasa');
    assert.equal(firstRun.updatedLife.lastRealDateKey, '2026-05-10');

    const sameDayRun = applyAutomaticDayRollover(
      firstRun.updatedLife,
      'Licence 1',
      new Date('2026-05-10T22:55:00Z'),
      'Africa/Kinshasa'
    );
    assert.equal(sameDayRun.hasChanges, false);
    assert.equal(sameDayRun.advancedDays, 0);
    assert.equal(sameDayRun.updatedLife.virtualDay, 5);
  });

  it('incrémente virtualDay et recharge dailyEnergy à 100% au passage réel à minuit et sur plusieurs jours', () => {
    assert.equal(getDateKeyInTimeZone(new Date('2026-05-10T23:30:00Z'), 'Africa/Kinshasa'), '2026-05-11');
    assert.equal(getDayDeltaBetweenKeys('2026-05-10', '2026-05-13'), 3);

    const day5Life = makeDummyLife({
      virtualDay: 5,
      dailyEnergy: 35,
      timeZone: 'Africa/Kinshasa',
      lastRealDateKey: '2026-05-10',
    });

    const nextDay = applyAutomaticDayRollover(
      day5Life,
      'Licence 1',
      new Date('2026-05-10T23:05:00Z'), // 00:05 à Kinshasa (UTC+1) -> 2026-05-11
      'Africa/Kinshasa'
    );
    assert.equal(nextDay.hasChanges, true);
    assert.equal(nextDay.advancedDays, 1);
    assert.equal(nextDay.updatedLife.virtualDay, 6);
    assert.equal(nextDay.updatedLife.dailyEnergy, 100);
    assert.equal(nextDay.updatedLife.lastRealDateKey, '2026-05-11');
    assert.ok(nextDay.journalEntry);

    const threeDaysLater = applyAutomaticDayRollover(
      nextDay.updatedLife,
      'Licence 1',
      new Date('2026-05-14T08:00:00Z'),
      'Africa/Kinshasa'
    );
    assert.equal(threeDaysLater.advancedDays, 3);
    assert.equal(threeDaysLater.updatedLife.virtualDay, 9);
    assert.equal(threeDaysLater.updatedLife.dailyEnergy, 100);
  });
});

describe('Déblocage Progressif des Fonctionnalités par Palier / Classe', () => {
  it('verrouille les outils avancés en Maternelle (Palier 1) tout en gardant classe, caméra, diagnostic et coach IA ouverts', () => {
    const m1Stage = { ...makeStage('maternelle'), id: 'stage_m1', order: 1 };
    const m1Life = makeDummyLife({
      currentStageId: 'stage_m1',
      unlockedStageIds: ['stage_m1'],
      age: 3,
      realAgeYears: 3,
      isMinorProtected: true,
    });

    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'diagnostic' }, m1Life, m1Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'aicoach' }, m1Life, m1Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'workshops' }, m1Life, m1Stage).allowed, true);

    const lockedMemory = checkServiceAccess({ kind: 'modal', modal: 'memory' }, m1Life, m1Stage);
    assert.equal(lockedMemory.allowed, false);
    assert.equal(lockedMemory.requiredStageOrder, 4);

    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'weekly_quiz' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'eloquence' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'tools_syscohada' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'enterprise' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'career_search' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'republic' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkBeyondMissionsAccess(m1Life, m1Stage).allowed, false);
    assert.equal(checkResourceSubTabAccess('notebook', m1Life, m1Stage).allowed, false);
    assert.equal(checkResourceSubTabAccess('documents', m1Life, m1Stage).allowed, false);
    assert.equal(checkResourceSubTabAccess('library', m1Life, m1Stage).allowed, false);
  });

  it('débloque progressivement chaque catégorie aux paliers 4, 5, 6, 8, 9, 12 et 13', () => {
    const p1Stage = { ...makeStage('primaire'), id: 'stage_p1', order: 4 };
    const p1Life = makeDummyLife({
      currentStageId: 'stage_p1',
      unlockedStageIds: ['stage_p1'],
      age: 7,
      realAgeYears: 7,
      isMinorProtected: true,
    });
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'memory' }, p1Life, p1Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'weekly_quiz' }, p1Life, p1Stage).allowed, true);
    assert.equal(checkResourceSubTabAccess('notebook', p1Life, p1Stage).allowed, true);
    assert.equal(checkResourceSubTabAccess('documents', p1Life, p1Stage).allowed, false);

    const p2Stage = { ...makeStage('primaire'), id: 'stage_p2', order: 5 };
    const p2Life = makeDummyLife({ currentStageId: 'stage_p2', unlockedStageIds: ['stage_p2'], age: 9, realAgeYears: 9, isMinorProtected: true });
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'eloquence' }, p2Life, p2Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'verify_cert' }, p2Life, p2Stage).allowed, true);

    const p3Stage = { ...makeStage('primaire'), id: 'stage_p3', order: 6 };
    const p3Life = makeDummyLife({ currentStageId: 'stage_p3', unlockedStageIds: ['stage_p3'], age: 11, realAgeYears: 11, isMinorProtected: true });
    assert.equal(checkResourceSubTabAccess('documents', p3Life, p3Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'labs_langues' }, p3Life, p3Stage).allowed, true);

    const s2Stage = { ...makeStage('secondaire'), id: 'stage_s2', order: 8 };
    const s2Life = makeDummyLife({ currentStageId: 'stage_s2', unlockedStageIds: ['stage_s2'], age: 16, realAgeYears: 16, isMinorProtected: false });
    assert.equal(checkServiceAccess({ kind: 'route', service: 'tools_syscohada' }, s2Life, s2Stage).allowed, true);
    assert.equal(checkResourceSubTabAccess('library', s2Life, s2Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'enterprise' }, s2Life, s2Stage).allowed, false);

    const s3Stage = { ...makeStage('secondaire'), id: 'stage_s3', order: 9 };
    const s3Life = makeDummyLife({ currentStageId: 'stage_s3', unlockedStageIds: ['stage_s3'], age: 17, realAgeYears: 17, isMinorProtected: false });
    assert.equal(checkServiceAccess({ kind: 'route', service: 'enterprise' }, s3Life, s3Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'live_jury' }, s3Life, s3Stage).allowed, true);
    assert.equal(checkBeyondMissionsAccess(s3Life, s3Stage).allowed, true);

    const l2Stage = { ...makeStage('universite'), id: 'stage_u2', order: 12 };
    const l2Life = makeDummyLife({ currentStageId: 'stage_u2', unlockedStageIds: ['stage_u2'], age: 20, realAgeYears: 20, isMinorProtected: false });
    assert.equal(checkServiceAccess({ kind: 'route', service: 'career_search' }, l2Life, l2Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'career_analyzer' }, l2Life, l2Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'republic' }, l2Life, l2Stage).allowed, false);

    const l3Stage = { ...makeStage('universite'), id: 'stage_u3', order: 13 };
    const l3Life = makeDummyLife({ currentStageId: 'stage_u3', unlockedStageIds: ['stage_u3'], age: 21, realAgeYears: 21, isMinorProtected: false });
    assert.equal(checkServiceAccess({ kind: 'route', service: 'republic' }, l3Life, l3Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'portfolio' }, l3Life, l3Stage).allowed, true);
  });

  it('différencie strictement les verrouillages entre 1re Maternelle (Palier 1), 2e Maternelle (Palier 2), 3e Maternelle (Palier 3) et Primaire (Palier 4+)', () => {
    const m1Stage = { ...makeStage('maternelle'), id: 'stage_m1', order: 1 };
    const m1Life = makeDummyLife({ currentStageId: 'stage_m1', unlockedStageIds: ['stage_m1'], age: 3, realAgeYears: 3, isMinorProtected: true });

    const m2Stage = { ...makeStage('maternelle'), id: 'stage_m2', order: 2 };
    const m2Life = makeDummyLife({ currentStageId: 'stage_m2', unlockedStageIds: ['stage_m1', 'stage_m2'], age: 4, realAgeYears: 4, isMinorProtected: true });

    const m3Stage = { ...makeStage('maternelle'), id: 'stage_m3', order: 3 };
    const m3Life = makeDummyLife({ currentStageId: 'stage_m3', unlockedStageIds: ['stage_m1', 'stage_m2', 'stage_m3'], age: 5, realAgeYears: 5, isMinorProtected: true });

    // Palier 1 : Scanner Visuel IA, Journal, Parcours/Paliers, Tutoriel, Archives, Membres et Coworking sont verrouillés
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'vision_ia' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'journal' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'paliers' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkServiceAccess({ kind: 'primary', tab: 'etudier', studyView: 'tutoriel' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkServiceAccess({ kind: 'primary', tab: 'etudier', studyView: 'archives' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'members' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'coworking_study' }, m1Life, m1Stage).allowed, false);
    assert.equal(checkExtendedResourceTabAccess('knowledge_center', m1Life, m1Stage).allowed, false);

    // Palier 2 (2e Maternelle) : débloque Scanner Visuel, Journal, Paliers, Tutoriel, Archives — mais Membres, Coworking et Centre de Savoir restent verrouillés
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'vision_ia' }, m2Life, m2Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'journal' }, m2Life, m2Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'route', service: 'paliers' }, m2Life, m2Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'primary', tab: 'etudier', studyView: 'tutoriel' }, m2Life, m2Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'primary', tab: 'etudier', studyView: 'archives' }, m2Life, m2Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'members' }, m2Life, m2Stage).allowed, false);
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'coworking_study' }, m2Life, m2Stage).allowed, false);
    assert.equal(checkExtendedResourceTabAccess('knowledge_center', m2Life, m2Stage).allowed, false);

    // Palier 3 (3e Maternelle) : débloque Membres, Coworking, Centre de Savoir et Blitz — mais Notebook/QPUC/Research/Université Permanente restent verrouillés
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'members' }, m3Life, m3Stage).allowed, true);
    assert.equal(checkServiceAccess({ kind: 'modal', modal: 'coworking_study' }, m3Life, m3Stage).allowed, true);
    assert.equal(checkExtendedResourceTabAccess('knowledge_center', m3Life, m3Stage).allowed, true);
    assert.equal(checkStageThresholdAccess(3, 'Blitz AEHS', m3Life, m3Stage).allowed, true);
    assert.equal(checkExtendedResourceTabAccess('notebook', m3Life, m3Stage).allowed, false);
    assert.equal(checkExtendedResourceTabAccess('research', m3Life, m3Stage).allowed, false);
    assert.equal(checkStageThresholdAccess(4, 'QPUC Entraînement', m3Life, m3Stage).allowed, false);
    assert.equal(checkStageThresholdAccess(11, 'Université Permanente', m3Life, m3Stage).allowed, false);

    // Examens blancs RDC & Recherche scientifique : seuils progressifs
    assert.equal(RDC_MOCK_EXAMS.find((e) => e.code === 'ENAFEP')?.minStageOrder, 5);
    assert.equal(RDC_MOCK_EXAMS.find((e) => e.code === 'TENAFEP')?.minStageOrder, 6);
    assert.equal(RDC_MOCK_EXAMS.find((e) => e.code === 'EXETAT')?.minStageOrder, 8);
    assert.equal(checkExtendedResourceTabAccess('research', m3Life, m3Stage).requiredStageOrder, 7);
  });
});

describe('Génération de Noms d’Utilisateur en Temps Réel (@unique)', () => {
  it('génère des suggestions assainies et uniques basées sur le nom complet et préfixe', () => {
    const suggestions = generateUsernameSuggestions('Kasongo Mukendi', 'kasongo');
    assert.ok(Array.isArray(suggestions));
    assert.ok(suggestions.length >= 3);

    for (const sug of suggestions) {
      assert.ok(
        /^[a-z0-9_]{3,24}$/.test(sug),
        `La suggestion "${sug}" doit respecter le format valide ^[a-z0-9_]{3,24}$`
      );
      assert.ok(!sug.includes(' '), 'Ne doit pas contenir d’espace');
      assert.ok(!sug.includes('@'), 'Le préfixe @ doit être omis du champ brut');
    }

    assert.ok(
      suggestions.includes('kasongo') || suggestions.some((s) => s.startsWith('kasongo')),
      'Doit inclure le préfixe ou des variantes dérivées'
    );
  });

  it('nettoie les caractères spéciaux, accents et espaces pour produire des suggestions valides', () => {
    const suggestions = generateUsernameSuggestions('Élève Ingénieur & AEHS!!', 'élève ingé');
    assert.ok(suggestions.length >= 3);
    for (const sug of suggestions) {
      assert.ok(/^[a-z0-9_]{3,24}$/.test(sug));
      assert.ok(!/[éèêëàâôûîïç]/.test(sug), 'Les accents doivent être translittérés');
    }
    assert.equal(suggestions.some((s) => s.includes('hec')), false);
  });
});

describe('Déblocage Prudent des Stages, Pratiques, Projets & Simulateurs par Compétences', () => {
  it('distingue strictement stage observation, pratique pro et stage professionnel', () => {
    assert.equal(STAGE_WORKSHOP_REQUIREMENTS['stage_m1'].category, 'stage_observation');
    assert.equal(STAGE_WORKSHOP_REQUIREMENTS['stage_m2'].category, 'stage_observation');
    assert.equal(STAGE_WORKSHOP_REQUIREMENTS['stage_p1'].category, 'stage_observation');

    assert.equal(STAGE_WORKSHOP_REQUIREMENTS['stage_p2'].category, 'pratique_pro');
    assert.equal(STAGE_WORKSHOP_REQUIREMENTS['stage_s1'].category, 'pratique_pro');
    assert.equal(STAGE_WORKSHOP_REQUIREMENTS['stage_u0'].category, 'pratique_pro');

    assert.equal(STAGE_WORKSHOP_REQUIREMENTS['stage_u1'].category, 'stage_pro');
    assert.equal(STAGE_WORKSHOP_REQUIREMENTS['stage_m_prof'].category, 'stage_pro');
    assert.equal(STAGE_WORKSHOP_REQUIREMENTS['stage_doc'].category, 'stage_pro');
  });

  it('bloque les stages avancés tant que les compétences et le palier ne sont pas acquis', () => {
    const noviceLife = makeDummyLife({
      currentStageId: 'stage_m1',
      unlockedStageIds: ['stage_m1'],
      skills: { langage: 10, logique: 10, economie: 5, social: 10 },
      completedPracticeIds: [],
    });

    const checkPro = checkCompetencyCompatibility(STAGE_WORKSHOP_REQUIREMENTS['stage_u1'], noviceLife);
    assert.equal(checkPro.compatible, false);
    assert.ok(checkPro.pct < 100);
    assert.ok(checkPro.missingSkills.length > 0);
    assert.ok(checkPro.missingRequirements.length > 0);
  });

  it('débloque les stages avec une proposition humble dès que les compétences sont acquises', () => {
    const readyLife = makeDummyLife({
      currentStageId: 'stage_u1',
      unlockedStageIds: ['stage_u1'],
      skills: { langage: 60, logique: 65, economie: 70, social: 55 },
      completedPracticeIds: ['p1', 'p2', 'p3'],
    });

    const check = checkCompetencyCompatibility(STAGE_WORKSHOP_REQUIREMENTS['stage_u1'], readyLife);
    assert.equal(check.compatible, true);
    assert.equal(check.pct, 100);
    assert.equal(check.missingSkills.length, 0);
    assert.ok(check.humbleProposal.length > 20);
    assert.ok(
      check.humbleProposal.toLowerCase().includes('progression') ||
      check.humbleProposal.toLowerCase().includes('humilité') ||
      check.humbleProposal.toLowerCase().includes('progrès') ||
      check.humbleProposal.toLowerCase().includes('ouvrent')
    );
  });

  it('conditionne la création d’entreprise libre à un socle minimal de compétences économiques et de gestion', () => {
    const beginner = makeDummyLife({
      currentStageId: 'stage_m2',
      skills: { langage: 20, logique: 20, economie: 10, social: 20 },
      completedPracticeIds: [],
    });

    const checkBlocked = checkCompetencyCompatibility(CUSTOM_ENTERPRISE_CREATION_REQUIREMENT, beginner);
    assert.equal(checkBlocked.compatible, false);
    assert.ok(checkBlocked.missingRequirements.some((r) => r.includes('Économie') || r.includes('Palier')));

    const seasoned = makeDummyLife({
      currentStageId: 'stage_s3',
      unlockedStageIds: ['stage_s3'],
      skills: { langage: 55, logique: 55, economie: 50, social: 45 },
      completedPracticeIds: ['prat_1', 'prat_2', 'prat_3'],
    });

    const checkAllowed = checkCompetencyCompatibility(CUSTOM_ENTERPRISE_CREATION_REQUIREMENT, seasoned);
    assert.equal(checkAllowed.compatible, true);
    assert.equal(checkAllowed.pct, 100);
    assert.ok(checkAllowed.humbleProposal.includes('humilité'));
  });

  it('vérifie le déblocage des paliers de projets tutoriels', () => {
    const tut1 = getTutorialProjectRequirement(1);
    assert.equal(tut1.minStageOrder, 1);

    const tut9 = getTutorialProjectRequirement(9);
    assert.equal(tut9.minStageOrder, 9);
    assert.equal(tut9.skills.economie, 39);

    const lifeEarly = makeDummyLife({
      currentStageId: 'stage_p1',
      unlockedStageIds: ['stage_p1'],
      skills: { langage: 25, logique: 25, economie: 20, social: 25 },
    });
    assert.equal(checkCompetencyCompatibility(tut9, lifeEarly).compatible, false);
  });

  it('détecte automatiquement les opportunités nouvellement compatibles lors d’un bond de compétences', () => {
    const lifeBefore = makeDummyLife({
      currentStageId: 'stage_s2',
      unlockedStageIds: ['stage_s2'],
      skills: { langage: 40, logique: 40, economie: 25, social: 30 },
      completedPracticeIds: ['p1'],
    });

    const lifeAfter = makeDummyLife({
      currentStageId: 'stage_s3',
      unlockedStageIds: ['stage_s3'],
      skills: { langage: 55, logique: 55, economie: 50, social: 45 },
      completedPracticeIds: ['p1', 'p2', 'p3'],
    });

    const newlyUnlocked = detectNewlyCompatibleOpportunities(lifeBefore, lifeAfter);
    assert.ok(Array.isArray(newlyUnlocked));
    assert.ok(newlyUnlocked.length > 0);
    assert.ok(newlyUnlocked.some((u) => u.id.includes('custom_enterprise_creation') || u.id.includes('workshop_') || u.id.includes('template_')));
    for (const item of newlyUnlocked) {
      assert.ok(item.humbleMessage.length > 10);
      assert.ok(item.title.length > 0);
      assert.ok(item.domain.length > 0);
    }
  });
});

describe('Orthographe Française, Accords Singulier/Pluriel & Chronomètre Mode Focus', () => {
  it('distingue heures, jours, minutes et secondes avec zéro initial en Mode Focus', () => {
    assert.equal(formatFocusDuration(0), '0min 00s');
    assert.equal(formatFocusDuration(5), '0min 05s');
    assert.equal(formatFocusDuration(305), '5min 05s');
    assert.equal(formatFocusDuration(4985), '1h 23min 05s');
    assert.equal(formatFocusDuration(7459), '2h 04min 19s');
    assert.equal(formatFocusDuration(90061), '1j 01h 01min 01s');
  });

  it('accorde strictement le singulier (0 et 1) et le pluriel (>= 2) en français', () => {
    assert.equal(pluralizeFrench(0, 'mangue'), 'mangue');
    assert.equal(pluralizeFrench(1, 'mangue'), 'mangue');
    assert.equal(pluralizeFrench(2, 'mangue'), 'mangues');
    assert.equal(formatFrenchCount(0, 'mangue'), '0 mangue');
    assert.equal(formatFrenchCount(1, 'mangue'), '1 mangue');
    assert.equal(formatFrenchCount(4, 'mangue'), '4 mangues');
    assert.equal(formatFrenchCount(1, 'mot-clé', 'mots-clés'), '1 mot-clé');
    assert.equal(formatFrenchCount(3, 'mot-clé', 'mots-clés'), '3 mots-clés');
  });

  it('ne génère jamais "1 mangues", "0 mangues" ou "1 cubes" dans les exercices variables de maternelle', () => {
    const stageMat = makeStage('maternelle');
    const courseLog = makeCourse('logique');
    for (let seed = 0; seed <= 30; seed++) {
      const exs = generateVariableExercises({
        course: courseLog,
        session: dummySession,
        stage: stageMat,
        seed,
        count: 3,
      });
      for (const ex of exs) {
        const joined = `${ex.question} ${ex.options.join(' ')} ${ex.explanation}`;
        assert.equal(/\b[01]\s+(mangues|cubes|billes|crayons|doigts)\b/i.test(joined), false, `Accord erroné détecté (seed=${seed}): ${joined}`);
      }
    }
  });
});

describe('Déduplication Stricte & Anti-Répétition des Exercices', () => {
  it('supprime les questions dupliquées par (question + format) tout en préservant les questions distinctes à choix communs', () => {
    const sample = [
      {
        id: 'a',
        type: 'concept' as const,
        typeLabel: 'Ex 1',
        difficulty: 'Fondamental' as const,
        question: 'Quelle est la règle de la TVA ?',
        contextPrompt: '',
        options: ['A', 'B', 'C', 'D'],
        correctIndex: 0,
        explanation: 'Exp',
      },
      {
        id: 'b',
        type: 'concept' as const,
        typeLabel: 'Ex 2',
        difficulty: 'Fondamental' as const,
        question: '  Quelle est la règle de la TVA ?  ',
        contextPrompt: '',
        options: ['1', '2', '3', '4'],
        correctIndex: 0,
        explanation: 'Exp',
      },
      {
        id: 'c',
        type: 'concept' as const,
        typeLabel: 'Ex 3',
        difficulty: 'Fondamental' as const,
        question: 'Autre question totalement distincte ?',
        contextPrompt: '',
        options: ['D', 'C', 'B', 'A'],
        correctIndex: 0,
        explanation: 'Exp',
      },
    ];
    const deduped = deduplicateExercises(sample);
    assert.equal(deduped.length, 2);
    assert.equal(deduped[0].id, 'a');
    assert.equal(deduped[1].id, 'c');
  });

  it('garantit zéro question dupliquée et zéro option dupliquée dans chaque exercice généré sur tout le programme', () => {
    for (const stage of ACADEMIC_STAGES) {
      for (const course of stage.courses) {
        for (const session of course.sessions) {
          for (const batchSeed of [0, 1]) {
            const suite = generateDetailedExerciseSuite(course, session, stage, batchSeed);
            assert.equal(suite.length, 6, `Suite != 6 pour ${course.id}/${session.id}`);
            const qKeys = suite.map(
              (ex) => `${ex.itemFormat || 'single'}::${normalizeExerciseQuestionKey(ex.question)}`
            );
            assert.equal(
              new Set(qKeys).size,
              suite.length,
              `Question dupliquée détectée dans ${stage.id}/${course.id}/${session.id} (batch ${batchSeed})`
            );
            for (const ex of suite) {
              const singleOptKeys = ex.options.map((o) => normalizeExerciseOptionsKey([o]));
              assert.equal(
                new Set(singleOptKeys).size,
                ex.options.length,
                `Options dupliquées dans ${stage.id}/${course.id}/${session.id}/${ex.id}`
              );
              const allText = `${ex.question} ${ex.options.join(' ')}`;
              assert.equal(
                /\b[01]\s+(mangues|cubes|pommes|billes|crayons|cahiers|objets|doigts)\b/i.test(allText),
                false,
                `Accord pluriel erroné dans ${course.id}/${session.id}: ${allText}`
              );
            }
          }
        }
      }
    }
  });
});

describe('Progression Séquentielle Obligatoire entre Cours d’une Classe', () => {
  it('autorise le premier cours et bloque le cours suivant tant que le précédent n’est pas validé', () => {
    const c1: Course = {
      ...makeCourse('logique'),
      id: 'c_seq_1',
      name: 'Cours 1 : Fondamentaux',
      sessions: [
        { ...dummySession, id: 'c_seq_1_s1' },
        { ...dummySession, id: 'c_seq_1_s2' },
      ],
    };
    const c2: Course = {
      ...makeCourse('economie'),
      id: 'c_seq_2',
      name: 'Cours 2 : Approfondissement',
      sessions: [{ ...dummySession, id: 'c_seq_2_s1' }],
    };
    const c3: Course = {
      ...makeCourse('social'),
      id: 'c_seq_3',
      name: 'Cours 3 : Synthèse',
      sessions: [{ ...dummySession, id: 'c_seq_3_s1' }],
    };
    const stage: AcademicStage = {
      ...makeStage('secondaire'),
      courses: [c1, c2, c3],
    };

    assert.equal(isCourseValidated(c1, [], []), false);
    assert.equal(isCourseValidated(c1, ['c_seq_1_s1'], []), false);
    assert.equal(isCourseValidated(c1, ['c_seq_1_s1', 'c_seq_1_s2'], []), true);
    assert.equal(isCourseValidated(c1, [], ['c_seq_1']), true);

    assert.equal(checkCourseSequentialAccess(stage, 'c_seq_1', [], []).allowed, true);

    const blocked2 = checkCourseSequentialAccess(stage, 'c_seq_2', ['c_seq_1_s1'], []);
    assert.equal(blocked2.allowed, false);
    assert.equal(blocked2.blockingCourse?.id, 'c_seq_1');
    assert.ok(blocked2.reason?.includes('Cours 1 : Fondamentaux'));

    const unlocked2 = checkCourseSequentialAccess(stage, 'c_seq_2', ['c_seq_1_s1', 'c_seq_1_s2'], []);
    assert.equal(unlocked2.allowed, true);

    const blocked3 = checkCourseSequentialAccess(stage, 'c_seq_3', ['c_seq_1_s1', 'c_seq_1_s2'], []);
    assert.equal(blocked3.allowed, false);
    assert.equal(blocked3.blockingCourse?.id, 'c_seq_2');

    const unlocked3ViaCourseIds = checkCourseSequentialAccess(
      stage,
      'c_seq_3',
      [],
      ['c_seq_1', 'c_seq_2']
    );
    assert.equal(unlocked3ViaCourseIds.allowed, true);
  });
});

describe('Indépendance Totale de l’Académie AEHS (Zéro Mention HEC) & Âge de Début 2 Ans', () => {
  it('ne contient aucune mention résiduelle à Prépa HEC ou HEC Kinshasa dans le programme, les ateliers et les cours', () => {
    const hecPattern = /\b(prépa\s+hec|hec\s+kinshasa|label\s+hec)\b/i;
    for (const stage of ACADEMIC_STAGES) {
      assert.equal(hecPattern.test(`${stage.title} ${stage.subtitle} ${stage.description} ${stage.milestoneTitle}`), false, `Mention HEC dans stage ${stage.id}`);
      assert.equal(hecPattern.test(`${stage.workshop.title} ${stage.workshop.description}`), false, `Mention HEC dans atelier ${stage.id}`);
      for (const course of stage.courses) {
        assert.equal(hecPattern.test(`${course.name} ${course.description}`), false, `Mention HEC dans cours ${course.id}`);
        for (const sess of course.sessions) {
          const { notes } = getDetailedLectureNotes(course, sess, stage);
          const blob = `${notes.introduction} ${notes.sections.map((s) => `${s.title} ${s.content}`).join(' ')}`;
          assert.equal(hecPattern.test(blob), false, `Mention HEC dans notes ${course.id}/${sess.id}`);
        }
      }
    }
    for (const req of Object.values(STAGE_WORKSHOP_REQUIREMENTS)) {
      assert.equal(hecPattern.test(`${req.title} ${req.humbleUnlockProposal}`), false, `Mention HEC dans STAGE_WORKSHOP_REQUIREMENTS ${req.id}`);
    }
  });

  it('impose le niveau virtuel de départ à 2 ans (jamais 3 ans) et unifie la protection des mineurs de 2 à 12 ans sans suivi parental', () => {
    const onboardingSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/OnboardingScreen.tsx'), 'utf8');
    assert.equal(onboardingSrc.includes('const startingAge = 2'), true);
    assert.equal(onboardingSrc.includes('Âge de démarrage virtuel en 1re Année Maternelle : 2 ans'), true);
    assert.equal(onboardingSrc.includes('Valider mon inscription unique (Départ 2 ans)'), true);
    assert.equal(onboardingSrc.includes('setStartingAge(3)'), false);
    assert.equal(/tableau\s+de\s+bord\s+parent|contrôle\s+parental/i.test(onboardingSrc), false);

    assert.equal(isMinorAge(2, false), true);
    assert.equal(isMinorAge(3, false), true);
    assert.equal(isMinorAge(12, false), true);
    assert.equal(isMinorAge(13, false), false);
  });
});

describe('Mode Hors-Ligne Complet, Téléchargement Groupé & Résolution de Conflits', () => {
  it('construit un paquet hors-ligne complet (cours, séances, exercices détaillés et examen de passage)', () => {
    const stageMat = ACADEMIC_STAGES[0];
    const bundle = buildStageOfflineBundle(stageMat);
    assert.equal(bundle.stageId, stageMat.id);
    assert.equal(bundle.courses.length, stageMat.courses.length);
    assert.ok(bundle.bundleBytes > 1000);
    assert.ok(bundle.courses[0].sessions[0].cachedExercises.length >= 4);
    assert.equal(bundle.workshopSummary.id, stageMat.workshop.id);
  });

  it('fusionne la progression par union monotone et résout les conflits de notes par horodatage', () => {
    const localLife = makeDummyLife({
      virtualDay: 8,
      unlockedStageIds: ['stage_m1', 'stage_m2'],
      completedSessionIds: ['s1', 's2'],
      completedCourseIds: ['c1'],
      skills: { langage: 65, logique: 40, economie: 55, social: 45 },
      masteryByCourse: { c1: 'maitrise' },
      notebookNotes: [
        { id: 'n1', courseId: 'c1', title: 'TVA Locale', content: 'Version locale plus récente', tags: ['fiscalite'], updatedAtMs: 2000 },
        { id: 'n2', courseId: 'c1', title: 'Note Ancienne', content: 'Ancien brouillon local', tags: [], updatedAtMs: 500 },
      ],
    });
    const remoteLife = makeDummyLife({
      virtualDay: 6,
      unlockedStageIds: ['stage_m1'],
      completedSessionIds: ['s1', 's3'],
      completedCourseIds: ['c2'],
      skills: { langage: 50, logique: 72, economie: 40, social: 55 },
      masteryByCourse: { c1: 'en_cours', c2: 'comprehension' },
      notebookNotes: [
        { id: 'n1', courseId: 'c1', title: 'TVA Locale', content: 'Ancienne version cloud', tags: ['fiscalite'], updatedAtMs: 1000 },
        { id: 'n2', courseId: 'c1', title: 'Note Ancienne', content: 'Version cloud plus récente', tags: [], updatedAtMs: 1800 },
      ],
    });
    const queue: OfflineSyncMutation[] = [
      { id: 'm1', type: 'complete_session', sessionId: 's4', updatedAtMs: 2500 },
      { id: 'm2', type: 'complete_practice', practiceId: 'p_offline', updatedAtMs: 2600 },
    ];

    const res = resolveOfflineSyncConflicts(localLife, remoteLife, queue);
    assert.deepEqual(new Set(res.mergedLife.completedSessionIds), new Set(['s1', 's2', 's3', 's4']));
    assert.deepEqual(new Set(res.mergedLife.completedCourseIds), new Set(['c1', 'c2']));
    assert.ok(res.mergedLife.completedPracticeIds.includes('p_offline'));
    assert.equal(res.mergedLife.virtualDay, 8);
    assert.equal(res.mergedLife.skills.langage, 65);
    assert.equal(res.mergedLife.skills.logique, 72);
    assert.equal(res.mergedLife.masteryByCourse?.c1, 'maitrise');
    assert.equal(res.mergedLife.masteryByCourse?.c2, 'comprehension');

    const n1 = res.mergedLife.notebookNotes?.find((n) => n.id === 'n1');
    const n2 = res.mergedLife.notebookNotes?.find((n) => n.id === 'n2');
    assert.equal(n1?.content, 'Version locale plus récente');
    assert.equal(n2?.content, 'Version cloud plus récente');
    assert.ok(res.conflicts.some((c) => c.resolution === 'local_kept'));
    assert.ok(res.conflicts.some((c) => c.resolution === 'remote_kept'));
  });
});

describe('Veille Réglementaire RDC/OHADA & Contrôle Anti-Hallucination (RAG)', () => {
  it('couvre DGI, DGRAD, CNSS, ONEM, BCC et les Actes uniformes OHADA avec dates d’effet et statuts', () => {
    const emitters = new Set(OFFICIAL_RDC_OHADA_REGISTRY.map((s) => s.emitter));
    for (const required of ['OHADA', 'DGI', 'DGRAD', 'CNSS', 'ONEM', 'BCC'] as const) {
      assert.ok(emitters.has(required), `Émetteur manquant : ${required}`);
    }
    for (const src of OFFICIAL_RDC_OHADA_REGISTRY) {
      assert.ok(src.effectiveDate.length >= 10);
      assert.ok(src.lastVerifiedDate.length >= 10);
      assert.ok(src.officialUrl.startsWith('https://'));
    }
  });

  it('vérifie les textes valides, signale les textes abrogés et rejette toute source inventée', () => {
    const tvaCheck = verifyRegulatoryCitation('Ordonnance-loi n°10/001');
    assert.equal(tvaCheck.verified, true);
    assert.equal(tvaCheck.isAbrogated, false);
    assert.equal(tvaCheck.source?.emitter, 'DGI');

    const icaCheck = verifyRegulatoryCitation('Ordonnance-loi n°69-058');
    assert.equal(icaCheck.verified, true);
    assert.equal(icaCheck.isAbrogated, true);
    assert.equal(icaCheck.supersededBySource?.id, 'rdc_dgi_tva_2010');

    const fakeCheck = verifyRegulatoryCitation('Décret imaginaire XYZ-9999');
    assert.equal(fakeCheck.verified, false);
    assert.equal(fakeCheck.source, undefined);
  });

  it('audite programmatiquement les taux fiscaux et sociaux RDC (TVA 16%, IBP 30%, CNSS 18%, ONEM 0.2%)', () => {
    const ok = auditFiscalRatesAgainstRegistry({
      tvaRatePct: 16,
      ibpRatePct: 30,
      cnssTotalPct: 18,
      onemEmployerPct: 0.2,
    });
    assert.equal(ok.valid, true);
    assert.equal(ok.issues.length, 0);

    const bad = auditFiscalRatesAgainstRegistry({
      tvaRatePct: 20,
      ibpRatePct: 35,
      cnssTotalPct: 13,
      onemEmployerPct: 1,
    });
    assert.equal(bad.valid, false);
    assert.equal(bad.issues.length, 4);
  });
});

describe('Reprise courte, semaines actives et consentement transparent', () => {
  it('compte uniquement les jours actifs de la semaine ISO courante', () => {
    const dates = [
      '2026-12-21',
      '2026-12-23',
      '2026-12-25',
      '2026-12-27',
      '2027-01-01',
    ];

    assert.equal(countActiveDaysInIsoWeek(dates, '2026-12-25'), 4);
  });

  it('affiche une petite victoire de 7 minutes et un bandeau sans opt-in implicite', () => {
    const dashboard = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/HomeDashboard.tsx'),
      'utf8'
    );
    const banner = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/PrivacyConsentBanner.tsx'),
      'utf8'
    );

    assert.equal(dashboard.includes('Ma prochaine petite victoire'), true);
    assert.equal(dashboard.includes('7 min · rappel + défi + bilan'), true);
    assert.equal(dashboard.includes('/7 jours actifs cette semaine'), true);
    assert.equal(banner.includes('Refuser les facultatifs'), true);
    assert.equal(banner.includes('save(false, false)'), true);
  });

  it('limite le feedback aux utilisateurs ayant accepté les mesures d’apprentissage', () => {
    const feedback = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/LearningFeedbackPrompt.tsx'),
      'utf8'
    );

    assert.equal(feedback.includes('readPrivacyConsent'), true);
    assert.equal(feedback.includes('consent?.analytics'), true);
    assert.equal(feedback.includes('Cette petite victoire vous a-t-elle aidé ?'), true);
  });
});

describe('Accessibilité WCAG 2.2 AA, Mobile/Faible Débit & Sécurité Firestore', () => {
  it('inclut focus-visible, mode faible débit, mode dyslexie, Daltonisme et lien d’évitement clavier', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    const drawer = fs.readFileSync(path.resolve(process.cwd(), 'src/components/AccessibilityDrawer.tsx'), 'utf8');
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');

    assert.equal(css.includes(':focus-visible'), true);
    assert.equal(css.includes('html.aehs-low-data'), true);
    assert.equal(css.includes('html.aehs-dyslexia'), true);
    assert.equal(css.includes('html.aehs-colorblind'), true);
    assert.equal(drawer.includes('role="dialog"'), true);
    assert.equal(drawer.includes('aria-modal="true"'), true);
    assert.equal(appSrc.includes('href="#main-content"'), true);
    assert.equal(appSrc.includes('id="main-content"'), true);
  });

  it('confine le focus au panneau modal et le restaure à sa fermeture', () => {
    const drawer = fs.readFileSync(path.resolve(process.cwd(), 'src/components/AccessibilityDrawer.tsx'), 'utf8');

    assert.equal(drawer.includes("event.key === 'Escape'"), true);
    assert.equal(drawer.includes("event.key !== 'Tab'"), true);
    assert.equal(drawer.includes("document.body.style.overflow = 'hidden'"), true);
    assert.equal(drawer.includes('previouslyFocused.focus()'), true);
    assert.equal(drawer.includes('onClick={(event) => {'), true);
  });

  it('annonce les onglets mobiles, le compteur de défis et augmente les zones tactiles', () => {
    const navigation = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/MobileNavigation.tsx'),
      'utf8'
    );
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');

    assert.equal(navigation.includes('aria-label={accessibleLabel}'), true);
    assert.equal(navigation.includes('aria-current={isActive ? \'page\' : undefined}'), true);
    assert.equal(navigation.includes('aria-hidden="true"'), true);
    assert.equal(navigation.includes('min-h-[56px]'), true);
    assert.equal(appSrc.includes('min-h-dvh'), true);
  });

  it('verrouille les règles Firestore contre les écritures non authentifiées et protège les mineurs côté serveur', () => {
    const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    assert.equal(rules.includes('allow read, write: if false;'), true);
    assert.equal(rules.includes('incoming().startingAge == 2'), true);
    assert.equal(rules.includes('isMinorProtected'), true);
    assert.equal(rules.includes('data.portfolioOptIn == false'), true);
    assert.equal(rules.includes('data.leaderboardOptIn == false'), true);
    assert.equal(rules.includes('data.isMinor == false'), true);
    assert.equal(rules.includes('incoming().updatedAt == request.time'), true);
  });
});

describe('Verrouillage Strict : Aucune Seconde Validation ou Reconfirmation Possible', () => {
  it('empêche toute seconde confirmation de lecture ou revalidation d’exercice/séance/cas pratique dans ClassroomStudio', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/ClassroomStudio.tsx'),
      'utf8'
    );
    assert.equal(src.includes('Lecture déjà confirmée (verrouillée)'), true);
    assert.equal(src.includes('const isExerciseLocked = isSubmitted;'), true);
    assert.equal(src.includes('drillSubmitted[drillIdx]'), true);
    assert.equal(src.includes('Séance déjà validée et confirmée (verrouillée)') || src.includes('isSessionDone'), true);
    assert.equal(src.includes('if (!scenario || isPracticeDone) return;'), true);
    assert.equal(src.includes('Cas pratique déjà validé et confirmé (verrouillé)'), true);
    assert.equal(src.includes('Vérifier à nouveau'), false);
  });

  it('empêche toute seconde validation des étapes tutoriels, stages, jurys et passages de classe', () => {
    const tutorialSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/TutorialProjectHub.tsx'),
      'utf8'
    );
    const internshipsSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/InternshipsHub.tsx'),
      'utf8'
    );
    const examSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/StageTransitionExam.tsx'),
      'utf8'
    );
    const jurySrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/LiveJuryModal.tsx'),
      'utf8'
    );
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');

    assert.equal(tutorialSrc.includes('Revalider l’étape'), false);
    assert.equal(tutorialSrc.includes('Étape déjà validée et confirmée (verrouillée)'), true);
    assert.equal(tutorialSrc.includes('if (!isCompatible || isStepAlreadyDone || chosenIdx === undefined) return;'), true);

    assert.equal(internshipsSrc.includes('isActiveAlreadyValidated'), true);
    assert.equal(internshipsSrc.includes('Dossier déjà validé (verrouillé)'), true);

    assert.equal(examSrc.includes('isNextStageAlreadyUnlocked'), true);
    assert.equal(
      examSrc.includes('Palier déjà validé (verrouillé)') || examSrc.includes('Passage déjà validé et confirmé (verrouillé)'),
      true
    );

    assert.equal(jurySrc.includes('if (passed && !isAlreadyPassed)'), true);

    assert.equal(appSrc.includes('if (life.completedSessionIds.includes(sessionId)) return;'), true);
    assert.equal(appSrc.includes('if (life.completedPracticeIds.includes(courseId)) return;'), true);
    assert.equal(appSrc.includes('if (life.completedWorkshopIds.includes(workshopId)) return;'), true);
    assert.equal(appSrc.includes('if (life.passedJuryStageIds.includes(targetId)) return;'), true);
    assert.equal(appSrc.includes('if (!nextStage || life.unlockedStageIds.includes(nextStage.id)) return;'), true);
  });
});

describe('Filière Rare Architecture de la Richesse, Pré-entraînement Obligatoire & Purge v2', () => {
  it('couvre les 16 paliers (de la Maternelle 1 à la Vie Professionnelle) avec modules et pré-entraînements uniques', () => {
    assert.equal(WEALTH_MASTERY_TRACK.length, 16);
    const stageIds = new Set<string>();
    const wealthIds = new Set<string>();
    const prepIds = new Set<string>();

    for (const stage of ACADEMIC_STAGES) {
      const mod = getStageWealthAndPrep(stage.id);
      assert.equal(mod.stageId, stage.id);
      stageIds.add(mod.stageId);
      wealthIds.add(mod.wealthModule.id);
      prepIds.add(mod.prepTraining.id);

      assert.equal(mod.prepTraining.drills.length, 3);
      const qTexts = new Set<string>();
      for (const drill of mod.prepTraining.drills) {
        assert.equal(drill.options.length, 4);
        assert.equal(new Set(drill.options).size, 4);
        assert.ok(drill.correctIndex >= 0 && drill.correctIndex < 4);
        assert.equal(qTexts.has(drill.question), false);
        qTexts.add(drill.question);
      }

      const anomalies = mod.prepTraining.anomalyDossier.lines.filter((l) => l.isAnomaly);
      assert.equal(mod.prepTraining.anomalyDossier.lines.length, 4);
      assert.equal(anomalies.length, 1);
    }

    assert.equal(stageIds.size, 16);
    assert.equal(wealthIds.size, 16);
    assert.equal(prepIds.size, 16);
  });

  it('bloque le passage au stage/tutoriel/pratique tant que le pré-entraînement du palier n’est pas validé', () => {
    assert.equal(isStagePrepCompleted('stage_m1', []), false);
    const m1PrepId = getStageWealthAndPrep('stage_m1').prepTraining.id;
    assert.equal(isStagePrepCompleted('stage_m1', [m1PrepId]), true);

    const internshipsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/InternshipsHub.tsx'), 'utf8');
    const tutorialSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TutorialProjectHub.tsx'), 'utf8');
    const classroomSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/ClassroomStudio.tsx'), 'utf8');

    assert.equal(internshipsSrc.includes('isStagePrepCompleted'), true);
    assert.equal(internshipsSrc.includes('isBlockedByPrep'), true);
    assert.equal(tutorialSrc.includes('isStagePrepCompleted'), true);
    assert.equal(classroomSrc.includes('isStagePrepCompleted'), true);
    assert.equal(classroomSrc.includes('isPracticeBlockedByPrep'), true);
  });

  it('évalue rigoureusement les dossiers pratiques (seuil >= 75%) et rejette les réponses superficielles', () => {
    const shallow = evaluatePracticeDossier('Oui je suis d’accord c’est très bien.', 20, ['marge', 'bfr']);
    assert.equal(shallow.passed, false);
    assert.equal(shallow.scorePct < 75, true);

    const rigorous = evaluatePracticeDossier(
      'D’abord, j’analyse la marge brute de 28% et je calcule un BFR de 450 000 CDF afin de protéger la trésorerie. Ensuite, je vérifie la conformité DGI/SYSCOHADA et le contrat fournisseur pour limiter le risque d’impayés et mettre en place un plan d’encaissement hebdomadaire.',
      22,
      ['marge', 'bfr', 'trésorerie']
    );
    assert.equal(rigorous.passed, true);
    assert.equal(rigorous.scorePct >= 75, true);
  });

  it('supprime toute mention maladroite de « sans lien avec HEC » sur l’accueil, CV et mentions légales', () => {
    const landing = fs.readFileSync(path.resolve(process.cwd(), 'src/components/LandingPage.tsx'), 'utf8').toLowerCase();
    const career = fs.readFileSync(path.resolve(process.cwd(), 'src/components/CareerAndJobsHub.tsx'), 'utf8').toLowerCase();
    const honors = fs.readFileSync(path.resolve(process.cwd(), 'src/components/HonorsAndVerifyModal.tsx'), 'utf8').toLowerCase();

    for (const doc of [landing, career, honors]) {
      assert.equal(doc.includes('aucun lien avec hec'), false);
      assert.equal(doc.includes('sans lien avec hec'), false);
    }
  });

  it('déclenche la purge propre des anciens comptes via scratch_2026_v3 et empêche toute revalidation des pré-entraînements', () => {
    const fbSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/firebase.ts'), 'utf8');
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');

    assert.equal(fbSrc.includes('scratch_2026_v3'), true);
    assert.equal(appSrc.includes('AEHS_SCRATCH_VERSION'), true);
    assert.equal(appSrc.includes('clearAllOfflineCache'), true);
    assert.equal(appSrc.includes('if (existing.includes(prepId)) return;'), true);
    assert.equal(appSrc.includes('if (existing.includes(wealthId)) return;'), true);
  });
});

describe('Chantiers 1–18 : Tronc Unique, Boucle Spirale, Graphe & Moteur Comptable Déterministe', () => {
  it('unifie la 3e Humanités (stage_s2) sans sélecteur d’option avec curriculumTrackId aehs_unified_core', () => {
    assert.equal(ACADEMIC_STAGES.length, 16);
    const stageS2 = ACADEMIC_STAGES.find((s) => s.id === 'stage_s2');
    assert.ok(stageS2);
    assert.equal(stageS2.requiresOptionChoice, false);
    assert.equal(stageS2.curriculumTrackId, 'aehs_unified_core');

    const studyHubSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/StudyHubView.tsx'), 'utf8');
    const secondarySrc = fs.readFileSync(path.resolve(process.cwd(), 'src/data/stagesSecondaryAndPrep.ts'), 'utf8');
    assert.equal(secondarySrc.includes('aehs_unified_core'), true);
    assert.equal(studyHubSrc.includes('Tronc Souverain Unifié AEHS'), true);
  });

  it('construit un plan de boucle spirale à 6 micro-unités avec intervalles J+1, J+3, J+10, J+30 et graphe interdisciplinaire', () => {
    assert.deepEqual(AEHS_SPACED_INTERVALS_DAYS, [1, 3, 10, 30]);
    const stage = ACADEMIC_STAGES[7]; // stage_s2
    const course = stage.courses[0];
    const session = course.sessions[0];
    const plan = buildSpiralSessionPlan(course, session, stage.order);
    assert.equal(plan.steps.length, 6);
    assert.deepEqual(plan.spacedScheduleLabels, ['J+1', 'J+3', 'J+10', 'J+30']);

    const links = getLinksForStage(stage.order);
    assert.ok(INTERDISCIPLINARY_LINKS.length >= 5);
    assert.ok(links.length >= 1);

    assert.ok(SPIRAL_COMPETENCY_NODES.length >= 6);
    const nextComp = getRecommendedNextCompetency(stage.order, ['comp_operations_base']);
    assert.ok(nextComp.id.length > 0);
  });

  it('valide les écritures en partie double, crédite +1 000 en stock/fournisseur et maintient le bilan équilibré sur plusieurs périodes', () => {
    const ledger0 = createKinshasaPmeCaseLedger(202601);
    const st0 = computeDeterministicStatements(ledger0);
    assert.equal(st0.isBalanced, true);
    assert.equal(st0.totalActif, st0.totalPassif);
    assert.equal(st0.stocks, 4000);
    assert.equal(st0.dettesFournisseurs, 1500);

    // Test explicite : achat de stock à crédit de 1 000 USD -> Stock +1 000, Fournisseurs +1 000, bilan équilibré
    const buy = recordStockPurchaseOnCredit(ledger0, 1000, 'test_achat_1000');
    assert.equal(buy.error, undefined);
    const st1 = computeDeterministicStatements(buy.state);
    assert.equal(st1.stocks, 5000);
    assert.equal(st1.dettesFournisseurs, 2500);
    assert.equal(st1.isBalanced, true);
    assert.equal(st1.totalActif, st1.totalPassif);

    // Rejet d'une écriture déséquilibrée
    const badCheck = validateBalancedLines([
      { accountCode: '311', accountLabel: 'Stocks', debit: 1000, credit: 0 },
      { accountCode: '401', accountLabel: 'Fournisseurs', debit: 0, credit: 900 },
    ]);
    assert.equal(badCheck.valid, false);
    const rejected = postJournalEntry(buy.state, {
      actionId: 'bad_op',
      reference: 'ERR-1',
      description: 'Déséquilibrée',
      lines: [
        { accountCode: '311', accountLabel: 'Stocks', debit: 1000, credit: 0 },
        { accountCode: '401', accountLabel: 'Fournisseurs', debit: 0, credit: 900 },
      ],
    });
    assert.ok(rejected.error);
    assert.equal(rejected.state.entries.length, buy.state.entries.length);

    // Clôture de période déterministe avec choc reproductible
    const closed = closePeriodWithCaseDecision(buy.state, 'negocier_fournisseur_recouvrement');
    assert.equal(closed.state.period, 2);
    assert.deepEqual(closed.state.closedPeriods, [1]);
    const st2 = computeDeterministicStatements(closed.state);
    assert.equal(st2.isBalanced, true);
    const balance = computeTrialBalance(closed.state);
    assert.ok(balance.some((row) => row.accountCode === '311'));
  });

  it('expose les 12 laboratoires, les 10 scénarios CyberRange strictement défensifs et les 11 rôles du Monde Pro', () => {
    assert.equal(AEHS_TWELVE_LABS.length, 12);
    assert.equal(CYBER_RANGE_SCENARIOS.length, 10);
    assert.equal(VIRTUAL_WORLD_ROLES.length, 11);

    for (const sc of CYBER_RANGE_SCENARIOS) {
      assert.ok(sc.fictionalNotice.length > 10);
      assert.equal(sc.causeOptions.length >= 3, true);
      assert.equal(sc.situation.toLowerCase().includes('real_password'), false);
    }
  });

  it('évalue objectivement les 4 formats d’exercices actifs (bilan, clauses, arbre, négociation) et le dictionnaire contextuel', () => {
    const repairBad = evaluateBalanceRepair({
      adjustedDettesFournisseurs: 1000,
      adjustedStock: 4000,
      justification: 'Test court',
    });
    assert.equal(repairBad.passed, false);

    const repairOk = evaluateBalanceRepair({
      adjustedDettesFournisseurs: 4500,
      adjustedStock: 4500,
      justification: 'Réintégration de la dette fournisseur omise et réévaluation du stock à 4 500 USD.',
    });
    assert.equal(repairOk.balanced, true);
    assert.equal(repairOk.passed, true);

    const clausesOk = evaluateContractClauses([
      'clause_2_renonciation',
      'clause_4_unilaterale',
      'clause_5_penalite_50',
    ]);
    assert.equal(clausesOk.passed, true);
    assert.equal(clausesOk.scorePct, 100);

    const treeOk = evaluateDecisionTreeBranch('negocier_delai', 'relance_echelonnee');
    assert.equal(treeOk.passed, true);
    assert.equal(treeOk.complianceRisk, 'Faible');

    const negoOk = evaluateNegotiationOffer({
      discountPct: 6,
      paymentDays: 30,
      volumeCommitUnits: 120,
    });
    assert.equal(negoOk.accepted, true);

    const dictCapital = searchContextualDictionary('Capital');
    assert.ok(dictCapital.length >= 1);
    assert.ok(dictCapital[0].senses.length >= 3);
    assert.ok(CONTEXTUAL_DICTIONARY.some((d) => d.term.toLowerCase().includes('phishing')));
  });

  it('garantit la phrase réglementaire exacte, la gouvernance IA, les endpoints contestation/FinOps et l’absence de régression verrouillée', () => {
    assert.equal(
      UNVERIFIED_REGULATORY_MESSAGE,
      'Information non vérifiée dans le registre réglementaire AEHS. Aucune conclusion juridique ou fiscale définitive ne peut être fournie.'
    );
    const fake = verifyRegulatoryCitation('loi imaginaire xyz');
    assert.equal(fake.verified, false);
    assert.equal(fake.officialNotice, UNVERIFIED_REGULATORY_MESSAGE);

    const adminCategory = SERVICE_CATEGORIES.find((c) => c.id === 'admin');
    assert.equal(adminCategory?.title, 'Gouvernance IA & Qualité Académique');
    const serverFiles: string[] = [fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8')];
    const walkServer = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkServer(full);
        else if (entry.name.endsWith('.ts')) serverFiles.push(fs.readFileSync(full, 'utf8'));
      }
    };
    walkServer(path.resolve(process.cwd(), 'server'));
    const serverSrc = serverFiles.join('\n');
    assert.equal(serverSrc.includes('/api/ai-contest'), true);
    assert.equal(serverSrc.includes('/api/observability-summary'), true);
    assert.equal(serverSrc.includes('UNVERIFIED_REGULATORY_MESSAGE'), true);
    assert.equal(serverSrc.includes('indisponible_sans_console_cloud'), true);
  });
});



