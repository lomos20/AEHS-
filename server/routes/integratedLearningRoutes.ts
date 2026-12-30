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
} from '../persistentStore.ts';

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

  // Vérification serveur du temps actif : empêche les sauts artificiels instantanés
  const mergedStudy: Record<string, number> = { ...(existing?.studySecondsByTier || {}) };
  let cappedCount = 0;
  const elapsedWallSec = existing
    ? Math.max(0, Math.round((nowMs - existing.lastUpdatedAt) / 1000)) + 120
    : 7200; // Première synchronisation hors ligne plafonnée à 2 h par niveau
  for (const [k, v] of Object.entries(incoming.studySecondsByTier)) {
    const prevSec = mergedStudy[k] || 0;
    const maxAllowed = prevSec + elapsedWallSec;
    if (v > maxAllowed) {
      mergedStudy[k] = Math.max(prevSec, maxAllowed);
      cappedCount += 1;
    } else {
      mergedStudy[k] = Math.max(prevSec, v);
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
    deliverableNotes: mergedNotes,
    seenIdempotencyKeys: seenKeys.slice(-200),
    lastUpdatedAt: nowMs,
    lastSyncedAtIso: new Date(nowMs).toISOString(),
    serverVerifiedNote:
      cappedCount > 0
        ? `Contrôle serveur : ${cappedCount} compteur(s) de temps ajusté(s) à la durée réelle écoulée.`
        : 'Contrôle serveur validé : progression monotone conforme.',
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

  // Vue d'ensemble institutionnelle (publique, aucune donnée privée apprenant exposée)
  router.get('/api/integrated-learning/overview', (_req, res) => {
    const il = storeManager.getState().integratedLearning;
    const today = todayKeyUtc();
    const proposedToday = il.dailyAgentProposalLog[today] || 0;
    return res.json({
      ok: true,
      syncedLearnersCount: Object.keys(il.formationProgressByUid).length,
      dailyQuota: {
        dateUtc: today,
        proposedToday,
        maxPerDay: MAX_CANDIDATES_PER_DAY,
        remainingToday: Math.max(0, MAX_CANDIDATES_PER_DAY - proposedToday),
      },
      agentCandidates: il.agentCandidates.slice(0, 40),
      constitutionAmendments: il.constitutionAmendments.slice(0, 40),
      auditNotes: il.auditNotes.slice(0, 10),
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

  // Synchronisation monotone authentifiée des formations (UID dérivé du jeton vérifié)
  router.post('/api/integrated-learning/formation-sync', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentification requise pour synchroniser vos formations.' });
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const sanitized = sanitizeFormationPayload(claims.uid, body);
    const il = storeManager.getState().integratedLearning;
    const prev = il.formationProgressByUid[claims.uid];
    const merged = mergeServerFormationRecord(prev, sanitized);
    il.formationProgressByUid[claims.uid] = merged;
    await storeManager.enqueueSave();
    return res.json({
      ok: true,
      uid: claims.uid,
      progress: merged,
    });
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
    const progress = il.formationProgressByUid[claims.uid];
    const completedCount = progress?.completedTierIds.length || 0;
    const proofCount = Object.keys(progress?.deliverableNotes || {}).length;
    if (legalTier === 'certificat_interne_aehs' && completedCount < 1 && proofCount < 1) {
      return res.status(400).json({
        error:
          'Au moins un niveau pratique ou une preuve vérifiée synchronisée est requis avant d’émettre un certificat interne AEHS.',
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

  return router;
}
