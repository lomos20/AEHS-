export type AehsSkillDomain = 'langage' | 'logique' | 'economie' | 'social';

export interface AehsDomainMeta {
  id: AehsSkillDomain;
  label: string;
  shortLabel: string;
  color: string;
  lightInk: string;
  symbol: string;
  bgTint: string;
}

export const AEHS_DOMAINS_ORDER: AehsSkillDomain[] = [
  'langage',
  'logique',
  'economie',
  'social',
];

export const AEHS_DOMAIN_META: Record<AehsSkillDomain, AehsDomainMeta> = {
  langage: {
    id: 'langage',
    label: 'Langage & Expression',
    shortLabel: 'Langage',
    color: '#38BDF8',
    lightInk: '#0284C7',
    symbol: 'Aa',
    bgTint: 'rgba(56, 189, 248, 0.14)',
  },
  logique: {
    id: 'logique',
    label: 'Logique & Sciences',
    shortLabel: 'Logique',
    color: '#F59E0B',
    lightInk: '#B45309',
    symbol: '∑',
    bgTint: 'rgba(245, 158, 11, 0.14)',
  },
  economie: {
    id: 'economie',
    label: 'Économie & SYSCOHADA',
    shortLabel: 'Économie',
    color: '#10B981',
    lightInk: '#047857',
    symbol: 'Δ',
    bgTint: 'rgba(16, 185, 129, 0.14)',
  },
  social: {
    id: 'social',
    label: 'Social, RDC & Éthique',
    shortLabel: 'Social',
    color: '#FB923C',
    lightInk: '#C2410C',
    symbol: '◎',
    bgTint: 'rgba(251, 146, 60, 0.14)',
  },
};

export function getSpatialAccentHex(section: string): string {
  switch (section) {
    case 'etudier':
      return '#F59E0B';
    case 'ressources':
      return '#10B981';
    case 'defis':
      return '#FB923C';
    case 'plus':
      return '#6366F1';
    case 'landing':
    case 'onboarding':
    case 'accueil':
    default:
      return '#38BDF8';
  }
}

export type SpatialRenderMode = '3d' | '2d';

const SPATIAL_MODE_KEY = 'aehs_spatial_mode_v1';

export function loadSpatialRenderMode(): SpatialRenderMode {
  if (typeof window === 'undefined') return '3d';
  try {
    return window.localStorage.getItem(SPATIAL_MODE_KEY) === '2d' ? '2d' : '3d';
  } catch {
    return '3d';
  }
}

export function saveSpatialRenderMode(mode: SpatialRenderMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SPATIAL_MODE_KEY, mode);
  } catch {
    // Ignore storage quota / privacy mode
  }
}
