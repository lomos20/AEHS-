import { AcademicStage, LessonExercise, QuizQuestion } from '../data/curriculumData';
import { MasteryStatus, NotebookNote, VirtualLifeState } from '../types/virtualLife';
import { generateDetailedExerciseSuite } from './exerciseBankGenerator';

const DB_NAME = 'aehs_offline_v1';
const DB_VERSION = 1;
const STORE_NAME = 'snapshots';
const FALLBACK_KEY = 'aehs_offline_snapshot_fallback_v1';

export interface OfflineCachedSession {
  id: string;
  title: string;
  objective: string;
  lessonBody: string;
  concreteExample: string;
  checkQuestion: string;
  checkOptions: string[];
  correctIndex: number;
  checkExplanation: string;
  cachedExercises: LessonExercise[];
}

export interface OfflineStageSnapshot {
  stageId: string;
  stageTitle: string;
  stageOrder: number;
  courses: Array<{
    id: string;
    code: string;
    name: string;
    description: string;
    keyTopics: string[];
    sessions: OfflineCachedSession[];
  }>;
  passageExamQuestions: QuizQuestion[];
  workshopSummary: {
    id: string;
    title: string;
    description: string;
    situation: string;
  };
  bundleBytes: number;
  cachedAtMs: number;
}

export interface OfflineNotebookSnapshot {
  notes: NotebookNote[];
  cachedAtMs: number;
}

export type OfflineSyncMutation =
  | {
      id: string;
      type: 'complete_session';
      sessionId: string;
      courseId?: string;
      updatedAtMs: number;
    }
  | {
      id: string;
      type: 'complete_course';
      courseId: string;
      updatedAtMs: number;
    }
  | {
      id: string;
      type: 'complete_practice';
      practiceId: string;
      updatedAtMs: number;
    }
  | {
      id: string;
      type: 'upsert_note';
      note: NotebookNote;
      updatedAtMs: number;
    }
  | {
      id: string;
      type: 'delete_note';
      noteId: string;
      updatedAtMs: number;
    };

export interface SyncConflictRecord {
  field: string;
  resolution: 'local_kept' | 'remote_kept' | 'monotonic_union';
  reason: string;
  resolvedAtMs: number;
}

export interface OfflineAiTask {
  id: string;
  personaId: string;
  mode: string;
  stageTitle: string;
  courseName: string;
  message: string;
  createdAtMs: number;
}

export interface OfflineCacheStats {
  available: boolean;
  backend: 'indexeddb' | 'localstorage';
  cachedStagesCount: number;
  cachedStageIds: string[];
  cachedExercisesCount: number;
  cachedNotesCount: number;
  pendingMutationsCount: number;
  pendingAiTasksCount: number;
  totalBundleBytes: number;
  lastSyncedAtMs: number;
}

const MASTERY_RANK: Record<MasteryStatus, number> = {
  non_etudie: 0,
  en_cours: 1,
  comprehension: 2,
  maitrise: 3,
  memorie_durable: 4,
};

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

const MEMORY_FALLBACK_BAG: Record<string, unknown> = {};

async function putRecord(key: string, value: unknown): Promise<void> {
  const db = await openOfflineDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
    return;
  }
  MEMORY_FALLBACK_BAG[key] = value;
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(FALLBACK_KEY);
    const bag = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    bag[key] = value;
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(bag));
  } catch {}
}

async function getRecord<T>(key: string): Promise<T | null> {
  const db = await openOfflineDb();
  if (db) {
    const res = await new Promise<T | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve((req.result as T) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    db.close();
    return res;
  }
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(FALLBACK_KEY);
      if (raw) {
        const bag = JSON.parse(raw) as Record<string, unknown>;
        if (key in bag) return (bag[key] as T) ?? null;
      }
    }
  } catch {}
  return (MEMORY_FALLBACK_BAG[key] as T) ?? null;
}

export function buildStageOfflineBundle(stage: AcademicStage): OfflineStageSnapshot {
  const courses = stage.courses.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    description: c.description,
    keyTopics: c.keyTopics,
    sessions: c.sessions.map((s) => ({
      id: s.id,
      title: s.title,
      objective: s.objective,
      lessonBody: s.lessonBody,
      concreteExample: s.concreteExample,
      checkQuestion: s.checkQuestion,
      checkOptions: s.checkOptions,
      correctIndex: s.correctIndex,
      checkExplanation: s.checkExplanation,
      cachedExercises: generateDetailedExerciseSuite(c, s, stage, 0),
    })),
  }));

  const draft: OfflineStageSnapshot = {
    stageId: stage.id,
    stageTitle: stage.title,
    stageOrder: stage.order,
    courses,
    passageExamQuestions: (stage.passageExamQuestions || []).slice(0, 20),
    workshopSummary: {
      id: stage.workshop.id,
      title: stage.workshop.title,
      description: stage.workshop.description,
      situation: stage.workshop.situation,
    },
    bundleBytes: 0,
    cachedAtMs: Date.now(),
  };

  try {
    draft.bundleBytes = JSON.stringify(draft).length;
  } catch {
    draft.bundleBytes = 0;
  }
  return draft;
}

export async function saveOfflineNotebook(notes: NotebookNote[]): Promise<void> {
  const snap: OfflineNotebookSnapshot = {
    notes: notes.slice(0, 60),
    cachedAtMs: Date.now(),
  };
  await putRecord('notebook', snap);
}

export async function readOfflineNotebook(): Promise<OfflineNotebookSnapshot | null> {
  return getRecord<OfflineNotebookSnapshot>('notebook');
}

export async function saveOfflineStageCourses(stage: AcademicStage): Promise<OfflineStageSnapshot> {
  const existingMap = (await getRecord<Record<string, OfflineStageSnapshot>>('stages_map')) || {};
  const bundle = buildStageOfflineBundle(stage);
  existingMap[stage.id] = bundle;
  await putRecord('stages_map', existingMap);
  return bundle;
}

export async function removeOfflineStageBundle(stageId: string): Promise<void> {
  const existingMap = (await getRecord<Record<string, OfflineStageSnapshot>>('stages_map')) || {};
  if (existingMap[stageId]) {
    delete existingMap[stageId];
    await putRecord('stages_map', existingMap);
  }
}

export async function readOfflineStageCourses(
  stageId: string
): Promise<OfflineStageSnapshot | null> {
  const map = await getRecord<Record<string, OfflineStageSnapshot>>('stages_map');
  return map ? map[stageId] || null : null;
}

export async function listOfflineStageBundles(): Promise<OfflineStageSnapshot[]> {
  const map = await getRecord<Record<string, OfflineStageSnapshot>>('stages_map');
  return map ? Object.values(map).sort((a, b) => (a.stageOrder || 0) - (b.stageOrder || 0)) : [];
}

export async function registerBackgroundSync(tag: 'aehs-sync-all' | 'aehs-sync-mutations' | 'aehs-sync-ai' = 'aehs-sync-all'): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    const syncManager = (reg as ServiceWorkerRegistration & { sync?: { register: (t: string) => Promise<void> } }).sync;
    if (syncManager && typeof syncManager.register === 'function') {
      await syncManager.register(tag);
      return true;
    }
  } catch {
    // Background Sync non supporté sur ce navigateur : fallback sur événement 'online'
  }
  return false;
}

export function subscribeServiceWorkerSyncTrigger(onSyncRequested: () => void): () => void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return () => {};
  const handler = (event: MessageEvent) => {
    if (event.data && event.data.type === 'AEHS_TRIGGER_SYNC') {
      onSyncRequested();
    }
  };
  navigator.serviceWorker.addEventListener('message', handler);
  return () => navigator.serviceWorker.removeEventListener('message', handler);
}

export async function enqueueOfflineMutation(mutation: OfflineSyncMutation): Promise<OfflineSyncMutation[]> {
  const current = (await getRecord<OfflineSyncMutation[]>('sync_queue')) || [];
  const filtered = current.filter((m) => m.id !== mutation.id);
  const next = [...filtered, mutation].slice(-100);
  await putRecord('sync_queue', next);
  void registerBackgroundSync('aehs-sync-all');
  return next;
}

export async function listOfflineMutations(): Promise<OfflineSyncMutation[]> {
  return (await getRecord<OfflineSyncMutation[]>('sync_queue')) || [];
}

export async function clearOfflineMutations(): Promise<void> {
  await putRecord('sync_queue', []);
  await putRecord('last_sync_ms', Date.now());
}

export async function enqueueOfflineAiTask(task: OfflineAiTask): Promise<OfflineAiTask[]> {
  const current = (await getRecord<OfflineAiTask[]>('ai_queue')) || [];
  const filtered = current.filter((t) => t.id !== task.id);
  const next = [...filtered, task].slice(-40);
  await putRecord('ai_queue', next);
  void registerBackgroundSync('aehs-sync-all');
  return next;
}

export async function listOfflineAiTasks(): Promise<OfflineAiTask[]> {
  return (await getRecord<OfflineAiTask[]>('ai_queue')) || [];
}

export async function removeOfflineAiTask(taskId: string): Promise<OfflineAiTask[]> {
  const current = (await getRecord<OfflineAiTask[]>('ai_queue')) || [];
  const next = current.filter((t) => t.id !== taskId);
  await putRecord('ai_queue', next);
  return next;
}

export async function clearOfflineAiTasks(): Promise<void> {
  await putRecord('ai_queue', []);
}

export async function clearAllOfflineCache(): Promise<void> {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(FALLBACK_KEY);
    }
  } catch {}
  const db = await openOfflineDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
  }
}

/**
 * Fusion déterministe avec résolution des conflits (progression monotone + LWW horodaté sur notes).
 * Garantit qu'aucune séance, cours, exercice ou note récente n'est écrasé silencieusement lors d'une synchronisation différée.
 */
export function resolveOfflineSyncConflicts(
  localLife: VirtualLifeState,
  remoteLife: VirtualLifeState,
  pendingMutations: OfflineSyncMutation[] = []
): {
  mergedLife: VirtualLifeState;
  conflicts: SyncConflictRecord[];
  changedCloudFields: Partial<VirtualLifeState>;
} {
  const now = Date.now();
  const conflicts: SyncConflictRecord[] = [];

  const unionUnique = (a: string[] = [], b: string[] = []): string[] =>
    Array.from(new Set([...a, ...b]));

  const unlockedStageIds = unionUnique(remoteLife.unlockedStageIds, localLife.unlockedStageIds);
  const completedSessionIds = unionUnique(remoteLife.completedSessionIds, localLife.completedSessionIds);
  const completedCourseIds = unionUnique(remoteLife.completedCourseIds, localLife.completedCourseIds);
  const completedPracticeIds = unionUnique(remoteLife.completedPracticeIds, localLife.completedPracticeIds);
  const completedWorkshopIds = unionUnique(remoteLife.completedWorkshopIds, localLife.completedWorkshopIds);
  const passedJuryStageIds = unionUnique(remoteLife.passedJuryStageIds, localLife.passedJuryStageIds);
  const completedTutorialStepIds = unionUnique(
    remoteLife.completedTutorialStepIds,
    localLife.completedTutorialStepIds
  );
  const completedPrepTrainingIds = unionUnique(
    remoteLife.completedPrepTrainingIds,
    localLife.completedPrepTrainingIds
  );
  const wealthMilestonesCompleted = unionUnique(
    remoteLife.wealthMilestonesCompleted,
    localLife.wealthMilestonesCompleted
  );
  const eloquencePassedModes = unionUnique(remoteLife.eloquencePassedModes, localLife.eloquencePassedModes);

  // Apply queued offline mutations explicitly
  const deletedNoteIds = new Set<string>();
  const queuedNoteMap = new Map<string, NotebookNote>();

  for (const mut of pendingMutations) {
    if (mut.type === 'complete_session' && !completedSessionIds.includes(mut.sessionId)) {
      completedSessionIds.push(mut.sessionId);
    } else if (mut.type === 'complete_course' && !completedCourseIds.includes(mut.courseId)) {
      completedCourseIds.push(mut.courseId);
    } else if (mut.type === 'complete_practice' && !completedPracticeIds.includes(mut.practiceId)) {
      completedPracticeIds.push(mut.practiceId);
    } else if (mut.type === 'upsert_note') {
      deletedNoteIds.delete(mut.note.id);
      queuedNoteMap.set(mut.note.id, mut.note);
    } else if (mut.type === 'delete_note') {
      deletedNoteIds.add(mut.noteId);
      queuedNoteMap.delete(mut.noteId);
    }
  }

  if (
    localLife.completedSessionIds.length !== remoteLife.completedSessionIds.length ||
    localLife.completedCourseIds.length !== remoteLife.completedCourseIds.length
  ) {
    conflicts.push({
      field: 'progression_academique',
      resolution: 'monotonic_union',
      reason: 'Fusion sans perte (union monotone) des séances, cours et exercices entre cache local et cloud.',
      resolvedAtMs: now,
    });
  }

  // Merge Notebook Notes by ID using latest updatedAtMs
  const mergedNotesMap = new Map<string, NotebookNote>();
  for (const rn of remoteLife.notebookNotes || []) {
    if (!deletedNoteIds.has(rn.id)) {
      mergedNotesMap.set(rn.id, rn);
    }
  }
  for (const ln of localLife.notebookNotes || []) {
    if (deletedNoteIds.has(ln.id)) continue;
    const existingRemote = mergedNotesMap.get(ln.id);
    if (!existingRemote) {
      mergedNotesMap.set(ln.id, ln);
    } else if (ln.updatedAtMs > existingRemote.updatedAtMs) {
      if (ln.content !== existingRemote.content) {
        conflicts.push({
          field: `note:${ln.title}`,
          resolution: 'local_kept',
          reason: 'Version hors-ligne plus récente conservée par horodatage.',
          resolvedAtMs: now,
        });
      }
      mergedNotesMap.set(ln.id, ln);
    } else if (existingRemote.updatedAtMs > ln.updatedAtMs && ln.content !== existingRemote.content) {
      conflicts.push({
        field: `note:${existingRemote.title}`,
        resolution: 'remote_kept',
        reason: 'Version cloud plus récente conservée par horodatage.',
        resolvedAtMs: now,
      });
    }
  }
  for (const [id, qn] of queuedNoteMap.entries()) {
    const cur = mergedNotesMap.get(id);
    if (!cur || qn.updatedAtMs >= cur.updatedAtMs) {
      mergedNotesMap.set(id, qn);
    }
  }
  const mergedNotes = Array.from(mergedNotesMap.values())
    .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
    .slice(0, 60);

  // Merge course mastery monotonically
  const mergedMastery: Record<string, MasteryStatus> = { ...(remoteLife.masteryByCourse || {}) };
  for (const [courseId, localStatus] of Object.entries(localLife.masteryByCourse || {})) {
    const remoteStatus = mergedMastery[courseId] || 'non_etudie';
    if ((MASTERY_RANK[localStatus] || 0) > (MASTERY_RANK[remoteStatus] || 0)) {
      mergedMastery[courseId] = localStatus;
    }
  }

  // Merge cumulative skills & stats using Math.max so progress cannot regress
  const mergedSkills = {
    langage: Math.max(remoteLife.skills.langage, localLife.skills.langage),
    logique: Math.max(remoteLife.skills.logique, localLife.skills.logique),
    economie: Math.max(remoteLife.skills.economie, localLife.skills.economie),
    social: Math.max(remoteLife.skills.social, localLife.skills.social),
  };

  const mergedStageId =
    localLife.unlockedStageIds.length >= remoteLife.unlockedStageIds.length
      ? localLife.currentStageId
      : remoteLife.currentStageId;

  const mergedLife: VirtualLifeState = {
    ...remoteLife,
    currentStageId: mergedStageId,
    age: Math.max(remoteLife.age, localLife.age),
    schoolYear: Math.max(remoteLife.schoolYear, localLife.schoolYear),
    virtualDay: Math.max(remoteLife.virtualDay, localLife.virtualDay),
    aehsCoins: 0,
    unlockedStageIds,
    completedSessionIds,
    completedCourseIds,
    completedPracticeIds,
    completedWorkshopIds,
    passedJuryStageIds,
    completedTutorialStepIds,
    completedPrepTrainingIds,
    wealthMilestonesCompleted,
    eloquencePassedModes,
    masteryByCourse: mergedMastery,
    skills: mergedSkills,
    notebookNotes: mergedNotes,
  };

  const changedCloudFields: Partial<VirtualLifeState> = {
    currentStageId: mergedLife.currentStageId,
    age: mergedLife.age,
    schoolYear: mergedLife.schoolYear,
    virtualDay: mergedLife.virtualDay,
    aehsCoins: mergedLife.aehsCoins,
    unlockedStageIds: mergedLife.unlockedStageIds,
    completedSessionIds: mergedLife.completedSessionIds,
    completedCourseIds: mergedLife.completedCourseIds,
    completedPracticeIds: mergedLife.completedPracticeIds,
    completedWorkshopIds: mergedLife.completedWorkshopIds,
    passedJuryStageIds: mergedLife.passedJuryStageIds,
    completedTutorialStepIds: mergedLife.completedTutorialStepIds,
    completedPrepTrainingIds: mergedLife.completedPrepTrainingIds,
    wealthMilestonesCompleted: mergedLife.wealthMilestonesCompleted,
    eloquencePassedModes: mergedLife.eloquencePassedModes,
    masteryByCourse: mergedLife.masteryByCourse,
    skills: mergedLife.skills,
    notebookNotes: mergedLife.notebookNotes,
  };

  return { mergedLife, conflicts, changedCloudFields };
}

export async function getOfflineCacheStats(): Promise<OfflineCacheStats> {
  const hasIdb = typeof window !== 'undefined' && 'indexedDB' in window;
  const stagesMap = await getRecord<Record<string, OfflineStageSnapshot>>('stages_map');
  const notebook = await readOfflineNotebook();
  const queue = await listOfflineMutations();
  const aiQueue = await listOfflineAiTasks();
  const lastManualSync = (await getRecord<number>('last_sync_ms')) || 0;
  const stageEntries = stagesMap ? Object.values(stagesMap) : [];
  const latestStageMs = stageEntries.reduce((m, s) => Math.max(m, s.cachedAtMs || 0), 0);
  const cachedExercisesCount = stageEntries.reduce(
    (sum, st) =>
      sum +
      st.courses.reduce(
        (cSum, c) =>
          cSum + c.sessions.reduce((sSum, s) => sSum + (s.cachedExercises?.length || 0), 0),
        0
      ),
    0
  );
  const totalBundleBytes = stageEntries.reduce((sum, st) => sum + (st.bundleBytes || 0), 0);
  const lastSyncedAtMs = Math.max(latestStageMs, notebook?.cachedAtMs || 0, lastManualSync);
  return {
    available: hasIdb || typeof localStorage !== 'undefined',
    backend: hasIdb ? 'indexeddb' : 'localstorage',
    cachedStagesCount: stageEntries.length,
    cachedStageIds: stageEntries.map((s) => s.stageId),
    cachedExercisesCount,
    cachedNotesCount: notebook?.notes?.length || 0,
    pendingMutationsCount: queue.length,
    pendingAiTasksCount: aiQueue.length,
    totalBundleBytes,
    lastSyncedAtMs,
  };
}
