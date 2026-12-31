// AEHS Interface Continuity & Reversible Personalization
// Sépare strictement :
// A) Paramètres techniques automatiques (réseau faible, images différées)
// B) Préférences structurelles contrôlées par l'apprenant (jamais écrasées automatiquement)

export interface InterfacePreferences {
  navigationLayout: 'bottom' | 'sidebar';
  contentDensity: 'comfortable' | 'compact';
  textScale: 'normal' | 'large' | 'extra-large';
  reducedMotion: boolean;
  preferredView: 'list' | 'grid';
  profileVersion: number;
}

export interface StoredInterfaceProfile {
  current: InterfacePreferences;
  previous?: InterfacePreferences;
  updatedAt: number;
}

export const DEFAULT_INTERFACE_PREFERENCES: InterfacePreferences = {
  navigationLayout: 'sidebar',
  contentDensity: 'comfortable',
  textScale: 'normal',
  reducedMotion: false,
  preferredView: 'grid',
  profileVersion: 1,
};

const STORAGE_KEY_PREFIX = 'aehs_interface_prefs_v1_';

function keyFor(uid?: string): string {
  const safe = String(uid || 'default').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return `${STORAGE_KEY_PREFIX}${safe}`;
}

export function migrateInterfacePreferences(raw: unknown): InterfacePreferences {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_INTERFACE_PREFERENCES };
  const src = raw as Record<string, unknown>;
  return {
    navigationLayout: src.navigationLayout === 'bottom' ? 'bottom' : 'sidebar',
    contentDensity: src.contentDensity === 'compact' ? 'compact' : 'comfortable',
    textScale:
      src.textScale === 'large' || src.textScale === 'extra-large' ? src.textScale : 'normal',
    reducedMotion: Boolean(src.reducedMotion),
    preferredView: src.preferredView === 'list' ? 'list' : 'grid',
    profileVersion: 1,
  };
}

export function loadInterfaceProfile(uid?: string): StoredInterfaceProfile {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { current: { ...DEFAULT_INTERFACE_PREFERENCES }, updatedAt: Date.now() };
  }
  try {
    const raw = window.localStorage.getItem(keyFor(uid));
    if (!raw) {
      return { current: { ...DEFAULT_INTERFACE_PREFERENCES }, updatedAt: Date.now() };
    }
    const parsed = JSON.parse(raw) as Partial<StoredInterfaceProfile>;
    return {
      current: migrateInterfacePreferences(parsed.current ?? parsed),
      previous: parsed.previous ? migrateInterfacePreferences(parsed.previous) : undefined,
      updatedAt: Number(parsed.updatedAt) || Date.now(),
    };
  } catch {
    return { current: { ...DEFAULT_INTERFACE_PREFERENCES }, updatedAt: Date.now() };
  }
}

export function updateInterfacePreferences(
  patch: Partial<Omit<InterfacePreferences, 'profileVersion'>>,
  uid?: string
): StoredInterfaceProfile {
  const existing = loadInterfaceProfile(uid);
  const next: StoredInterfaceProfile = {
    previous: existing.current,
    current: {
      ...existing.current,
      ...patch,
      profileVersion: 1,
    },
    updatedAt: Date.now(),
  };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(keyFor(uid), JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  applyInterfacePreferencesToDom(next.current);
  return next;
}

export function restorePreviousInterfacePreferences(uid?: string): StoredInterfaceProfile {
  const existing = loadInterfaceProfile(uid);
  if (!existing.previous) return existing;
  const restored: StoredInterfaceProfile = {
    current: existing.previous,
    previous: existing.current,
    updatedAt: Date.now(),
  };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(keyFor(uid), JSON.stringify(restored));
    } catch {
      // Ignore quota errors
    }
  }
  applyInterfacePreferencesToDom(restored.current);
  return restored;
}

export function applyInterfacePreferencesToDom(prefs: InterfacePreferences): void {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const root = document.documentElement;
  root.dataset.aehsTextScale = prefs.textScale;
  root.dataset.aehsDensity = prefs.contentDensity;
  root.dataset.aehsReducedMotion = prefs.reducedMotion ? 'true' : 'false';
  root.dataset.aehsNavLayout = prefs.navigationLayout;
  root.style.fontSize =
    prefs.textScale === 'extra-large' ? '18px' : prefs.textScale === 'large' ? '17px' : '';
}
