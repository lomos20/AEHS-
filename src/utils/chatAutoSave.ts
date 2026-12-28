export interface SavedChatThreadEnvelope<T> {
  messages: T[];
  savedAtMs: number;
  version: 1;
}

const DEFAULT_MAX_MESSAGES = 60;

export function buildChatStorageKey(scope: string, threadId: string): string {
  const safeScope = (scope || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeThread = (threadId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `aehs_chat_thread_v1_${safeScope}_${safeThread}`;
}

export function loadSavedChatThread<T>(
  storageKey: string
): SavedChatThreadEnvelope<T> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedChatThreadEnvelope<T>>;
    if (!parsed || !Array.isArray(parsed.messages)) return null;
    return {
      messages: parsed.messages,
      savedAtMs: typeof parsed.savedAtMs === 'number' ? parsed.savedAtMs : Date.now(),
      version: 1,
    };
  } catch {
    return null;
  }
}

export function saveChatThread<T>(
  storageKey: string,
  messages: T[],
  maxMessages = DEFAULT_MAX_MESSAGES
): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const trimmed = messages.slice(-Math.max(1, maxMessages));
    const savedAtMs = Date.now();
    const payload: SavedChatThreadEnvelope<T> = {
      messages: trimmed,
      savedAtMs,
      version: 1,
    };
    window.localStorage.setItem(storageKey, JSON.stringify(payload));
    return savedAtMs;
  } catch {
    return null;
  }
}

export function clearChatThread(storageKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage access errors
  }
}
