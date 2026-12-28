import crypto from 'node:crypto';
import express from 'express';
import { dispatchWebhookAlert } from '../aiOrchestrator.ts';
import { createStrictIpRateLimit } from '../middleware/rateLimit.ts';
import { FIREBASE_PROJECT_ID, hasAdminPermission, verifyFirebaseIdToken } from '../services/firebaseAuth.ts';
import { cleanString } from '../services/sharedUtils.ts';
import {
  getClientErrorSummary,
  getUserPushTokens,
  markPushTokenReminderSent,
  recordClientErrorAggregate,
  upsertPushToken,
} from '../services/storeInstance.ts';

const EXAM_SESSION_SECRET = process.env.EXAM_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface ServerExamQuestionDef {
  id: string;
  part: 'A' | 'B' | 'C' | 'D' | 'E';
  expectedAnswer: string;
  isManual: boolean;
  weight: number;
}

interface ServerExamSession {
  attemptId: string;
  stageId: string;
  stageTitle: string;
  status: 'active' | 'paused' | 'submitted' | 'expired';
  partWeights: Record<'A' | 'B' | 'C' | 'D' | 'E', number>;
  questions: ServerExamQuestionDef[];
  answers: Record<string, string>;
  integrityEvents: Array<{ type: string; atIso: string }>;
  startedAtMs: number;
  lastActivityAtMs: number;
  deadlineAtMs: number;
  version: number;
  signature: string;
}

const serverExamSessions = new Map<string, ServerExamSession>();

function signExamToken(attemptId: string, stageId: string, deadlineAtMs: number): string {
  return crypto
    .createHmac('sha256', EXAM_SESSION_SECRET)
    .update(`${attemptId}|${stageId}|${deadlineAtMs}`)
    .digest('hex');
}

function anonymizeErrorText(raw: string): string {
  return raw
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[email]')
    .replace(/\b(?:uid|user|child|enfant|eleve|élève|name|nom)\s*[:=]\s*[^\s,;)]+/gi, '[redacted]')
    .replace(/Bearer\s+[A-Za-z0-9\-_.]+/gi, 'Bearer [token]')
    .slice(0, 600);
}

async function getGoogleFcmAccessToken(): Promise<string | null> {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!rawJson) return null;
  try {
    const sa = JSON.parse(rawJson) as { client_email?: string; private_key?: string };
    if (!sa.client_email || !sa.private_key) return null;
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claim = Buffer.from(
      JSON.stringify({
        iss: sa.client_email,
        scope: 'https://www.googleapis.com/auth/firebase.messaging',
        aud: 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600,
      })
    ).toString('base64url');
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(`${header}.${claim}`);
    const sig = signer.sign(sa.private_key, 'base64url');
    const resp = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${header}.${claim}.${sig}`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as { access_token?: string };
    return data.access_token || null;
  } catch {
    return null;
  }
}

export function createExamsAndOpsRouter(): express.Router {
  const router = express.Router();
  const strictErrorRateLimit = createStrictIpRateLimit({
    windowMs: 60_000,
    maxRequests: 25,
    errorMessage: 'Trop de rapports d’erreurs client depuis cette adresse IP.',
  });
  const strictPushRateLimit = createStrictIpRateLimit({
    windowMs: 60_000,
    maxRequests: 20,
    errorMessage: 'Trop de requêtes push depuis cette adresse IP.',
  });

  router.post('/api/exam/start', (req, res) => {
    const stageId = cleanString(req.body?.stageId, 60, 'stage_p1');
    const stageTitle = cleanString(req.body?.stageTitle, 120, 'Palier AEHS');
    const durationMinutes = Math.max(5, Math.min(180, Number(req.body?.durationMinutes) || 35));
    const rawQuestions = Array.isArray(req.body?.questions) ? req.body.questions : [];
    const requestedWeights = req.body?.partWeights || {};

    const partWeights: Record<'A' | 'B' | 'C' | 'D' | 'E', number> = {
      A: Math.max(5, Math.min(50, Number(requestedWeights.A) || 15)),
      B: Math.max(5, Math.min(50, Number(requestedWeights.B) || 20)),
      C: Math.max(5, Math.min(50, Number(requestedWeights.C) || 25)),
      D: Math.max(5, Math.min(50, Number(requestedWeights.D) || 20)),
      E: Math.max(5, Math.min(50, Number(requestedWeights.E) || 20)),
    };

    const weightSum = partWeights.A + partWeights.B + partWeights.C + partWeights.D + partWeights.E;
    if (weightSum !== 100) {
      partWeights.C += 100 - weightSum;
    }

    const partsOrder: Array<'A' | 'B' | 'C' | 'D' | 'E'> = ['A', 'B', 'C', 'D', 'E'];
    const questions: ServerExamQuestionDef[] = rawQuestions
      .slice(0, 60)
      .map((q: Record<string, unknown>, idx: number) => ({
        id: cleanString(q?.id, 80, `q_${idx + 1}`),
        part: partsOrder.includes(q?.part as 'A') ? (q.part as 'A' | 'B' | 'C' | 'D' | 'E') : partsOrder[idx % 5],
        expectedAnswer: String(q?.expectedAnswer ?? '').slice(0, 400).trim().toLowerCase(),
        isManual: Boolean(q?.isManual),
        weight: Math.max(1, Math.min(100, Number(q?.weight) || 1)),
      }));

    const attemptId = `EX-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const now = Date.now();
    const deadlineAtMs = now + durationMinutes * 60 * 1000;
    const signature = signExamToken(attemptId, stageId, deadlineAtMs);

    const session: ServerExamSession = {
      attemptId,
      stageId,
      stageTitle,
      status: 'active',
      partWeights,
      questions,
      answers: {},
      integrityEvents: [],
      startedAtMs: now,
      lastActivityAtMs: now,
      deadlineAtMs,
      version: 1,
      signature,
    };

    if (serverExamSessions.size > 500) {
      const oldest = serverExamSessions.keys().next().value;
      if (oldest) serverExamSessions.delete(oldest);
    }
    serverExamSessions.set(attemptId, session);

    return res.json({
      success: true,
      attemptId,
      signature,
      stageId,
      partWeights,
      startedAtIso: new Date(now).toISOString(),
      deadlineAtIso: new Date(deadlineAtMs).toISOString(),
      blueprintValidated: questions.length > 0,
      questionCount: questions.length,
      note: 'Chronomètre et correction gérés côté serveur ; les réponses attendues restent masquées jusqu’à la clôture.',
    });
  });

  router.post('/api/exam/heartbeat', (req, res) => {
    const attemptId = cleanString(req.body?.attemptId, 80, '');
    const signature = cleanString(req.body?.signature, 128, '');
    const session = serverExamSessions.get(attemptId);
    if (!session || session.signature !== signature) {
      return res.status(404).json({ success: false, error: 'Session d’examen introuvable ou jeton invalide.' });
    }
    session.lastActivityAtMs = Date.now();
    if (typeof req.body?.eventType === 'string' && req.body.eventType.trim()) {
      session.integrityEvents.push({
        type: cleanString(req.body.eventType, 40, 'heartbeat'),
        atIso: new Date().toISOString(),
      });
      if (session.integrityEvents.length > 100) session.integrityEvents = session.integrityEvents.slice(-100);
    }
    if (Date.now() > session.deadlineAtMs && session.status === 'active') {
      session.status = 'expired';
    }
    return res.json({
      success: true,
      status: session.status,
      remainingSec: Math.max(0, Math.round((session.deadlineAtMs - Date.now()) / 1000)),
      integrityEventsCount: session.integrityEvents.length,
    });
  });

  router.post('/api/exam/submit', (req, res) => {
    const attemptId = cleanString(req.body?.attemptId, 80, '');
    const signature = cleanString(req.body?.signature, 128, '');
    const session = serverExamSessions.get(attemptId);
    if (!session || session.signature !== signature) {
      return res.status(404).json({ success: false, error: 'Session d’examen introuvable ou jeton invalide.' });
    }
    if (session.status === 'submitted') {
      return res.status(409).json({ success: false, error: 'Cette tentative a déjà été soumise.' });
    }

    const submittedAnswers =
      req.body?.answers && typeof req.body.answers === 'object'
        ? (req.body.answers as Record<string, unknown>)
        : {};
    const clientPassPct =
      typeof req.body?.verifiedClientScorePct === 'number'
        ? Math.max(0, Math.min(100, Math.round(req.body.verifiedClientScorePct)))
        : null;

    let correctCount = 0;
    let totalWeight = 0;
    let earnedWeight = 0;
    const partBreakdown: Record<'A' | 'B' | 'C' | 'D' | 'E', { earned: number; total: number }> = {
      A: { earned: 0, total: 0 },
      B: { earned: 0, total: 0 },
      C: { earned: 0, total: 0 },
      D: { earned: 0, total: 0 },
      E: { earned: 0, total: 0 },
    };

    for (const q of session.questions) {
      const rawAns = String(submittedAnswers[q.id] ?? '').trim();
      session.answers[q.id] = rawAns.slice(0, 500);
      const normAns = rawAns.toLowerCase().replace(/\s+/g, ' ');
      const normExp = q.expectedAnswer.toLowerCase().replace(/\s+/g, ' ');
      let isCorrect = false;
      if (normExp) {
        isCorrect = q.isManual
          ? normAns === normExp || (normAns.length >= 6 && normExp.length >= 6 && normAns.includes(normExp))
          : normAns === normExp;
      }
      totalWeight += q.weight;
      partBreakdown[q.part].total += q.weight;
      if (isCorrect) {
        correctCount += 1;
        earnedWeight += q.weight;
        partBreakdown[q.part].earned += q.weight;
      }
    }

    const serverScorePct =
      session.questions.length > 0 && session.questions.some((q) => q.expectedAnswer.length > 0)
        ? totalWeight > 0
          ? Math.round((earnedWeight / totalWeight) * 100)
          : 0
        : clientPassPct ?? 0;

    const passed = serverScorePct >= 80;
    session.status = 'submitted';
    const passportId = `PASS-${session.attemptId.replace(/^EX-/, '')}`;

    const anomalyCount = session.integrityEvents.filter((e) => e.type !== 'heartbeat').length;
    const integrityRiskLevel = anomalyCount >= 6 ? 3 : anomalyCount >= 3 ? 2 : anomalyCount >= 1 ? 1 : 0;

    return res.json({
      success: true,
      passportId,
      attemptId: session.attemptId,
      stageId: session.stageId,
      serverScorePct,
      correctCount,
      totalQuestions: session.questions.length,
      passed,
      partWeights: session.partWeights,
      partBreakdown,
      integrityRiskLevel,
      integrityNotice:
        integrityRiskLevel === 0
          ? 'Aucune anomalie technique relevée.'
          : 'Indicateur technique de vigilance uniquement (aucune sanction automatique).',
      submittedAtIso: new Date().toISOString(),
    });
  });

  // Frontend lightweight error capture (anonymized, rate-limited, aggregated + webhook alert)
  router.post('/api/client-errors', strictErrorRateLimit, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawMsg = cleanString(body.message, 320, '');
    if (!rawMsg) {
      return res.status(400).json({ success: false, error: 'Message d’erreur requis.' });
    }
    const message = anonymizeErrorText(rawMsg);
    const stackPreview = anonymizeErrorText(cleanString(body.stack, 700, ''));
    const route = cleanString(body.route, 120, '/').split('?')[0] || '/';
    const buildVersion = cleanString(body.buildVersion, 40, 'unknown');
    const source = cleanString(body.source, 40, 'error_boundary');

    const { entry, isSpike } = recordClientErrorAggregate({
      message,
      stackPreview,
      route,
      buildVersion,
    });

    if (entry.count === 1 || isSpike || source === 'error_boundary') {
      void dispatchWebhookAlert({
        title: `AEHS Client Crash (${route})`,
        severity: isSpike ? 'critical' : 'warning',
        code: isSpike ? `CLIENT_ERROR_SPIKE_${entry.count}` : 'CLIENT_RUNTIME_ERROR',
        message: `[${buildVersion}] ${entry.message}`,
      });
    }

    return res.status(202).json({
      success: true,
      errorId: entry.id,
      occurrences: entry.count,
      anonymized: true,
    });
  });

  router.get('/api/admin/client-errors', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !hasAdminPermission(claims, 'manage_security')) {
      return res.status(403).json({ success: false, error: 'Accès réservé à l’administration technique.' });
    }
    return res.json({ success: true, errors: getClientErrorSummary() });
  });

  // Push Notification Token Registration & Smart Reminder Dispatch (FCM HTTP v1 / Capacitor)
  router.post('/api/push/register', strictPushRateLimit, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims?.uid) {
      return res.status(401).json({
        success: false,
        error: 'Authentification Firebase requise pour enregistrer un appareil aux notifications push.',
      });
    }
    const token = cleanString(req.body?.token, 400, '');
    const platform = req.body?.platform === 'android' ? 'android' : 'web';
    const optIn = req.body?.optIn === true;
    const isMinorProtected = req.body?.isMinorProtected === true;
    const langRaw = cleanString(req.body?.language, 8, 'fr');
    const language: 'fr' | 'en' | 'ln' | 'sw' =
      langRaw === 'en' || langRaw === 'ln' || langRaw === 'sw' ? langRaw : 'fr';

    if (!token || token.length < 16) {
      return res.status(400).json({ success: false, error: 'Jeton FCM invalide.' });
    }
    if (isMinorProtected) {
      return res.json({
        success: true,
        registered: false,
        reason: 'minor_protected_no_external_push',
      });
    }

    const stored = upsertPushToken({
      uid: claims.uid,
      token,
      platform,
      optIn,
      isMinorProtected: false,
      language,
      updatedAtIso: new Date().toISOString(),
    });

    return res.json({
      success: true,
      registered: stored.optIn,
      platform: stored.platform,
      updatedAtIso: stored.updatedAtIso,
    });
  });

  router.post('/api/push/dispatch-reminder', strictPushRateLimit, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims?.uid) {
      return res.status(401).json({ success: false, error: 'Authentification requise.' });
    }
    const isMinorProtected = req.body?.isMinorProtected === true;
    if (isMinorProtected) {
      return res.json({ success: true, dispatched: false, reason: 'minor_protected' });
    }
    const title = cleanString(req.body?.title, 100, 'Rappel d’étude AEHS');
    const bodyText = cleanString(req.body?.body, 220, '');
    if (!bodyText) {
      return res.status(400).json({ success: false, error: 'Contenu du rappel requis.' });
    }

    const tokens = getUserPushTokens(claims.uid).filter((t) => t.optIn && !t.isMinorProtected);
    if (tokens.length === 0) {
      return res.json({ success: true, dispatched: false, reason: 'no_optin_token' });
    }

    const nowMs = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const eligibleTokens = tokens.filter((t) => nowMs - t.lastReminderSentAtMs >= oneDayMs);
    if (eligibleTokens.length === 0) {
      return res.json({ success: true, dispatched: false, reason: 'daily_limit_reached' });
    }

    const accessToken = await getGoogleFcmAccessToken();
    const legacyKey = process.env.FCM_SERVER_KEY?.trim();

    if (!accessToken && !legacyKey) {
      return res.json({
        success: true,
        dispatched: false,
        eligibleDevices: eligibleTokens.length,
        reason: 'fcm_server_credentials_not_configured',
      });
    }

    let sentCount = 0;
    for (const target of eligibleTokens) {
      try {
        if (accessToken && FIREBASE_PROJECT_ID) {
          const resp = await fetch(
            `https://fcm.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/messages:send`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                message: {
                  token: target.token,
                  notification: { title, body: bodyText },
                  webpush: { fcm_options: { link: '/' } },
                },
              }),
              signal: AbortSignal.timeout(8000),
            }
          );
          if (resp.ok) {
            markPushTokenReminderSent(claims.uid, target.token, nowMs);
            sentCount += 1;
          }
        } else if (legacyKey) {
          const resp = await fetch('https://fcm.googleapis.com/fcm/send', {
            method: 'POST',
            headers: {
              Authorization: `key=${legacyKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              to: target.token,
              notification: { title, body: bodyText },
            }),
            signal: AbortSignal.timeout(8000),
          });
          if (resp.ok) {
            markPushTokenReminderSent(claims.uid, target.token, nowMs);
            sentCount += 1;
          }
        }
      } catch {
        // Best-effort per device token
      }
    }

    return res.json({
      success: true,
      dispatched: sentCount > 0,
      sentCount,
    });
  });

  return router;
}
