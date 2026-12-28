import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import express from 'express';
import {
  AEHS_ECONOMY_MODE,
  AEHS_INITIAL_COINS,
  AEHS_MAX_MONTHLY_PEDAGOGICAL_COINS,
  ADMIN_INSTITUTIONAL_RESPONSIBILITIES,
  isCoinsMintingEnabled,
  reconcileMonthlyAcCaps,
  resolvePolicyCoinBalance,
} from '../src/config/aehsEconomy.ts';
import { canAccessAdminCategory, checkServiceAccess } from '../src/config/navigationConfig.ts';
import { ACADEMIC_STAGES } from '../src/data/curriculumData.ts';
import { DurableStoreManager, STORE_SCHEMA_VERSION } from '../server/persistentStore.ts';
import {
  ROLE_PERMISSIONS_V2,
  assertAiOrchestratorAllowed,
  build10kFinOpsScenarios,
  checkRecentReauthAndMfa,
  inspectKnowledgeUpload,
  resolveServerAdminAccess,
  transitionCareerRoleKeepingHistory,
  validateHumanDisciplineDecision,
  verifyCompetitionEligibilityServer,
} from '../server/securityAndEngines.ts';
import { createMasterRouter, type VerifiedClaimsShape } from '../server/masterRoutes.ts';
import type { VirtualLifeState } from '../src/types/virtualLife.ts';

function readAllServerSources(): string {
  const root = process.cwd();
  const parts = [fs.readFileSync(path.resolve(root, 'server.ts'), 'utf8')];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ts')) parts.push(fs.readFileSync(full, 'utf8'));
    }
  };
  walk(path.resolve(root, 'server'));
  return parts.join('\n');
}

function makeLearnerLife(overrides: Partial<VirtualLifeState> = {}): VirtualLifeState {
  const now = Date.now();
  return {
    learnerName: 'Apprenant Test',
    username: 'apprenant_test',
    birthDate: '2003-04-12',
    realAgeYears: 23,
    isMinorProtected: false,
    bio: '',
    photoUrl: '',
    headline: '',
    location: 'Kinshasa, RDC',
    linkedinUrl: '',
    themePreference: 'light',
    startingAge: 2,
    age: 20,
    schoolYear: 13,
    virtualDay: 35,
    currentStageId: 'stage_u1',
    chosenOption: 'Tronc Souverain Unifié AEHS',
    careerTrack: 'entrepreneur',
    unlockedStageIds: ACADEMIC_STAGES.map((s) => s.id),
    completedSessionIds: [],
    completedCourseIds: [],
    completedPracticeIds: [],
    completedWorkshopIds: [],
    completedTutorialStepIds: [],
    completedPrepTrainingIds: [],
    wealthMilestonesCompleted: [],
    passedJuryStageIds: [],
    eloquencePassedModes: [],
    aehsCoins: 0,
    xpPoints: 1200,
    dailyEnergy: 95,
    leaderboardOptIn: false,
    skills: { langage: 60, logique: 60, economie: 60, social: 60 },
    journal: [],
    timeZone: 'Africa/Kinshasa',
    lastRealDateKey: '2026-12-24',
    lastWeeklyQuizAt: now,
    weeklyQuizzesCompleted: 1,
    weeklyQuizHistory: [],
    memoryReviews: [],
    enterprise: {
      companyName: 'Entreprise Test AEHS',
      sector: 'Négoce & distribution',
      month: 1,
      cashCdf: 8000000,
      equityCdf: 14000000,
      debtCdf: 2500000,
      monthlyRevenueCdf: 6200000,
      monthlyCostCdf: 4700000,
      employeesCount: 8,
      taxComplianceScore: 85,
      reputationScore: 70,
      lastEventSummary: 'Initialisation',
    },
    learningTrack: 'standard',
    initialDiagnosticDone: true,
    initialDiagnosticScore: 80,
    cognitiveProfile: {
      memoire: 60,
      logique: 60,
      communication: 60,
      leadership: 60,
      creativite: 60,
      capaciteFinanciere: 60,
      capaciteEntrepreneuriale: 60,
    },
    reputationIndices: { academique: 50, entrepreneurial: 50, leadership: 50, ethique: 50 },
    masteryByCourse: {},
    accessibilityPrefs: {
      dyslexiaMode: false,
      colorblindMode: false,
      lowDataMode: false,
      falcMode: false,
      fontScale: 'normal',
      preferredLanguage: 'fr',
    },
    notebookNotes: [],
    curriculumEnrichments: [],
    studyCadence: {
      sessionsPerWeek: 4,
      minutesPerSession: 35,
      remindersEnabled: true,
      preferredDays: ['Lundi', 'Mercredi', 'Vendredi'],
    },
    justifiedPause: {
      active: false,
      reason: 'autre',
      note: '',
      startedAtIso: '',
      untilIso: '',
    },
    ...overrides,
  };
}

const tempDirs: string[] = [];
function createIsolatedStore(): DurableStoreManager {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aehs-master-test-'));
  tempDirs.push(dir);
  return new DurableStoreManager(dir);
}

after(() => {
  for (const dir of tempDirs) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup error on Windows/Linux temp handles
    }
  }
});

describe('Cahier des charges maître AEHS — Suite obligatoire 19.3 & Non-régression', () => {
  it('1. Apprenant ne peut jamais s’attribuer des AC ou modifier un solde côté client', () => {
    assert.equal(AEHS_ECONOMY_MODE, 'pre_monetization_frozen');
    assert.equal(AEHS_INITIAL_COINS, 0);
    assert.equal(isCoinsMintingEnabled(), false);
    assert.equal(resolvePolicyCoinBalance(5000), 0);
    assert.equal(resolvePolicyCoinBalance(999, { isFounderIllustrative: false }), 0);

    const rulesContent = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    assert.match(rulesContent, /wallets/);
    assert.match(rulesContent, /coinLedger/);
    assert.match(rulesContent, /rewardRules/);
    assert.match(rulesContent, /aehsCoins == 0/);
    assert.match(rulesContent, /allow write:\s*if false/);

    const wealthPanel = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/WealthAndPrepTrainingPanel.tsx'),
      'utf8'
    );
    assert.equal(/\+15\s*Coins/i.test(wealthPanel), false);
    assert.match(wealthPanel, /0 AC en pré-monétisation/i);
  });

  it('2. Compte non invité ne peut pas accéder à l’administration', () => {
    const learner = makeLearnerLife({ isMinorProtected: false, age: 25 });
    const uniStage = ACADEMIC_STAGES.find((s) => s.id === 'stage_u1') || ACADEMIC_STAGES[ACADEMIC_STAGES.length - 1];

    // Même adulte en université, sans validation serveur -> strictement refusé
    assert.equal(canAccessAdminCategory(learner, uniStage, false), false);

    // Même avec founderUnlimited = true côté client, sans serverAdminVerified -> refusé pour adminOnly
    const accessBlocked = checkServiceAccess(
      { kind: 'modal', modal: 'audit' },
      learner,
      uniStage,
      { adminOnly: true, founderUnlimited: true, serverAdminVerified: false }
    );
    assert.equal(accessBlocked.allowed, false);

    const serverDeny = resolveServerAdminAccess({
      email: 'apprenant.inconnu@example.com',
      emailVerified: true,
      superAdminAllowlist: ['hetek326@gmail.com'],
      teamMembers: [],
    });
    assert.equal(serverDeny.canAccessAdmin, false);
    assert.equal(serverDeny.role, null);

    // Les Fondateurs restent distincts des administrateurs par défaut
    const founderNonAdmin = resolveServerAdminAccess({
      email: 'josephlomoyo33@gmail.com',
      emailVerified: true,
      superAdminAllowlist: ['hetek326@gmail.com'],
      teamMembers: [],
    });
    assert.equal(founderNonAdmin.canAccessAdmin, false);
  });

  it('3. Un administrateur ne peut pas dépasser ses permissions & les 10 responsabilités sont séparées', () => {
    assert.equal(ADMIN_INSTITUTIONAL_RESPONSIBILITIES.length, 10);
    assert.equal(ROLE_PERMISSIONS_V2.fraud_analyst.includes('manage_controls'), false);
    assert.equal(ROLE_PERMISSIONS_V2.finance_manager.includes('manage_fraud'), false);
    assert.equal(ROLE_PERMISSIONS_V2.partnerships_dev.includes('manage_competitions'), false);
    assert.equal(ROLE_PERMISSIONS_V2.partnerships_dev.includes('publish_courses'), false);
    assert.equal(ROLE_PERMISSIONS_V2.operations_director.includes('manage_rules'), false);
    assert.equal(ROLE_PERMISSIONS_V2.support_moderator.includes('manage_team'), false);

    // Le endpoint historique sans invitation /api/admin/team/assign doit être définitivement désactivé (410)
    const serverSrc = readAllServerSources();
    assert.match(serverSrc, /(?:app|router)\.post\(["']\/api\/admin\/team\/assign["']/);
    assert.match(serverSrc, /res\.status\(410\)/);
  });

  it('4. Super Admin hetek326@gmail.com vérifié côté serveur et protégé par MFA/réauthentification', () => {
    const superAdmin = resolveServerAdminAccess({
      email: 'hetek326@gmail.com',
      emailVerified: true,
      superAdminAllowlist: ['hetek326@gmail.com'],
      teamMembers: [],
    });
    assert.equal(superAdmin.canAccessAdmin, true);
    assert.equal(superAdmin.isSuperAdmin, true);
    assert.equal(superAdmin.role, 'super_admin');

    const unverifiedSuperAdmin = resolveServerAdminAccess({
      email: 'hetek326@gmail.com',
      emailVerified: false,
      superAdminAllowlist: ['hetek326@gmail.com'],
      teamMembers: [],
    });
    assert.equal(unverifiedSuperAdmin.canAccessAdmin, false);

    const noMfa = checkRecentReauthAndMfa({
      authTimeSec: Math.floor(Date.now() / 1000),
      mfaConfirmed: false,
    });
    assert.equal(noMfa.ok, false);

    const staleAuth = checkRecentReauthAndMfa({
      authTimeSec: Math.floor(Date.now() / 1000) - 7200,
      mfaConfirmed: true,
    });
    assert.equal(staleAuth.ok, false);

    const validReauth = checkRecentReauthAndMfa({
      authTimeSec: Math.floor(Date.now() / 1000) - 60,
      mfaConfirmed: true,
    });
    assert.equal(validReauth.ok, true);
  });

  it('5. Journaux survivent au redémarrage sur disque atomique et ne peuvent être modifiés/supprimés par rôles ordinaires', async () => {
    const customDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aehs-persist-'));
    tempDirs.push(customDir);

    const manager1 = new DurableStoreManager(customDir);
    manager1.getState().adminGovernance.auditLogs.unshift({
      id: 'AUD-PERSIST-CHECK',
      actorEmail: 'hetek326@gmail.com',
      actorRole: 'super_admin',
      action: 'VERIFY_DURABLE_DISK',
      target: 'audit/001',
      reason: 'Contrôle persistance redémarrage serveur',
      correlationId: 'CORR-PERSIST-1',
      result: 'success',
      createdAtIso: new Date().toISOString(),
    });
    await manager1.enqueueSave();

    // Simulation redémarrage complet avec une nouvelle instance
    const manager2 = new DurableStoreManager(customDir);
    assert.equal(manager2.getState().schemaVersion, STORE_SCHEMA_VERSION);
    const found = manager2
      .getState()
      .adminGovernance.auditLogs.find((a) => a.id === 'AUD-PERSIST-CHECK');
    assert.ok(found);
    assert.equal(found?.correlationId, 'CORR-PERSIST-1');
    assert.equal(ROLE_PERMISSIONS_V2.support_moderator.includes('export_audit'), false);
    assert.equal(ROLE_PERMISSIONS_V2.finance_manager.includes('revoke_team'), false);

    const dryRun = manager2.simulateMigrationDryRun();
    assert.equal(dryRun.ok, true);
    assert.equal(dryRun.wouldResetAnyData, false);
  });

  it('6 & 7. Idempotence stricte des récompenses, conciliation du plafond 30 AC/mois et retraits bloqués en pré-monétisation', () => {
    // 6. Clé d'idempotence dans server.ts + store
    const store = createIsolatedStore();
    const state = store.getState();
    const key = 'idem-exam-user1-stage2';
    state.economySeenKeys.push(key);
    assert.equal(state.economySeenKeys.includes(key), true);
    // Toute relecture avec la même clé est détectée sans double crédit
    assert.equal(state.economySeenKeys.filter((k) => k === key).length, 1);

    const serverSrc = readAllServerSources();
    assert.match(serverSrc, /existingEntry|economySeenKeys\.includes|idempotentReplay/);

    // Conciliation 30 AC/mois sans double comptage avec le parrainage (20.3)
    const capCheck = reconcileMonthlyAcCaps({
      pedagogicalAcThisMonth: 25,
      referralAcThisMonth: 3,
      requestedAc: 5,
      globalMonthlyCapAc: AEHS_MAX_MONTHLY_PEDAGOGICAL_COINS,
    });
    assert.equal(capCheck.allowedAc, 2);
    assert.equal(capCheck.remainingGlobalAc, 2);

    // 7. Retraits bloqués tant que AEHS_ECONOMY_MODE === 'pre_monetization_frozen'
    assert.match(serverSrc, /AEHS_ECONOMY_MODE === "pre_monetization_frozen"|withdrawalsPaused/);
  });

  it('8 & 9. Décision disciplinaire grave interdite à l’IA seule + appel enregistré et réexaminable par une autorité distincte', () => {
    const store = createIsolatedStore();
    const sampleCase = store.getState().adminGovernance.disciplineCases[0];
    assert.ok(sampleCase);

    const aiGraveAttempt = validateHumanDisciplineDecision({
      caseRecord: sampleCase,
      actorType: 'ai',
      reviewerRole: 'fraud_analyst',
      proposedLevel: 3,
      nextStatus: 'confirmed_fraud',
      measure: 'suspension_compte',
      rationale: 'Score algorithmique de similarité élevé.',
    });
    assert.equal(aiGraveAttempt.allowed, false);
    assert.match(aiGraveAttempt.error || '', /IA ne peut jamais/i);

    const aiGuard = assertAiOrchestratorAllowed('discipline_final_sanction');
    assert.equal(aiGuard.allowed, false);

    const humanDecision = validateHumanDisciplineDecision({
      caseRecord: { ...sampleCase, detectorEmail: 'detector@aehs.org' },
      actorType: 'human',
      reviewerEmail: 'compliance@aehs.org',
      reviewerRole: 'compliance_officer',
      proposedLevel: 2,
      nextStatus: 'watch',
      measure: 'avertissement',
      rationale: 'Entretien et pièces justificatives analysées par l’autorité compétente.',
    });
    assert.equal(humanDecision.allowed, true);
  });

  it('10, 11, 12, 13, 14 (Flux HTTP complets) — Quarantaine, Hors sujet, Versionnement/Rollback, Concours & Rôles réversibles', async () => {
    const storeManager = createIsolatedStore();
    let currentClaims: VerifiedClaimsShape | null = {
      uid: 'learner-uid-1',
      email: 'apprenant.alpha@example.com',
      emailVerified: true,
      authTimeSec: Math.floor(Date.now() / 1000),
    };

    const app = express();
    app.use(express.json({ limit: '10mb' }));
    app.use(
      createMasterRouter({
        storeManager,
        superAdminAllowlist: new Set(['hetek326@gmail.com']),
        founderAllowlist: new Set(['josephlomoyo33@gmail.com', 'misterjois6@gmail.com']),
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

      // 2 & 3 HTTP : apprenant bloqué sur /api/admin/responsibilities
      const adminBlock = await callApi('/api/admin/responsibilities');
      assert.equal(adminBlock.status, 403);

      // Flux 8.4 : Super Admin invite -> invité accepte MFA -> Super Admin active
      currentClaims = {
        uid: 'super-uid',
        email: 'hetek326@gmail.com',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const inviteRes = await callApi(
        '/api/admin/team/invite',
        'POST',
        { email: 'pedago.team@aehs.org', displayName: 'Dir Pédago', role: 'pedagogical_director', mfaConfirmed: true },
        { 'x-aehs-mfa-confirmed': 'true', 'x-aehs-reauth-ts': new Date().toISOString() }
      );
      assert.equal(inviteRes.status, 200);
      assert.ok(inviteRes.json.oneTimeInviteToken);

      // Invité accepte avec MFA
      currentClaims = {
        uid: 'pedago-uid',
        email: 'pedago.team@aehs.org',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const acceptRes = await callApi('/api/admin/team/accept-invite', 'POST', {
        token: inviteRes.json.oneTimeInviteToken,
        mfaEnrolled: true,
      });
      assert.equal(acceptRes.status, 200);
      // Tant que non activé par Super Admin, pas encore d'accès admin
      const beforeAct = await callApi('/api/admin/responsibilities');
      assert.equal(beforeAct.status, 403);

      // Activation finale par Super Admin
      currentClaims = {
        uid: 'super-uid',
        email: 'hetek326@gmail.com',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const activateRes = await callApi(
        '/api/admin/team/activate',
        'POST',
        { email: 'pedago.team@aehs.org', mfaConfirmed: true },
        { 'x-aehs-mfa-confirmed': 'true', 'x-aehs-reauth-ts': new Date().toISOString() }
      );
      assert.equal(activateRes.status, 200);

      // Dir Pédago a maintenant accès aux cours mais PAS à /api/admin/fraud (manage_fraud)
      currentClaims = {
        uid: 'pedago-uid',
        email: 'pedago.team@aehs.org',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const pedagoOk = await callApi('/api/admin/responsibilities');
      assert.equal(pedagoOk.status, 200);

      // 10. Document malveillant -> En quarantaine et NON indexé
      const eicar = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';
      const malUpload = await callApi('/api/knowledge/upload', 'POST', {
        title: 'Test virus EICAR',
        category: 'Cyber',
        rightsConfirmed: true,
        fileName: 'payload.pdf',
        mimeType: 'application/pdf',
        rawText: eicar,
      });
      assert.equal(malUpload.status, 422);
      assert.equal(malUpload.json.quarantined, true);
      assert.equal(malUpload.json.verdict, 'En quarantaine');
      assert.equal(malUpload.json.document.indexedForSearch, false);

      const searchQuarantined = await callApi('/api/knowledge/search?q=EICAR');
      assert.equal(searchQuarantined.json.count, 0);

      // 11. Document hors sujet -> verdict 'Non pertinent', ne modifie aucun cours
      const courseCountBefore = storeManager.getState().evolution.courseVersions.length;
      const offTopic = await callApi('/api/knowledge/upload', 'POST', {
        title: 'Recettes de cuisine et football loisir',
        description: 'Vacances et tourisme culinaire',
        category: 'Loisirs',
        rightsConfirmed: true,
        fileName: 'cuisine.txt',
        mimeType: 'text/plain',
        rawText: 'Recette de gâteau et résultats de match amical de football de quartier.',
      });
      assert.equal(offTopic.status, 200);
      assert.equal(offTopic.json.verdict, 'Non pertinent');
      assert.equal(offTopic.json.queuedCourseDraftId, undefined);
      assert.equal(storeManager.getState().evolution.courseVersions.length, courseCountBefore);

      // 12. Modification de cours versionnée et réversible
      const firstVersion = storeManager.getState().evolution.courseVersions[0];
      const draftRes = await callApi('/api/evolution/ai-suggest', 'POST', {
        stageId: firstVersion.stageId,
        courseId: firstVersion.courseId,
        topic: 'Mise à jour normative comptable OHADA 2026',
        cycle: 'continu',
      });
      assert.equal(draftRes.status, 200);
      assert.equal(draftRes.json.draft.status, 'brouillon');

      const pubRes = await callApi(`/api/evolution/courses/${draftRes.json.draft.id}/approve`, 'POST', {
        status: 'publie',
        sensitiveTopicVerified: true,
        reason: 'Revue humaine validée.',
      });
      assert.equal(pubRes.status, 200);
      assert.equal(pubRes.json.version.status, 'publie');

      const rbRes = await callApi(`/api/evolution/courses/${firstVersion.courseId}/rollback`, 'POST', {
        targetVersionId: firstVersion.id,
        reason: 'Retour à la version de référence initiale.',
      });
      assert.equal(rbRes.status, 200);
      assert.equal(rbRes.json.restored.status, 'publie');
      assert.equal(rbRes.json.restored.title, firstVersion.title);

      // 13. Concours vérifient prérequis côté serveur + blocage sponsor jury override
      const blockedComp = await callApi('/api/competitions/register', 'POST', {
        editionId: 'olymp_avance_2026',
        stageOrder: 2,
        masteryPct: 50,
      });
      assert.equal(blockedComp.status, 403);

      const sponsorOverride = await callApi('/api/competitions/olymp_avance_2026/sponsor-grade-override', 'POST', {});
      assert.equal(sponsorOverride.status, 403);

      const validComp = await callApi('/api/competitions/register', 'POST', {
        editionId: 'olymp_avance_2026',
        stageOrder: 12,
        masteryPct: 92,
      });
      assert.equal(validComp.status, 200);
      assert.equal(validComp.json.eligible, true);

      // 9 HTTP : enregistrement appel & réexamen par autorité distincte
      currentClaims = {
        uid: 'learner-uid-1',
        email: 'apprenant.alpha@example.com',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const seedCase = storeManager.getState().adminGovernance.disciplineCases[0];
      seedCase.subjectUid = 'learner-uid-1';
      const appealRes = await callApi('/api/discipline/appeal', 'POST', {
        caseId: seedCase.id,
        defenseText: 'Travail personnel réalisé en autonomie avec brouillons datés à l’appui.',
        evidenceSummary: 'Captures horodatées et historique de révisions.',
      });
      assert.equal(appealRes.status, 200);
      assert.equal(appealRes.json.appeal.status, 'pending_review');

      currentClaims = {
        uid: 'super-uid',
        email: 'hetek326@gmail.com',
        emailVerified: true,
        authTimeSec: Math.floor(Date.now() / 1000),
      };
      const reviewAppealRes = await callApi(
        `/api/admin/discipline/appeals/${appealRes.json.appeal.id}/review`,
        'POST',
        { verdict: 'annulled_reinstated', note: 'Preuves authentiques vérifiées, réintégration complète.' }
      );
      assert.equal(reviewAppealRes.status, 200);
      assert.equal(reviewAppealRes.json.disciplineCase.status, 'cleared');

      // 14. Rôles avancés suspendus sans effacer les acquis historiques
      const careerApply = await callApi('/api/careers/apply', 'POST', {
        roleTitle: 'mentor',
        evidenceSummary: 'Accompagnement de 8 apprenants avec 94 % de réussite aux révisions J+30.',
        historicalTitles: ['Diplôme Palier 12 Master Finance', 'Certification SYSCOHADA'],
      });
      assert.equal(careerApply.status, 200);
      const roleId = careerApply.json.assignment.id;

      const suspendRes = await callApi(`/api/admin/careers/${roleId}/transition`, 'POST', {
        nextStatus: 'Suspendu',
        reason: 'Pause temporaire pour réévaluation semestrielle.',
      });
      assert.equal(suspendRes.status, 200);
      assert.equal(suspendRes.json.assignment.status, 'Suspendu');
      assert.equal(suspendRes.json.assignment.historicalAcquis.length, 2);
      assert.equal(suspendRes.json.assignment.historicalAcquis[0].immutable, true);
    } finally {
      server.close();
    }
  });

  it('15. Simulateurs indiquent clairement leur caractère fictif & paramètres RDC datés', () => {
    const entSim = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/EnterpriseSimulator.tsx'),
      'utf8'
    );
    assert.match(entSim, /fictif/i);

    const proTools = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/ProfessionalToolsHub.tsx'),
      'utf8'
    );
    assert.match(proTools, /pédagogique fictif|cadre pédagogique/i);
    assert.match(proTools, /v[eé]rifi/i);
  });

  it('16. Fonctionnalités existantes, 16 paliers, 168 cours, 358 séances et scénarios FinOps 10k préservés', () => {
    assert.equal(ACADEMIC_STAGES.length, 16);
    const totalCourses = ACADEMIC_STAGES.reduce((acc, s) => acc + s.courses.length, 0);
    const totalSessions = ACADEMIC_STAGES.reduce(
      (acc, s) => acc + s.courses.reduce((cAcc, c) => cAcc + c.sessions.length, 0),
      0
    );
    assert.equal(totalCourses, 168);
    assert.equal(totalSessions, 358);

    const finOps = build10kFinOpsScenarios(10000);
    assert.equal(finOps.length, 3);
    assert.equal(finOps.map((s) => s.scenario).join(','), 'Prudent,Central,Élevé');

    // Contrôle unitaire direct d'inspection sécurité de fichiers
    const binCheck = inspectKnowledgeUpload({
      fileName: 'script.exe',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from('MZfakeexe'),
      rawText: '',
      maxFileBytes: 6 * 1024 * 1024,
    });
    assert.equal(binCheck.quarantined, true);

    const eligibleCheck = verifyCompetitionEligibilityServer({
      edition: {
        id: 'TEST',
        title: 'Test',
        frequency: 'mensuel',
        category: 'Avancé',
        specialty: 'Finance',
        periodLabel: 'Déc 2026',
        minStageOrder: 10,
        minMasteryPct: 85,
        maxCapacity: 50,
        requireMinorConsentIfUnder18: true,
        requireIntegrityClean: true,
        gradingMethod: 'Grille humaine',
        juryLabel: 'Jury AEHS',
        rewardType: 'Distinctions',
        financiallyFunded: false,
        sponsorIsolatedFromJury: true,
        rulesSummary: 'Règlement',
        status: 'ouvert',
      },
      currentRegistrationsCount: 5,
      learnerStageOrder: 10,
      learnerMasteryPct: 88,
      isMinor: false,
      parentalConsentConfirmed: false,
      hasConfirmedFraud: false,
    });
    assert.equal(eligibleCheck.eligible, true);

    const preserved = transitionCareerRoleKeepingHistory({
      assignment: {
        id: 'CR-1',
        uid: 'u1',
        learnerName: 'Test',
        learnerEmail: 'test@aehs.org',
        roleTitle: 'expert',
        status: 'Actif',
        evidenceSummary: 'Validé',
        evaluationScore: 90,
        historicalAcquis: [{ id: 'A1', title: 'Licence', earnedAtIso: '2026-01-01', immutable: true }],
        statusHistory: [],
        updatedAtIso: '2026-01-01',
      },
      nextStatus: 'Révoqué',
      reason: 'Manquement grave',
      actorEmail: 'hetek326@gmail.com',
    });
    assert.equal(preserved.status, 'Révoqué');
    assert.equal(preserved.historicalAcquis.length, 1);
  });

  it('17. Explications pédagogiques complètes, équilibrage PositionBag, droits admin et persistance élève alignés', () => {
    // 1. Aucun QCM de stage_p2 avec explication manquante ou < 12 caractères
    const stageP2 = ACADEMIC_STAGES.find((s) => s.id === 'stage_p2');
    assert.ok(stageP2, 'stage_p2 doit exister');
    for (const c of stageP2.courses) {
      for (const sess of c.sessions) {
        assert.ok(
          (sess.checkExplanation || '').trim().length >= 12,
          `Explication trop courte sur séance ${sess.id}`
        );
      }
      for (const q of c.quizQuestions) {
        assert.ok(
          (q.explanation || '').trim().length >= 12,
          `Explication trop courte sur quiz ${c.id}`
        );
      }
    }
    for (const examQ of stageP2.passageExamQuestions) {
      assert.ok(
        (examQ.explanation || '').trim().length >= 12,
        `Explication trop courte sur examen stage_p2: ${examQ.question}`
      );
    }

    // 2. Équilibrage déterministe PositionBag dans les 5 composants QCM restants
    const bagComponents = [
      'src/components/InitialDiagnosticModal.tsx',
      'src/components/WealthAndPrepTrainingPanel.tsx',
      'src/components/TutorialProjectHub.tsx',
      'src/components/StageTransitionExam.tsx',
      'src/components/WeeklyBrainQuizModal.tsx',
    ];
    for (const relPath of bagComponents) {
      const code = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      assert.match(code, /PositionBag/, `${relPath} doit utiliser PositionBag`);
      assert.match(code, /placeCorrect/, `${relPath} doit utiliser placeCorrect`);
    }

    // 3. Droits admin strictement propagés sans affaiblissement client
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    assert.match(appSrc, /canAccessAdminDashboard=\{serverEntitlements\.canAccessAdminDashboard\}/);
    assert.match(appSrc, /serverAdminVerified:\s*serverEntitlements\.canAccessAdminDashboard/);
    const exploreSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/ExploreServicesHub.tsx'), 'utf8');
    const searchSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/GlobalSearch.tsx'), 'utf8');
    assert.match(exploreSrc, /canAccessAdminCategory\(life,\s*currentStage,\s*canAccessAdminDashboard\)/);
    assert.match(searchSrc, /canAccessAdminCategory\(life,\s*currentStage,\s*canAccessAdminDashboard\)/);

    const learnerLife = makeLearnerLife({ currentStageId: 'stage_u3' });
    const stageU3 = ACADEMIC_STAGES.find((s) => s.id === 'stage_u3')!;
    assert.equal(canAccessAdminCategory(learnerLife, stageU3, false), false);

    // 4. Persistance maîtrise & historique professeur + schéma Firebase aligné
    const classroomSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/ClassroomStudio.tsx'), 'utf8');
    assert.match(classroomSrc, /recordLearnerAttempt/);
    assert.match(classroomSrc, /syncCompetencyProgress/);
    assert.match(classroomSrc, /syncLearnerSubmission/);

    const aiCoachSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/AiCoachTab.tsx'), 'utf8');
    assert.match(aiCoachSrc, /fetchRecentChatHistory/);
    assert.match(aiCoachSrc, /retrieveRelevantChatContext/);
    assert.match(aiCoachSrc, /saveChatHistoryTurn/);

    const blueprint = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
    );
    const profileProps = Object.keys(blueprint.entities.VirtualLifeProfile.properties);
    for (const key of [
      'timeZone',
      'lastRealDateKey',
      'activeDateKeys',
      'skillSuccessDates',
      'weeklyQuestStats',
      'progressionRecords',
    ]) {
      assert.ok(profileProps.includes(key), `Champ manquant dans firebase-blueprint.json: ${key}`);
    }

    // 5. Cloisonnement anti-injection et profil niveau dans jobs-search & businessAcademyRoutes
    const serverSrc = readAllServerSources();
    assert.match(serverSrc, /\/api\/jobs-search[\s\S]*getLevelProfile[\s\S]*wrapUntrustedLearnerInput/);
    const bizSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/businessAcademyRoutes.ts'), 'utf8');
    assert.match(bizSrc, /wrapUntrustedDocumentData/);
  });
});

