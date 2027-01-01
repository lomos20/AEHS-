import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import type {
  AgentTraceRecord,
  AnalysisReportRecord,
  BookSkillRecord,
} from './studioGovernance';

const MAX_CLOUD_LIMIT = 25;
const READ_TIMEOUT_MS = 8000;

function withTimeout<T>(promise: Promise<T>, ms = READ_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('Délai Firestore dépassé')), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `doc_${Date.now()}`;
}

export interface StudioCloudResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

function formatCloudError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'permission-denied') {
    return 'Accès Firestore refusé pour ce compte (les données restent sauvegardées en local).';
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.toLowerCase().includes('permission')) {
    return 'Accès Firestore refusé pour ce compte (les données restent sauvegardées en local).';
  }
  return msg.slice(0, 160) || 'Synchronisation Firestore indisponible.';
}

// --- Book Skills ---
export async function fetchCloudBookSkills(): Promise<StudioCloudResult<BookSkillRecord[]>> {
  try {
    const q = query(
      collection(db, 'bookSkills'),
      orderBy('updatedAt', 'desc'),
      limit(MAX_CLOUD_LIMIT)
    );
    const snap = await withTimeout(getDocs(q));
    const items: BookSkillRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        title: String(data.title || 'Sans titre'),
        author: String(data.author || ''),
        sourceName: String(data.sourceName || ''),
        chapterCount: Number(data.chapterCount || 1),
        charCount: Number(data.charCount || 0),
        summary: String(data.summary || ''),
        keyConcepts: Array.isArray(data.keyConcepts) ? data.keyConcepts.map(String) : [],
        glossary: Array.isArray(data.glossary) ? data.glossary : [],
        chapters: Array.isArray(data.chapters) ? data.chapters : [],
        quiz: Array.isArray(data.quiz) ? data.quiz : [],
        rulesVersion: String(data.rulesVersion || 'aehs-rules-2027.1'),
        modeUsed: data.modeUsed === 'ai_enriched' ? 'ai_enriched' : 'local',
        securityFlagged: Boolean(data.securityFlagged),
        securityPatterns: Array.isArray(data.securityPatterns)
          ? data.securityPatterns.map(String)
          : [],
        status:
          data.status === 'valide' || data.status === 'archive' ? data.status : 'brouillon',
        createdBy: String(data.createdBy || 'admin'),
        updatedAtIso: String(data.updatedAtIso || new Date().toISOString()),
      };
    });
    return { ok: true, data: items };
  } catch (err) {
    return { ok: false, error: formatCloudError(err) };
  }
}

export async function saveCloudBookSkill(
  skill: BookSkillRecord
): Promise<StudioCloudResult<string>> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    return { ok: false, error: 'Utilisateur non connecté pour la synchronisation Firestore.' };
  }
  const id = sanitizeId(skill.id);
  const payload = {
    id,
    title: skill.title.slice(0, 120) || 'Skill sans titre',
    author: skill.author.slice(0, 80),
    sourceName: skill.sourceName.slice(0, 100),
    chapterCount: Math.max(1, Math.min(200, Math.round(skill.chapterCount || 1))),
    charCount: Math.max(0, Math.min(5_000_000, Math.round(skill.charCount || 0))),
    summary: (skill.summary || 'Résumé indisponible.').slice(0, 1200),
    keyConcepts: skill.keyConcepts.slice(0, 15).map((s) => String(s).slice(0, 80)),
    glossary: skill.glossary.slice(0, 15).map((g) => ({
      term: String(g.term || '').slice(0, 60),
      definition: String(g.definition || '').slice(0, 220),
    })),
    chapters: skill.chapters.slice(0, 15).map((c, idx) => ({
      index: Number(c.index || idx + 1),
      title: String(c.title || '').slice(0, 90),
      excerpt: String(c.excerpt || '').slice(0, 280),
      wordCount: Math.max(0, Math.round(Number(c.wordCount || 0))),
    })),
    quiz: skill.quiz.slice(0, 10).map((q, idx) => ({
      id: String(q.id || `q_${idx + 1}`).slice(0, 40),
      prompt: String(q.prompt || '').slice(0, 240),
      options: (Array.isArray(q.options) ? q.options : [])
        .slice(0, 4)
        .map((o) => String(o).slice(0, 140)),
      correctIndex: Math.max(0, Math.min(3, Math.round(Number(q.correctIndex || 0)))),
      explanation: String(q.explanation || '').slice(0, 260),
    })),
    rulesVersion: (skill.rulesVersion || 'aehs-rules-2027.1').slice(0, 40),
    modeUsed: skill.modeUsed === 'ai_enriched' ? 'ai_enriched' : 'local',
    securityFlagged: Boolean(skill.securityFlagged),
    securityPatterns: skill.securityPatterns.slice(0, 10).map((s) => String(s).slice(0, 80)),
    status:
      skill.status === 'valide' || skill.status === 'archive' ? skill.status : 'brouillon',
    createdBy: (skill.createdBy || 'admin').slice(0, 80),
    ownerUid: uid,
    updatedAtIso: new Date().toISOString().slice(0, 40),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await withTimeout(setDoc(doc(db, 'bookSkills', id), payload));
    return { ok: true, data: id };
  } catch (err) {
    return { ok: false, error: formatCloudError(err) };
  }
}

export async function deleteCloudBookSkill(skillId: string): Promise<StudioCloudResult<void>> {
  try {
    await withTimeout(deleteDoc(doc(db, 'bookSkills', sanitizeId(skillId))));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatCloudError(err) };
  }
}

// --- Analysis Reports ---
export async function fetchCloudAnalysisReports(): Promise<
  StudioCloudResult<AnalysisReportRecord[]>
> {
  try {
    const q = query(
      collection(db, 'analysisReports'),
      orderBy('createdAt', 'desc'),
      limit(MAX_CLOUD_LIMIT)
    );
    const snap = await withTimeout(getDocs(q));
    const items: AnalysisReportRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        kind:
          data.kind === 'pages' || data.kind === 'code_review' || data.kind === 'rules'
            ? data.kind
            : 'performance',
        author: String(data.author || 'admin'),
        createdAtIso: String(data.createdAtIso || new Date().toISOString()),
        summary: String(data.summary || ''),
        findings: Array.isArray(data.findings) ? data.findings : [],
      };
    });
    return { ok: true, data: items };
  } catch (err) {
    return { ok: false, error: formatCloudError(err) };
  }
}

export async function saveCloudAnalysisReport(
  report: AnalysisReportRecord
): Promise<StudioCloudResult<string>> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    return { ok: false, error: 'Utilisateur non connecté pour la synchronisation Firestore.' };
  }
  const id = sanitizeId(report.id);
  const payload = {
    id,
    kind: report.kind,
    author: (report.author || 'admin').slice(0, 80),
    ownerUid: uid,
    createdAtIso: (report.createdAtIso || new Date().toISOString()).slice(0, 40),
    summary: (report.summary || 'Rapport AEHS').slice(0, 600),
    findings: report.findings.slice(0, 30).map((f) => ({
      severity: f.severity,
      target: String(f.target || '').slice(0, 120),
      detail: String(f.detail || '').slice(0, 260),
      recommendation: String(f.recommendation || '').slice(0, 260),
      ...(f.metric ? { metric: String(f.metric).slice(0, 40) } : {}),
    })),
    createdAt: serverTimestamp(),
  };

  try {
    await withTimeout(setDoc(doc(db, 'analysisReports', id), payload));
    return { ok: true, data: id };
  } catch (err) {
    return { ok: false, error: formatCloudError(err) };
  }
}

// --- Agent Traces ---
export async function fetchCloudAgentTraces(): Promise<StudioCloudResult<AgentTraceRecord[]>> {
  try {
    const q = query(
      collection(db, 'agentTraces'),
      orderBy('createdAt', 'desc'),
      limit(MAX_CLOUD_LIMIT)
    );
    const snap = await withTimeout(getDocs(q));
    const items: AgentTraceRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        taskType:
          data.taskType === 'ohada_check' ||
          data.taskType === 'quiz_design' ||
          data.taskType === 'summary_check'
            ? data.taskType
            : 'course_audit',
        taskTitle: String(data.taskTitle || 'Trace sans titre'),
        rulesChecked: Array.isArray(data.rulesChecked) ? data.rulesChecked.map(String) : [],
        steps: Array.isArray(data.steps) ? data.steps : [],
        finalOutput: String(data.finalOutput || ''),
        createdAtIso: String(data.createdAtIso || new Date().toISOString()),
        author: String(data.author || 'admin'),
        modeUsed: data.modeUsed === 'ai_enriched' ? 'ai_enriched' : 'local',
      };
    });
    return { ok: true, data: items };
  } catch (err) {
    return { ok: false, error: formatCloudError(err) };
  }
}

export async function saveCloudAgentTrace(
  trace: AgentTraceRecord
): Promise<StudioCloudResult<string>> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    return { ok: false, error: 'Utilisateur non connecté pour la synchronisation Firestore.' };
  }
  const id = sanitizeId(trace.id);
  const payload = {
    id,
    taskType: trace.taskType,
    taskTitle: (trace.taskTitle || 'Orchestration AEHS').slice(0, 120),
    rulesChecked: trace.rulesChecked.slice(0, 15).map((r) => String(r).slice(0, 40)),
    steps: trace.steps.slice(0, 6).map((s) => ({
      agentRole: s.agentRole,
      durationMs: Math.max(0, Math.round(Number(s.durationMs || 0))),
      sourceCited: String(s.sourceCited || '').slice(0, 140),
      providerOrCache: String(s.providerOrCache || 'local').slice(0, 60),
      passed: Boolean(s.passed),
      summary: String(s.summary || '').slice(0, 260),
      ...(Array.isArray(s.ruleChecks)
        ? {
            ruleChecks: s.ruleChecks.slice(0, 12).map((rc) => ({
              ruleId: String(rc.ruleId || '').slice(0, 30),
              label: String(rc.label || '').slice(0, 80),
              passed: Boolean(rc.passed),
              detail: String(rc.detail || '').slice(0, 180),
            })),
          }
        : {}),
    })),
    finalOutput: (trace.finalOutput || 'Sortie générée.').slice(0, 2000),
    createdAtIso: (trace.createdAtIso || new Date().toISOString()).slice(0, 40),
    author: (trace.author || 'admin').slice(0, 80),
    ownerUid: uid,
    modeUsed: trace.modeUsed === 'ai_enriched' ? 'ai_enriched' : 'local',
    createdAt: serverTimestamp(),
  };

  try {
    await withTimeout(setDoc(doc(db, 'agentTraces', id), payload));
    return { ok: true, data: id };
  } catch (err) {
    return { ok: false, error: formatCloudError(err) };
  }
}

export async function deleteCloudAgentTrace(traceId: string): Promise<StudioCloudResult<void>> {
  try {
    await withTimeout(deleteDoc(doc(db, 'agentTraces', sanitizeId(traceId))));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatCloudError(err) };
  }
}

// --- Zero-PII Published Skills (Readable by signed-in learners, written by admins/creators) ---
export interface PublishedSkillItem {
  id: string;
  title: string;
  author: string;
  chapterCount: number;
  summary: string;
  keyConcepts: string[];
  glossary: BookSkillRecord['glossary'];
  chapters: BookSkillRecord['chapters'];
  quiz: BookSkillRecord['quiz'];
  publishedAtIso: string;
}

export async function publishCloudSkill(
  skill: BookSkillRecord
): Promise<StudioCloudResult<string>> {
  const id = sanitizeId(skill.id);
  const payload = {
    id,
    title: (skill.title || 'Fiche AEHS').slice(0, 120),
    author: (skill.author || 'Académie AEHS').slice(0, 80),
    chapterCount: Math.max(1, Math.min(200, Math.round(skill.chapterCount || 1))),
    summary: (skill.summary || 'Résumé indisponible.').slice(0, 1200),
    keyConcepts: skill.keyConcepts.slice(0, 15).map((s) => String(s).slice(0, 80)),
    glossary: skill.glossary.slice(0, 15).map((g) => ({
      term: String(g.term || '').slice(0, 60),
      definition: String(g.definition || '').slice(0, 220),
    })),
    chapters: skill.chapters.slice(0, 15).map((c, idx) => ({
      index: Number(c.index || idx + 1),
      title: String(c.title || '').slice(0, 90),
      excerpt: String(c.excerpt || '').slice(0, 280),
      wordCount: Math.max(0, Math.round(Number(c.wordCount || 0))),
    })),
    quiz: skill.quiz.slice(0, 10).map((q, idx) => ({
      id: String(q.id || `q_${idx + 1}`).slice(0, 40),
      prompt: String(q.prompt || '').slice(0, 240),
      options: (Array.isArray(q.options) ? q.options : [])
        .slice(0, 4)
        .map((o) => String(o).slice(0, 140)),
      correctIndex: Math.max(0, Math.min(3, Math.round(Number(q.correctIndex || 0)))),
      explanation: String(q.explanation || '').slice(0, 260),
    })),
    publishedAtIso: new Date().toISOString().slice(0, 40),
    publishedAt: serverTimestamp(),
  };

  try {
    await withTimeout(setDoc(doc(db, 'publishedSkills', id), payload));
    return { ok: true, data: id };
  } catch (err) {
    return { ok: false, error: formatCloudError(err) };
  }
}

export async function unpublishCloudSkill(skillId: string): Promise<StudioCloudResult<void>> {
  try {
    await withTimeout(deleteDoc(doc(db, 'publishedSkills', sanitizeId(skillId))));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatCloudError(err) };
  }
}

export async function fetchPublishedSkills(): Promise<StudioCloudResult<PublishedSkillItem[]>> {
  try {
    const q = query(
      collection(db, 'publishedSkills'),
      orderBy('publishedAt', 'desc'),
      limit(MAX_CLOUD_LIMIT)
    );
    const snap = await withTimeout(getDocs(q));
    const items: PublishedSkillItem[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        title: String(data.title || 'Fiche AEHS'),
        author: String(data.author || 'Académie AEHS'),
        chapterCount: Number(data.chapterCount || 1),
        summary: String(data.summary || ''),
        keyConcepts: Array.isArray(data.keyConcepts) ? data.keyConcepts.map(String) : [],
        glossary: Array.isArray(data.glossary) ? data.glossary : [],
        chapters: Array.isArray(data.chapters) ? data.chapters : [],
        quiz: Array.isArray(data.quiz) ? data.quiz : [],
        publishedAtIso: String(data.publishedAtIso || new Date().toISOString()),
      };
    });
    return { ok: true, data: items };
  } catch (err) {
    return { ok: false, error: formatCloudError(err) };
  }
}
