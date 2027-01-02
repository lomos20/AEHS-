import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  WifiOff,
  RefreshCw,
  Smartphone,
  X,
  Share2,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { getAppBaseUrl } from '../utils/whatsappShare';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AehsWindow extends Window {
  __aehsDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
}

export function usePWAInstall() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(() => {
    if (typeof window === 'undefined') return null;
    return (window as AehsWindow).__aehsDeferredInstallPrompt || null;
  });
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
    if (standalone) {
      setIsInstalled(true);
      return;
    }

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    // Pick up any prompt captured early in index.html before React mounted
    const early = (window as AehsWindow).__aehsDeferredInstallPrompt;
    if (early) {
      setPromptEvent(early);
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      const bip = e as BeforeInstallPromptEvent;
      (window as AehsWindow).__aehsDeferredInstallPrompt = bip;
      setPromptEvent(bip);
    };
    const onReady = () => {
      const stored = (window as AehsWindow).__aehsDeferredInstallPrompt;
      if (stored) setPromptEvent(stored);
    };
    const onInstalled = () => {
      (window as AehsWindow).__aehsDeferredInstallPrompt = null;
      setIsInstalled(true);
      setPromptEvent(null);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('aehs-install-prompt-ready', onReady);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('aehs-app-installed', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('aehs-install-prompt-ready', onReady);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('aehs-app-installed', onInstalled);
    };
  }, []);

  const install = async () => {
    const activePrompt = promptEvent || (typeof window !== 'undefined' ? (window as AehsWindow).__aehsDeferredInstallPrompt : null);
    if (!activePrompt) return false;
    try {
      await activePrompt.prompt();
      const { outcome } = await activePrompt.userChoice;
      (window as AehsWindow).__aehsDeferredInstallPrompt = null;
      setPromptEvent(null);
      if (outcome === 'accepted') {
        setIsInstalled(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  return {
    canInstall: Boolean(promptEvent) && !isInstalled,
    isInstalled,
    isIOS,
    install,
  };
}

const InstallGuideModal: React.FC<{
  open: boolean;
  onClose: () => void;
  isIOS: boolean;
  canInstall: boolean;
  onTriggerInstall: () => void;
}> = ({ open, onClose, isIOS, canInstall, onTriggerInstall }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;
  const currentUrl = getAppBaseUrl();

  return createPortal(
    <div
      data-pwa-install-modal="true"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Installer automatiquement l’application AEHS"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] shadow-2xl">
        <div className="px-5 py-4 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            <Smartphone className="w-4 h-4 text-[#047857] dark:text-emerald-400 shrink-0" />
            <span>Installer l’application AEHS</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
          {canInstall ? (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-3 text-center">
              <CheckCircle2 className="w-8 h-8 text-[#047857] dark:text-emerald-400 mx-auto" />
              <div className="font-bold text-sm text-emerald-900 dark:text-emerald-100">
                Installation automatique prête
              </div>
              <p className="text-[11px] text-emerald-900/85 dark:text-emerald-200/90">
                Votre navigateur peut installer AEHS directement sur votre appareil en un seul clic, sans passer par aucun site externe.
              </p>
              <button
                type="button"
                onClick={onTriggerInstall}
                className="w-full py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Installer maintenant</span>
              </button>
            </div>
          ) : isEmbedded ? (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/45 border border-amber-300 dark:border-amber-700 space-y-3">
              <div className="font-bold text-amber-950 dark:text-amber-200">
                Ouvrir en plein écran pour l’installation automatique
              </div>
              <p className="text-[11px] text-amber-900 dark:text-amber-200/90">
                L’aperçu intégré bloque la fenêtre native d’installation de Chrome. Ouvrez l’application dans un onglet direct : l’installation se fait ensuite en 1 clic directement dans l’application, sans site externe.
              </p>
              <a
                href={currentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Ouvrir et installer AEHS</span>
              </a>
            </div>
          ) : isIOS ? (
            <div className="p-3.5 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] space-y-2">
              <div className="font-bold flex items-center gap-1.5 text-[#0F4C81] dark:text-[#38BDF8]">
                <Share2 className="w-3.5 h-3.5" />
                <span>Installation directe sur iPhone / iPad (Safari)</span>
              </div>
              <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                Aucun site externe requis : Safari installe directement l’application sur votre écran d’accueil :
              </p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Appuyez sur <strong>Partager</strong> dans la barre Safari.</li>
                <li>Choisissez <strong>Sur l’écran d’accueil</strong>.</li>
                <li>Appuyez sur <strong>Ajouter</strong>.</li>
              </ol>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2">
              <div className="font-bold text-emerald-900 dark:text-emerald-200">
                Installation directe intégrée (Android / PC)
              </div>
              <p className="text-[11px] text-emerald-950/85 dark:text-emerald-100/90">
                Aucun site externe requis. Votre navigateur installe directement AEHS en plein écran avec mode hors ligne :
              </p>
              <ol className="list-decimal list-inside space-y-1 text-emerald-950 dark:text-emerald-100">
                <li>Sur <strong>Chrome Android</strong> : menu <strong>⋮</strong> → <strong>Installer l’application</strong>.</li>
                <li>Sur <strong>PC (Chrome / Edge)</strong> : cliquez l’icône d’installation à droite de la barre d’adresse.</li>
              </ol>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[#EFF3F8] hover:bg-[#E2E8F0] dark:bg-[#182235] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] font-semibold cursor-pointer transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

interface PWAInstallButtonProps {
  compactOnMobile?: boolean;
  label?: string;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compactOnMobile = false,
  label,
  className = '',
}) => {
  const { canInstall, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const displayLabel = label || 'Installer l’App';

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (canInstall) {
            void install();
          } else {
            setShowGuide(true);
          }
        }}
        className={`h-9 ${
          compactOnMobile ? 'w-9 sm:w-auto sm:px-3 justify-center' : 'px-3.5 justify-center'
        } bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
        title="Installer automatiquement AEHS sur votre appareil (PWA hors ligne)"
        aria-label={displayLabel}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className={compactOnMobile ? 'hidden lg:inline' : ''}>{displayLabel}</span>
      </button>

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        isIOS={isIOS}
        canInstall={canInstall}
        onTriggerInstall={() => {
          void install().then((ok) => {
            if (ok) setShowGuide(false);
          });
        }}
      />
    </>
  );
};

export const PWAInstallMenuItem: React.FC<{ onAfterClick?: () => void }> = ({ onAfterClick }) => {
  const { canInstall, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (canInstall) {
            void install().finally(() => onAfterClick?.());
          } else {
            setShowGuide(true);
          }
        }}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer text-left transition-colors"
      >
        <span className="w-8 h-8 rounded-lg bg-[#047857] text-white flex items-center justify-center shrink-0">
          <Download className="w-4 h-4" />
        </span>
        <span>{canInstall ? 'Installer automatiquement l’App' : 'Installer l’App (PWA)'}</span>
      </button>

      <InstallGuideModal
        open={showGuide}
        onClose={() => {
          setShowGuide(false);
          onAfterClick?.();
        }}
        isIOS={isIOS}
        canInstall={canInstall}
        onTriggerInstall={() => {
          void install().then((ok) => {
            if (ok) {
              setShowGuide(false);
              onAfterClick?.();
            }
          });
        }}
      />
    </>
  );
};

export const PWAInstallCard: React.FC = () => {
  const { canInstall, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  return (
    <>
      <div className="rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#047857] dark:text-emerald-400 shrink-0" />
            <span>Installer l’application AEHS (1 clic)</span>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Installation directe intégrée sur votre appareil (plein écran &amp; mode hors ligne), sans site externe ni conversion.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (canInstall) {
              void install();
            } else {
              setShowGuide(true);
            }
          }}
          className="px-4 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>{canInstall ? 'Installer maintenant' : 'Installer l’App'}</span>
        </button>
      </div>

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        isIOS={isIOS}
        canInstall={canInstall}
        onTriggerInstall={() => {
          void install().then((ok) => {
            if (ok) setShowGuide(false);
          });
        }}
      />
    </>
  );
};

const ProdSWUpdater: React.FC = () => {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;
  return (
    <button
      type="button"
      onClick={() => updateServiceWorker(true)}
      className="fixed bottom-4 right-4 z-40 px-3.5 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-xl shadow-lg flex items-center gap-2 cursor-pointer no-print transition-colors"
    >
      <RefreshCw className="w-3.5 h-3.5" />
      <span>Mise à jour disponible — Actualiser</span>
    </button>
  );
};

export const OfflineIndicator: React.FC = () => {
  const [online, setOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return (
    <>
      {!online && (
        <div className="fixed bottom-4 left-4 z-40 px-3.5 py-2 bg-amber-900 text-amber-50 text-xs font-semibold rounded-xl shadow-lg flex items-center gap-2 no-print">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Mode hors ligne · Révision rapide &amp; cache actifs</span>
        </div>
      )}
      {import.meta.env.PROD && <ProdSWUpdater />}
    </>
  );
};
