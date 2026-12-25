import React, { useEffect, useState } from 'react';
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
  if (!open) return null;

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
            <Smartphone className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
            <span>Installer AEHS sur Smartphone (Android / APK)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg text-[#65676B] hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-[#050505] dark:text-[#E4E6EB] leading-relaxed">
          {isIOS ? (
            <div className="p-3.5 rounded-xl bg-[#E7F3FF] dark:bg-[#263951] border border-[#1877F2]/30 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5 text-[#1877F2] dark:text-[#4599FF]">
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
                Option 1 — Installation immédiate sur Android (recommandée)
              </div>
              <ol className="list-decimal list-inside space-y-1 text-emerald-950 dark:text-emerald-100">
                <li>Ouvrez cette application dans <strong>Google Chrome</strong> sur votre smartphone.</li>
                <li>Appuyez sur le menu <strong>⋮</strong> (en haut à droite).</li>
                <li>Sélectionnez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</li>
              </ol>
              <p className="text-[11px] opacity-85 pt-0.5">
                L’icône AEHS apparaît sur votre téléphone en plein écran, avec mode hors ligne et mises à jour automatiques.
              </p>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-2">
            <div className="font-bold">Option 2 — Générer un fichier .APK Android (PWABuilder)</div>
            <p className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
              Le manifeste PWA, le service worker hors ligne et les icônes 192px / 512px / maskable sont prêts. Après publication de l’application, copiez son lien public ci-dessous puis collez-le sur <strong>pwabuilder.com</strong> → <strong>Package for stores</strong> → <strong>Android (APK)</strong>.
            </p>
            {appUrl && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={appUrl}
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] font-mono text-[10px]"
                />
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="px-2.5 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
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
            className="w-full py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold cursor-pointer"
          >
            Compris
          </button>
        </div>
      </div>
    </div>
  );
};

export const PWAInstallButton: React.FC = () => {
  const { canInstall, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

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
        className="px-2.5 sm:px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title="Installer AEHS sur votre smartphone ou générer un APK"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">{canInstall ? 'Installer l’App' : 'App / APK'}</span>
        <span className="sm:hidden">{canInstall ? 'Installer' : 'APK'}</span>
      </button>

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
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
      <div className="rounded-xl bg-[#E7F3FF] dark:bg-[#263951] border border-[#1877F2]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB] flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
            <span>Installer AEHS sur Smartphone (Android / iOS / APK)</span>
          </div>
          <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
            Installez l’application directement sur votre écran d’accueil (plein écran & hors ligne) ou obtenez un fichier .APK via PWABuilder.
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
          className="px-4 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{canInstall ? 'Installer l’App' : 'Voir le guide APK'}</span>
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
      className="fixed bottom-4 right-4 z-40 px-3.5 py-2 bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold rounded-xl shadow-lg flex items-center gap-2 cursor-pointer no-print"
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
          <span>Mode hors ligne · Révision rapide & cache actifs</span>
        </div>
      )}
      {import.meta.env.PROD && <ProdSWUpdater />}
    </>
  );
};
