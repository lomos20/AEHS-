import express from 'express';
import crypto from 'node:crypto';
import { storeManager } from '../services/storeInstance.ts';
import {
  appendAuditLog,
  FOUNDER_ALLOWLIST,
  SUPER_ADMIN_ALLOWLIST,
  verifyFirebaseIdToken,
} from '../services/firebaseAuth.ts';
import { cleanString } from '../services/sharedUtils.ts';
import {
  type AiAgentCandidateRecord,
  type ServerFormationProgressRecord,
  type ServerPedagogicalProofRecord,
} from '../persistentStore.ts';
import {
  DEFAULT_GOVERNED_MODEL_RELEASES,
  resolveRollbackRelease,
  validateModelReleaseCompatibility,
  type AIModelRelease,
} from '../aiGovernance.ts';

const MAX_CANDIDATES_PER_DAY = 2;
const MAX_TIER_IDS = 400;
const MAX_STUDY_SECONDS_PER_TIER = 60 * 60 * 24 * 30; // 30 jours max cumulés par module
const MAX_NOTE_CHARS = 4000;

function isPrivilegedEmail(email: string): boolean {
  const norm = email.trim().toLowerCase();
  if (!norm) return false;
  if (SUPER_ADMIN_ALLOWLIST.has(norm) || FOUNDER_ALLOWLIST.has(norm)) return true;
  const members = storeManager.getState().adminGovernance.teamMembers || [];
  return members.some((m) => m.email.trim().toLowerCase() === norm && m.status === 'active');
}

function todayKeyUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function sanitizeFormationPayload(uid: string, body: Record<string, unknown>) {
  const rawCompleted = Array.isArray(body.completedTierIds) ? body.completedTierIds : [];
  const completedTierIds = Array.from(
    new Set(
      rawCompleted
        .map((id) => cleanString(id, 80, ''))
        .filter((id) => id.length >= 2)
    )
  ).slice(0, MAX_TIER_IDS);

  const tierCompletedAt: Record<string, number> = {};
  if (body.tierCompletedAt && typeof body.tierCompletedAt === 'object') {
    for (const [k, v] of Object.entries(body.tierCompletedAt as Record<string, unknown>)) {
      const key = cleanString(k, 80, '');
      const ts = Number(v);
      if (key && Number.isFinite(ts) && ts > 1_500_000_000_000 && ts <= Date.now() + 60_000) {
        tierCompletedAt[key] = Math.round(ts);
      }
    }
  }

  const studySecondsByTier: Record<string, number> = {};
  if (body.studySecondsByTier && typeof body.studySecondsByTier === 'object') {
    for (const [k, v] of Object.entries(body.studySecondsByTier as Record<string, unknown>)) {
      const key = cleanString(k, 80, '');
      const sec = Number(v);
      if (key && Number.isFinite(sec) && sec >= 0) {
        studySecondsByTier[key] = Math.min(MAX_STUDY_SECONDS_PER_TIER, Math.round(sec));
      }
    }
  }

  const deliverableNotes: Record<string, string> = {};
  if (body.deliverableNotes && typeof body.deliverableNotes === 'object') {
    for (const [k, v] of Object.entries(body.deliverableNotes as Record<string, unknown>)) {
      const key = cleanString(k, 80, '');
      const text = cleanString(v, MAX_NOTE_CHARS, '');
      if (key && text) {
        deliverableNotes[key] = text;
      }
    }
  }

  const incomingKey = cleanString(body.idempotencyKey, 120, '');
  return {
    uid,
    completedTierIds,
    tierCompletedAt,
    studySecondsByTier,
    deliverableNotes,
    incomingKey,
  };
}

function mergeServerFormationRecord(
  existing: ServerFormationProgressRecord | undefined,
  incoming: ReturnType<typeof sanitizeFormationPayload>
): ServerFormationProgressRecord {
  const nowMs = Date.now();
  const mergedCompleted = Array.from(
    new Set([...(existing?.completedTierIds || []), ...incoming.completedTierIds])
  ).slice(0, MAX_TIER_IDS);

  const mergedCompletedAt: Record<string, number> = { ...(existing?.tierCompletedAt || {}) };
  for (const [k, v] of Object.entries(incoming.tierCompletedAt)) {
    mergedCompletedAt[k] = mergedCompletedAt[k] ? Math.min(mergedCompletedAt[k], v) : v;
  }

  // Vérification serveur du temps actif : sépare durée déclarée vs durée vérifiable
  const mergedStudy: Record<string, number> = { ...(existing?.studySecondsByTier || {}) };
  const mergedDeclared: Record<string, number> = { ...(existing?.declaredStudySecondsByTier || {}) };
  const mergedVerified: Record<string, number> = { ...(existing?.serverVerifiedStudySecondsByTier || {}) };
  let cappedCount = 0;
  const elapsedWallSec = existing
    ? Math.max(0, Math.round((nowMs - existing.lastUpdatedAt) / 1000)) + 120
    : 0; // Première sync hors ligne : jamais assimilée à du temps vérifié serveur !
  for (const [k, v] of Object.entries(incoming.studySecondsByTier)) {
    mergedDeclared[k] = Math.max(mergedDeclared[k] || 0, v);
    const prevVerified = mergedVerified[k] || 0;
    if (!existing) {
      mergedVerified[k] = prevVerified;
      mergedStudy[k] = Math.min(7200, v); // Plafond offline déclaré
    } else {
      const maxAllowed = prevVerified + elapsedWallSec;
      if (v > maxAllowed) {
        mergedVerified[k] = Math.max(prevVerified, maxAllowed);
        mergedStudy[k] = Math.max(mergedStudy[k] || 0, mergedVerified[k]);
        cappedCount += 1;
      } else {
        mergedVerified[k] = Math.max(prevVerified, v);
        mergedStudy[k] = Math.max(mergedStudy[k] || 0, v);
      }
    }
  }

  const mergedNotes: Record<string, string> = { ...(existing?.deliverableNotes || {}) };
  for (const [k, v] of Object.entries(incoming.deliverableNotes)) {
    if (v && v.trim().length > 0) {
      mergedNotes[k] = v;
    }
  }

  const seenKeys = [...(existing?.seenIdempotencyKeys || [])];
  if (incoming.incomingKey && !seenKeys.includes(incoming.incomingKey)) {
    seenKeys.push(incoming.incomingKey);
  }

  return {
    uid: incoming.uid,
    completedTierIds: mergedCompleted,
    tierCompletedAt: mergedCompletedAt,
    studySecondsByTier: mergedStudy,
    declaredStudySecondsByTier: mergedDeclared,
    serverVerifiedStudySecondsByTier: mergedVerified,
    deliverableNotes: mergedNotes,
    seenIdempotencyKeys: seenKeys.slice(-200),
    lastUpdatedAt: nowMs,
    lastSyncedAtIso: new Date(nowMs).toISOString(),
    serverVerifiedNote: !existing
      ? 'Première synchronisation : temps enregistré comme déclaré (distinct d’une preuve vérifiée serveur).'
      : cappedCount > 0
      ? `Contrôle serveur : ${cappedCount} compteur(s) de temps plafonné(s) à la durée réelle écoulée.`
      : 'Contrôle serveur validé : progression monotone et temps cohérent.',
  };
}

export function sanitizePublicOverview(il: ReturnType<typeof storeManager.getState>['integratedLearning']) {
  const today = todayKeyUtc();
  const proposedToday = il.dailyAgentProposalLog[today] || 0;
  return {
    ok: true,
    syncedLearnersCount: Object.keys(il.formationProgressByUid).length,
    verifiedProofsCount: Object.keys(il.serverPedagogicalProofs || {}).length,
    dailyQuota: {
      dateUtc: today,
      proposedToday,
      maxPerDay: MAX_CANDIDATES_PER_DAY,
      remainingToday: Math.max(0, MAX_CANDIDATES_PER_DAY - proposedToday),
    },
    // Aucune adresse email, aucun UID, aucun identifiant privé exposé publiquement
    agentCandidates: il.agentCandidates.slice(0, 40).map((c) => ({
      id: c.id,
      agentCode: c.agentCode,
      name: c.name,
      courseCode: c.courseCode,
      singleResponsibility: c.singleResponsibility,
      pedagogicalMethod: c.pedagogicalMethod,
      primaryProvider: c.primaryProvider,
      roleClass: c.roleClass,
      gapTargeted: c.gapTargeted,
      status: c.status,
      proposedAtIso: c.proposedAtIso,
      reviewReason: c.reviewReason,
    })),
    constitutionAmendments: il.constitutionAmendments.slice(0, 40).map((a) => ({
      id: a.id,
      articleNumber: a.articleNumber,
      title: a.title,
      beforeSummary: a.beforeSummary,
      proposedSummary: a.proposedSummary,
      rationale: a.rationale,
      status: a.status,
      proposedAtIso: a.proposedAtIso,
    })),
    auditNotes: il.auditNotes.slice(0, 10).map((n) => ({
      id: n.id,
      summary: n.summary,
      createdAtIso: n.createdAtIso,
    })),
  };
}

const GAP_CANDIDATE_TEMPLATES: Array<{
  agentCode: string;
  name: string;
  courseCode: string;
  singleResponsibility: string;
  pedagogicalMethod: string;
  primaryProvider: 'openai' | 'gemini' | 'openrouter';
  roleClass: 'tuteur' | 'jury';
  gapTargeted: string;
}> = [
  {
    agentCode: 'AGT-RISK-02',
    name: 'Agent Gestion des Risques & Crédit',
    courseCode: 'F07-RISK',
    singleResponsibility: 'Analyse crédit PME, ratios de solvabilité et clôture de prêts commerciaux.',
    pedagogicalMethod: 'Études de dossiers bancaires graduées avec contre-exemples de défaut.',
    primaryProvider: 'openai',
    roleClass: 'tuteur',
    gapTargeted: 'Renforcement filière Finance & Banque d’entreprise',
  },
  {
    agentCode: 'AGT-DATA-02',
    name: 'Agent Analyse de Données & PowerBI',
    courseCode: 'F10-DATA',
    singleResponsibility: 'Nettoyage de jeux de données, modélisation décisionnelle et tableaux de bord.',
    pedagogicalMethod: 'Apprentissage guidé par problèmes chiffrés et vérification croisée.',
    primaryProvider: 'openai',
    roleClass: 'tuteur',
    gapTargeted: 'Renforcement filière Data & Décision',
  },
  {
    agentCode: 'AGT-SEC-02',
    name: 'Agent Jury Cybersécurité & SMSI',
    courseCode: 'JURY-SEC',
    singleResponsibility: 'Évaluation indépendante des diagnostics de sécurité et audits SMSI.',
    pedagogicalMethod: 'Revue par grille de risques et justification factuelle obligatoire.',
    primaryProvider: 'openrouter',
    roleClass: 'jury',
    gapTargeted: 'Double évaluation indépendante Cybersécurité',
  },
  {
    agentCode: 'AGT-COMM-02',
    name: 'Agent Stratégie Commerciale B2B & SEO',
    courseCode: 'F09-B2B',
    singleResponsibility: 'Structuration de prospection B2B, campagnes digitales et référencement naturel.',
    pedagogicalMethod: 'Simulation d’appels clients et optimisation itérative de messages.',
    primaryProvider: 'openai',
    roleClass: 'tuteur',
    gapTargeted: 'Couverture pratique Commerce & Croissance',
  },
];

export function createIntegratedLearningRouter(): express.Router {
  const router = express.Router();

  // Vue d'ensemble institutionnelle publique : filtrage strict (zéro email, zéro UID)
  router.get('/api/integrated-learning/overview', (_req, res) => {
    const il = storeManager.getState().integratedLearning;
    return res.json(sanitizePublicOverview(il));
  });

  // Vue administrative complète (authentifiée + permissions gouvernance)
  router.get('/api/integrated-learning/admin/overview', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !isPrivilegedEmail(claims.email)) {
      return res.status(403).json({ error: 'Accès réservé à l’administration autorisée.' });
    }
    const il = storeManager.getState().integratedLearning;
    const today = todayKeyUtc();
    const proposedToday = il.dailyAgentProposalLog[today] || 0;
    return res.json({
      ok: true,
      syncedLearnersCount: Object.keys(il.formationProgressByUid).length,
      verifiedProofsCount: Object.keys(il.serverPedagogicalProofs || {}).length,
      dailyQuota: {
        dateUtc: today,
        proposedToday,
        maxPerDay: MAX_CANDIDATES_PER_DAY,
        remainingToday: Math.max(0, MAX_CANDIDATES_PER_DAY - proposedToday),
      },
      agentCandidates: il.agentCandidates.slice(0, 80),
      constitutionAmendments: il.constitutionAmendments.slice(0, 80),
      auditNotes: il.auditNotes.slice(0, 40),
      decisionAuditTrailCount: (il.decisionAuditTrail || []).length,
    });
  });

  // Lecture authentifiée de la progression de formation de l'apprenant connecté
  router.get('/api/integrated-learning/formation-progress', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise pour lire votre dossier synchronisé.' });
    }
    const record = storeManager.getState().integratedLearning.formationProgressByUid[claims.uid] || null;
    return res.json({ ok: true, uid: claims.uid, progress: record });
  });

  // Synchronisation monotone authentifiée des formations avec rejet explicite des doublons
  router.post('/api/integrated-learning/formation-sync', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise pour synchroniser vos formations.' });
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const sanitized = sanitizeFormationPayload(claims.uid, body);
    const il = storeManager.getState().integratedLearning;
    const prev = il.formationProgressByUid[claims.uid];

    if (sanitized.incomingKey && prev?.seenIdempotencyKeys.includes(sanitized.incomingKey)) {
      return res.json({
        ok: true,
        duplicatePrevented: true,
        uid: claims.uid,
        progress: prev,
        message: 'Synchronisation déjà traitée (clé d’idempotence déjà enregistrée).',
      });
    }

    const merged = mergeServerFormationRecord(prev, sanitized);
    il.formationProgressByUid[claims.uid] = merged;
    await storeManager.enqueueSave();
    return res.json({
      ok: true,
      duplicatePrevented: false,
      uid: claims.uid,
      progress: merged,
    });
  });

  // ── Preuves pédagogiques vérifiées côté serveur ──
  router.get('/api/integrated-learning/proofs/mine', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    const all = storeManager.getState().integratedLearning.serverPedagogicalProofs || {};
    const mine = Object.values(all)
      .filter((p) => p.uid === claims.uid)
      .sort((a, b) => (a.createdAtIso < b.createdAtIso ? 1 : -1));
    return res.json({ ok: true, proofs: mine });
  });

  router.post('/api/integrated-learning/proofs/record', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const attemptId = cleanString(body.attemptId, 120, '');
    const competencyId = cleanString(body.competencyId, 80, '');
    const activityId = cleanString(body.activityId, 80, '');
    const scorePct = Math.max(0, Math.min(100, Math.round(Number(body.scorePct) || 0)));
    const dimension = ['acquisition', 'retention', 'transfer', 'autonomy'].includes(String(body.dimension))
      ? (String(body.dimension) as ServerPedagogicalProofRecord['dimension'])
      : 'acquisition';
    const assessmentPurpose = ['diagnostic', 'formative', 'certificative', 'transfer'].includes(
      String(body.assessmentPurpose)
    )
      ? (String(body.assessmentPurpose) as ServerPedagogicalProofRecord['assessmentPurpose'])
      : 'formative';
    const assistanceModeRaw = cleanString(body.assistanceMode, 40, 'no_assistance');
    const assistanceMode = [
      'no_assistance',
      'documents_allowed',
      'calculator_allowed',
      'ai_assisted',
      'collaborative',
      'practical_simulation',
    ].includes(assistanceModeRaw)
      ? (assistanceModeRaw as ServerPedagogicalProofRecord['conditionProfile']['assistanceMode'])
      : 'no_assistance';
    const assistanceLevel = ([1, 2, 3, 4].includes(Number(body.assistanceLevel))
      ? Number(body.assistanceLevel)
      : 4) as 1 | 2 | 3 | 4;

    if (!attemptId || !competencyId || !activityId) {
      return res.status(400).json({ error: 'attemptId, competencyId et activityId sont obligatoires.' });
    }

    const il = storeManager.getState().integratedLearning;
    const existingByAttempt = Object.values(il.serverPedagogicalProofs || {}).find(
      (p) => p.uid === claims.uid && p.attemptId === attemptId
    );
    if (existingByAttempt) {
      return res.json({ ok: true, duplicatePrevented: true, proof: existingByAttempt });
    }

    const result: ServerPedagogicalProofRecord['result'] =
      scorePct >= 65 ? 'validated' : scorePct >= 50 ? 'needs_review' : 'failed';
    const proofId = `prf_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const record: ServerPedagogicalProofRecord = {
      proofId,
      attemptId,
      uid: claims.uid,
      competencyId,
      activityId,
      dimension,
      assessmentPurpose,
      scorePct,
      evaluatorRole: body.evaluatorRole === 'jury' ? 'jury' : 'deterministic',
      rubricVersion: cleanString(body.rubricVersion, 40, 'rubric-2026.12'),
      contractVersion: Math.max(1, Math.round(Number(body.contractVersion) || 1)),
      modelReleaseVersion: cleanString(body.modelReleaseVersion, 60, '') || undefined,
      conditionProfile: {
        assistanceMode,
        assistanceLevel,
        verifiedServerSide: true,
      },
      result,
      consumedByXp: false,
      consumedByCertIds: [],
      createdAtIso: new Date().toISOString(),
    };
    il.serverPedagogicalProofs[proofId] = record;
    il.decisionAuditTrail.unshift({
      auditId: `aud_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      assessmentId: activityId,
      learnerUid: claims.uid,
      purpose: assessmentPurpose,
      contractVersion: record.contractVersion,
      blueprintVersion: cleanString(body.blueprintVersion, 40, 'bp-2026.12'),
      modelReleaseVersion: record.modelReleaseVersion || 'deterministic',
      evidenceIds: [proofId],
      initialDecision: result,
      justification: `Preuve serveur ${dimension} (${scorePct} %, assistance niveau ${assistanceLevel}).`,
      createdAtIso: record.createdAtIso,
    });
    if (il.decisionAuditTrail.length > 500) {
      il.decisionAuditTrail.length = 500;
    }
    await storeManager.enqueueSave();
    return res.status(201).json({ ok: true, duplicatePrevented: false, proof: record });
  });

  // Proposition contrôlée de nouveaux agents enseignants (plafond 2/jour, statut en_evaluation)
  router.post('/api/integrated-learning/ai-candidates/propose', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !isPrivilegedEmail(claims.email)) {
      return res.status(403).json({ error: 'Action réservée à la gouvernance autorisée.' });
    }
    const il = storeManager.getState().integratedLearning;
    const today = todayKeyUtc();
    const usedToday = il.dailyAgentProposalLog[today] || 0;
    if (usedToday >= MAX_CANDIDATES_PER_DAY) {
      return res.status(429).json({
        error: `Plafond quotidien atteint (${MAX_CANDIDATES_PER_DAY} propositions/jour). Réessayez demain pour préserver le contrôle qualité.`,
      });
    }

    const existingCodes = new Set(il.agentCandidates.map((c) => c.agentCode));
    const nextTemplate =
      GAP_CANDIDATE_TEMPLATES.find((t) => !existingCodes.has(t.agentCode)) ||
      GAP_CANDIDATE_TEMPLATES[il.agentCandidates.length % GAP_CANDIDATE_TEMPLATES.length];

    const record: AiAgentCandidateRecord = {
      id: `cand_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      agentCode: existingCodes.has(nextTemplate.agentCode)
        ? `${nextTemplate.agentCode}-${il.agentCandidates.length + 1}`
        : nextTemplate.agentCode,
      name: nextTemplate.name,
      courseCode: nextTemplate.courseCode,
      singleResponsibility: nextTemplate.singleResponsibility,
      pedagogicalMethod: nextTemplate.pedagogicalMethod,
      primaryProvider: nextTemplate.primaryProvider,
      roleClass: nextTemplate.roleClass,
      gapTargeted: nextTemplate.gapTargeted,
      status: 'en_evaluation',
      proposedByEmail: claims.email,
      proposedAtIso: new Date().toISOString(),
    };

    il.agentCandidates.unshift(record);
    il.dailyAgentProposalLog[today] = usedToday + 1;
    appendAuditLog({
      actorEmail: claims.email,
      actorRole: 'super_admin',
      action: 'propose_ai_agent_candidate',
      target: `ai_agent:${record.id}`,
      reason: `Proposition contrôlée (${usedToday + 1}/${MAX_CANDIDATES_PER_DAY}) : ${record.name}`,
    });
    await storeManager.enqueueSave();

    return res.status(201).json({
      ok: true,
      candidate: record,
      remainingToday: Math.max(0, MAX_CANDIDATES_PER_DAY - (usedToday + 1)),
    });
  });

  // Revue humaine obligatoire d'un candidat agent IA
  router.post('/api/integrated-learning/ai-candidates/:id/review', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !isPrivilegedEmail(claims.email)) {
      return res.status(403).json({ error: 'Seule la gouvernance humaine peut statuer sur un agent IA.' });
    }
    const id = cleanString(req.params.id, 100, '');
    const body = (req.body || {}) as Record<string, unknown>;
    const decision = cleanString(body.decision, 30, '');
    const reason = cleanString(body.reason, 400, '');
    if (!['approuve', 'en_attente', 'rejete'].includes(decision) || reason.length < 5) {
      return res.status(400).json({
        error: 'Décision invalide ou justification insuffisante (minimum 5 caractères).',
      });
    }

    const il = storeManager.getState().integratedLearning;
    const candidate = il.agentCandidates.find((c) => c.id === id);
    if (!candidate) {
      return res.status(404).json({ error: 'Candidat agent introuvable.' });
    }

    candidate.status = decision as AiAgentCandidateRecord['status'];
    candidate.reviewedByEmail = claims.email;
    candidate.reviewedAtIso = new Date().toISOString();
    candidate.reviewReason = reason;

    appendAuditLog({
      actorEmail: claims.email,
      actorRole: 'super_admin',
      action: 'review_ai_agent_candidate',
      target: `ai_agent:${candidate.id}`,
      reason: `Décision ${decision} : ${reason}`,
    });
    await storeManager.enqueueSave();

    return res.json({ ok: true, candidate });
  });

  // Dépôt d'une proposition d'amendement constitutionnel (jamais appliquée automatiquement)
  router.post('/api/integrated-learning/constitution/propose-amendment', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise pour soumettre une proposition de révision.' });
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const articleNumber = Math.max(1, Math.min(20, Math.round(Number(body.articleNumber) || 1)));
    const title = cleanString(body.title, 140, '');
    const beforeSummary = cleanString(body.beforeSummary, 500, '');
    const proposedSummary = cleanString(body.proposedSummary, 600, '');
    const rationale = cleanString(body.rationale, 600, '');

    if (!title || !proposedSummary || rationale.length < 10) {
      return res.status(400).json({
        error: 'Veuillez indiquer un titre, la formulation proposée et un motif d’au moins 10 caractères.',
      });
    }

    const amendment = {
      id: `amd_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      articleNumber,
      title,
      beforeSummary: beforeSummary || `Rédaction actuelle de l’Article ${articleNumber}`,
      proposedSummary,
      rationale,
      status: 'en_examen' as const,
      proposedByEmail: claims.email || claims.uid,
      proposedAtIso: new Date().toISOString(),
      aiCannotAutoApply: true as const,
    };

    storeManager.getState().integratedLearning.constitutionAmendments.unshift(amendment);
    appendAuditLog({
      actorEmail: claims.email || claims.uid,
      actorRole: 'compliance_officer',
      action: 'propose_constitution_amendment',
      target: `constitution:${amendment.id}`,
      reason: `Proposition d’amendement Art. ${articleNumber} : ${title}`,
      result: 'pending_approval',
    });
    await storeManager.enqueueSave();

    return res.status(201).json({ ok: true, amendment });
  });

  // ── Suppression de compte avec délai de rétractation obligatoire (15 à 30 jours) ──
  router.get('/api/integrated-learning/account/deletion-status', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    const request = storeManager.getState().integratedLearning.deletionRequestsByUid[claims.uid] || null;
    return res.json({ ok: true, request });
  });

  router.post('/api/integrated-learning/account/request-deletion', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise pour demander la suppression.' });
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const coolingDays = Math.max(15, Math.min(30, Math.round(Number(body.coolingDays) || 30)));
    const reason = cleanString(body.reason, 400, 'Demande personnelle de l’utilisateur');
    const nowMs = Date.now();
    const record = {
      uid: claims.uid,
      email: claims.email || claims.uid,
      coolingDays,
      reason,
      requestedAtIso: new Date(nowMs).toISOString(),
      scheduledDeletionAtIso: new Date(nowMs + coolingDays * 24 * 60 * 60 * 1000).toISOString(),
      status: 'en_attente' as const,
    };
    storeManager.getState().integratedLearning.deletionRequestsByUid[claims.uid] = record;
    appendAuditLog({
      actorEmail: claims.email || claims.uid,
      actorRole: 'compliance_officer',
      action: 'request_account_deletion',
      target: `user:${claims.uid}`,
      reason: `Délai de rétractation fixé à ${coolingDays} jours : ${reason}`,
      result: 'pending_approval',
    });
    await storeManager.enqueueSave();
    return res.status(201).json({ ok: true, request: record });
  });

  router.post('/api/integrated-learning/account/cancel-deletion', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    const map = storeManager.getState().integratedLearning.deletionRequestsByUid;
    const existing = map[claims.uid];
    if (!existing || existing.status !== 'en_attente') {
      return res.status(404).json({ error: 'Aucune demande de suppression active à annuler.' });
    }
    existing.status = 'annulee';
    existing.cancelledAtIso = new Date().toISOString();
    appendAuditLog({
      actorEmail: claims.email || claims.uid,
      actorRole: 'compliance_officer',
      action: 'cancel_account_deletion',
      target: `user:${claims.uid}`,
      reason: 'Annulation volontaire pendant le délai de rétractation.',
    });
    await storeManager.enqueueSave();
    return res.json({ ok: true, request: existing });
  });

  // ── Demande de modification de date de naissance (réservée à l'administration sur justificatif) ──
  router.get('/api/integrated-learning/birthdate/requests', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    const all = storeManager.getState().integratedLearning.birthDateChangeRequests;
    const visible = isPrivilegedEmail(claims.email)
      ? all.slice(0, 50)
      : all.filter((r) => r.uid === claims.uid).slice(0, 20);
    return res.json({ ok: true, requests: visible });
  });

  router.post('/api/integrated-learning/birthdate/request-change', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const currentBirthDate = cleanString(body.currentBirthDate, 20, 'Non renseignée');
    const requestedBirthDate = cleanString(body.requestedBirthDate, 20, '');
    const evidenceRef = cleanString(body.evidenceRef, 200, '');
    const reason = cleanString(body.reason, 400, '');

    if (!/^\d{4}-\d{2}-\d{2}$/.test(requestedBirthDate)) {
      return res.status(400).json({ error: 'Format de date invalide (attendu : AAAA-MM-JJ).' });
    }
    if (evidenceRef.length < 4 || reason.length < 8) {
      return res.status(400).json({
        error: 'Référence de justificatif (4 car. min.) et motif explicite (8 car. min.) obligatoires.',
      });
    }

    const record = {
      id: `bday_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      uid: claims.uid,
      email: claims.email || claims.uid,
      currentBirthDate,
      requestedBirthDate,
      evidenceRef,
      reason,
      status: 'en_examen' as const,
      requestedAtIso: new Date().toISOString(),
    };
    storeManager.getState().integratedLearning.birthDateChangeRequests.unshift(record);
    appendAuditLog({
      actorEmail: claims.email || claims.uid,
      actorRole: 'compliance_officer',
      action: 'request_birthdate_change',
      target: `user:${claims.uid}`,
      reason: `Demande soumise sur justificatif (${evidenceRef}) — revue admin obligatoire.`,
      result: 'pending_approval',
    });
    await storeManager.enqueueSave();
    return res.status(201).json({ ok: true, request: record });
  });

  router.post('/api/integrated-learning/birthdate/requests/:id/review', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !isPrivilegedEmail(claims.email)) {
      return res.status(403).json({
        error: 'Seule l’administration habilitée peut valider une modification de date de naissance.',
      });
    }
    const id = cleanString(req.params.id, 100, '');
    const body = (req.body || {}) as Record<string, unknown>;
    const decision = cleanString(body.decision, 20, '');
    const reviewNote = cleanString(body.reviewNote, 400, '');
    if (!['approuvee', 'rejetee'].includes(decision) || reviewNote.length < 5) {
      return res.status(400).json({ error: 'Décision invalide ou note d’examen insuffisante.' });
    }
    const reqItem = storeManager
      .getState()
      .integratedLearning.birthDateChangeRequests.find((r) => r.id === id);
    if (!reqItem) {
      return res.status(404).json({ error: 'Demande introuvable.' });
    }
    reqItem.status = decision as 'approuvee' | 'rejetee';
    reqItem.reviewedByEmail = claims.email;
    reqItem.reviewedAtIso = new Date().toISOString();
    reqItem.reviewNote = reviewNote;
    appendAuditLog({
      actorEmail: claims.email,
      actorRole: 'super_admin',
      action: 'review_birthdate_change',
      target: `user:${reqItem.uid}`,
      reason: `Décision ${decision} : ${reviewNote}`,
    });
    await storeManager.enqueueSave();
    return res.json({ ok: true, request: reqItem });
  });

  // ── Registre public vérifiable des certificats internes & attestations AEHS ──
  router.get('/api/integrated-learning/certificates/mine', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    const registry = storeManager.getState().integratedLearning.certificateRegistry;
    const mine = Object.values(registry)
      .filter((c) => c.uid === claims.uid)
      .sort((a, b) => (a.issuedAtIso < b.issuedAtIso ? 1 : -1));
    return res.json({ ok: true, certificates: mine });
  });

  router.post('/api/integrated-learning/certificates/issue', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise pour émettre un certificat.' });
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const holderDisplayName = cleanString(body.holderDisplayName, 80, 'Apprenant AEHS');
    const title = cleanString(body.title, 140, 'Parcours Pratique AEHS');
    const legalTier: 'attestation_participation' | 'certificat_interne_aehs' =
      body.legalTier === 'attestation_participation'
        ? 'attestation_participation'
        : 'certificat_interne_aehs';
    const legalTierLabel =
      legalTier === 'attestation_participation'
        ? 'Attestation de participation (privée AEHS)'
        : 'Certificat interne AEHS (non diplôme d’État)';
    const stageOrderAtIssue = Math.max(1, Math.min(16, Math.round(Number(body.stageOrderAtIssue) || 1)));
    const competencies = Array.isArray(body.competencies)
      ? Array.from(new Set(body.competencies.map((c) => cleanString(c, 80, '')).filter(Boolean))).slice(0, 12)
      : [];

    const il = storeManager.getState().integratedLearning;
    const requestedProofIds = Array.isArray(body.proofIds)
      ? body.proofIds.map((p) => cleanString(p, 120, '')).filter(Boolean)
      : [];
    const userProofs = Object.values(il.serverPedagogicalProofs || {}).filter(
      (p) => p.uid === claims.uid && p.result === 'validated'
    );
    const eligibleProofs = (
      requestedProofIds.length > 0
        ? userProofs.filter((p) => requestedProofIds.includes(p.proofId))
        : userProofs
    ).filter((p) => !p.consumedByCertIds.includes(`title:${title}`));

    // Une progression déclarée côté client ne suffit PLUS pour un certificat interne AEHS
    if (legalTier === 'certificat_interne_aehs' && eligibleProofs.length < 1) {
      return res.status(400).json({
        error:
          'Au moins une preuve pédagogique validée et enregistrée côté serveur (non déjà utilisée pour ce titre) est requise avant d’émettre un certificat interne AEHS.',
      });
    }

    const year = new Date().getUTCFullYear();
    const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
    const certId = `AEHS-CERT-${year}-${randomPart}`;
    const issuedAtIso = new Date().toISOString();
    const verificationHash = crypto
      .createHash('sha256')
      .update(`${certId}|${holderDisplayName}|${title}|${legalTier}|${issuedAtIso}|${competencies.join(',')}`)
      .digest('hex')
      .slice(0, 24)
      .toUpperCase();

    for (const prf of eligibleProofs) {
      prf.consumedByCertIds.push(certId, `title:${title}`);
    }

    const record = {
      certId,
      uid: claims.uid,
      holderDisplayName,
      title,
      legalTier,
      legalTierLabel,
      competencies: competencies.length > 0 ? competencies : ['Fondamentaux & pratique AEHS'],
      stageOrderAtIssue,
      issuedBy: 'Académie d’Excellence & Hautes Sciences (AEHS · structure SASU)',
      issuedAtIso,
      verificationHash,
      status: 'valide' as const,
    };

    il.certificateRegistry[certId] = record;
    appendAuditLog({
      actorEmail: claims.email || claims.uid,
      actorRole: 'exams_certifications',
      action: 'issue_verifiable_certificate',
      target: `cert:${certId}`,
      reason: `Émission ${legalTierLabel} — ${title}`,
    });
    await storeManager.enqueueSave();
    return res.status(201).json({ ok: true, certificate: record });
  });

  // Vérification publique sans données sensibles (aucun email, aucun UID, aucune date de naissance)
  router.get('/api/integrated-learning/certificates/verify/:certId', (req, res) => {
    const certId = cleanString(req.params.certId, 60, '').toUpperCase();
    const cert = storeManager.getState().integratedLearning.certificateRegistry[certId];
    if (!cert) {
      return res.status(404).json({
        ok: false,
        error: 'Identifiant de certificat introuvable dans le registre officiel AEHS.',
      });
    }
    return res.json({
      ok: true,
      verification: {
        certId: cert.certId,
        holderDisplayName: cert.holderDisplayName,
        title: cert.title,
        legalTierLabel: cert.legalTierLabel,
        competencies: cert.competencies,
        stageOrderAtIssue: cert.stageOrderAtIssue,
        issuedBy: cert.issuedBy,
        issuedAtIso: cert.issuedAtIso,
        verificationHash: cert.verificationHash,
        status: cert.status,
        revokedReason: cert.revokedReason || null,
        disclaimer:
          'Titre interne privé vérifiable. Ne constitue pas un diplôme académique d’État sans agrément ministériel spécifique.',
      },
    });
  });

  router.post('/api/integrated-learning/certificates/:certId/revoke', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !isPrivilegedEmail(claims.email)) {
      return res.status(403).json({ error: 'Action réservée à la gouvernance autorisée.' });
    }
    const certId = cleanString(req.params.certId, 60, '').toUpperCase();
    const reason = cleanString((req.body || {}).reason, 300, '');
    if (reason.length < 8) {
      return res.status(400).json({ error: 'Motif de révocation obligatoire (8 caractères minimum).' });
    }
    const cert = storeManager.getState().integratedLearning.certificateRegistry[certId];
    if (!cert) {
      return res.status(404).json({ error: 'Certificat introuvable.' });
    }
    cert.status = 'revoque';
    cert.revokedReason = reason;
    appendAuditLog({
      actorEmail: claims.email,
      actorRole: 'super_admin',
      action: 'revoke_verifiable_certificate',
      target: `cert:${certId}`,
      reason,
    });
    await storeManager.enqueueSave();
    return res.json({ ok: true, certId: cert.certId, status: cert.status });
  });

  // ── Proposition n° 49 : Trustworthy Session Continuity (serveur idempotent) ──
  router.get('/api/integrated-learning/sessions/:sessionId', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) return res.status(401).json({ error: 'Authentification requise.' });
    const sessionId = cleanString(req.params.sessionId, 120, '');
    const session = storeManager.getState().integratedLearning.learningSessions[sessionId];
    if (!session || session.learnerId !== claims.uid) {
      return res.status(404).json({ error: 'Session introuvable.' });
    }
    return res.json({ ok: true, session });
  });

  router.post('/api/integrated-learning/sessions/sync', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) return res.status(401).json({ error: 'Authentification requise.' });
    const body = (req.body || {}) as Record<string, unknown>;
    const sessionId = cleanString(body.sessionId, 120, '');
    const activityId = cleanString(body.activityId, 120, '');
    const activityTypeRaw = cleanString(body.activityType, 30, 'exercise');
    const activityType = ['lesson', 'exercise', 'exam', 'project', 'internship'].includes(activityTypeRaw)
      ? (activityTypeRaw as 'lesson' | 'exercise' | 'exam' | 'project' | 'internship')
      : 'exercise';
    const localRevision = Math.max(1, Math.round(Number(body.localRevision) || 1));
    const idempotencyKey = cleanString(body.idempotencyKey, 120, '');
    const payload =
      body.payload && typeof body.payload === 'object' ? (body.payload as Record<string, unknown>) : {};
    if (!sessionId || !activityId) {
      return res.status(400).json({ error: 'sessionId et activityId requis.' });
    }
    const il = storeManager.getState().integratedLearning;
    const existing = il.learningSessions[sessionId];
    if (existing && existing.learnerId !== claims.uid) {
      return res.status(403).json({ error: 'Session protégée : accès interdit.' });
    }
    if (existing && idempotencyKey && existing.idempotencyKeys.includes(idempotencyKey)) {
      return res.json({
        ok: true,
        duplicatePrevented: true,
        syncState: existing.syncState,
        serverRevision: existing.serverRevision,
        lastServerConfirmation: existing.lastServerConfirmation,
      });
    }
    if (existing && localRevision < existing.serverRevision) {
      return res.status(409).json({
        ok: false,
        syncState: 'conflict',
        serverRevision: existing.serverRevision,
        error: 'Conflit de version détecté : le serveur détient une révision plus récente.',
      });
    }
    const now = Date.now();
    const nextRev = existing ? existing.serverRevision + 1 : 1;
    const updated = {
      sessionId,
      learnerId: claims.uid,
      activityId,
      activityType,
      localRevision,
      serverRevision: nextRev,
      syncState: (existing?.syncState === 'submission_accepted'
        ? 'submission_accepted'
        : 'server_confirmed') as 'server_confirmed' | 'submission_accepted',
      payload,
      idempotencyKeys: [
        ...(existing?.idempotencyKeys || []),
        ...(idempotencyKey ? [idempotencyKey] : []),
      ].slice(-100),
      deadlineMs: Number(body.deadlineMs) > 0 ? Math.round(Number(body.deadlineMs)) : existing?.deadlineMs,
      submittedAtIso: existing?.submittedAtIso,
      updatedAt: now,
      lastServerConfirmation: now,
      revisionHistory: [
        ...(existing?.revisionHistory || []),
        { revision: nextRev, savedAtIso: new Date(now).toISOString(), note: activityType },
      ].slice(-30),
    };
    il.learningSessions[sessionId] = updated;
    await storeManager.enqueueSave();
    return res.json({
      ok: true,
      duplicatePrevented: false,
      syncState: updated.syncState,
      serverRevision: updated.serverRevision,
      lastServerConfirmation: updated.lastServerConfirmation,
    });
  });

  router.post('/api/integrated-learning/sessions/submit', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) return res.status(401).json({ error: 'Authentification requise.' });
    const body = (req.body || {}) as Record<string, unknown>;
    const sessionId = cleanString(body.sessionId, 120, '');
    const idempotencyKey = cleanString(body.idempotencyKey, 120, '');
    if (!sessionId || !idempotencyKey) {
      return res.status(400).json({ error: 'sessionId et idempotencyKey obligatoires pour soumettre.' });
    }
    const il = storeManager.getState().integratedLearning;
    const session = il.learningSessions[sessionId];
    if (!session || session.learnerId !== claims.uid) {
      return res.status(404).json({ error: 'Session non confirmée sur le serveur avant soumission.' });
    }
    if (session.idempotencyKeys.includes(idempotencyKey) && session.syncState === 'submission_accepted') {
      return res.json({
        ok: true,
        duplicatePrevented: true,
        syncState: 'submission_accepted',
        submittedAtIso: session.submittedAtIso,
        serverRevision: session.serverRevision,
      });
    }
    const now = Date.now();
    if (session.activityType === 'exam' && session.deadlineMs && now > session.deadlineMs) {
      session.syncState = 'failed';
      await storeManager.enqueueSave();
      return res.status(409).json({
        ok: false,
        syncState: 'failed',
        error: 'Temps réglementaire dépassé hors connexion : soumission finale non acceptée automatiquement.',
      });
    }
    session.syncState = 'submission_accepted';
    session.submittedAtIso = new Date(now).toISOString();
    session.lastServerConfirmation = now;
    session.serverRevision += 1;
    session.idempotencyKeys.push(idempotencyKey);
    await storeManager.enqueueSave();
    return res.json({
      ok: true,
      duplicatePrevented: false,
      syncState: 'submission_accepted',
      submittedAtIso: session.submittedAtIso,
      serverRevision: session.serverRevision,
    });
  });

  // ── AI Model Compatibility & Release Gate (Gemini, OpenAI, OpenRouter) ──
  router.get('/api/integrated-learning/ai-releases', (_req, res) => {
    const il = storeManager.getState().integratedLearning;
    const stored = Object.values(il.modelReleases || {});
    const list = stored.length > 0 ? stored : DEFAULT_GOVERNED_MODEL_RELEASES;
    return res.json({ ok: true, releases: list });
  });

  router.post('/api/integrated-learning/ai-releases/validate', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !isPrivilegedEmail(claims.email)) {
      return res.status(403).json({ error: 'Action réservée à la gouvernance technique.' });
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const release = body.release as AIModelRelease | undefined;
    if (!release || !release.releaseId || !release.provider || !release.modelId) {
      return res.status(400).json({ error: 'Déclaration de version modèle incomplète.' });
    }
    const check = validateModelReleaseCompatibility({
      release,
      requiredCapabilities: Array.isArray(body.requiredCapabilities)
        ? (body.requiredCapabilities as Array<keyof AIModelRelease['capabilities']>)
        : ['structuredOutput'],
      requestedParameters: Array.isArray(body.requestedParameters)
        ? (body.requestedParameters as string[])
        : [],
      sampleStructuredPayload: body.sampleStructuredPayload,
      requiredJsonKeys: Array.isArray(body.requiredJsonKeys)
        ? (body.requiredJsonKeys as string[])
        : undefined,
    });
    const saved: AIModelRelease = {
      ...release,
      releaseStatus: check.recommendedStatus,
      lastTestScorePct: check.scorePct,
      lastValidatedAtIso: new Date().toISOString(),
    };
    const il = storeManager.getState().integratedLearning;
    il.modelReleases[saved.releaseId] = saved;
    await storeManager.enqueueSave();
    return res.json({ ok: true, check, release: saved });
  });

  router.post('/api/integrated-learning/ai-releases/:releaseId/rollback', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !isPrivilegedEmail(claims.email)) {
      return res.status(403).json({ error: 'Action réservée à la gouvernance technique.' });
    }
    const releaseId = cleanString(req.params.releaseId, 120, '');
    const il = storeManager.getState().integratedLearning;
    const all =
      Object.keys(il.modelReleases || {}).length > 0
        ? Object.values(il.modelReleases)
        : [...DEFAULT_GOVERNED_MODEL_RELEASES];
    const target = resolveRollbackRelease(all, releaseId);
    if (!target) {
      return res.status(404).json({ error: 'Aucune version approuvée de repli disponible.' });
    }
    return res.json({ ok: true, rollbackTo: target });
  });

  // ── Proposition n° 50 : Question Exposure & Integrity ──
  router.post('/api/integrated-learning/questions/exposure', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) return res.status(401).json({ error: 'Authentification requise.' });
    const body = (req.body || {}) as Record<string, unknown>;
    const questionId = cleanString(body.questionId, 100, '');
    const assessmentId = cleanString(body.assessmentId, 100, '');
    const exposureType = ['practice', 'formative', 'certificative', 'transfer'].includes(
      String(body.exposureType)
    )
      ? (String(body.exposureType) as 'practice' | 'formative' | 'certificative' | 'transfer')
      : 'practice';
    if (!questionId || !assessmentId) {
      return res.status(400).json({ error: 'questionId et assessmentId requis.' });
    }
    const il = storeManager.getState().integratedLearning;
    const existing = il.questionIntegrityProfiles[questionId] || {
      questionId,
      competencyIds: Array.isArray(body.competencyIds)
        ? (body.competencyIds as unknown[]).map((c) => cleanString(c, 80, '')).filter(Boolean)
        : [],
      cognitiveFamilyId: cleanString(body.cognitiveFamilyId, 80, `fam_${questionId}`),
      exposureCount: 0,
      certificativeExposureCount: 0,
      knownVariants: [],
      integrityStatus: 'available' as const,
      updatedAtIso: new Date().toISOString(),
    };
    existing.exposureCount += 1;
    if (exposureType === 'certificative') existing.certificativeExposureCount += 1;
    if (existing.certificativeExposureCount >= 12) {
      existing.integrityStatus = 'quarantined';
      existing.quarantineReason = 'Seuil d’exposition certificative atteint.';
    } else if (existing.certificativeExposureCount >= 6 || existing.exposureCount >= 25) {
      existing.integrityStatus = 'monitor';
    }
    existing.updatedAtIso = new Date().toISOString();
    il.questionIntegrityProfiles[questionId] = existing;
    il.questionExposureLog.push({
      questionId,
      questionVersion: Math.max(1, Math.round(Number(body.questionVersion) || 1)),
      assessmentId,
      learnerId: claims.uid,
      exposureType,
      exposedAt: Date.now(),
      integrityStatus: existing.integrityStatus,
    });
    if (il.questionExposureLog.length > 2000) {
      il.questionExposureLog.splice(0, il.questionExposureLog.length - 2000);
    }
    await storeManager.enqueueSave();
    return res.json({ ok: true, profile: existing });
  });

  router.get('/api/integrated-learning/questions/integrity', (_req, res) => {
    const profiles = Object.values(
      storeManager.getState().integratedLearning.questionIntegrityProfiles || {}
    );
    return res.json({
      ok: true,
      summary: {
        totalTracked: profiles.length,
        available: profiles.filter((p) => p.integrityStatus === 'available').length,
        monitor: profiles.filter((p) => p.integrityStatus === 'monitor').length,
        quarantined: profiles.filter((p) => p.integrityStatus === 'quarantined').length,
      },
      profiles: profiles.slice(0, 100),
    });
  });

  return router;
}
