import { AccessibilityPrefs } from '../types/virtualLife';

export type SupportedLanguage = AccessibilityPrefs['preferredLanguage'];

export interface TranslationCatalog {
  continueWorkshop: string;
  heroSubtitle: string;
  greetingPrefix: string;
  streakDaysLabel: string;
  offlineSavedBadge: string;
  guidedTourLabel: string;
  tutorDashboardLabel: string;
  aboutAndFeedbackLabel: string;
  lowEndDeviceTitle: string;
  reviewDueLabel: string;
  spacesLabel: string;
}

const CATALOG: Record<SupportedLanguage, TranslationCatalog> = {
  fr: {
    continueWorkshop: 'Continuer mon atelier',
    heroSubtitle: 'Poste de Pilotage Atelier',
    greetingPrefix: 'Bonjour',
    streakDaysLabel: 'Série active',
    offlineSavedBadge: 'Sauvegarde hors-ligne prête',
    guidedTourLabel: 'Visite guidée (5 étapes)',
    tutorDashboardLabel: 'Vue Parent / Tuteur',
    aboutAndFeedbackLabel: 'À propos, Nouveautés & Feedback',
    lowEndDeviceTitle: 'Mode Appareil Léger & Bas Débit',
    reviewDueLabel: 'Révisions SM-2 / Leitner dues',
    spacesLabel: 'Espaces de travail',
  },
  en: {
    continueWorkshop: 'Continue my workshop',
    heroSubtitle: 'Workshop Control Center',
    greetingPrefix: 'Hello',
    streakDaysLabel: 'Active streak',
    offlineSavedBadge: 'Offline bundle ready',
    guidedTourLabel: 'Interactive tour (5 steps)',
    tutorDashboardLabel: 'Parent / Tutor view',
    aboutAndFeedbackLabel: 'About, Changelog & Feedback',
    lowEndDeviceTitle: 'Low-End Device & Lite Mode',
    reviewDueLabel: 'SM-2 / Leitner reviews due',
    spacesLabel: 'Workspaces',
  },
  ln: {
    continueWorkshop: 'Koba na kelasi na ngai',
    heroSubtitle: 'Esika ya Boyekoli AEHS',
    greetingPrefix: 'Mbote',
    streakDaysLabel: 'Mikolo ya kolanda',
    offlineSavedBadge: 'Ebombami mpo na kozanga internet',
    guidedTourLabel: 'Bokambi ya liboso (matambe 5)',
    tutorDashboardLabel: 'Tala mpo na Baboti / Molakisi',
    aboutAndFeedbackLabel: 'Makambo ya AEHS & Makanisi',
    lowEndDeviceTitle: 'Lolenge ya Telephone Moke',
    reviewDueLabel: 'Kozongela mayele esengeli',
    spacesLabel: 'Bisika ya mosala',
  },
  sw: {
    continueWorkshop: 'Endelea na warsha yangu',
    heroSubtitle: 'Kituo cha Mafunzo AEHS',
    greetingPrefix: 'Habari',
    streakDaysLabel: 'Mfululizo wa siku',
    offlineSavedBadge: 'Akiba ya nje ya mtandao iko tayari',
    guidedTourLabel: 'Mwongozo wa hatua 5',
    tutorDashboardLabel: 'Mtazamo wa Mzazi / Mlezi',
    aboutAndFeedbackLabel: 'Kuhusu AEHS, Mabadiliko & Maoni',
    lowEndDeviceTitle: 'Hali ya Simu Nyepesi',
    reviewDueLabel: 'Marudio ya SM-2 / Leitner yanahitajika',
    spacesLabel: 'Maeneo ya kazi',
  },
};

export function detectPreferredLanguage(navigatorLang?: string): SupportedLanguage {
  const raw = (
    navigatorLang ||
    (typeof navigator !== 'undefined' ? navigator.language : '') ||
    'fr'
  )
    .toLowerCase()
    .slice(0, 2);
  if (raw === 'en') return 'en';
  if (raw === 'ln') return 'ln';
  if (raw === 'sw') return 'sw';
  return 'fr';
}

export function getTranslations(lang?: SupportedLanguage): TranslationCatalog {
  return CATALOG[lang || 'fr'] || CATALOG.fr;
}

export const SUPPORTED_LANGUAGES: Array<{
  code: SupportedLanguage;
  label: string;
  regionHint: string;
}> = [
  { code: 'fr', label: 'Français', regionHint: 'Principal AEHS' },
  { code: 'en', label: 'English', regionHint: 'International & Finance' },
  { code: 'ln', label: 'Lingala', regionHint: 'Kinshasa / Congo' },
  { code: 'sw', label: 'Kiswahili', regionHint: 'Est RDC & Afrique Est' },
];
