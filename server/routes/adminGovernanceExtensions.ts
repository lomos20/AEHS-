import express from 'express';
import crypto from 'node:crypto';
import {
  AEHS_CAPITAL_MODEL,
  type AdminAuditEntry,
  type AdminInviteRecord,
  type AdminTeamMember,
  type AdminTeamRole,
} from '../../src/config/aehsEconomy.ts';
import {
  ADMIN_ORG_POSITIONS,
  BUREAU_ADMINISTRATION_ROLES,
  checkCandidateRoleEligibility,
  computeAdminPayrollEquilibrium,
  getUltraHardTestQuestionsForRole,
  gradeAdminUltraHardTest,
  isNonPermanentDefaultRole,
  type CandidateEligibilitySnapshot,
} from '../../src/config/adminGovernancePositions.ts';
import type {
  AdminEffortMetricRecord,
  AdminRecruitmentApplication,
  AdminRecruitmentBallot,
  DurableStoreManager,
  UserActivitySurveillanceEntry,
} from '../persistentStore.ts';
import {
  assignSeatMetadataForInvite,
  checkRecentReauthAndMfa,
  hashInviteToken,
  resolveServerAdminAccess,
} from '../securityAndEngines.ts';
import {
  extractBearerToken,
  saveInviteToFirestore,
  saveTeamMemberToFirestore,
} from '../services/adminFirestoreSync.ts';

export interface GovernanceExtensionsDeps {
  storeManager: DurableStoreManager;
  superAdminAllowlist: Set<string>;
  allDelegableRoles: Set<Exclude<AdminTeamRole, 'super_admin'>>;
  verifyFirebaseIdToken: (
    req: express.Request
  ) => Promise<{ uid: string; email: string; emailVerified: boolean; authTimeSec: number } | null>;
  cleanString: (val: unknown, maxLen?: number, fallback?: string) => string;
  checkAiRateLimit: express.RequestHandler;
  runGeminiInteraction: (opts: {
    input: unknown;
    systemInstruction?: string;
    thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
    jsonSchema?: Record<string, unknown>;
  }) => Promise<{ text: string; provider?: string; model?: string }>;
  appendAuditLog: (
    entry: Omit<AdminAuditEntry, 'id' | 'createdAtIso'>
  ) => AdminAuditEntry;
}

function computeTotalTreasuryUsd(store: ReturnType<DurableStoreManager['getState']>): number {
  const baseCapital = AEHS_CAPITAL_MODEL.launchCapitalUsd;
  const partnerSum = (store.partners?.sponsors || [])
    .filter((s) => s.active)
    .reduce((acc, s) => acc + Math.max(0, Number(s.budgetCommittedUsd) || 0), 0);
  const aiCost = Math.max(0, Number(store.adminGovernance?.aiBenefitsCostUsd) || 0);
  return Math.max(0, Math.round((baseCapital + partnerSum - aiCost) * 100) / 100);
}

function evaluateRetentionFromMetrics(
  role: Exclude<AdminTeamRole, 'super_admin'>,
  m: Pick<
    AdminEffortMetricRecord,
    'reviewsOrActionsCount' | 'slaPct' | 'errorRatePct' | 'activeDaysThisMonth'
  >,
  integrityClean: boolean
): {
  effortPct: number;
  retentionStatus: AdminEffortMetricRecord['retentionStatus'];
  retentionNotes: string[];
} {
  const charter = ADMIN_ORG_POSITIONS[role] || ADMIN_ORG_POSITIONS.support_moderator;
  const crit = charter.retentionCriteria;

  const actionsRatio = Math.min(1, m.reviewsOrActionsCount / Math.max(1, crit.minMonthlyReviewsOrActions));
  const slaRatio = Math.min(1, m.slaPct / Math.max(1, crit.minSlaPct));
  const daysRatio = Math.min(1, m.activeDaysThisMonth / Math.max(1, crit.minActiveDaysPerMonth));
  const errorPenalty = m.errorRatePct > crit.maxErrorRatePct ? Math.min(30, (m.errorRatePct - crit.maxErrorRatePct) * 5) : 0;

  const effortPct = Math.max(
    0,
    Math.min(100, Math.round((actionsRatio * 0.4 + slaRatio * 0.35 + daysRatio * 0.25) * 100 - errorPenalty))
  );

  const notes: string[] = [];
  if (m.reviewsOrActionsCount < crit.minMonthlyReviewsOrActions) {
    notes.push(`Dossiers/actions (${m.reviewsOrActionsCount}/${crit.minMonthlyReviewsOrActions}) sous le minimum mensuel.`);
  }
  if (m.slaPct < crit.minSlaPct) {
    notes.push(`SLA (${m.slaPct}% < ${crit.minSlaPct}% requis).`);
  }
  if (m.errorRatePct > crit.maxErrorRatePct) {
    notes.push(`Taux d’erreur (${m.errorRatePct}% > ${crit.maxErrorRatePct}% max).`);
  }
  if (m.activeDaysThisMonth < crit.minActiveDaysPerMonth) {
    notes.push(`Présence active (${m.activeDaysThisMonth}/${crit.minActiveDaysPerMonth} j/mois).`);
  }
  if (!integrityClean) {
    notes.push('Manquement d’intégrité détecté : risque de révocation immédiate.');
  }

  let retentionStatus: AdminEffortMetricRecord['retentionStatus'] = 'conforme';
  if (!integrityClean || effortPct < 55 || notes.length >= 3) {
    retentionStatus = 'risque_revocation';
  } else if (effortPct < 80 || notes.length > 0) {
    retentionStatus = 'avertissement';
  }

  if (notes.length === 0) {
    notes.push('Critères de maintien en poste pleinement respectés.');
  }

  return { effortPct, retentionStatus, retentionNotes: notes };
}

function tallyRecruitmentChamberBallots(
  ballots: AdminRecruitmentBallot[],
  eligibleCount: number
): {
  pourPct: number;
  contrePct: number;
  neutrePct: number;
  majority: 'pour' | 'contre' | 'neutre';
  allVoted: boolean;
} {
  let pourW = 0;
  let contreW = 0;
  let neutreW = 0;
  for (const b of ballots) {
    const w = Math.max(1, Math.min(100, b.weightSnapshot || 5));
    if (b.choice === 'pour') pourW += w;
    else if (b.choice === 'contre') contreW += w;
    else neutreW += w;
  }
  const total = pourW + contreW + neutreW;
  const pourPct = total > 0 ? Math.round((pourW / total) * 1000) / 10 : 0;
  const contrePct = total > 0 ? Math.round((contreW / total) * 1000) / 10 : 0;
  const neutrePct = total > 0 ? Math.max(0, Math.round((100 - pourPct - contrePct) * 10) / 10) : 100;
  let majority: 'pour' | 'contre' | 'neutre' = 'neutre';
  if (pourW > contreW && pourW > neutreW) majority = 'pour';
  else if (contreW > pourW && contreW > neutreW) majority = 'contre';
  const allVoted = eligibleCount > 0 && ballots.length >= eligibleCount;
  return { pourPct, contrePct, neutrePct, majority, allVoted };
}

export function attachGovernanceExtensionRoutes(
  router: express.Router,
  deps: GovernanceExtensionsDeps
): void {
  const {
    storeManager,
    superAdminAllowlist,
    allDelegableRoles,
    verifyFirebaseIdToken,
    cleanString,
    checkAiRateLimit,
    runGeminiInteraction,
    appendAuditLog,
  } = deps;

  const getStore = () => storeManager.getState();

  const resolveAdmin = (
    claims: { uid: string; email: string; emailVerified: boolean; authTimeSec: number } | null
  ) =>
    resolveServerAdminAccess({
      email: claims?.email,
      emailVerified: claims?.emailVerified,
      superAdminAllowlist: Array.from(superAdminAllowlist),
      teamMembers: getStore().adminGovernance.teamMembers,
    });

  // 1. Organigramme complet : Bureau d'Administration + Postes Permanents & Non Permanents + Équilibre Paie
  router.get('/api/admin/positions', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const access = resolveAdmin(claims);
    const store = getStore();
    const charters = Object.values(ADMIN_ORG_POSITIONS);

    const basePayload = {
      success: true,
      bureauRoles: BUREAU_ADMINISTRATION_ROLES,
      charters,
      permanentRoles: charters.filter((c) => c.role !== 'super_admin' && c.seatCategory === 'permanent'),
      nonPermanentRoles: charters.filter((c) => c.seatCategory === 'non_permanent'),
    };

    if (!access.canAccessAdmin) {
      return res.json(basePayload);
    }

    const activeMembers = store.adminGovernance.teamMembers.filter(
      (m) => m.active && m.status !== 'revoked'
    );
    const effortMap = store.adminGovernance.adminEffortMetrics || {};
    const payrollEquilibrium = computeAdminPayrollEquilibrium({
      totalTreasuryUsd: computeTotalTreasuryUsd(store),
      members: activeMembers.map((m) => {
        const eff = effortMap[m.email.toLowerCase()];
        return {
          email: m.email,
          displayName: m.displayName,
          role: m.role,
          seatType: m.seatType,
          effortPct: eff?.effortPct ?? 0,
          retentionStatus: eff?.retentionStatus ?? 'conforme',
        };
      }),
    });

    return res.json({
      ...basePayload,
      teamMembers: store.adminGovernance.teamMembers,
      effortMetrics: effortMap,
      payrollEquilibrium,
    });
  });

  // 2. Suivi des efforts admin & calcul équilibre salarial vs trésorerie
  router.post('/api/admin/effort/record', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const access = resolveAdmin(claims);
    if (
      !claims ||
      !access.canAccessAdmin ||
      (!access.isSuperAdmin &&
        !access.permissions.includes('manage_hr') &&
        !access.permissions.includes('manage_controls'))
    ) {
      return res.status(403).json({
        success: false,
        error: 'Permission manage_hr, manage_controls ou Super Admin requise.',
      });
    }

    const targetEmail = cleanString(req.body?.email, 120, '').toLowerCase();
    if (!targetEmail) {
      return res.status(400).json({ success: false, error: 'Email du membre requis.' });
    }
    if (!access.isSuperAdmin && targetEmail === claims.email.toLowerCase()) {
      return res.status(403).json({
        success: false,
        error: 'Auto-évaluation bloquée : un tiers habilité doit valider vos KPI d’effort.',
      });
    }

    const store = getStore();
    const member = store.adminGovernance.teamMembers.find(
      (m) => m.email.toLowerCase() === targetEmail && m.status !== 'revoked'
    );
    if (!member) {
      return res.status(404).json({ success: false, error: 'Membre d’administration introuvable.' });
    }

    const reviewsOrActionsCount = Math.max(0, Math.min(5000, Math.round(Number(req.body?.reviewsOrActionsCount) || 0)));
    const votesCastCount = Math.max(0, Math.min(500, Math.round(Number(req.body?.votesCastCount) || 0)));
    const slaPct = Math.max(0, Math.min(100, Math.round(Number(req.body?.slaPct) || 0)));
    const errorRatePct = Math.max(0, Math.min(100, Math.round(Number(req.body?.errorRatePct) || 0)));
    const activeDaysThisMonth = Math.max(0, Math.min(31, Math.round(Number(req.body?.activeDaysThisMonth) || 0)));
    const integrityClean = req.body?.integrityClean !== false;

    const evaluated = evaluateRetentionFromMetrics(
      member.role,
      { reviewsOrActionsCount, slaPct, errorRatePct, activeDaysThisMonth },
      integrityClean
    );

    const record: AdminEffortMetricRecord = {
      email: member.email,
      displayName: member.displayName,
      role: member.role,
      reviewsOrActionsCount,
      votesCastCount,
      slaPct,
      errorRatePct,
      activeDaysThisMonth,
      effortPct: evaluated.effortPct,
      retentionStatus: evaluated.retentionStatus,
      retentionNotes: evaluated.retentionNotes,
      updatedAtIso: new Date().toISOString(),
    };

    store.adminGovernance.adminEffortMetrics[targetEmail] = record;
    appendAuditLog({
      actorEmail: claims.email,
      actorRole: access.role || 'hr_talent_director',
      action: 'ADMIN_EFFORT_RETENTION_RECORDED',
      target: `effort/${targetEmail}`,
      nextValue: `effort:${record.effortPct}% | ${record.retentionStatus}`,
      reason: evaluated.retentionNotes[0] || 'Mise à jour KPI mensuelle.',
      result: 'success',
    });
    await storeManager.enqueueSave();

    return res.json({ success: true, metric: record });
  });

  router.get('/api/admin/payroll/equilibrium', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const access = resolveAdmin(claims);
    if (!claims || !access.canAccessAdmin) {
      return res.status(403).json({ success: false, error: 'Accès administrateur requis.' });
    }
    const store = getStore();
    const activeMembers = store.adminGovernance.teamMembers.filter(
      (m) => m.active && m.status !== 'revoked'
    );
    const effortMap = store.adminGovernance.adminEffortMetrics || {};
    const overrideTreasury = Number(req.query?.simulateTreasuryUsd);
    const totalTreasuryUsd =
      Number.isFinite(overrideTreasury) && overrideTreasury >= 0
        ? overrideTreasury
        : computeTotalTreasuryUsd(store);

    const payroll = computeAdminPayrollEquilibrium({
      totalTreasuryUsd,
      members: activeMembers.map((m) => {
        const eff = effortMap[m.email.toLowerCase()];
        return {
          email: m.email,
          displayName: m.displayName,
          role: m.role,
          seatType: m.seatType,
          effortPct: eff?.effortPct ?? 0,
          retentionStatus: eff?.retentionStatus ?? 'conforme',
        };
      }),
    });
    return res.json({ success: true, payroll });
  });

  // 3. Promotion d'un membre Non Permanent méritant -> Membre Permanent (Super Admin uniquement)
  router.post('/api/admin/team/promote-permanent', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const access = resolveAdmin(claims);
    if (!claims || !access.isSuperAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Seul le Super Administrateur peut promouvoir un membre Non Permanent au rang Permanent.',
      });
    }
    const reauth = checkRecentReauthAndMfa({
      authTimeSec: claims.authTimeSec,
      reauthHeaderIso: typeof req.headers['x-aehs-reauth-ts'] === 'string' ? req.headers['x-aehs-reauth-ts'] : undefined,
      mfaConfirmed: req.body?.mfaConfirmed === true || req.headers['x-aehs-mfa-confirmed'] === 'true',
    });
    if (!reauth.ok) {
      return res.status(428).json({ success: false, error: reauth.reason });
    }

    const email = cleanString(req.body?.email, 120, '').toLowerCase();
    const targetRoleRaw = cleanString(req.body?.targetRole, 50, '') as Exclude<AdminTeamRole, 'super_admin'>;
    const store = getStore();
    const member = store.adminGovernance.teamMembers.find(
      (m) => m.email.toLowerCase() === email && m.active && m.status !== 'revoked'
    );
    if (!member) {
      return res.status(404).json({ success: false, error: 'Membre actif introuvable.' });
    }

    const nextRole = targetRoleRaw && allDelegableRoles.has(targetRoleRaw) ? targetRoleRaw : member.role;
    if (isNonPermanentDefaultRole(nextRole)) {
      return res.status(400).json({
        success: false,
        error: `Le poste « ${nextRole} » est strictement non permanent (assistant/collaborateur). Affectez un poste de cadre permanent pour la promotion.`,
      });
    }

    const prevSeat = `${member.role}:${member.seatType || 'non_permanent'}`;
    member.role = nextRole;
    member.seatType = 'permanent';
    member.voteWeight = Math.max(10, member.voteWeight || 10);
    member.voteWeightUpdatedAtIso = new Date().toISOString();

    const bearer = extractBearerToken(req);
    if (bearer) {
      await saveTeamMemberToFirestore(bearer, member).catch(() => {});
    }

    appendAuditLog({
      actorEmail: claims.email,
      actorRole: 'super_admin',
      action: 'TEAM_PROMOTED_TO_PERMANENT',
      target: `team/${member.email}`,
      previousValue: prevSeat,
      nextValue: `${member.role}:permanent`,
      reason: cleanString(req.body?.reason, 220, 'Promotion au rang de membre Permanent après excellence vérifiée.'),
      result: 'success',
    });
    await storeManager.enqueueSave();
    return res.json({ success: true, member });
  });

  // 4. Évaluation IA des capacités d'un utilisateur & propositions de postes admin
  router.post('/api/admin-recruitment/ai-evaluate', checkAiRateLimit, async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !claims.emailVerified) {
      return res.status(401).json({ success: false, error: 'Authentification Google requise.' });
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const store = getStore();
    const hasConfirmedFraud = store.adminGovernance.disciplineCases.some(
      (c) =>
        (c.subjectUid === claims.uid || c.subjectEmail?.toLowerCase() === claims.email.toLowerCase()) &&
        c.status === 'confirmed_fraud'
    );

    const snap: CandidateEligibilitySnapshot = {
      stageOrder: Math.max(1, Math.min(16, Math.round(Number(body.stageOrder) || 1))),
      masteryPct: Math.max(0, Math.min(100, Math.round(Number(body.masteryPct) || 0))),
      completedCoursesCount: Math.max(0, Math.round(Number(body.completedCoursesCount) || 0)),
      passedJuriesCount: Math.max(0, Math.round(Number(body.passedJuriesCount) || 0)),
      inefficiencyPoints: Math.max(0, Math.round(Number(body.inefficiencyPoints) || 0)),
      demotionCount: Math.max(0, Math.round(Number(body.demotionCount) || 0)),
      completedAdminPrepIds: Array.isArray(body.completedAdminPrepIds)
        ? body.completedAdminPrepIds.map((x) => cleanString(x, 40)).filter(Boolean)
        : [],
      hasConfirmedFraud,
      isMinorProtected: body.isMinorProtected === true,
    };

    const evaluations = Array.from(allDelegableRoles).map((role) => {
      const charter = ADMIN_ORG_POSITIONS[role];
      const check = checkCandidateRoleEligibility(role, snap);
      return {
        role,
        title: charter.title,
        seatCategory: charter.seatCategory,
        isBureauMember: charter.isBureauMember,
        fixedSalaryEligible: charter.compensationPolicy.fixedSalaryEligible,
        ...check,
      };
    });

    const eligibleProposals = evaluations
      .filter((e) => e.eligible)
      .sort((a, b) => b.fitScorePct - a.fitScorePct);

    const nearReady = evaluations
      .filter((e) => !e.eligible)
      .sort((a, b) => b.fitScorePct - a.fitScorePct)
      .slice(0, 4);

    let aiSummary =
      eligibleProposals.length > 0
        ? `L’IA d’évaluation confirme votre éligibilité exceptionnelle pour ${eligibleProposals.length} poste(s) administratif(s) : ${eligibleProposals.slice(0, 3).map((p) => p.title).join(', ')}. En acceptant une proposition, votre dossier passera par le vote des Non Permanents, le test ultra-difficile, le vote des Permanents et la décision finale du Super Administrateur.`
        : `Profil prometteur en construction (Palier ${snap.stageOrder}, Maîtrise ${snap.masteryPct}%, ${snap.completedAdminPrepIds.length} stage(s) préparatoire(s) validé(s)). Complétez les prérequis stricts et le parcours séquentiel préparatoire pour débloquer une proposition d’embauche administrative.`;

    if (process.env.GEMINI_API_KEY && body.includeLiveAiCommentary === true) {
      try {
        const prompt = `Évalue en 3 phrases précises l'aptitude administrative de ce profil AEHS : Palier ${snap.stageOrder}/16, maîtrise ${snap.masteryPct}%, ${snap.completedCoursesCount} cours validés, ${snap.passedJuriesCount} jurys, ${snap.inefficiencyPoints} pts d'inefficacité, ${snap.completedAdminPrepIds.length}/8 stages préparatoires admin. Postes éligibles : ${eligibleProposals.map((p) => p.title).join(' ; ') || 'Aucun pour le moment'}.`;
        const aiRes = await runGeminiInteraction({
          input: prompt,
          thinkingLevel: 'low',
        });
        if (aiRes.text) {
          aiSummary = cleanString(aiRes.text, 650, aiSummary);
        }
      } catch {
        // Keep deterministic server summary on AI upstream error
      }
    }

    return res.json({
      success: true,
      snapshot: snap,
      eligibleProposals,
      nearReadyRoles: nearReady,
      allEvaluations: evaluations,
      aiSummary,
    });
  });

  // 5. Dépôt officiel d'une candidature (CV + Motivation ou acceptation d'une proposition IA)
  router.post('/api/admin-recruitment/apply', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !claims.emailVerified) {
      return res.status(401).json({ success: false, error: 'Authentification Google vérifiée requise.' });
    }
    const email = claims.email.toLowerCase();
    if (superAdminAllowlist.has(email)) {
      return res.status(400).json({ success: false, error: 'Le Super Administrateur ne postule pas.' });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const targetRole = cleanString(body.targetRole, 50, '') as Exclude<AdminTeamRole, 'super_admin'>;
    if (!allDelegableRoles.has(targetRole)) {
      return res.status(400).json({ success: false, error: 'Poste administratif ciblé invalide.' });
    }

    const cvSummary = cleanString(body.cvSummary, 4000, '');
    const motivationLetter = cleanString(body.motivationLetter, 4000, '');
    if (cvSummary.length < 80 || motivationLetter.length < 80) {
      return res.status(400).json({
        success: false,
        error: 'Le CV synthétique et la lettre de motivation doivent contenir au moins 80 caractères chacun.',
      });
    }

    const store = getStore();
    const hasConfirmedFraud = store.adminGovernance.disciplineCases.some(
      (c) => (c.subjectUid === claims.uid || c.subjectEmail?.toLowerCase() === email) && c.status === 'confirmed_fraud'
    );

    const snap: CandidateEligibilitySnapshot = {
      stageOrder: Math.max(1, Math.min(16, Math.round(Number(body.stageOrder) || 1))),
      masteryPct: Math.max(0, Math.min(100, Math.round(Number(body.masteryPct) || 0))),
      completedCoursesCount: Math.max(0, Math.round(Number(body.completedCoursesCount) || 0)),
      passedJuriesCount: Math.max(0, Math.round(Number(body.passedJuriesCount) || 0)),
      inefficiencyPoints: Math.max(0, Math.round(Number(body.inefficiencyPoints) || 0)),
      demotionCount: Math.max(0, Math.round(Number(body.demotionCount) || 0)),
      completedAdminPrepIds: Array.isArray(body.completedAdminPrepIds)
        ? body.completedAdminPrepIds.map((x) => cleanString(x, 40)).filter(Boolean)
        : [],
      hasConfirmedFraud,
      isMinorProtected: body.isMinorProtected === true,
    };

    const eligibility = checkCandidateRoleEligibility(targetRole, snap);
    if (!eligibility.eligible) {
      return res.status(403).json({
        success: false,
        error: 'Critères ultra-stricts non remplis pour ce poste administratif.',
        unmetRules: eligibility.unmetRules,
      });
    }

    const duplicate = store.adminGovernance.recruitmentApplications.find(
      (a) =>
        a.applicantEmail.toLowerCase() === email &&
        a.targetRole === targetRole &&
        (a.status === 'non_permanent_vote' ||
          a.status === 'ultra_hard_test' ||
          a.status === 'permanent_vote' ||
          a.status === 'super_admin_decision')
    );
    if (duplicate) {
      return res.status(409).json({
        success: false,
        error: `Une candidature active existe déjà pour ce poste (étape actuelle : ${duplicate.status}).`,
        application: duplicate,
      });
    }

    const nowIso = new Date().toISOString();
    const app: AdminRecruitmentApplication = {
      id: `REC-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex')}`,
      applicantUid: claims.uid,
      applicantEmail: email,
      applicantName: cleanString(body.applicantName, 80, email.split('@')[0] || 'Candidat'),
      targetRole,
      source: body.source === 'ai_proposal_accepted' ? 'ai_proposal_accepted' : 'direct_application',
      aiCapacityScorePct: eligibility.fitScorePct,
      aiProposalSummary: cleanString(body.aiProposalSummary, 400, '') || undefined,
      cvSummary,
      motivationLetter,
      eligibilitySnapshot: {
        stageOrder: snap.stageOrder,
        masteryPct: snap.masteryPct,
        completedCoursesCount: snap.completedCoursesCount,
        passedJuriesCount: snap.passedJuriesCount,
        inefficiencyPoints: snap.inefficiencyPoints,
        completedAdminPrepIds: snap.completedAdminPrepIds,
      },
      status: 'non_permanent_vote',
      nonPermanentBallots: [],
      permanentBallots: [],
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    store.adminGovernance.recruitmentApplications.unshift(app);
    store.adminGovernance.userActivitySurveillance.unshift({
      id: `ACT-${Date.now().toString(36).toUpperCase()}`,
      uid: claims.uid,
      email,
      learnerName: app.applicantName,
      stageId: cleanString(body.stageId, 40, `stage_${snap.stageOrder}`),
      stageOrder: snap.stageOrder,
      category: 'recruitment',
      action: 'CANDIDATURE_ADMIN_DEPOSEE',
      detail: `${app.targetRole} (${app.source}) — en attente du vote des Non Permanents`,
      inefficiencyPoints: snap.inefficiencyPoints,
      riskFlag: 'normal',
      createdAtIso: nowIso,
    });
    store.adminGovernance.userActivitySurveillance = store.adminGovernance.userActivitySurveillance.slice(0, 500);

    appendAuditLog({
      actorEmail: email,
      actorRole: 'support_moderator',
      action: 'ADMIN_RECRUITMENT_APPLIED',
      target: `recruitment/${app.id}`,
      nextValue: `${app.targetRole} -> non_permanent_vote`,
      reason: app.source === 'ai_proposal_accepted' ? 'Proposition IA acceptée par le candidat.' : 'Candidature directe CV + Motivation.',
      result: 'success',
    });
    await storeManager.enqueueSave();

    return res.json({ success: true, application: app });
  });

  // 6. Liste des candidatures admin
  router.get('/api/admin-recruitment/applications', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !claims.emailVerified) {
      return res.status(401).json({ success: false, error: 'Authentification Google requise.' });
    }
    const access = resolveAdmin(claims);
    const all = getStore().adminGovernance.recruitmentApplications;
    if (access.canAccessAdmin) {
      return res.json({ success: true, applications: all, callerRole: access.role, isSuperAdmin: access.isSuperAdmin });
    }
    const own = all.filter((a) => a.applicantEmail.toLowerCase() === claims.email.toLowerCase());
    return res.json({ success: true, applications: own, callerRole: null, isSuperAdmin: false });
  });

  // 7. Vote par chambre (1: Non Permanents | 3: Permanents ; Super Admin ne vote pas)
  router.post('/api/admin-recruitment/:id/vote', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const access = resolveAdmin(claims);
    if (!claims || !access.canAccessAdmin) {
      return res.status(403).json({ success: false, error: 'Accès administrateur requis.' });
    }
    if (access.isSuperAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Le Super Administrateur ne vote pas en chambre : il rend la décision finale après le vote des Permanents.',
      });
    }

    const store = getStore();
    const app = store.adminGovernance.recruitmentApplications.find((a) => a.id === req.params.id);
    if (!app) return res.status(404).json({ success: false, error: 'Dossier de candidature introuvable.' });

    const voterEmail = claims.email.toLowerCase();
    if (app.applicantEmail.toLowerCase() === voterEmail) {
      return res.status(403).json({ success: false, error: 'Conflit d’intérêts : vous ne pouvez pas voter sur votre propre candidature.' });
    }

    const member = store.adminGovernance.teamMembers.find(
      (m) => m.email.toLowerCase() === voterEmail && m.active && m.status !== 'revoked'
    );
    if (!member) {
      return res.status(403).json({ success: false, error: 'Votre siège administrateur doit être actif pour voter.' });
    }
    const memberSeat: 'permanent' | 'non_permanent' = member.seatType === 'permanent' ? 'permanent' : 'non_permanent';

    const rawChoice = cleanString(req.body?.choice, 16, '').toLowerCase();
    if (rawChoice !== 'pour' && rawChoice !== 'contre' && rawChoice !== 'neutre') {
      return res.status(400).json({ success: false, error: 'Choix invalide (pour, contre, neutre).' });
    }
    const choice = rawChoice as 'pour' | 'contre' | 'neutre';
    const comment = cleanString(req.body?.comment, 300, '');
    const closeChamberIfReady = req.body?.closeChamber === true;
    const nowIso = new Date().toISOString();

    const activeNonPermanents = store.adminGovernance.teamMembers.filter(
      (m) => m.active && m.status !== 'revoked' && (m.seatType || 'permanent') === 'non_permanent'
    );
    const activePermanents = store.adminGovernance.teamMembers.filter(
      (m) => m.active && m.status !== 'revoked' && m.seatType === 'permanent'
    );

    const ballot: AdminRecruitmentBallot = {
      voterEmail: member.email,
      voterName: member.displayName,
      voterRole: member.role,
      seatType: memberSeat,
      weightSnapshot: Math.max(1, Math.min(100, member.voteWeight ?? (memberSeat === 'permanent' ? 10 : 5))),
      choice,
      comment: comment || undefined,
      castAtIso: nowIso,
    };

    if (app.status === 'non_permanent_vote') {
      const noNonPermanentsYet = activeNonPermanents.length === 0;
      if (memberSeat !== 'non_permanent' && !noNonPermanentsYet) {
        return res.status(403).json({
          success: false,
          error: 'Étape 1 réservée exclusivement au vote des membres Non Permanents.',
        });
      }
      const idx = app.nonPermanentBallots.findIndex((b) => b.voterEmail.toLowerCase() === voterEmail);
      if (idx >= 0) app.nonPermanentBallots[idx] = ballot;
      else app.nonPermanentBallots.push(ballot);

      if (noNonPermanentsYet) {
        app.nonPermanentQuorumBypassNote = 'Aucun membre Non Permanent actif : quorum délégué exceptionnel à la chambre permanente.';
      }

      const eligibleCount = noNonPermanentsYet ? Math.max(1, activePermanents.length) : activeNonPermanents.length;
      const tally = tallyRecruitmentChamberBallots(app.nonPermanentBallots, eligibleCount);
      if (tally.allVoted || (closeChamberIfReady && app.nonPermanentBallots.length > 0)) {
        if (tally.majority === 'pour') {
          app.nonPermanentOutcome = 'approved';
          app.status = 'ultra_hard_test';
        } else {
          app.nonPermanentOutcome = 'rejected';
          app.status = 'rejected_non_permanent';
        }
      }
    } else if (app.status === 'permanent_vote') {
      if (memberSeat !== 'permanent') {
        return res.status(403).json({
          success: false,
          error: 'Étape 3 réservée exclusivement au vote des membres Permanents.',
        });
      }
      const idx = app.permanentBallots.findIndex((b) => b.voterEmail.toLowerCase() === voterEmail);
      if (idx >= 0) app.permanentBallots[idx] = ballot;
      else app.permanentBallots.push(ballot);

      const tally = tallyRecruitmentChamberBallots(app.permanentBallots, Math.max(1, activePermanents.length));
      if (tally.allVoted || (closeChamberIfReady && app.permanentBallots.length > 0)) {
        if (tally.majority === 'pour') {
          app.permanentOutcome = 'approved';
          app.status = 'super_admin_decision';
        } else {
          app.permanentOutcome = 'rejected';
          app.status = 'rejected_permanent';
        }
      }
    } else {
      return res.status(400).json({
        success: false,
        error: `Ce dossier est à l’étape « ${app.status} » et n’accepte pas de vote de chambre actuellement.`,
      });
    }

    app.updatedAtIso = nowIso;
    appendAuditLog({
      actorEmail: claims.email,
      actorRole: member.role,
      action: 'ADMIN_RECRUITMENT_VOTE_CAST',
      target: `recruitment/${app.id}`,
      nextValue: `${choice} -> status:${app.status}`,
      reason: comment || 'Vote de recrutement enregistré.',
      result: 'success',
    });
    await storeManager.enqueueSave();
    return res.json({ success: true, application: app });
  });

  // 8. Test ultra-difficile spécifique au poste (Étape 2, entre vote Non Permanent et vote Permanent)
  router.get('/api/admin-recruitment/:id/test', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !claims.emailVerified) {
      return res.status(401).json({ success: false, error: 'Authentification requise.' });
    }
    const app = getStore().adminGovernance.recruitmentApplications.find((a) => a.id === req.params.id);
    if (!app) return res.status(404).json({ success: false, error: 'Dossier introuvable.' });
    if (app.applicantEmail.toLowerCase() !== claims.email.toLowerCase()) {
      return res.status(403).json({ success: false, error: 'Seul le candidat concerné peut passer ce test.' });
    }
    if (app.status !== 'ultra_hard_test') {
      return res.status(400).json({
        success: false,
        error: `Le test ultra-difficile n’est ouvert qu’après validation des Non Permanents (statut actuel : ${app.status}).`,
      });
    }

    const charter = ADMIN_ORG_POSITIONS[app.targetRole];
    const bank = getUltraHardTestQuestionsForRole(app.targetRole).map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options,
    }));

    return res.json({
      success: true,
      applicationId: app.id,
      targetRole: app.targetRole,
      roleTitle: charter.title,
      passingScorePct: charter.eligibilityPrerequisites.ultraHardPassingScorePct,
      questions: bank,
    });
  });

  router.post('/api/admin-recruitment/:id/submit-test', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !claims.emailVerified) {
      return res.status(401).json({ success: false, error: 'Authentification requise.' });
    }
    const store = getStore();
    const app = store.adminGovernance.recruitmentApplications.find((a) => a.id === req.params.id);
    if (!app) return res.status(404).json({ success: false, error: 'Dossier introuvable.' });
    if (app.applicantEmail.toLowerCase() !== claims.email.toLowerCase()) {
      return res.status(403).json({ success: false, error: 'Seul le candidat peut soumettre son test.' });
    }
    if (app.status !== 'ultra_hard_test') {
      return res.status(400).json({ success: false, error: `Statut invalide pour ce test (${app.status}).` });
    }

    const answers = Array.isArray(req.body?.answers) ? req.body.answers.map((x: unknown) => Number(x)) : [];
    const graded = gradeAdminUltraHardTest(app.targetRole, answers);
    const nowIso = new Date().toISOString();

    app.ultraHardTestResult = {
      submittedAtIso: nowIso,
      scorePct: graded.scorePct,
      correctCount: graded.correctCount,
      totalQuestions: graded.totalQuestions,
      passed: graded.passed,
    };
    app.status = graded.passed ? 'permanent_vote' : 'rejected_test';
    app.updatedAtIso = nowIso;

    appendAuditLog({
      actorEmail: claims.email,
      actorRole: 'exams_certifications',
      action: 'ADMIN_RECRUITMENT_ULTRA_HARD_TEST',
      target: `recruitment/${app.id}`,
      nextValue: `${graded.scorePct}% (${graded.passed ? 'ADMIS -> permanent_vote' : 'AJOURNE'})`,
      reason: `Évaluation ultra-difficile pour le poste ${app.targetRole}.`,
      result: 'success',
    });
    await storeManager.enqueueSave();

    return res.json({
      success: true,
      result: graded,
      application: app,
    });
  });

  // 9. Décision finale souveraine du Super Administrateur (Étape 4)
  router.post('/api/admin-recruitment/:id/super-admin-decide', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const access = resolveAdmin(claims);
    if (!claims || !access.isSuperAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Seul le Super Administrateur rend la décision finale d’engagement.',
      });
    }
    const reauth = checkRecentReauthAndMfa({
      authTimeSec: claims.authTimeSec,
      reauthHeaderIso: typeof req.headers['x-aehs-reauth-ts'] === 'string' ? req.headers['x-aehs-reauth-ts'] : undefined,
      mfaConfirmed: req.body?.mfaConfirmed === true || req.headers['x-aehs-mfa-confirmed'] === 'true',
    });
    if (!reauth.ok) {
      return res.status(428).json({ success: false, error: reauth.reason });
    }

    const store = getStore();
    const app = store.adminGovernance.recruitmentApplications.find((a) => a.id === req.params.id);
    if (!app) return res.status(404).json({ success: false, error: 'Dossier introuvable.' });

    const decision = cleanString(req.body?.decision, 20, '').toLowerCase();
    if (decision !== 'approve' && decision !== 'reject') {
      return res.status(400).json({ success: false, error: 'Décision invalide (approve ou reject).' });
    }

    if (decision === 'approve') {
      if (!app.ultraHardTestResult?.passed) {
        return res.status(400).json({
          success: false,
          error: 'Impossible d’approuver : le candidat doit d’abord réussir le test ultra-difficile (≥ 85 %).',
        });
      }
      if (app.status !== 'super_admin_decision' && req.body?.sovereignEarlyOverride !== true) {
        return res.status(400).json({
          success: false,
          error: `Le dossier doit être validé par le vote des Permanents (statut actuel : ${app.status}).`,
        });
      }
    }

    const note = cleanString(req.body?.note, 400, 'Décision souveraine du Super Administrateur.');
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    app.superAdminDecision = decision;
    app.superAdminDecidedByEmail = claims.email;
    app.superAdminDecisionNote = note;
    app.superAdminDecidedAtIso = nowIso;
    app.updatedAtIso = nowIso;

    let createdInvite: AdminInviteRecord | undefined;
    let oneTimeInviteToken: string | undefined;

    if (decision === 'approve') {
      app.status = 'hired_non_permanent';
      const rawToken = `AEHS-INV-${crypto.randomBytes(16).toString('hex')}`;
      oneTimeInviteToken = rawToken;
      createdInvite = {
        id: `INV-${nowMs.toString(36).toUpperCase()}`,
        tokenHash: hashInviteToken(rawToken),
        invitedEmail: app.applicantEmail,
        displayName: app.applicantName,
        role: app.targetRole,
        createdByEmail: claims.email,
        createdAtIso: nowIso,
        expiresAtIso: new Date(nowMs + 72 * 3600 * 1000).toISOString(),
        status: 'pending',
      };
      store.adminGovernance.invites.unshift(createdInvite);

      // Tout nouvel engagé commence en statut NON PERMANENT avant éventuelle titularisation
      const otherMembers = store.adminGovernance.teamMembers.filter(
        (m) => m.email.toLowerCase() !== app.applicantEmail.toLowerCase()
      );
      const seatMeta = assignSeatMetadataForInvite(otherMembers, app.targetRole);
      const member: AdminTeamMember = {
        email: app.applicantEmail,
        displayName: app.applicantName,
        role: app.targetRole,
        seatType: 'non_permanent',
        seatOrder: seatMeta.seatOrder,
        voteWeight: 5,
        assignedByEmail: claims.email,
        assignedAtIso: nowIso,
        active: false,
        status: 'pending_invite',
      };
      const existingIdx = store.adminGovernance.teamMembers.findIndex(
        (m) => m.email.toLowerCase() === app.applicantEmail.toLowerCase()
      );
      if (existingIdx >= 0) store.adminGovernance.teamMembers[existingIdx] = member;
      else store.adminGovernance.teamMembers.unshift(member);

      app.generatedInviteToken = oneTimeInviteToken;
      const bearer = extractBearerToken(req);
      if (bearer) {
        await Promise.all([
          saveInviteToFirestore(bearer, createdInvite),
          saveTeamMemberToFirestore(bearer, member),
        ]).catch(() => {});
      }
    } else {
      app.status = 'rejected_super_admin';
    }

    appendAuditLog({
      actorEmail: claims.email,
      actorRole: 'super_admin',
      action: decision === 'approve' ? 'ADMIN_RECRUITMENT_APPROVED' : 'ADMIN_RECRUITMENT_REJECTED',
      target: `recruitment/${app.id}`,
      nextValue: app.status,
      reason: note,
      result: 'success',
    });
    await storeManager.enqueueSave();

    return res.json({
      success: true,
      application: app,
      oneTimeInviteToken,
    });
  });

  // 10. Contrôle total des actions utilisateurs & Rétrogradations administratives
  router.post('/api/activity/track', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    const body = (req.body || {}) as Record<string, unknown>;
    const uid = claims?.uid || cleanString(body.uid, 80, 'guest');
    const learnerName = cleanString(body.learnerName, 80, claims?.email?.split('@')[0] || 'Apprenant');
    const stageId = cleanString(body.stageId, 40, 'stage_m1');
    const stageOrder = Math.max(1, Math.min(16, Math.round(Number(body.stageOrder) || 1)));
    const categoryRaw = cleanString(body.category, 30, 'system');
    const allowedCategories = new Set([
      'session',
      'exam',
      'jury',
      'demotion',
      'prep_admin',
      'job_search',
      'cv_gap',
      'recruitment',
      'enterprise',
      'system',
    ]);
    const category = (allowedCategories.has(categoryRaw) ? categoryRaw : 'system') as UserActivitySurveillanceEntry['category'];
    const action = cleanString(body.action, 100, 'ACTION_UTILISATEUR');
    const detail = cleanString(body.detail, 260, '');
    const inefficiencyPoints = Math.max(0, Math.min(100, Math.round(Number(body.inefficiencyPoints) || 0)));
    const riskFlag =
      body.riskFlag === 'critical' || category === 'demotion' || inefficiencyPoints >= 4
        ? 'critical'
        : body.riskFlag === 'warning' || inefficiencyPoints >= 2
        ? 'warning'
        : 'normal';

    const store = getStore();
    const entry: UserActivitySurveillanceEntry = {
      id: `ACT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex')}`,
      uid,
      email: claims?.email?.toLowerCase(),
      learnerName,
      stageId,
      stageOrder,
      category,
      action,
      detail,
      inefficiencyPoints,
      riskFlag,
      createdAtIso: new Date().toISOString(),
    };
    store.adminGovernance.userActivitySurveillance.unshift(entry);
    store.adminGovernance.userActivitySurveillance = store.adminGovernance.userActivitySurveillance.slice(0, 500);
    await storeManager.enqueueSave();
    return res.json({ success: true, entryId: entry.id });
  });

  router.get('/api/admin/users/activity', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const access = resolveAdmin(claims);
    if (!claims || !access.canAccessAdmin || !access.permissions.includes('view_overview')) {
      return res.status(403).json({ success: false, error: 'Accès contrôle utilisateurs refusé.' });
    }
    const categoryFilter = cleanString(req.query?.category, 30, 'all');
    const riskFilter = cleanString(req.query?.risk, 20, 'all');
    const q = cleanString(req.query?.q, 80, '').toLowerCase();

    const all = getStore().adminGovernance.userActivitySurveillance || [];
    const filtered = all.filter((e) => {
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (riskFilter !== 'all' && e.riskFlag !== riskFilter) return false;
      if (
        q &&
        !e.learnerName.toLowerCase().includes(q) &&
        !(e.email || '').toLowerCase().includes(q) &&
        !e.action.toLowerCase().includes(q) &&
        !e.detail.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return res.json({
      success: true,
      totalTracked: all.length,
      criticalCount: all.filter((e) => e.riskFlag === 'critical').length,
      demotionsCount: all.filter((e) => e.category === 'demotion').length,
      activities: filtered.slice(0, 200),
    });
  });

  router.post('/api/admin/learners/demote', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const access = resolveAdmin(claims);
    if (
      !claims ||
      !access.canAccessAdmin ||
      (!access.isSuperAdmin && !access.permissions.includes('manage_demotions'))
    ) {
      return res.status(403).json({
        success: false,
        error: 'Permission manage_demotions ou Super Admin requise pour rétrograder un apprenant.',
      });
    }
    const targetUid = cleanString(req.body?.uid, 120, 'unknown');
    const targetEmail = cleanString(req.body?.email, 120, '');
    const learnerName = cleanString(req.body?.learnerName, 80, targetEmail || 'Apprenant');
    const fromStageId = cleanString(req.body?.fromStageId, 40, 'stage_m2');
    const toStageId = cleanString(req.body?.toStageId, 40, 'stage_m1');
    const reason = cleanString(req.body?.reason, 300, '');
    if (reason.length < 8) {
      return res.status(400).json({ success: false, error: 'Motif détaillé (≥ 8 car.) requis.' });
    }

    const nowIso = new Date().toISOString();
    const store = getStore();
    const logEntry: UserActivitySurveillanceEntry = {
      id: `DEM-ADM-${Date.now().toString(36).toUpperCase()}`,
      uid: targetUid,
      email: targetEmail || undefined,
      learnerName,
      stageId: toStageId,
      stageOrder: Math.max(1, Math.round(Number(req.body?.toStageOrder) || 1)),
      category: 'demotion',
      action: 'RETROGRADATION_ADMINISTRATIVE',
      detail: `${fromStageId} → ${toStageId} | ${reason}`,
      inefficiencyPoints: Math.max(4, Math.round(Number(req.body?.inefficiencyPoints) || 4)),
      riskFlag: 'critical',
      createdAtIso: nowIso,
    };
    store.adminGovernance.userActivitySurveillance.unshift(logEntry);
    store.adminGovernance.userActivitySurveillance = store.adminGovernance.userActivitySurveillance.slice(0, 500);

    const auditEntry = appendAuditLog({
      actorEmail: claims.email,
      actorRole: access.role || 'pedagogical_director',
      action: 'LEARNER_STAGE_DEMOTED',
      target: `learner/${targetEmail || targetUid}`,
      previousValue: fromStageId,
      nextValue: toStageId,
      reason,
      result: 'success',
    });
    await storeManager.enqueueSave();
    return res.json({ success: true, activityEntry: logEntry, auditEntry });
  });
}
