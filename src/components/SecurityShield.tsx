import React, { useEffect, useState } from 'react';
import { ShieldAlert, Eye } from 'lucide-react';

interface SecurityShieldProps {
  strictExamActive?: boolean;
  watermarkIdentity?: string;
}

export const SecurityShield: React.FC<SecurityShieldProps> = ({
  strictExamActive = false,
  watermarkIdentity = '',
}) => {
  const [privacyCurtain, setPrivacyCurtain] = useState(false);
  const [curtainReason, setCurtainReason] = useState('');
  const [copyToast, setCopyToast] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setCopyToast(msg);
    setTimeout(() => setCopyToast(null), 2600);
  };

  useEffect(() => {
    const preventEvent = (e: Event, msg?: string) => {
      e.preventDefault();
      if (msg) triggerToast(msg);
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      e.preventDefault();
      try {
        navigator.clipboard?.writeText('');
      } catch {}
      triggerToast('Copie désactivée sur toute la plateforme pour préserver l’intégrité.');
    };

    const handlePaste = (e: ClipboardEvent) => {
      if (strictExamActive) {
        e.preventDefault();
        triggerToast('Collage bloqué pendant les évaluations et examens.');
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // PrintScreen / Screenshot shortcut detection
      if (
        e.key === 'PrintScreen' ||
        key === 'printscreen' ||
        (ctrlOrMeta && e.shiftKey && (key === 's' || key === '3' || key === '4' || key === '5')) ||
        (ctrlOrMeta && (key === 'p' || key === 's'))
      ) {
        e.preventDefault();
        e.stopPropagation();
        try {
          navigator.clipboard?.writeText('');
        } catch {}

        if (strictExamActive) {
          setCurtainReason(
            'Évaluation officielle en cours : rappel éthique, les épreuves de l’Académie sont protégées.'
          );
          setPrivacyCurtain(true);
        } else {
          triggerToast('Rappel déontologique : les contenus de l’Académie sont protégés. Merci d’en respecter l’intégrité.');
        }
        return;
      }

      // DevTools & source inspection shortcuts
      if (
        e.key === 'F12' ||
        (ctrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c'))
      ) {
        e.preventDefault();
        triggerToast('Raccourci d’inspection désactivé pour préserver l’environnement d’étude.');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (e.key === 'PrintScreen' || key === 'printscreen') {
        try {
          navigator.clipboard?.writeText('');
        } catch {}
        if (strictExamActive) {
          setCurtainReason('Session d’examen proctored : capture détectée.');
          setPrivacyCurtain(true);
        } else {
          triggerToast('Rappel déontologique : les contenus de l’Académie sont protégés.');
        }
      }
    };

    // NOTE: In line with browser architecture, web pages cannot intercept OS-level screen captures.
    // Window blur MUST NOT trigger a privacy curtain, preventing false alarms when switching windows or clicking the browser UI.

    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('keyup', handleKeyUp, true);
    const onSelectStart = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      preventEvent(e);
    };
    document.addEventListener('selectstart', onSelectStart);

    return () => {
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('keyup', handleKeyUp, true);
      document.removeEventListener('selectstart', onSelectStart);
    };
  }, [strictExamActive]);

  return (
    <>
      {/* Subtle Anti-Photo Account Traceability Watermark */}
      {watermarkIdentity && (
        <div
          aria-hidden="true"
          className={`fixed inset-0 z-40 pointer-events-none overflow-hidden select-none no-print ${
            strictExamActive ? 'opacity-[0.065]' : 'opacity-[0.025]'
          }`}
        >
          <div className="w-[160%] h-[160%] -translate-x-[20%] -translate-y-[20%] -rotate-24 grid grid-cols-3 gap-16 items-center justify-items-center">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="font-mono text-xs font-bold tracking-wider text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap"
              >
                AEHS · {watermarkIdentity} · PROTÉGÉ
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Anti-Copy Toast */}
      {copyToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F172A] dark:bg-[#111927] border border-[#243146] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 no-print">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{copyToast}</span>
        </div>
      )}

      {/* Privacy Curtain only during strict exam if explicitly triggered */}
      {privacyCurtain && (
        <div className="fixed inset-0 z-[100] bg-[#0B111B]/95 backdrop-blur-xl flex items-center justify-center p-6 no-print">
          <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-[#B45309] dark:text-amber-400 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Charte d’Intégrité & Déontologie Académique
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">{curtainReason}</p>
            <div className="p-3 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed text-left">
              <strong>Précision en toute humilité :</strong> Techniquement, un navigateur web ne peut pas empêcher les captures d’écran externes au niveau du système d’exploitation. L’Académie fait confiance à votre honnêteté intellectuelle et votre éthique personnelle.
            </div>
            <button
              type="button"
              onClick={() => setPrivacyCurtain(false)}
              className="w-full py-3 px-5 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Eye className="w-4 h-4" />
              <span>Reprendre ma session en toute intégrité</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
