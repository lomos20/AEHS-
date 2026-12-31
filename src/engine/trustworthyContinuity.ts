// Proposition n° 49 — AEHS Trustworthy Session Continuity
// Distingue rigoureusement l'enregistrement local de la confirmation serveur.
// Gère les 6 états de synchronisation, les règles par type d'activité,
// l'idempotence des soumissions et l'hygiène sur appareils partagés.

export type SyncState =
  | 'local_only'
  | 'pending'
  | 'server_confirmed'
  | 'submission_accepted'
  | 'conflict'
  | 'failed';

export type SessionActivityType =
  | 'lesson'
  | 'exercise'
  | 'exam'
  | 'project'
  | 'internship';

export interface LearningSessionState {
  sessionId: string;
  learnerId: string;
  activityId: string;
  activityType: SessionActivityType;
  localRevision: number;
  serverRevision?: number;
  syncState: SyncState;
  updatedAt: number;
  lastServerConfirmation?: number;
  deadlineMs?: number;
  payload?: Record<string, unknown>;
  lastError?: string;
}

export const SYNC_STATE_META: Record<
  SyncState,
  { label: string; shortAdvice: string; isServerVerified: boolean }
> = {
  local_only: {
    label: 'Enregistré localement',
    shortAdvice: 'Données présentes sur cet appareil uniquement. Ne fermez pas avant confirmation.',
    isServerVerified: false,
  },
  pending: {
    label: 'En synchronisation',
    shortAdvice: 'Transmission en cours. Le serveur n’a pas encore confirmé la réception.',
    isServerVerified: false,
  },
  server_confirmed: {
    label: 'Confirmé par le serveur',
    shortAdvice: 'Travail reçu et enregistré durablement sur le serveur.',
    isServerVerified: true,
  },
  submission_accepted: {
    label: 'Soumission validée',
    shortAdvice: 'Opération finale acceptée par le serveur avec horodatage officiel.',
    isServerVerified: true,
  },
  conflict: {
    label: 'Conflit de version',
    shortAdvice: 'Une version plus récente existe sur le serveur. Comparez avant d’écraser.',
    isServerVerified: false,
  },
  failed: {
    label: 'Échec réseau',
    shortAdvice: 'La transmission n’a pas abouti. Vos réponses locales restent conservées.',
    isServerVerified: false,
  },
};

export const ACTIVITY_CONTINUITY_POLICY: Record<
  SessionActivityType,
  { label: string; offlineRule: string; allowsAutoSubmitOnReconnect: boolean }
> = {
  lesson: {
    label: 'Cours',
    offlineRule: 'Conserve la dernière position et restaure la session après interruption.',
    allowsAutoSubmitOnReconnect: true,
  },
  exercise: {
    label: 'Exercice',
    offlineRule: 'Conserve la dernière réponse et reprend dès le retour du réseau.',
    allowsAutoSubmitOnReconnect: true,
  },
  exam: {
    label: 'Examen',
    offlineRule:
      'Brouillons autorisés uniquement. Jamais marqué soumis sans confirmation serveur ; expiration hors connexion soumise au règlement.',
    allowsAutoSubmitOnReconnect: false,
  },
  project: {
    label: 'Projet tutoriel',
    offlineRule: 'Préserve les révisions successives sans écrasement silencieux.',
    allowsAutoSubmitOnReconnect: false,
  },
  internship: {
    label: 'Stage / Pratique',
    offlineRule: 'Maintient la chronologie des observations et permet une reprise fidèle.',
    allowsAutoSubmitOnReconnect: true,
  },
};

const STORAGE_PREFIX = 'aehs_session_continuity_v1_';
const MAX_LOCAL_AGE_MS = 14 * 24 * 60 * 60 * 1000; // Politique d'hygiène appareil partagé (14 jours)

function scopeKey(learnerId: string): string {
  const safe = String(learnerId || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return `${STORAGE_PREFIX}${safe}`;
}

export function buildIdempotencyKey(session: LearningSessionState, op: 'sync' | 'submit'): string {
  return `sess_${op}_${session.sessionId}_rev${session.localRevision}`;
}

export function saveLocalLearningSession(session: LearningSessionState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const key = scopeKey(session.learnerId);
    const raw = window.localStorage.getItem(key);
    const all = raw ? (JSON.parse(raw) as Record<string, LearningSessionState>) : {};
    all[session.sessionId] = session;
    // Purge les entrées expirées (hygiène données sensibles sur appareil partagé)
    const now = Date.now();
    for (const [id, s] of Object.entries(all)) {
      if (now - (s.updatedAt || 0) > MAX_LOCAL_AGE_MS) {
        delete all[id];
      }
    }
    window.localStorage.setItem(key, JSON.stringify(all));
  } catch {
    // Stockage plein ou bloqué
  }
}

export function loadLocalLearningSessions(learnerId: string): LearningSessionState[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(scopeKey(learnerId));
    if (!raw) return [];
    const all = JSON.parse(raw) as Record<string, LearningSessionState>;
    const now = Date.now();
    return Object.values(all)
      .filter((s) => s && s.learnerId === learnerId && now - (s.updatedAt || 0) <= MAX_LOCAL_AGE_MS)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function canAcceptFinalSubmission(
  session: LearningSessionState,
  nowMs = Date.now()
): { allowed: boolean; state: SyncState; reason: string } {
  if (session.syncState === 'conflict') {
    return {
      allowed: false,
      state: 'conflict',
      reason: 'Résolvez le conflit de version avant de soumettre.',
    };
  }
  if (session.activityType === 'exam' && session.deadlineMs && nowMs > session.deadlineMs) {
    return {
      allowed: false,
      state: 'failed',
      reason: 'Le temps réglementaire de l’examen a expiré hors connexion.',
    };
  }
  if (!session.serverRevision || !session.lastServerConfirmation) {
    return {
      allowed: false,
      state: 'local_only',
      reason: 'Aucune confirmation serveur reçue : l’examen n’est pas encore considéré comme soumis.',
    };
  }
  return {
    allowed: true,
    state: 'submission_accepted',
    reason: 'Conditions satisfaites pour demander la validation serveur finale.',
  };
}

export function detectVersionConflict(localRev: number, serverRev?: number): boolean {
  if (typeof serverRev !== 'number') return false;
  return localRev < serverRev;
}
