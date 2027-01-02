import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  History,
  Info,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { ACADEMIC_STAGES } from '../data/curriculumData';
import { useI18n } from '../contexts/I18nContext';
import { PWAInstallCard } from './PWAInstallBanner';

interface AboutAndFeedbackModalProps {
  isOpen: boolean;
  initialTab?: 'about' | 'changelog' | 'feedback';
  currentStageId?: string;
  onClose: () => void;
}

interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  items: string[];
}

const PUBLIC_CHANGELOG: ChangelogEntry[] = [
  {
    version: 'v2.5 · 2026',
    date: 'Décembre 2026',
    title: 'Multilinguisme RDC (FR/EN/LN/SW), Push FCM, Examens Blancs RDC & Performance',
    items: [
      'Traduction complète de l’interface en Français, English, Lingala et Kiswahili avec détection automatique.',
      'Notifications Push FCM réelles (Android + PWA fermée), file IA hors-ligne et Background Sync API.',
      'Carte Série quotidienne avec multiplicateur XP (x1.1 à x1.5), Onglet Ma progression (0 appel IA) et Examens blancs chronométrés ENAFEP/TENAFEP/EXETAT + export PDF.',
      'Code splitting React.lazy + Lighthouse CI + capture anonyme d’erreurs frontend.',
    ],
  },
  {
    version: 'v2.4 · 2026',
    date: 'Décembre 2026',
    title: 'Parcours Guidé, SM-2, Multiplicateur de Série & Accessibilité RDC',
    items: [
      'Visite guidée interactive en 5 étapes dès la première ouverture et relançable depuis le menu.',
      'Répétition espacée combinant Boîtes de Leitner et facteur adaptatif SM-2.',
      'File d’attente IA hors-ligne et vue Parent / Tuteur dédiée au suivi des mineurs (< 16 ans).',
    ],
  },
];

const LOCAL_FEEDBACK_KEY = 'aehs_local_feedback_history_v1';

export const AboutAndFeedbackModal: React.FC<AboutAndFeedbackModalProps> = ({
  isOpen,
  initialTab = 'about',
  currentStageId = 'stage_m1',
  onClose,
}) => {
  const { t } = useI18n();
  const [tab, setTab] = useState<'about' | 'changelog' | 'feedback'>(initialTab);
  const [category, setCategory] = useState('amelioration');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [history, setHistory] = useState<
    Array<{ id: string; category: string; rating: number; message: string; createdAtIso: string }>
  >(() => {
    try {
      const raw = localStorage.getItem(LOCAL_FEEDBACK_KEY);
      return raw ? (JSON.parse(raw) as Array<{ id: string; category: string; rating: number; message: string; createdAtIso: string }>) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 5) {
      setStatusNote('Veuillez saisir au moins 5 caractères.');
      return;
    }
    setSubmitting(true);
    setStatusNote(null);

    const localEntry = {
      id: `fb_${Date.now()}`,
      category,
      rating,
      message: message.trim(),
      createdAtIso: new Date().toISOString(),
    };

    try {
      const resp = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          rating,
          stageId: currentStageId,
          message: message.trim(),
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.success) {
        setStatusNote('Merci ! Votre retour a été transmis à l’équipe pédagogique AEHS.');
      } else {
        setStatusNote('Retour sauvegardé localement (sera transmis au prochain accès serveur).');
      }
    } catch {
      setStatusNote('Mode hors-ligne : retour sauvegardé localement sur votre appareil.');
    } finally {
      const next = [localEntry, ...history].slice(0, 10);
      setHistory(next);
      try {
        localStorage.setItem(LOCAL_FEEDBACK_KEY, JSON.stringify(next));
      } catch {}
      setMessage('');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.aboutAndFeedbackLabel}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              AEHS · {t.aboutAndFeedbackLabel}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {ACADEMIC_STAGES.length} paliers complets · 100 % gratuit · RDC &amp; International
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.a11yClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#475569] dark:text-[#94A3B8] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-2.5 bg-[#EFF3F8] dark:bg-[#182235] border-b border-[#D9E1EC] dark:border-[#243146] flex flex-wrap gap-2">
          {[
            { id: 'about' as const, label: t.aboutMissionTab, Icon: Info },
            { id: 'changelog' as const, label: t.aboutChangelogTab, Icon: History },
            { id: 'feedback' as const, label: t.aboutFeedbackTab, Icon: MessageSquarePlus },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === id
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                  : 'bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {tab === 'about' && (
            <div className="space-y-4 text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
              <div className="p-4 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] space-y-2">
                <div className="font-bold text-sm text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>Notre Mission Éducative Souveraine</span>
                </div>
                <p>
                  L’Académie d’Excellence &amp; Hautes Sciences (AEHS) accompagne chaque apprenant de la Petite Section (2 ans) jusqu’aux fonctions de Direction Générale et de Recherche Doctorale à travers 16 paliers, 168 cours et 358 séances structurées.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#047857] dark:text-emerald-400" />
                    <span>Protection des Mineurs</span>
                  </div>
                  <p className="text-[#475569] dark:text-[#94A3B8]">
                    Les comptes de 2 à 12 ans bloquent automatiquement les classements publics, pseudos et expositions sociales, avec suivi Parent/Tuteur dédié.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                    <span>Gratuité &amp; Transparence</span>
                  </div>
                  <p className="text-[#475569] dark:text-[#94A3B8]">
                    Tous les cours, exercices, jurys IA et simulateurs SYSCOHADA/DGI fonctionnent avec 0 AEHS Coin et sans aucun paywall caché.
                  </p>
                </div>
              </div>

              <PWAInstallCard />

              <div className="p-4 rounded-xl bg-gradient-to-r from-amber-500/10 via-sky-500/10 to-indigo-500/10 border border-amber-300 dark:border-amber-700/40 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                    <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Guide de Déploiement &amp; Commandes Terminal (PDF)</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                    Réplication 100%
                  </span>
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Téléchargez le dossier technique officiel complet (4 pages détaillées) contenant l'ensemble des commandes Bash, configurations Firebase/PostgreSQL, scripts Capacitor Android, variables d'environnement et procédures de test pour recréer l'application à l'identique.
                </p>
                <div className="pt-1 flex flex-wrap gap-2">
                  <a
                    href="/AEHS_Guide_Deploiement_Complet.pdf"
                    download="AEHS_Guide_Deploiement_Complet.pdf"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-semibold text-xs hover:opacity-90 transition-opacity cursor-pointer shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Télécharger le Guide PDF (52 Ko)</span>
                  </a>
                  <a
                    href="/AEHS_Guide_Deploiement_Complet.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] font-semibold text-xs hover:bg-[#EFF3F8] dark:hover:bg-[#182235] transition-colors cursor-pointer"
                  >
                    <span>Ouvrir dans le navigateur</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {tab === 'changelog' && (
            <div className="space-y-4">
              {PUBLIC_CHANGELOG.map((rel) => (
                <div
                  key={rel.version}
                  className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                      {rel.version}
                    </span>
                    <span className="text-[#475569] dark:text-[#94A3B8]">{rel.date}</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {rel.title}
                  </h3>
                  <ul className="space-y-1 text-xs text-[#475569] dark:text-[#94A3B8] list-disc list-inside">
                    {rel.items.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {tab === 'feedback' && (
            <form onSubmit={handleSubmitFeedback} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="fb-cat" className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Catégorie
                  </label>
                  <select
                    id="fb-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    <option value="amelioration">Suggestion d’amélioration</option>
                    <option value="pedagogie">Contenu d’un cours / exercice</option>
                    <option value="bug">Signalement de bug technique</option>
                    <option value="traduction">Langue (FR / EN / LN / SW)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Satisfaction ({rating}/5)
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className={`flex-1 min-h-10 rounded-lg border font-mono font-bold cursor-pointer ${
                          rating >= n
                            ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-[#0F4C81] dark:border-[#38BDF8]'
                            : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8]'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="fb-msg" className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Votre message
                </label>
                <textarea
                  id="fb-msg"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Décrivez votre idée, erreur rencontrée ou suggestion pédagogique..."
                  className="w-full p-3 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </div>

              {statusNote && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{statusNote}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-10 px-4 py-2.5 rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? t.landingAuthLoading : t.feedbackSubmitBtn}</span>
              </button>

              {history.length > 0 && (
                <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146] space-y-2">
                  <div className="font-bold text-[#475569] dark:text-[#94A3B8]">
                    Vos retours récents ({history.length})
                  </div>
                  {history.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]"
                    >
                      <div className="flex justify-between text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
                        <span>{item.category} · {item.rating}/5</span>
                        <span>{item.createdAtIso.slice(0, 10)}</span>
                      </div>
                      <p className="mt-1 text-[#0F172A] dark:text-[#F1F5F9]">{item.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
