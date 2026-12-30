import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebase';

function safeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `doc_${Date.now()}`;
}

export interface LearnerAttemptPayload {
  kind: 'exercise' | 'quiz' | 'exam' | 'practice' | 'capstone' | 'oral';
  refId: string;
  stageId: string;
  competencyId?: string;
  scorePct: number;
  assisted: boolean;
  rubricVersion?: string;
}

export interface LearnerSubmissionPayload {
  kind: 'tutorial_project' | 'internship' | 'mission' | 'practice_text';
  refId: string;
  title: string;
  excerpt?: string;
  scorePct: number;
  wordCount: number;
  version: number;
  gradingSource: string;
  rubricSummary?: string;
}

export interface StructuredDraftPayload {
  projectId: string;
  version: number;
  documentJson: string;
  plainText?: string;
  wordCount: number;
  pageEstimate: number;
  status: 'draft' | 'review' | 'submitted';
}

export interface ChatHistoryTurnPayload {
  threadId: string;
  role: 'user' | 'assistant';
  channel: 'tutor' | 'professor' | 'jury' | 'eloquence' | 'director';
  content: string;
  modality: 'text' | 'voice' | 'image' | 'file';
  attachmentName?: string;
}

export interface ContestationRecordPayload {
  ticketId: string;
  referenceId: string;
  rubricCriterion: string;
  originalDecision: string;
  reason: string;
  verdict: 'confirmee' | 'ajustee' | 'escaladee_humain';
  independentReview: string;
  provider: string;
}

export interface AuthorshipLedgerPayload {
  title: string;
  contribution: string;
  aiUsed?: string;
  sources?: string;
  stageOrder: number;
}

export interface PsychometricAttemptPayload {
  testVersion: string;
  ageAtTesting: number;
  stageId: string;
  status: 'in_progress' | 'submitted' | 'invalidated';
  provisionalScore: number;
  domainSummary: Record<string, unknown>;
}

export interface QuizHistoryPayload {
  quizId: string;
  scorePct: number;
  manualCount: number;
  totalCount: number;
  fingerprints: string[];
}

export interface CompetencyProgressPayload {
  competencyId: string;
  attempts: number;
  successfulAttempts: number;
  masteryLevel: number;
  retentionScore?: number;
  status: 'not_started' | 'learning' | 'provisional' | 'mastered';
}

const LOCAL_CHAT_KEY = 'aehs_ai_chat_history_v1';
const LOCAL_CHAT_KEY_V2_PREFIX = 'aehs_ai_chat_history_v2_';
const LOCAL_CONTEST_KEY = 'aehs_contestations_v1';
const LOCAL_AUTHORSHIP_KEY = 'aehs_authorship_ledger_v1';
const LOCAL_PSYCHO_KEY = 'aehs_psychometric_attempts_v1';

export function getActiveLocalChatScope(explicitUid?: string): string {
  const rawUid = explicitUid || auth.currentUser?.uid || 'guest';
  return safeDocId(rawUid);
}

export function getScopedChatStorageKey(explicitUid?: string): string {
  return `${LOCAL_CHAT_KEY_V2_PREFIX}${getActiveLocalChatScope(explicitUid)}`;
}

function appendLocal<T>(key: string, item: T, maxItems = 120): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(key);
    const prev = raw ? (JSON.parse(raw) as T[]) : [];
    const next = [item, ...(Array.isArray(prev) ? prev : [])].slice(0, maxItems);
    window.localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalList<T>(key: string): T[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export async function recordLearnerAttempt(payload: LearnerAttemptPayload): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const attemptId = safeDocId(`${payload.kind}_${payload.refId}_${Date.now()}`);
  try {
    await setDoc(doc(db, 'users', uid, 'attempts', attemptId), {
      uid,
      kind: payload.kind,
      refId: payload.refId.slice(0, 120),
      stageId: payload.stageId.slice(0, 60),
      ...(payload.competencyId ? { competencyId: payload.competencyId.slice(0, 60) } : {}),
      scorePct: Math.max(0, Math.min(100, Math.round(payload.scorePct))),
      assisted: Boolean(payload.assisted),
      ...(payload.rubricVersion ? { rubricVersion: payload.rubricVersion.slice(0, 40) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking when offline or guest
  }
}

export async function syncLearnerSubmission(payload: LearnerSubmissionPayload): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const subId = safeDocId(`${payload.kind}_${payload.refId}_v${payload.version}_${Date.now()}`);
  try {
    await setDoc(doc(db, 'users', uid, 'submissions', subId), {
      uid,
      kind: payload.kind,
      refId: payload.refId.slice(0, 120),
      title: payload.title.slice(0, 180) || 'Livrable AEHS',
      excerpt: (payload.excerpt || '').slice(0, 20000),
      scorePct: Math.max(0, Math.min(100, Math.round(payload.scorePct))),
      wordCount: Math.max(0, Math.min(500000, Math.round(payload.wordCount))),
      version: Math.max(1, Math.min(1000, Math.round(payload.version))),
      gradingSource: payload.gradingSource.slice(0, 40) || 'hybrid',
      rubricSummary: (payload.rubricSummary || '').slice(0, 4000),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Local submission archive remains intact when offline
  }
}

export async function syncSeenFingerprints(scope: string, fingerprints: string[]): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const seenId = safeDocId(scope);
  const json = JSON.stringify(fingerprints.slice(-400)).slice(0, 20000);
  try {
    await setDoc(doc(db, 'users', uid, 'seen', seenId), {
      uid,
      scope: scope.slice(0, 80),
      fingerprintsJson: json,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Offline fallback stays in localStorage
  }
}

export async function syncStructuredDraft(payload: StructuredDraftPayload): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const draftId = safeDocId(`${payload.projectId}_v${payload.version}`);
  try {
    await setDoc(doc(db, 'users', uid, 'drafts', draftId), {
      uid,
      projectId: payload.projectId.slice(0, 120),
      version: Math.max(1, Math.min(1000, Math.round(payload.version))),
      documentJson: payload.documentJson.slice(0, 40000),
      plainText: (payload.plainText || '').slice(0, 40000),
      wordCount: Math.max(0, Math.min(500000, Math.round(payload.wordCount))),
      pageEstimate: Math.max(0, Math.min(2000, Math.round(payload.pageEstimate))),
      status: payload.status,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Draft already autosaved locally
  }
}

export async function syncCompetencyProgress(payload: CompetencyProgressPayload): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const compId = safeDocId(payload.competencyId);
  try {
    await setDoc(doc(db, 'users', uid, 'competencyProgress', compId), {
      uid,
      competencyId: payload.competencyId.slice(0, 60),
      attempts: Math.max(0, Math.min(100000, Math.round(payload.attempts))),
      successfulAttempts: Math.max(0, Math.min(100000, Math.round(payload.successfulAttempts))),
      masteryLevel: Math.max(0, Math.min(100, Math.round(payload.masteryLevel))),
      ...(typeof payload.retentionScore === 'number'
        ? { retentionScore: Math.max(0, Math.min(100, Math.round(payload.retentionScore))) }
        : {}),
      status: payload.status,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking
  }
}

export async function savePsychometricAttempt(payload: PsychometricAttemptPayload): Promise<void> {
  appendLocal(LOCAL_PSYCHO_KEY, { ...payload, createdAtIso: new Date().toISOString() }, 40);
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const id = safeDocId(`psy_${payload.stageId}_${Date.now()}`);
  try {
    await setDoc(doc(db, 'users', uid, 'psychometricAttempts', id), {
      uid,
      testVersion: payload.testVersion.slice(0, 40),
      ageAtTesting: Math.max(2, Math.min(110, Math.round(payload.ageAtTesting))),
      stageId: payload.stageId.slice(0, 40),
      status: payload.status,
      provisionalScore: Math.max(0, Math.min(100, Math.round(payload.provisionalScore))),
      domainSummaryJson: JSON.stringify(payload.domainSummary).slice(0, 8000),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Stored locally
  }
}

export async function saveQuizHistoryRecord(payload: QuizHistoryPayload): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const id = safeDocId(`qh_${payload.quizId}_${Date.now()}`);
  try {
    await setDoc(doc(db, 'users', uid, 'quizHistory', id), {
      uid,
      quizId: payload.quizId.slice(0, 120),
      scorePct: Math.max(0, Math.min(100, Math.round(payload.scorePct))),
      manualCount: Math.max(0, Math.min(100, Math.round(payload.manualCount))),
      totalCount: Math.max(1, Math.min(200, Math.round(payload.totalCount))),
      fingerprintsJson: JSON.stringify(payload.fingerprints.slice(0, 100)).slice(0, 8000),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking
  }
}

export async function saveAuthorshipEntry(payload: AuthorshipLedgerPayload): Promise<void> {
  appendLocal(LOCAL_AUTHORSHIP_KEY, { ...payload, createdAtIso: new Date().toISOString() }, 80);
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const id = safeDocId(`auth_${Date.now()}`);
  try {
    await setDoc(doc(db, 'users', uid, 'authorshipLedger', id), {
      uid,
      title: payload.title.slice(0, 180) || 'Dossier AEHS',
      contribution: payload.contribution.slice(0, 4000) || 'Contribution personnelle déclarée',
      aiUsed: (payload.aiUsed || '').slice(0, 1000),
      sources: (payload.sources || '').slice(0, 2000),
      stageOrder: Math.max(1, Math.min(20, Math.round(payload.stageOrder))),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Local fallback saved
  }
}

export async function saveContestationRecord(payload: ContestationRecordPayload): Promise<void> {
  appendLocal(LOCAL_CONTEST_KEY, { ...payload, createdAtIso: new Date().toISOString() }, 60);
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const id = safeDocId(payload.ticketId);
  try {
    await setDoc(doc(db, 'users', uid, 'contestations', id), {
      uid,
      ticketId: payload.ticketId.slice(0, 80),
      referenceId: payload.referenceId.slice(0, 120),
      rubricCriterion: payload.rubricCriterion.slice(0, 240),
      originalDecision: payload.originalDecision.slice(0, 1000),
      reason: payload.reason.slice(0, 1500),
      verdict: payload.verdict,
      independentReview: payload.independentReview.slice(0, 3000),
      provider: payload.provider.slice(0, 80),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Local fallback saved
  }
}

export interface StoredChatTurn extends ChatHistoryTurnPayload {
  id: string;
  ownerUidScope: string;
  createdAtIso: string;
}

export interface ChatMemoryScopeOptions {
  uid?: string;
  channel?: StoredChatTurn['channel'];
  threadId?: string;
}

export async function saveChatHistoryTurn(
  payload: ChatHistoryTurnPayload,
  explicitUid?: string
): Promise<void> {
  const scope = getActiveLocalChatScope(explicitUid);
  const scopedKey = getScopedChatStorageKey(explicitUid);
  const turn: StoredChatTurn = {
    ...payload,
    ownerUidScope: scope,
    id: safeDocId(`msg_${payload.channel}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
    createdAtIso: new Date().toISOString(),
  };
  appendLocal(scopedKey, turn, 250);
  const uid = explicitUid || auth.currentUser?.uid;
  if (!uid || uid === 'guest') return;
  try {
    await setDoc(doc(db, 'users', uid, 'chatHistory', turn.id), {
      uid,
      threadId: payload.threadId.slice(0, 120),
      role: payload.role,
      channel: payload.channel,
      content: payload.content.slice(0, 8000),
      modality: payload.modality,
      ...(payload.attachmentName ? { attachmentName: payload.attachmentName.slice(0, 200) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Stored in user-scoped local cache
  }
}

/**
 * Retrieve relevant past AI turns strictly isolated to the active user (and optional channel/thread).
 */
export function retrieveRelevantChatContext(
  queryText: string,
  maxTurns = 6,
  options?: ChatMemoryScopeOptions
): StoredChatTurn[] {
  const scope = getActiveLocalChatScope(options?.uid);
  const scopedKey = getScopedChatStorageKey(options?.uid);
  const all = loadLocalList<StoredChatTurn>(scopedKey).filter((turn) => {
    if (turn.ownerUidScope && turn.ownerUidScope !== scope) return false;
    if (options?.channel && turn.channel !== options.channel) return false;
    if (options?.threadId && turn.threadId !== options.threadId) return false;
    return true;
  });
  if (all.length === 0) return [];
  const tokens = queryText
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 4);
  if (tokens.length === 0) return all.slice(0, maxTurns).reverse();
  const scored = all.map((turn, idx) => {
    const hay = turn.content
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const hits = tokens.reduce((acc, tok) => (hay.includes(tok) ? acc + 1 : acc), 0);
    return { turn, score: hits * 10 + Math.max(0, 5 - idx * 0.1) };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxTurns)
    .map((s) => s.turn);
}

export async function fetchRecentChatHistory(
  maxCount = 40,
  options?: ChatMemoryScopeOptions
): Promise<StoredChatTurn[]> {
  const scope = getActiveLocalChatScope(options?.uid);
  const scopedKey = getScopedChatStorageKey(options?.uid);
  const filterLocal = (): StoredChatTurn[] =>
    loadLocalList<StoredChatTurn>(scopedKey)
      .filter((t) => {
        if (t.ownerUidScope && t.ownerUidScope !== scope) return false;
        if (options?.channel && t.channel !== options.channel) return false;
        if (options?.threadId && t.threadId !== options.threadId) return false;
        return true;
      })
      .slice(0, maxCount);

  const uid = options?.uid || auth.currentUser?.uid;
  if (!uid || uid === 'guest') return filterLocal();
  try {
    const q = query(
      collection(db, 'users', uid, 'chatHistory'),
      orderBy('createdAt', 'desc'),
      limit(Math.min(100, Math.max(1, maxCount)))
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          ownerUidScope: scope,
          threadId: String(data.threadId || 'default'),
          role: (data.role === 'assistant' ? 'assistant' : 'user') as StoredChatTurn['role'],
          channel: (data.channel as StoredChatTurn['channel']) || 'tutor',
          content: String(data.content || ''),
          modality: (data.modality as StoredChatTurn['modality']) || 'text',
          attachmentName: data.attachmentName ? String(data.attachmentName) : undefined,
          createdAtIso: new Date().toISOString(),
        };
      })
      .filter((t) => {
        if (options?.channel && t.channel !== options.channel) return false;
        if (options?.threadId && t.threadId !== options.threadId) return false;
        return true;
      });
  } catch {
    return filterLocal();
  }
}

export { LOCAL_AUTHORSHIP_KEY, LOCAL_CHAT_KEY, LOCAL_CHAT_KEY_V2_PREFIX, LOCAL_CONTEST_KEY, LOCAL_PSYCHO_KEY };
