import {
  EnterpriseSimState,
  PublicPortfolioRecord,
  ReputationIndices,
  VirtualLifeState,
} from '../types/virtualLife';

export function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function sanitizeName(name: string): string {
  const trimmed = name.trim().slice(0, 80);
  return trimmed.length > 0 ? trimmed : 'Jeune Apprenant';
}

export function maskEmailForDisplay(email?: string | null): string {
  if (!email || typeof email !== 'string') return 'Compte protégé';
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0 || atIndex === trimmed.length - 1) return 'Compte protégé';
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const visibleLocal = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  const lastDot = domain.lastIndexOf('.');
  const maskedDomain =
    lastDot > 0
      ? `${domain.slice(0, 1)}•••${domain.slice(lastDot)}`
      : `${domain.slice(0, 1)}•••`;
  return `${visibleLocal}••••@${maskedDomain}`;
}

export function sanitizeUsername(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 30);
}

export function computeAgeFromBirthDate(birthDateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDateStr)) return null;
  const dob = new Date(`${birthDateStr}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) {
    age--;
  }
  return Math.max(2, Math.min(100, age));
}

export function isMinorAge(realAgeYears?: number, isMinorProtected?: boolean): boolean {
  if (isMinorProtected) return true;
  if (typeof realAgeYears === 'number' && Number.isFinite(realAgeYears)) {
    return realAgeYears <= 12;
  }
  return false;
}

export function computeEnterprisePerformanceScore(ent: EnterpriseSimState): number {
  const netMargin = ent.monthlyRevenueCdf - ent.monthlyCostCdf;
  const solvability = Math.max(
    0,
    100 - Math.round((ent.debtCdf / Math.max(1, ent.equityCdf)) * 40)
  );
  return Math.max(
    0,
    Math.min(
      10000,
      Math.round(
        (ent.isBankrupt ? 20 : 120) +
          Math.max(0, ent.cashCdf / 400000) +
          Math.max(0, netMargin / 150000) +
          ent.taxComplianceScore * 2.5 +
          ent.reputationScore * 2.5 +
          solvability
      )
    )
  );
}

export function buildSafePublicPortfolioData(params: {
  uid: string;
  life: Pick<
    VirtualLifeState,
    | 'learnerName'
    | 'username'
    | 'headline'
    | 'location'
    | 'aehsCoins'
    | 'reputationIndices'
    | 'enterprisePortfolio'
    | 'isMinorProtected'
    | 'realAgeYears'
    | 'age'
  >;
  currentStageTitle: string;
  totalHours: number;
  tierLabel: string;
  attestedStages: string[];
}): {
  ok: boolean;
  reason?: string;
  cleanUsername: string;
  payload?: Omit<PublicPortfolioRecord, 'updatedAtMs'>;
} {
  if (isMinorAge(params.life.realAgeYears ?? params.life.age, params.life.isMinorProtected)) {
    return {
      ok: false,
      cleanUsername: '',
      reason:
        'Protection Mode Enfant (2–12 ans) : le portfolio public est strictement désactivé pour les mineurs de moins de 13 ans.',
    };
  }

  const cleanUsername = sanitizeUsername(params.life.username || params.life.learnerName);
  if (!/^[a-z0-9_]{3,30}$/.test(cleanUsername)) {
    return {
      ok: false,
      cleanUsername,
      reason:
        'Un nom d’utilisateur valide (3 à 30 caractères a-z, 0-9, _) est requis dans votre Profil.',
    };
  }

  const fallbackRep: ReputationIndices = {
    academique: 50,
    entrepreneurial: 40,
    leadership: 40,
    ethique: 80,
  };
  const rep = params.life.reputationIndices || fallbackRep;
  const entCount = params.life.enterprisePortfolio
    ? Math.max(1, Object.keys(params.life.enterprisePortfolio).length)
    : 1;

  return {
    ok: true,
    cleanUsername,
    payload: {
      username: cleanUsername,
      ownerUid: params.uid,
      displayName: sanitizeName(params.life.learnerName),
      headline: (params.life.headline || '').trim().slice(0, 140),
      location: (params.life.location || '').trim().slice(0, 80),
      currentStageTitle: params.currentStageTitle.trim().slice(0, 140) || 'Académie AEHS',
      totalHours: clampInt(params.totalHours, 0, 20000),
      aehsCoins: clampInt(params.life.aehsCoins ?? 0, 0, 0),
      tierLabel: params.tierLabel.trim().slice(0, 60) || 'Apprenant AEHS',
      reputationIndices: {
        academique: clampInt(rep.academique, 0, 100),
        entrepreneurial: clampInt(rep.entrepreneurial, 0, 100),
        leadership: clampInt(rep.leadership, 0, 100),
        ethique: clampInt(rep.ethique, 0, 100),
      },
      enterpriseCount: clampInt(entCount, 0, 20),
      attestedStages: params.attestedStages
        .map((s) => s.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 20),
      isMinor: false,
      optIn: true,
    },
  };
}

export function generateUsernameSuggestions(
  fullName: string,
  preferredPrefix?: string
): string[] {
  const base = sanitizeUsername(preferredPrefix || fullName) || 'apprenant';
  const cleanBase = base.slice(0, 22);
  const candidates = [
    cleanBase,
    `${cleanBase}_cd`,
    `${cleanBase}_243`,
    `${cleanBase}_aehs`,
    `${cleanBase}_acad`,
    `${cleanBase}_rdc`,
  ];
  return Array.from(new Set(candidates)).filter(
    (c) => /^[a-z0-9_]{3,30}$/.test(c)
  );
}

/**
 * Recursively strips `undefined` properties from plain objects and `undefined`
 * elements from arrays while preserving non-plain instances (Firestore FieldValue,
 * Timestamp, Date, etc.) untouched.
 */
export function stripUndefinedDeep<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    const cleaned = value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item));
    return cleaned as unknown as T;
  }
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) {
    return value;
  }
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v !== undefined) {
      result[k] = stripUndefinedDeep(v);
    }
  }
  return result as T;
}

