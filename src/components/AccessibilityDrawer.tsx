import React, { useEffect, useRef, useState } from 'react';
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
import { detectPreferredLanguage, SUPPORTED_LANGUAGES } from '../utils/i18n';
import { useI18n } from '../contexts/I18nContext';

interface AccessibilityDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  prefs: AccessibilityPrefs;
  theme: ThemePreference;
  reducedMotion?: boolean;
  currentStage?: AcademicStage;
  onUpdatePrefs: (next: AccessibilityPrefs) => void;
  onToggleReducedMotion?: () => void;
  onToggleTheme: () => void;
  onManualSyncOffline?: () => Promise<void>;
}

export const AccessibilityDrawer: React.FC<AccessibilityDrawerProps> = ({
  isOpen,
  onClose,
  prefs,
  theme,
  reducedMotion = false,
  currentStage,
  onUpdatePrefs,
  onToggleReducedMotion,
  onToggleTheme,
  onManualSyncOffline,
}) => {
  const { t, setLanguage } = useI18n();
  const [cacheStats, setCacheStats] = useState<OfflineCacheStats | null>(null);
  const [downloadingBundle, setDownloadingBundle] = useState(false);
  const [syncingQueue, setSyncingQueue] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const loadStats = () => {
    getOfflineCacheStats().then(setCacheStats).catch(() => {});
  };

  useEffect(() => {
    if (!isOpen) return;
    loadStats();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusFrame = window.requestAnimationFrame(() => closeButtonRef.current?.focus());
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab') return;
      const focusableElements = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusableElements?.length) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElementIndex = Array.from(focusableElements).indexOf(
        document.activeElement as HTMLElement
      );

      if (event.shiftKey && activeElementIndex <= 0) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && activeElementIndex === -1) {
        event.preventDefault();
        firstElement.focus();
      } else if (!event.shiftKey && activeElementIndex === focusableElements.length - 1) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const toggle = (
    key: keyof Pick<AccessibilityPrefs, 'dyslexiaMode' | 'colorblindMode' | 'lowDataMode' | 'falcMode'>
  ) => {
    onUpdatePrefs({ ...prefs, [key]: !prefs[key] });
  };

  const applyLanguage = (nextLang: AccessibilityPrefs['preferredLanguage']) => {
    setLanguage(nextLang);
    onUpdatePrefs({ ...prefs, preferredLanguage: nextLang });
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
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-drawer-title"
      aria-describedby="a11y-drawer-description"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/60"
    >
      <div className="w-full max-w-md h-screen h-[100dvh] min-h-0 bg-white dark:bg-[#111927] border-l border-[#D9E1EC] dark:border-[#243146] p-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-[calc(env(safe-area-inset-bottom)+1.25rem)] sm:p-6 sm:pt-[calc(env(safe-area-inset-top)+1.5rem)] sm:pb-[calc(env(safe-area-inset-bottom)+1.5rem)] flex flex-col justify-between overflow-y-auto overscroll-contain shadow-2xl">
        <div className="space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-[#D9E1EC] dark:border-[#243146]">
            <div>
              <h2
                id="a11y-drawer-title"
                className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]"
              >
                {t.a11yTitle}
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                <span id="a11y-drawer-description">
                  {t.a11ySubtitle}
                </span>
              </p>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label={t.a11yClose}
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
                  <Type className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" /> {t.a11yDyslexia}
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  {t.a11yDyslexiaDesc}
                </p>
              </div>
              <span className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] shrink-0">
                {prefs.dyslexiaMode ? t.a11yActive : t.a11yInactive}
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
                  <Eye className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" /> {t.a11yColorblind}
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  {t.a11yColorblindDesc}
                </p>
              </div>
              <span className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] shrink-0">
                {prefs.colorblindMode ? t.a11yActive : t.a11yInactive}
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
                  <Wifi className="w-4 h-4 text-[#047857] dark:text-emerald-400" /> {t.a11yLowData}
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  {t.a11yLowDataDesc}
                </p>
              </div>
              <span className="text-xs font-bold text-[#047857] dark:text-emerald-400 shrink-0">
                {prefs.lowDataMode ? t.a11yActive : t.a11yInactive}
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
                  <Sparkles className="w-4 h-4 text-[#B45309] dark:text-amber-400" /> {t.a11yFalc}
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  {t.a11yFalcDesc}
                </p>
              </div>
              <span className="text-xs font-bold text-[#B45309] dark:text-amber-400 shrink-0">
                {prefs.falcMode ? t.a11yActive : t.a11yInactive}
              </span>
            </button>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {t.a11yTextSize}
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
            {onToggleReducedMotion && (
              <button
                type="button"
                aria-pressed={reducedMotion}
                onClick={onToggleReducedMotion}
                className={`w-full min-h-[44px] flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  reducedMotion
                    ? 'border-[#0F4C81] dark:border-[#38BDF8] bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F172A] dark:text-[#F1F5F9]'
                    : 'border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                <span>Réduire les animations (profil continu)</span>
                <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                  {reducedMotion ? t.a11yActive : t.a11yInactive}
                </span>
              </button>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="a11y-lang-select"
                className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5" /> {t.a11yLanguageLabel}
              </label>
              <button
                type="button"
                onClick={() => applyLanguage(detectPreferredLanguage())}
                className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8] hover:underline cursor-pointer"
              >
                {t.a11yAutoDetect}
              </button>
            </div>
            <select
              id="a11y-lang-select"
              value={prefs.preferredLanguage}
              onChange={(e) =>
                applyLanguage(e.target.value as AccessibilityPrefs['preferredLanguage'])
              }
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
          >
            {theme === 'dark' ? t.a11yThemeSwitchLight : t.a11yThemeSwitchDark}
          </button>

          {cacheStats && (
            <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-xs space-y-2.5">
              <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-[#047857] dark:text-emerald-400" />
                <span>{t.offlineSavedBadge} ({cacheStats.backend.toUpperCase()})</span>
              </div>
              <p className="text-[#475569] dark:text-[#94A3B8] tabular-nums">
                {formatFrenchCount(cacheStats.cachedStagesCount, 'niveau', 'niveaux')},{' '}
                {formatFrenchCount(cacheStats.cachedExercisesCount, 'exercice', 'exercices')} (
                {Math.max(1, Math.round((cacheStats.totalBundleBytes || 0) / 1024))} Ko) ·{' '}
                {formatFrenchCount(cacheStats.cachedNotesCount, 'fiche de cahier', 'fiches de cahier')}
                {cacheStats.pendingMutationsCount > 0 &&
                  ` · ${formatFrenchCount(cacheStats.pendingMutationsCount, 'action en attente', 'actions en attente')}`}
                {(cacheStats.pendingAiTasksCount || 0) > 0 &&
                  ` · ${formatFrenchCount(cacheStats.pendingAiTasksCount || 0, 'question IA en file', 'questions IA en file')}`}
              </p>
              <div className="flex flex-wrap gap-2">
                {currentStage && (
                  <button
                    type="button"
                    disabled={downloadingBundle}
                    onClick={handleDownloadBundle}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] text-white font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloadingBundle ? t.a11yDownloading : t.a11yDownloadStage}</span>
                  </button>
                )}
                {onManualSyncOffline && (
                  <button
                    type="button"
                    disabled={syncingQueue}
                    onClick={handleSyncNow}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingQueue ? 'animate-spin' : ''}`} />
                    <span>{t.a11ySyncNow}</span>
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
          {t.a11yApplyClose}
        </button>
      </div>
    </div>
  );
};

