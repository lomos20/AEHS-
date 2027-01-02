import React, { useEffect, useMemo, useState } from 'react';
import { ShieldAlert, Eye } from 'lucide-react';

interface SecurityShieldProps {
  strictExamActive?: boolean;
  watermarkIdentity?: string;
}

function escapeSvgText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildStaticWatermarkUrl(identity: string, isDark: boolean, strictExam: boolean): string {
  const safeLabel = escapeSvgText(`AEHS · ${identity.slice(0, 64)} · PROTÉGÉ`);
  const fill = isDark ? '#F1F5F9' : '#0F172A';
  const opacity = strictExam ? '0.065' : '0.025';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="200" viewBox="0 0 380 200">` +
    `<text x="190" y="104" text-anchor="middle" transform="rotate(-22 190 100)" ` +
    `font-family="monospace" font-size="11" font-weight="700" letter-spacing="1" ` +
    `fill="${fill}" fill-opacity="${opacity}">${safeLabel}</text>` +
    `</svg>`;
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
}

/**
 * Static, non-animated, single-layer security watermark & keyboard/clipboard shield.
 * Uses a tiled CSS background SVG data-URI instead of repeated rotated DOM nodes
 * so scrolling, modals, and iframe compositors never flicker or repaint.
 */
const SecurityShieldImpl: React.FC<SecurityShieldProps> = ({
  strictExamActive = false,
  watermarkIdentity = '',
}) => {
  const [privacyCurtain, setPrivacyCurtain] = useState(false);
  const [curtainReason, setCurtainReason] = useState('');
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  // Sync watermark ink only when the theme class genuinely flips
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncTheme = () => {
      const next = document.documentElement.classList.contains('dark');
      setIsDark((prev) => (prev === next ? prev : next));
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  const watermarkStyle = useMemo<React.CSSProperties | null>(() => {
    if (!watermarkIdentity) return null;
    return {
      backgroundImage: buildStaticWatermarkUrl(watermarkIdentity, isDark, strictExamActive),
      backgroundRepeat: 'repeat',
      backgroundSize: '380px 200px',
      willChange: 'auto',
    };
  }, [watermarkIdentity, isDark, strictExamActive]);

  useEffect(() => {
    let toastTimer: number | null = null;
    const triggerToast = (msg: string) => {
      setCopyToast(msg);
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => setCopyToast(null), 2600);
    };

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
      if (toastTimer) window.clearTimeout(toastTimer);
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
      {/* Single static, non-animated tiled watermark layer */}
      {watermarkStyle && (
        <div
          aria-hidden="true"
          style={watermarkStyle}
          className="fixed inset-0 z-30 pointer-events-none select-none no-print"
        />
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
        <div className="fixed inset-0 z-[100] bg-[#0B111B]/95 flex items-center justify-center p-6 no-print">
          <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-[#B45309] dark:text-amber-400 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Charte d’Intégrité &amp; Déontologie Académique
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

export const SecurityShield = React.memo(SecurityShieldImpl);
