import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import express from 'express';
import { ACADEMIC_STAGES } from '../src/data/curriculumData.ts';
import {
  DEMOTION_THRESHOLDS,
  STAGE_INEFFICIENCY_RULES,
  applyDemotionToLifeState,
  evaluateInefficiencyStatus,
} from '../src/config/stageDemotionRules.ts';
import {
  ADMIN_PREP_MODULES,
  getAdminPrepModuleAccess,
  getCompletedAdminPrepIds,
} from '../src/data/adminPrepTrack.ts';
import {
  ADMIN_ORG_POSITIONS,
  BUREAU_ADMINISTRATION_ROLES,
  NON_PERMANENT_DEFAULT_ROLES,
  checkCandidateRoleEligibility,
  computeAdminPayrollEquilibrium,
  getUltraHardTestQuestionsForRole,
  gradeAdminUltraHardTest,
  isNonPermanentDefaultRole,
} from '../src/config/adminGovernancePositions.ts';
import { DurableStoreManager } from '../server/persistentStore.ts';
import { createMasterRouter, type VerifiedClaimsShape } from '../server/masterRoutes.ts';
import { createAiLearningRouter } from '../server/routes/aiLearningRoutes.ts';
import type { VirtualLifeState } from '../src/types/virtualLife.ts';
import { stripUndefinedDeep } from '../src/utils/safetyGuards.ts';
import { isChunkLoadError } from '../src/utils/lazyWithRetry.tsx';

const tempDirs: string[] = [];

function createIsolatedStore(): DurableStoreManager {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aehs-gov-demotion-'));
  tempDirs.push(dir);
  return new DurableStoreManager(dir);
}

after(() => {
  for (const dir of tempDirs) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors on temp directories
    }
  }
});

function makeLearner(overrides: Partial<VirtualLifeState> = {}): VirtualLifeState {
  const unlocked = ACADEMIC_STAGES.slice(0, 5).map((s) => s.id);
  return {
    learnerName: 'Candidat Test',
    username: 'candidat_test',
    birthDate: '2001-05-10',
    realAgeYears: 25,
    isMinorProtected: false,
    bio: '',
    photoUrl: '',
    headline: '',
    location: 'Kinshasa, RDC',
    linkedinUrl: '',
    themePreference: 'light',
    startingAge: 2,
    age: 9,
    schoolYear: 5,
    virtualDay: 20,
    dailyEnergy: 95,
    currentStageId: 'stage_p2',
    chosenOption: 'Tronc Souverain Unifié AEHS',
    careerTrack: 'salarie',
    aehsCoins: 0,
    xpPoints: 900,
    unlockedStageIds: unlocked,
    completedSessionIds: [],
    completedCourseIds: [],
    completedPracticeIds: [],
    completedWorkshopIds: [],
    passedJuryStageIds: ['stage_m1', 'stage_m2', 'stage_m3', 'stage_p1'],
    skills: { langage: 35, logique: 35, economie: 35, social: 35 },
    memoryReviews: [],
    enterprise: {
      companyName: 'Test PME',
      sector: 'Commerce',
      month: 1,
      cashCdf: 1000000,
      equityCdf: 1000000,
      debtCdf: 0,
      monthlyRevenueCdf: 500000,
      monthlyCostCdf: 350000,
      employeesCount: 2,
      taxComplianceScore: 90,
      reputationScore: 70,
      lastEventSummary: 'Init',
    },
    leaderboardOptIn: false,
    eloquencePassedModes: [],
    lastWeeklyQuizAt: 0,
    weeklyQuizzesCompleted: 0,
    weeklyQuizHistory: [],
    journal: [],
    ...overrides,
  };
}

describe('Rétrogradation multi-niveaux, Bureau, Recrutement 4 étapes, Paie équilibrée & Offres officielles', () => {
  it('1. Rétrogradation académique couvre tous les 16 niveaux (standard -1, sévère multi-niveaux, plancher M1, acquis préservés)', () => {
    assert.equal(ACADEMIC_STAGES.length, 16);
    assert.ok(STAGE_INEFFICIENCY_RULES.length >= 5);

    // 2e Maternelle (order 2) -> 1re Maternelle (order 1) en rétrogradation standard
    const m2Life = makeLearner({
      currentStageId: 'stage_m2',
      unlockedStageIds: ['stage_m1', 'stage_m2'],
      skills: { langage: 12, logique: 12, economie: 10, social: 10 },
      progressionRecords: { inefficiencyPoints: 2, consecutiveFailures: 1 },
    });
    const m2Eval = evaluateInefficiencyStatus(m2Life, {
      source: 'exam_fail',
      reason: 'Échec examen passage 2e Maternelle (< 80%).',
    });
    assert.equal(m2Eval.decision, 'standard_demotion');
    assert.equal(m2Eval.targetStage.id, 'stage_m1');
    assert.equal(m2Eval.levelsDropped, 1);

    const { nextLife: afterM2Demotion } = applyDemotionToLifeState(m2Life, {
      targetStageId: m2Eval.targetStage.id,
      tier: 'standard',
      reason: m2Eval.summary,
      triggeredCriteria: m2Eval.triggeredCriteria,
      inefficiencyPointsAtDemotion: m2Eval.nextInefficiencyPoints,
      triggeredBy: 'system_rules',
    });
    assert.equal(afterM2Demotion.currentStageId, 'stage_m1');
    assert.deepEqual(afterM2Demotion.unlockedStageIds, ['stage_m1']);
    assert.ok(afterM2Demotion.progressionRecords?.historicalValidatedStageIds?.includes('stage_m2'));
    assert.equal(afterM2Demotion.progressionRecords?.demotionHistory?.length, 1);

    // 3e Primaire (stage_p2, order 5) -> 2e Maternelle (stage_m2, order 2) en rétrogradation sévère
    const p2Life = makeLearner({
      currentStageId: 'stage_p2',
      unlockedStageIds: ['stage_m1', 'stage_m2', 'stage_m3', 'stage_p1', 'stage_p2'],
      skills: { langage: 8, logique: 8, economie: 6, social: 6 },
      progressionRecords: {
        inefficiencyPoints: DEMOTION_THRESHOLDS.severeDemotionPoints - 1,
        consecutiveFailures: 2,
      },
    });
    const p2Eval = evaluateInefficiencyStatus(p2Life, {
      source: 'mandatory_revision_fail',
      reason: 'Échec révision obligatoire + décrochage compétences.',
    });
    assert.equal(p2Eval.decision, 'severe_demotion');
    assert.equal(p2Eval.targetStage.id, 'stage_m2');
    assert.equal(p2Eval.levelsDropped, 3);

    const { nextLife: afterP2Demotion } = applyDemotionToLifeState(p2Life, {
      targetStageId: p2Eval.targetStage.id,
      tier: 'severe',
      reason: p2Eval.summary,
      triggeredCriteria: p2Eval.triggeredCriteria,
      inefficiencyPointsAtDemotion: p2Eval.nextInefficiencyPoints,
      triggeredBy: 'system_rules',
    });
    assert.equal(afterP2Demotion.currentStageId, 'stage_m2');
    assert.deepEqual(afterP2Demotion.unlockedStageIds, ['stage_m1', 'stage_m2']);
    assert.ok(afterP2Demotion.progressionRecords?.historicalValidatedStageIds?.includes('stage_p2'));

    // Palier 16 (stage_pro) -> Palier 15 (stage_doc) en standard
    const proLife = makeLearner({
      currentStageId: 'stage_pro',
      unlockedStageIds: ACADEMIC_STAGES.map((s) => s.id),
      skills: { langage: 85, logique: 85, economie: 85, social: 85 },
      progressionRecords: { inefficiencyPoints: 2, consecutiveFailures: 1 },
    });
    const proEval = evaluateInefficiencyStatus(proLife, {
      source: 'jury_fail',
      reason: 'Échec jury exécutif.',
    });
    assert.equal(proEval.decision, 'standard_demotion');
    assert.equal(proEval.targetStage.id, 'stage_doc');

    // Palier 1 (stage_m1) ne descend jamais en dessous du palier 1
    const m1Life = makeLearner({
      currentStageId: 'stage_m1',
      unlockedStageIds: ['stage_m1'],
      progressionRecords: { inefficiencyPoints: 8, consecutiveFailures: 4 },
    });
    const m1Eval = evaluateInefficiencyStatus(m1Life, {
      source: 'exam_fail',
      reason: 'Échec en 1re Maternelle.',
    });
    assert.equal(m1Eval.targetStage.id, 'stage_m1');
    assert.equal(m1Eval.levelsDropped, 0);
  });

  it('2. Parcours préparatoire administration (8 modules) strictement séquentiel : impossible de sauter un niveau', () => {
    assert.equal(ADMIN_PREP_MODULES.length, 8);
    assert.equal(ADMIN_PREP_MODULES[0].id, 'prep_adm_01');
    assert.equal(ADMIN_PREP_MODULES[7].id, 'prep_adm_08');

    // Apprenant au Palier 13 sans avoir validé prep_adm_01 ne peut PAS ouvrir prep_adm_02 ni prep_adm_08
    const highStageNoPrep = makeLearner({
      currentStageId: 'stage_u3',
      progressionRecords: { completedAdminPrepIds: [] },
    });
    const m1Access = getAdminPrepModuleAccess(ADMIN_PREP_MODULES[0], highStageNoPrep);
    const m2Blocked = getAdminPrepModuleAccess(ADMIN_PREP_MODULES[1], highStageNoPrep);
    const m8Blocked = getAdminPrepModuleAccess(ADMIN_PREP_MODULES[7], highStageNoPrep);
    assert.equal(m1Access.unlocked, true);
    assert.equal(m2Blocked.unlocked, false);
    assert.equal(m8Blocked.unlocked, false);

    // Apprenant Palier 5 (< 6) bloqué dès prep_adm_01
    const lowStage = makeLearner({ currentStageId: 'stage_p2' });
    assert.equal(getAdminPrepModuleAccess(ADMIN_PREP_MODULES[0], lowStage).unlocked, false);

    // Déblocage étape par étape
    const withPrep1 = makeLearner({
      currentStageId: 'stage_s1', // Palier 7
      progressionRecords: { completedAdminPrepIds: ['prep_adm_01'] },
    });
    assert.deepEqual(getCompletedAdminPrepIds(withPrep1), ['prep_adm_01']);
    assert.equal(getAdminPrepModuleAccess(ADMIN_PREP_MODULES[1], withPrep1).unlocked, true);
    assert.equal(getAdminPrepModuleAccess(ADMIN_PREP_MODULES[2], withPrep1).unlocked, false);
  });

  it('3. Organigramme Bureau d’Administration, chartes, exclusion stricte du salaire fixe pour Non Permanents/Assistants & équilibre trésorerie', () => {
    assert.equal(Object.keys(ADMIN_ORG_POSITIONS).length, 22);
    assert.ok(BUREAU_ADMINISTRATION_ROLES.includes('super_admin'));
    assert.ok(BUREAU_ADMINISTRATION_ROLES.includes('secretary_general'));
    assert.ok(BUREAU_ADMINISTRATION_ROLES.includes('hr_talent_director'));
    assert.ok(NON_PERMANENT_DEFAULT_ROLES.has('executive_assistant'));
    assert.ok(NON_PERMANENT_DEFAULT_ROLES.has('pedagogical_collaborator'));
    assert.ok(NON_PERMANENT_DEFAULT_ROLES.has('support_moderator'));
    assert.equal(isNonPermanentDefaultRole('executive_assistant'), true);
    assert.equal(isNonPermanentDefaultRole('secretary_general'), false);

    for (const role of Object.values(ADMIN_ORG_POSITIONS)) {
      assert.ok(role.objectives.length > 0);
      assert.ok(role.cahierDeCharge.length > 0);
      assert.ok(role.actionPlan.length > 0);
      assert.ok(role.internalRules.length > 0);
      assert.ok(role.strictLimits.length > 0);
      if (role.seatCategory === 'non_permanent') {
        assert.equal(role.compensationPolicy.fixedSalaryEligible, false);
        assert.equal(role.compensationPolicy.monthlyFixedSalaryTargetUsd, 0);
      }
    }

    // Trésorerie sous le plancher vital (50 $) -> gel complet des salaires
    const frozenPayroll = computeAdminPayrollEquilibrium({
      totalTreasuryUsd: 45,
      members: [
        { email: 'sg@aehs.org', displayName: 'SG', role: 'secretary_general', seatType: 'permanent', effortPct: 95, retentionStatus: 'conforme' },
      ],
    });
    assert.equal(frozenPayroll.equilibriumStatus, 'gel_tresorerie_insuffisante');
    assert.equal(frozenPayroll.totalAllocatedPayrollUsd, 0);

    // Trésorerie limitée (140 $ -> excédent 90 $ -> plafond 35 % = 31.50 $) : prorata appliqué, assistant exclu à 0 $
    const cappedPayroll = computeAdminPayrollEquilibrium({
      totalTreasuryUsd: 140,
      members: [
        { email: 'sg@aehs.org', displayName: 'SG', role: 'secretary_general', seatType: 'permanent', effortPct: 92, retentionStatus: 'conforme' },
        { email: 'ops@aehs.org', displayName: 'Ops', role: 'operations_director', seatType: 'permanent', effortPct: 90, retentionStatus: 'conforme' },
        { email: 'idle@aehs.org', displayName: 'Idle', role: 'finance_manager', seatType: 'permanent', effortPct: 60, retentionStatus: 'conforme' }, // < 88% requis
        { email: 'assist@aehs.org', displayName: 'Assist', role: 'executive_assistant', seatType: 'non_permanent', effortPct: 99, retentionStatus: 'conforme' },
      ],
    });
    assert.equal(cappedPayroll.maxAuthorizedPayrollPoolUsd, 31.5);
    assert.equal(cappedPayroll.equilibriumStatus, 'plafonne_par_tresorerie');
    assert.ok(cappedPayroll.totalAllocatedPayrollUsd <= 31.5);

    const idleLine = cappedPayroll.lines.find((l) => l.email === 'idle@aehs.org');
    assert.equal(idleLine?.salaryUnlockedByEffort, false);
    assert.equal(idleLine?.authorizedMonthlySalaryUsd, 0);

    const assistLine = cappedPayroll.lines.find((l) => l.email === 'assist@aehs.org');
    assert.equal(assistLine?.fixedSalaryEligible, false);
    assert.equal(assistLine?.authorizedMonthlySalaryUsd, 0);

    // Rétro-compatibilité : un mineur ne peut jamais être éligible aux postes admin
    const minorCheck = checkCandidateRoleEligibility('support_moderator', {
      stageOrder: 12,
      masteryPct: 95,
      completedCoursesCount: 40,
      passedJuriesCount: 8,
      inefficiencyPoints: 0,
      demotionCount: 0,
      completedAdminPrepIds: ['prep_adm_01', 'prep_adm_02'],
      isMinorProtected: true,
    });
    assert.equal(minorCheck.eligible, false);
  });

  it('4. Flux HTTP complets : Pipeline 4 étapes (IA -> Non Permanent -> Test >=85% -> Permanent -> Super Admin), Paie, Surveillance, Rétrogradation Admin & SSRF', async () => {
    const storeManager = createIsolatedStore();
    let currentClaims: VerifiedClaimsShape | null = {
      uid: 'super-uid',
      email: 'hetek326@gmail.com',
      emailVerified: true,
      authTimeSec: Math.floor(Date.now() / 1000),
    };

    const app = express();
    app.use(express.json({ limit: '5mb' }));
    app.use(
      createMasterRouter({
        storeManager,
        superAdminAllowlist: new Set(['hetek326@gmail.com']),
        founderAllowlist: new Set(['josephlomoyo33@gmail.com']),
        verifyFirebaseIdToken: async () => currentClaims,
        cleanString: (val, maxLen = 200, fallback = '') =>
          typeof val === 'string' ? val.trim().slice(0, maxLen) : fallback,
        checkAiRateLimit: (_req, _res, next) => next(),
        runGeminiInteraction: async () => ({ text: '{}' }),
        appendAuditLog: (entry) => {
          const full = {
            ...entry,
            id: `AUD-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
            createdAtIso: new Date().toISOString(),
          };
          storeManager.getState().adminGovernance.auditLogs.unshift(full);
          return full;
        },
      })
    );
    app.use(createAiLearningRouter());

    const server = await new Promise<http.Server>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    try {
      const port = (server.address() as { port: number }).port;
      const callApi = async (route: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) => {
        const res = await fetch(`http://127.0.0.1:${port}${route}`, {
          method,
          headers: { 'Content-Type': 'application/json', ...headers },
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const json = await res.json();
        return { status: res.status, json };
      };

      // Préparer un électeur Non Permanent et un électeur Permanent dans le store
      storeManager.getState().adminGovernance.teamMembers.push(
        {
          email: 'nonperm@aehs.org',
          displayName: 'NonPerm Voter',
          role: 'support_moderator',
          seatType: 'non_permanent',
          seatOrder: 1,
          voteWeight: 5,
          assignedByEmail: 'hetek326@gmail.com',
          assignedAtIso: new Date().toISOString(),
          active: true,
          status: 'active',
        },
        {
          email: 'perm@aehs.org',
          displayName: 'Perm Voter',
          role: 'hr_talent_director',
          seatType: 'permanent',
          seatOrder: 2,
          voteWeight: 15,
          assignedByEmail: 'hetek326@gmail.com',
          assignedAtIso: new Date().toISOString(),
          active: true,
          status: 'active',
        }
      );

      // A. Candidat passe ai-evaluate puis soumet sa candidature (CV + Motivation)
      currentClaims = {
        uid: 'cand-uid',
        email: 'talent.elite@aehs.org',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };

      const evalRes = await callApi('/api/admin-recruitment/ai-evaluate', 'POST', {
        stageOrder: 14,
        masteryPct: 92,
        completedCoursesCount: 50,
        passedJuriesCount: 10,
        inefficiencyPoints: 0,
        demotionCount: 0,
        completedAdminPrepIds: ADMIN_PREP_MODULES.map((m) => m.id),
        isMinorProtected: false,
      });
      assert.equal(evalRes.status, 200);
      assert.ok(evalRes.json.eligibleProposals.length >= 10);

      // Vérifier qu'une candidature avec prérequis insuffisants est rejetée (403)
      const failApply = await callApi('/api/admin-recruitment/apply', 'POST', {
        targetRole: 'secretary_general',
        stageOrder: 5,
        masteryPct: 50,
        completedCoursesCount: 5,
        passedJuriesCount: 1,
        inefficiencyPoints: 2,
        completedAdminPrepIds: [],
        cvSummary: 'CV synthétique détaillé de plus de quatre-vingts caractères démontrant une expérience structurée et sérieuse.',
        motivationLetter: 'Lettre de motivation formelle de plus de quatre-vingts caractères expliquant mon engagement envers AEHS.',
      });
      assert.equal(failApply.status, 403);

      // Dépôt valide pour executive_assistant
      const applyRes = await callApi('/api/admin-recruitment/apply', 'POST', {
        targetRole: 'executive_assistant',
        source: 'ai_proposal_accepted',
        applicantName: 'Talent Elite',
        stageOrder: 12,
        masteryPct: 91,
        completedCoursesCount: 40,
        passedJuriesCount: 8,
        inefficiencyPoints: 0,
        completedAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03'],
        cvSummary: 'Parcours complet 12 paliers AEHS, 40 cours validés avec 91% de maîtrise et zéro incident disciplinaire.',
        motivationLetter: 'Je souhaite assister le Bureau dans le respect strict du Règlement d’Ordre Intérieur et sans cumul de fonctions.',
      });
      assert.equal(applyRes.status, 200);
      const appId = applyRes.json.application.id;
      assert.equal(applyRes.json.application.status, 'non_permanent_vote');

      // Un Permanent ne peut PAS voter à l'étape 1 (réservée aux Non Permanents quand il en existe)
      currentClaims = {
        uid: 'perm-uid',
        email: 'perm@aehs.org',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const wrongChamber = await callApi(`/api/admin-recruitment/${appId}/vote`, 'POST', {
        choice: 'pour',
      });
      assert.equal(wrongChamber.status, 403);

      // Étape 1 : Vote des Non Permanents -> passe à ultra_hard_test
      currentClaims = {
        uid: 'nonperm-uid',
        email: 'nonperm@aehs.org',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const npVote = await callApi(`/api/admin-recruitment/${appId}/vote`, 'POST', {
        choice: 'pour',
        comment: 'Dossier complet et rigoureux.',
      });
      assert.equal(npVote.status, 200);
      assert.equal(npVote.json.application.status, 'ultra_hard_test');

      // Étape 2 : Candidat récupère le test (sans fuite de correctIndex) puis répond 100% juste -> passe à permanent_vote
      currentClaims = {
        uid: 'cand-uid',
        email: 'talent.elite@aehs.org',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const testGet = await callApi(`/api/admin-recruitment/${appId}/test`);
      assert.equal(testGet.status, 200);
      assert.equal(testGet.json.questions[0].correctIndex, undefined);

      const bank = getUltraHardTestQuestionsForRole('executive_assistant');
      const perfectAnswers = bank.map((q) => q.correctIndex);
      const gradedCheck = gradeAdminUltraHardTest('executive_assistant', perfectAnswers);
      assert.equal(gradedCheck.passed, true);

      const submitTest = await callApi(`/api/admin-recruitment/${appId}/submit-test`, 'POST', {
        answers: perfectAnswers,
      });
      assert.equal(submitTest.status, 200);
      assert.equal(submitTest.json.result.scorePct, 100);
      assert.equal(submitTest.json.application.status, 'permanent_vote');

      // Étape 3 : Le Super Admin ne vote pas (403), c'est le Permanent qui vote -> passe à super_admin_decision
      currentClaims = {
        uid: 'super-uid',
        email: 'hetek326@gmail.com',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const superVoteBlocked = await callApi(`/api/admin-recruitment/${appId}/vote`, 'POST', {
        choice: 'pour',
      });
      assert.equal(superVoteBlocked.status, 403);

      currentClaims = {
        uid: 'perm-uid',
        email: 'perm@aehs.org',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const pVote = await callApi(`/api/admin-recruitment/${appId}/vote`, 'POST', {
        choice: 'pour',
        comment: 'Test ultra-difficile validé à 100 %, avis favorable.',
      });
      assert.equal(pVote.status, 200);
      assert.equal(pVote.json.application.status, 'super_admin_decision');

      // Étape 4 : Super Admin approuve -> statut hired_non_permanent + jeton généré
      currentClaims = {
        uid: 'super-uid',
        email: 'hetek326@gmail.com',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const finalDec = await callApi(
        `/api/admin-recruitment/${appId}/super-admin-decide`,
        'POST',
        { decision: 'approve', note: 'Engagement confirmé en non permanent.', mfaConfirmed: true },
        { 'x-aehs-mfa-confirmed': 'true', 'x-aehs-reauth-ts': new Date().toISOString() }
      );
      assert.equal(finalDec.status, 200);
      assert.equal(finalDec.json.application.status, 'hired_non_permanent');
      assert.ok(finalDec.json.oneTimeInviteToken);

      // Candidat accepte et Super Admin active -> puis promotion vers Permanent operations_director
      currentClaims = {
        uid: 'cand-uid',
        email: 'talent.elite@aehs.org',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const acceptRes = await callApi('/api/admin/team/accept-invite', 'POST', {
        token: finalDec.json.oneTimeInviteToken,
        mfaEnrolled: true,
      });
      assert.equal(acceptRes.status, 200);

      currentClaims = {
        uid: 'super-uid',
        email: 'hetek326@gmail.com',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const activateRes = await callApi(
        '/api/admin/team/activate',
        'POST',
        { email: 'talent.elite@aehs.org', mfaConfirmed: true },
        { 'x-aehs-mfa-confirmed': 'true', 'x-aehs-reauth-ts': new Date().toISOString() }
      );
      assert.equal(activateRes.status, 200);

      // Tentative de promotion vers un rôle strictement non permanent doit échouer (400)
      const invalidPromo = await callApi(
        '/api/admin/team/promote-permanent',
        'POST',
        { email: 'talent.elite@aehs.org', targetRole: 'support_moderator', mfaConfirmed: true },
        { 'x-aehs-mfa-confirmed': 'true', 'x-aehs-reauth-ts': new Date().toISOString() }
      );
      assert.equal(invalidPromo.status, 400);

      // Promotion valide vers operations_director
      const validPromo = await callApi(
        '/api/admin/team/promote-permanent',
        'POST',
        { email: 'talent.elite@aehs.org', targetRole: 'operations_director', mfaConfirmed: true },
        { 'x-aehs-mfa-confirmed': 'true', 'x-aehs-reauth-ts': new Date().toISOString() }
      );
      assert.equal(validPromo.status, 200);
      assert.equal(validPromo.json.member.seatType, 'permanent');

      // B. Enregistrement effort + vérification équilibre paie
      const effRes = await callApi('/api/admin/effort/record', 'POST', {
        email: 'talent.elite@aehs.org',
        reviewsOrActionsCount: 25,
        slaPct: 94,
        errorRatePct: 2,
        activeDaysThisMonth: 20,
        integrityClean: true,
      });
      assert.equal(effRes.status, 200);
      assert.ok(effRes.json.metric.effortPct >= 90);
      assert.equal(effRes.json.metric.retentionStatus, 'conforme');

      const eqRes = await callApi('/api/admin/payroll/equilibrium?simulateTreasuryUsd=200');
      assert.equal(eqRes.status, 200);
      assert.equal(eqRes.json.payroll.distributableSurplusUsd, 150);
      assert.equal(eqRes.json.payroll.maxAuthorizedPayrollPoolUsd, 52.5);

      // C. Contrôle total des actions utilisateurs + Rétrogradation administrative
      const trackRes = await callApi('/api/activity/track', 'POST', {
        uid: 'learner-42',
        learnerName: 'Élève Surveillé',
        stageId: 'stage_p2',
        stageOrder: 5,
        category: 'exam',
        action: 'ECHEC_EXAMEN_PASSAGE',
        detail: 'Score 45% sur stage_p2',
        inefficiencyPoints: 4,
      });
      assert.equal(trackRes.status, 200);

      const actList = await callApi('/api/admin/users/activity?risk=critical');
      assert.equal(actList.status, 200);
      assert.ok(actList.json.totalTracked >= 1);
      assert.ok(actList.json.criticalCount >= 1);

      const demoteRes = await callApi('/api/admin/learners/demote', 'POST', {
        uid: 'learner-42',
        learnerName: 'Élève Surveillé',
        fromStageId: 'stage_p2',
        toStageId: 'stage_m2',
        toStageOrder: 2,
        reason: 'Inefficacité critique confirmée lors du conseil pédagogique.',
      });
      assert.equal(demoteRes.status, 200);
      assert.equal(demoteRes.json.activityEntry.category, 'demotion');

      // D. Protection SSRF sur /api/job-gap-analyze : rejette localhost et IP privées (400)
      const ssrfLocalhost = await callApi('/api/job-gap-analyze', 'POST', {
        jobTitle: 'Analyste',
        companyName: 'Test Corp',
        offerUrl: 'http://localhost:3000/api/admin/audit',
      });
      assert.equal(ssrfLocalhost.status, 400);

      const ssrfPrivateIp = await callApi('/api/job-gap-analyze', 'POST', {
        jobTitle: 'Analyste',
        companyName: 'Test Corp',
        offerUrl: 'https://127.0.0.1/internal',
      });
      assert.equal(ssrfPrivateIp.status, 400);
    } finally {
      server.close();
    }
  });

  it('7. stripUndefinedDeep élimine toute clé undefined imbriquée et la détection de chunk Vite fonctionne', () => {
    class FakeFieldValue {
      _methodName = 'serverTimestamp';
    }
    const sentinel = new FakeFieldValue();
    const cleaned = stripUndefinedDeep({
      xpPoints: 120,
      lastXpPenaltyDayKey: undefined,
      updatedAt: sentinel,
      progressionRecords: {
        pendingEntryDiagnosticStageId: undefined,
        inefficiencyPoints: 2,
        demotionHistory: [
          {
            id: 'DEM-1',
            actorEmail: undefined,
            reason: 'Test',
          },
          undefined,
        ],
      },
    });
    assert.equal('lastXpPenaltyDayKey' in cleaned, false);
    assert.equal(cleaned.updatedAt, sentinel);
    assert.equal('pendingEntryDiagnosticStageId' in cleaned.progressionRecords, false);
    assert.equal(cleaned.progressionRecords.inefficiencyPoints, 2);
    assert.equal(cleaned.progressionRecords.demotionHistory.length, 1);
    assert.equal('actorEmail' in (cleaned.progressionRecords.demotionHistory[0] as object), false);

    // applyDemotionToLifeState ne laisse aucune clé undefined dans progressionRecords ni demotionEvent
    const base = makeLearner({
      currentStageId: 'stage_m2',
      unlockedStageIds: ['stage_m1', 'stage_m2'],
      progressionRecords: {
        pendingEntryDiagnosticStageId: 'stage_m2',
        inefficiencyPoints: 4,
      },
    });
    const { nextLife, demotionEvent } = applyDemotionToLifeState(base, {
      targetStageId: 'stage_m1',
      tier: 'standard',
      reason: 'Test de rétrogradation propre',
      triggeredCriteria: ['Test'],
      inefficiencyPointsAtDemotion: 4,
      triggeredBy: 'system_rules',
    });
    assert.equal('actorEmail' in demotionEvent, false);
    assert.equal('pendingEntryDiagnosticStageId' in (nextLife.progressionRecords || {}), false);

    assert.equal(
      isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://example.com/src/components/LibraryAndDocsHub.tsx')),
      true
    );
    assert.equal(isChunkLoadError(new Error('Validation error')), false);
  });
});
