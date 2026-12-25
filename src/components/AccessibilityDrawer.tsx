import React, { useEffect, useState } from 'react';
import { X, Eye, Type, Wifi, Sparkles, Globe, HardDrive, Download, RefreshCw } from 'lucide-react';
import { AccessibilityPrefs, ThemePreference } from '../types/virtualLife';
import {
  getOfflineCacheStats,
  OfflineCacheStats,
  saveOfflineStageCourses,
} from '../utils/offlineCache';
import { AcademicStage } from '../data/curriculumData';
import { formatFrenchCount } from '../utils/frenchGrammar';
import { DeviceLifecycleCard } from './DeviceLifecycleCard';

interface AccessibilityDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  prefs: AccessibilityPrefs;
  theme: ThemePreference;
  currentStage?: AcademicStage;
  onUpdatePrefs: (next: AccessibilityPrefs) => void;
  onToggleTheme: () => void;
  onManualSyncOffline?: () => Promise<void>;
}

export const AccessibilityDrawer: React.FC<AccessibilityDrawerProps> = ({
  isOpen,
  onClose,
  prefs,
  theme,
  currentStage,
  onUpdatePrefs,
  onToggleTheme,
  onManualSyncOffline,
}) => {
  const [cacheStats, setCacheStats] = useState<OfflineCacheStats | null>(null);
  const [downloadingBundle, setDownloadingBundle] = useState(false);
  const [syncingQueue, setSyncingQueue] = useState(false);

  const loadStats = () => {
    getOfflineCacheStats().then(setCacheStats).catch(() => {});
  };

  useEffect(() => {
    if (!isOpen) return;
    loadStats();
  }, [isOpen]);

  if (!isOpen) return null;

  const toggle = (
    key: keyof Pick<AccessibilityPrefs, 'dyslexiaMode' | 'colorblindMode' | 'lowDataMode' | 'falcMode'>
  ) => {
    onUpdatePrefs({ ...prefs, [key]: !prefs[key] });
  };

  const handleDownloadBundle = async () => {
    if (!currentStage) return;
    setDownloadingBundle(true);
    try {
      await saveOfflineStageCourses(currentStage);
      loadStats();
    } finally {
      setDownloadingBundle(false);
    }
  };

  const handleSyncNow = async () => {
    if (!onManualSyncOffline) return;
    setSyncingQueue(true);
    try {
      await onManualSyncOffline();
      loadStats();
    } finally {
      setSyncingQueue(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-drawer-title"
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-md h-full bg-white dark:bg-[#111927] border-l border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 flex flex-col justify-between overflow-y-auto shadow-2xl">
        <div className="space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-[#D9E1EC] dark:border-[#243146]">
            <div>
              <h2
                id="a11y-drawer-title"
                className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]"
              >
                Accessibilité &amp; Confort de Lecture
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Réglages WCAG sauvegardés automatiquement pour votre confort.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le panneau d’accessibilité"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              aria-pressed={prefs.dyslexiaMode}
              onClick={() => toggle('dyslexiaMode')}
              className={`w-full min-h-[56px] flex items-center justify-between p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                prefs.dyslexiaMode
                  ? 'border-[#0F4C81] dark:border-[#38BDF8] bg-[#EBF3FA] dark:bg-[#162B44]'
                  : 'border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]'
              }`}
            >
              <div className="pr-3">
                <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                  <Type className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" /> Mode Dyslexie
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  Espacement des lettres et interlignage augmentés pour une lecture fluide.
                </p>
              </div>
              <span className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] shrink-0">
                {prefs.dyslexiaMode ? 'Actif' : 'Inactif'}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={prefs.colorblindMode}
              onClick={() => toggle('colorblindMode')}
              className={`w-full min-h-[56px] flex items-center justify-between p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                prefs.colorblindMode
                  ? 'border-[#0F4C81] dark:border-[#38BDF8] bg-[#EBF3FA] dark:bg-[#162B44]'
                  : 'border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]'
              }`}
            >
              <div className="pr-3">
                <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" /> Mode Daltonien &amp; Contraste Renforcé
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  Contrastes nets WCAG AA et repères textuels systématiques.
                </p>
              </div>
              <span className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] shrink-0">
                {prefs.colorblindMode ? 'Actif' : 'Inactif'}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={prefs.lowDataMode}
              onClick={() => toggle('lowDataMode')}
              className={`w-full min-h-[56px] flex items-center justify-between p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                prefs.lowDataMode
                  ? 'border-[#047857] bg-emerald-50 dark:bg-emerald-950/40'
                  : 'border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]'
              }`}
            >
              <div className="pr-3">
                <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-[#047857] dark:text-emerald-400" /> Mode Data Léger (&lt; 5 Mo)
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  Désactive les animations superflues et privilégie les données locales.
                </p>
              </div>
              <span className="text-xs font-bold text-[#047857] dark:text-emerald-400 shrink-0">
                {prefs.lowDataMode ? 'Actif' : 'Inactif'}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={prefs.falcMode}
              onClick={() => toggle('falcMode')}
              className={`w-full min-h-[56px] flex items-center justify-between p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                prefs.falcMode
                  ? 'border-[#B45309] bg-amber-50 dark:bg-amber-950/40'
                  : 'border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]'
              }`}
            >
              <div className="pr-3">
                <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#B45309] dark:text-amber-400" /> Mode FALC (Facile à Lire)
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  Simplifie la présentation et met l’accent sur les consignes courtes.
                </p>
              </div>
              <span className="text-xs font-bold text-[#B45309] dark:text-amber-400 shrink-0">
                {prefs.falcMode ? 'Actif' : 'Inactif'}
              </span>
            </button>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Zoom &amp; Taille du Texte
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['normal', 'large', 'xlarge'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  aria-pressed={prefs.fontScale === sc}
                  onClick={() => onUpdatePrefs({ ...prefs, fontScale: sc })}
                  className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                    prefs.fontScale === sc
                      ? 'border-[#0F4C81] bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B] dark:border-[#38BDF8]'
                      : 'border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] bg-[#EFF3F8] dark:bg-[#182235]'
                  }`}
                >
                  {sc === 'normal' ? '100%' : sc === 'large' ? '120%' : '145%'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="a11y-lang-select"
              className="block text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5" /> Langue de Confort
            </label>
            <select
              id="a11y-lang-select"
              value={prefs.preferredLanguage}
              onChange={(e) =>
                onUpdatePrefs({
                  ...prefs,
                  preferredLanguage: e.target.value as AccessibilityPrefs['preferredLanguage'],
                })
              }
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="fr">Français (Principal AEHS)</option>
              <option value="en">English (Business &amp; Finance)</option>
              <option value="ln">Lingala (Support pédagogique)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
          >
            Thème actuel : {theme === 'dark' ? 'Sombre (Passer en Clair)' : 'Clair (Passer en Sombre)'}
          </button>

          {cacheStats && (
            <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-xs space-y-2.5">
              <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-[#047857] dark:text-emerald-400" />
                <span>Paquets Hors-Ligne ({cacheStats.backend.toUpperCase()})</span>
              </div>
              <p className="text-[#475569] dark:text-[#94A3B8] tabular-nums">
                {formatFrenchCount(cacheStats.cachedStagesCount, 'niveau', 'niveaux')},{' '}
                {formatFrenchCount(cacheStats.cachedExercisesCount, 'exercice', 'exercices')} (
                {Math.max(1, Math.round((cacheStats.totalBundleBytes || 0) / 1024))} Ko) et{' '}
                {formatFrenchCount(cacheStats.cachedNotesCount, 'fiche de cahier', 'fiches de cahier')} stockés.{' '}
                {cacheStats.pendingMutationsCount > 0 &&
                  `· ${formatFrenchCount(cacheStats.pendingMutationsCount, 'action en attente de synchro', 'actions en attente de synchro')}`}
              </p>
              <div className="flex flex-wrap gap-2">
                {currentStage && (
                  <button
                    type="button"
                    disabled={downloadingBundle}
                    onClick={handleDownloadBundle}
                    className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] text-white font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloadingBundle ? 'Téléchargement...' : 'Télécharger mon palier'}</span>
                  </button>
                )}
                {onManualSyncOffline && (
                  <button
                    type="button"
                    disabled={syncingQueue}
                    onClick={handleSyncNow}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingQueue ? 'animate-spin' : ''}`} />
                    <span>Synchroniser</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <DeviceLifecycleCard />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full min-h-[44px] py-2.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] text-white text-sm font-semibold cursor-pointer"
        >
          Appliquer &amp; Fermer
        </button>
      </div>
    </div>
  );
};

