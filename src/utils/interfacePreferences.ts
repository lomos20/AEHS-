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

export function mapFontScaleToTextScale(
  fontScale?: 'normal' | 'large' | 'xlarge'
): InterfacePreferences['textScale'] {
  if (fontScale === 'xlarge') return 'extra-large';
  if (fontScale === 'large') return 'large';
  return 'normal';
}

export function mapTextScaleToFontScale(
  textScale?: InterfacePreferences['textScale']
): 'normal' | 'large' | 'xlarge' {
  if (textScale === 'extra-large') return 'xlarge';
  if (textScale === 'large') return 'large';
  return 'normal';
}

export function saveInterfaceProfileLocal(
  profile: StoredInterfaceProfile,
  uid?: string
): StoredInterfaceProfile {
  const normalized: StoredInterfaceProfile = {
    current: migrateInterfacePreferences(profile.current),
    previous: profile.previous ? migrateInterfacePreferences(profile.previous) : undefined,
    updatedAt: Number(profile.updatedAt) || Date.now(),
  };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(keyFor(uid), JSON.stringify(normalized));
    } catch {
      // Ignore quota errors
    }
  }
  applyInterfacePreferencesToDom(normalized.current);
  return normalized;
}

/**
 * Fusion déterministe multi-appareils : la préférence la plus récente (updatedAt) gagne,
 * l'ancienne version est conservée dans `previous` pour restauration réversible.
 */
export function mergeInterfaceProfiles(
  local?: Partial<StoredInterfaceProfile> | null,
  remote?: Partial<StoredInterfaceProfile> | null
): StoredInterfaceProfile {
  const hasLocal = Boolean(local && (local.current || typeof local.updatedAt === 'number'));
  const hasRemote = Boolean(remote && (remote.current || typeof remote.updatedAt === 'number'));
  if (!hasLocal && !hasRemote) {
    return { current: { ...DEFAULT_INTERFACE_PREFERENCES }, updatedAt: 0 };
  }
  if (!hasRemote) {
    return {
      current: migrateInterfacePreferences(local!.current ?? local),
      previous: local!.previous ? migrateInterfacePreferences(local!.previous) : undefined,
      updatedAt: Number(local!.updatedAt) || 0,
    };
  }
  if (!hasLocal) {
    return {
      current: migrateInterfacePreferences(remote!.current ?? remote),
      previous: remote!.previous ? migrateInterfacePreferences(remote!.previous) : undefined,
      updatedAt: Number(remote!.updatedAt) || 0,
    };
  }
  const localTs = Number(local!.updatedAt) || 0;
  const remoteTs = Number(remote!.updatedAt) || 0;
  const localCurrent = migrateInterfacePreferences(local!.current ?? local);
  const remoteCurrent = migrateInterfacePreferences(remote!.current ?? remote);
  if (remoteTs > localTs) {
    const changed = JSON.stringify(remoteCurrent) !== JSON.stringify(localCurrent);
    return {
      current: remoteCurrent,
      previous: changed
        ? localCurrent
        : remote!.previous
        ? migrateInterfacePreferences(remote!.previous)
        : local!.previous
        ? migrateInterfacePreferences(local!.previous)
        : undefined,
      updatedAt: remoteTs,
    };
  }
  const changed = JSON.stringify(localCurrent) !== JSON.stringify(remoteCurrent);
  return {
    current: localCurrent,
    previous: changed && remoteTs > 0
      ? remoteCurrent
      : local!.previous
      ? migrateInterfacePreferences(local!.previous)
      : remote!.previous
      ? migrateInterfacePreferences(remote!.previous)
      : undefined,
    updatedAt: localTs,
  };
}

export function applyInterfacePreferencesToDom(prefs: InterfacePreferences): void {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const root = document.documentElement;
  root.dataset.aehsTextScale = prefs.textScale;
  root.dataset.aehsDensity = prefs.contentDensity;
  root.dataset.aehsReducedMotion = prefs.reducedMotion ? 'true' : 'false';
  root.dataset.aehsNavLayout = prefs.navigationLayout;
  root.dataset.aehsView = prefs.preferredView;
  // Unify with AccessibilityDrawer font classes (single source of truth, no inline fontSize clash)
  root.classList.toggle('aehs-font-large', prefs.textScale === 'large');
  root.classList.toggle('aehs-font-xlarge', prefs.textScale === 'extra-large');
  root.style.fontSize = '';
}
