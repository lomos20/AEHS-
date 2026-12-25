import React, { useEffect, useState } from 'react';
import { ThumbsDown, ThumbsUp, Check } from 'lucide-react';
import { readPrivacyConsent } from './PrivacyConsentBanner';

const FEEDBACK_KEY = 'aehs_learning_feedback_v1';

interface LearningFeedback {
  useful: boolean;
  savedAtIso: string;
  page: 'home';
}

export const LearningFeedbackPrompt: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const consent = readPrivacyConsent();
    if (!consent?.analytics) {
      setVisible(false);
      return;
    }

    try {
      const raw = window.localStorage.getItem(FEEDBACK_KEY);
      const entries = raw ? (JSON.parse(raw) as LearningFeedback[]) : [];
      const hasSubmitted = Array.isArray(entries) && entries.length > 0;
      setSubmitted(hasSubmitted);
      setVisible(!hasSubmitted);
    } catch {
      setVisible(true);
    }
  }, []);

  const save = (useful: boolean) => {
    try {
      const raw = window.localStorage.getItem(FEEDBACK_KEY);
      const previous = raw ? (JSON.parse(raw) as LearningFeedback[]) : [];
      const entries = Array.isArray(previous) ? previous : [];
      entries.push({
        useful,
        savedAtIso: new Date().toISOString(),
        page: 'home',
      });
      window.localStorage.setItem(FEEDBACK_KEY, JSON.stringify(entries.slice(-3)));
    } catch {}
    setSubmitted(true);
  };

  if (!visible) return null;

  return (
    <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      {submitted ? (
        <div className="text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>Merci. Votre retour reste sur cet appareil.</span>
        </div>
      ) : (
        <>
          <div>
            <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">Cette petite victoire vous a-t-elle aidé ?</div>
            <div className="mt-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">Question facultative, une fois par période.</div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => save(true)} aria-label="Cette séance m’a été utile" className="min-h-[44px] px-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 cursor-pointer">
              <ThumbsUp className="w-4 h-4" /> Utile
            </button>
            <button type="button" onClick={() => save(false)} aria-label="Cette séance ne m’a pas été utile" className="min-h-[44px] px-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5 cursor-pointer">
              <ThumbsDown className="w-4 h-4" /> Pas utile
            </button>
          </div>
        </>
      )}
    </section>
  );
};
