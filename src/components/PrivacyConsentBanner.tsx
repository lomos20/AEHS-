import React, { useEffect, useState } from 'react';
import { Cookie, ShieldCheck } from 'lucide-react';

const CONSENT_KEY = 'aehs_privacy_consent_v1';

interface PrivacyConsent {
  essential: true;
  analytics: boolean;
  social: boolean;
  savedAtIso: string;
}

export function readPrivacyConsent(): PrivacyConsent | null {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    return raw ? (JSON.parse(raw) as PrivacyConsent) : null;
  } catch {
    return null;
  }
}

export const PrivacyConsentBanner: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [social, setSocial] = useState(false);

  useEffect(() => {
    setOpen(readPrivacyConsent() === null);
  }, []);

  const save = (nextAnalytics: boolean, nextSocial: boolean) => {
    const consent: PrivacyConsent = {
      essential: true,
      analytics: nextAnalytics,
      social: nextSocial,
      savedAtIso: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
    } catch {}
    setOpen(false);
  };

  if (!open) return null;

  return (
    <aside
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-consent-title"
      className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-4 z-[70] mx-auto max-w-2xl rounded-2xl border border-[#C8D2DF] dark:border-[#34435A] bg-white/98 dark:bg-[#111927]/98 p-4 sm:p-5 shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 w-9 h-9 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="privacy-consent-title" className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Votre vie privée sur AEHS
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
            Les données essentielles permettent la sécurité, la progression et l’interface hors ligne. Rien n’est vendu. Vous pouvez choisir les mesures facultatives.
          </p>

          {expanded && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="flex items-start gap-2 p-3 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#182235]">
                <input type="checkbox" checked={analytics} onChange={(event) => setAnalytics(event.target.checked)} className="mt-0.5" />
                <span>
                  <span className="block text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">Mesures d’apprentissage</span>
                  <span className="block mt-0.5 text-[11px] leading-snug text-[#475569] dark:text-[#94A3B8]">Temps, erreurs et difficultés pour améliorer les séances. Désactivé par défaut.</span>
                </span>
              </label>
              <label className="flex items-start gap-2 p-3 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#182235]">
                <input type="checkbox" checked={social} onChange={(event) => setSocial(event.target.checked)} className="mt-0.5" />
                <span>
                  <span className="block text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">Fonctions sociales facultatives</span>
                  <span className="block mt-0.5 text-[11px] leading-snug text-[#475569] dark:text-[#94A3B8]">Classements et partage uniquement après activation explicite.</span>
                </span>
              </label>
            </div>
          )}

          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setExpanded((value) => !value)} className="min-h-[44px] px-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
              {expanded ? 'Masquer les choix' : 'Personnaliser'}
            </button>
            <button type="button" onClick={() => save(false, false)} className="min-h-[44px] px-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
              Refuser les facultatifs
            </button>
            <button type="button" onClick={() => save(analytics, social)} className="min-h-[44px] px-4 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] text-xs font-bold cursor-pointer">
              <Cookie className="inline w-3.5 h-3.5 mr-1" />
              Confirmer
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
