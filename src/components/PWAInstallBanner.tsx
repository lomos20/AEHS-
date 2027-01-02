import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  WifiOff,
  RefreshCw,
  Smartphone,
  X,
  Copy,
  Check,
  Share2,
} from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePWAInstall() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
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

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setPromptEvent(null);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setPromptEvent(null);
      return true;
    }
    return false;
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
}> = ({ open, onClose, isIOS }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return createPortal(
    <div
      data-pwa-install-modal="true"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Télécharger et installer l’application AEHS"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] shadow-2xl">
        <div className="px-5 py-4 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            <Smartphone className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
            <span>Télécharger &amp; Installer AEHS (PWA)</span>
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
          {isEmbedded && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-[11px] text-amber-900 dark:text-amber-200">
              Dans l’aperçu intégré, le navigateur ne déclenche pas l’installation directe. Ouvrez le lien public ci-dessous dans Chrome, Edge ou Safari pour installer l’application en 1 clic.
            </div>
          )}

          {isIOS ? (
            <div className="p-3.5 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] space-y-1.5">
              <div className="font-bold flex items-center gap-1.5 text-[#0F4C81] dark:text-[#38BDF8]">
                <Share2 className="w-3.5 h-3.5" />
                <span>Installation sur iPhone / iPad (Safari)</span>
              </div>
              <ol className="list-decimal list-inside space-y-1">
                <li>Appuyez sur le bouton <strong>Partager</strong> en bas de Safari.</li>
                <li>Choisissez <strong>Sur l’écran d’accueil</strong>.</li>
                <li>Confirmez en appuyant sur <strong>Ajouter</strong>.</li>
              </ol>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-1.5">
              <div className="font-bold text-emerald-900 dark:text-emerald-200">
                Option 1 — Installation directe (Android / PC)
              </div>
              <ol className="list-decimal list-inside space-y-1 text-emerald-950 dark:text-emerald-100">
                <li>Ouvrez cette application dans <strong>Google Chrome</strong> ou <strong>Microsoft Edge</strong>.</li>
                <li>Appuyez sur le menu <strong>⋮</strong> (ou l’icône d’installation dans la barre d’adresse sur PC).</li>
                <li>Sélectionnez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</li>
              </ol>
              <p className="text-[11px] opacity-85 pt-0.5">
                L’icône AEHS apparaît sur votre appareil en plein écran, avec cache hors ligne et mises à jour automatiques.
              </p>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-2">
            <div className="font-bold">Option 2 — Générer un fichier .APK Android (PWABuilder)</div>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              Le manifeste PWA, le service worker hors ligne et les icônes 192px / 512px / maskable sont prêts. Copiez le lien public de l’application puis collez-le sur <strong>pwabuilder.com</strong> → <strong>Package for stores</strong> → <strong>Android (APK)</strong>.
            </p>
            {appUrl && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={appUrl}
                  aria-label="Lien public de l’application"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-mono text-[10px]"
                />
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copié' : 'Copier'}</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold cursor-pointer transition-colors"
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

  const displayLabel = label || (canInstall ? 'Installer l’App' : 'Télécharger l’App');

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
        title="Télécharger / Installer AEHS sur votre appareil (PWA / Android / iOS)"
        aria-label={displayLabel}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className={compactOnMobile ? 'hidden lg:inline' : ''}>{displayLabel}</span>
      </button>

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        isIOS={isIOS}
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
        <span>{canInstall ? 'Installer l’application (PWA)' : 'Télécharger l’App (PWA / APK)'}</span>
      </button>

      <InstallGuideModal
        open={showGuide}
        onClose={() => {
          setShowGuide(false);
          onAfterClick?.();
        }}
        isIOS={isIOS}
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
            <Smartphone className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
            <span>Télécharger l’application AEHS (Android / iOS / PC)</span>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Installez la PWA directement sur votre écran d’accueil (plein écran &amp; mode hors ligne) ou obtenez un fichier .APK via PWABuilder.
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
          <span>{canInstall ? 'Installer l’App' : 'Télécharger / Guide'}</span>
        </button>
      </div>

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        isIOS={isIOS}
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
