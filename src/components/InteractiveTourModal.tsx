import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Compass,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { ServiceActionId } from '../config/navigationConfig';
import { useI18n } from '../contexts/I18nContext';

interface TourStep {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tip: string;
  Icon: React.ComponentType<{ className?: string }>;
  actionLabel: string;
  action: ServiceActionId;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'tour_dashboard',
    title: 'Poste de Pilotage & Série Quotidienne',
    subtitle: 'Étape 1 sur 5 · XP, Série & Bonus',
    description:
      'Suivez votre avancement par palier, vos points XP et votre série active avec un jour de grâce hebdomadaire. Enchaînez 7, 30 ou 90 jours pour débloquer jusqu’à 1.5x XP sur chaque séance.',
    tip: 'Les AEHS Coins restent gelés à 0 AC en phase de pré-monétisation : tout le parcours est 100 % gratuit.',
    Icon: Compass,
    actionLabel: 'Voir le Tableau de Bord',
    action: { kind: 'primary', tab: 'accueil' },
  },
  {
    id: 'tour_class',
    title: 'Classe Maïeutique en 4 Temps & Exercices',
    subtitle: 'Étape 2 sur 5 · Comprendre puis Appliquer',
    description:
      'Chaque cours combine notes détaillées, générateur d’exercices gradués et mise en pratique réelle. Validez vos acquis une seule fois de façon définitive.',
    tip: 'Bloqué sur une notion ? Utilisez le Professeur IA ou les rappels SM-2 pour consolider.',
    Icon: BookOpen,
    actionLabel: 'Ouvrir ma Classe',
    action: { kind: 'primary', tab: 'etudier', studyView: 'classe' },
  },
  {
    id: 'tour_memory_jury',
    title: 'Mémoire Espacée SM-2 & Jury IA',
    subtitle: 'Étape 3 sur 5 · Rétention & Certification',
    description:
      'Vos révisions ajustent automatiquement l’intervalle idéal (Boîtes de Leitner + facteur SM-2) avant votre soutenance devant le Jury oral et votre examen de passage (≥ 80 %).',
    tip: 'Les défis obligatoires J+1 à J+30 ancrent les notions difficiles à long terme.',
    Icon: Award,
    actionLabel: 'Ouvrir la Mémoire Espacée',
    action: { kind: 'modal', modal: 'memory' },
  },
  {
    id: 'tour_enterprise',
    title: 'Simulateur d’Entreprise & Pair Learning',
    subtitle: 'Étape 4 sur 5 · Pratique & Entraide',
    description:
      'Pilotez une entreprise fictive (trésorerie, BFR, fiscalité OHADA/DGI) ou rejoignez une session d’étude Pomodoro en binôme dans un environnement modéré et sécurisé.',
    tip: 'Disponible progressivement selon votre palier afin d’éviter toute surcharge cognitive.',
    Icon: Briefcase,
    actionLabel: 'Découvrir les Services',
    action: { kind: 'primary', tab: 'plus' },
  },
  {
    id: 'tour_offline',
    title: 'Mode Hors-Ligne, Bas Débit & Langues',
    subtitle: 'Étape 5 sur 5 · Confort sur Tout Appareil',
    description:
      'Téléchargez votre palier pour étudier sans internet, activez le Mode Appareil Léger pour économiser batterie et data, et basculez entre Français, English, Lingala ou Kiswahili.',
    tip: 'Vos questions posées hors-ligne sont mises en file d’attente et envoyées dès le retour du réseau.',
    Icon: WifiOff,
    actionLabel: 'Ouvrir Confort & Hors-Ligne',
    action: { kind: 'modal', modal: 'accessibility' },
  },
];

interface InteractiveTourModalProps {
  isOpen: boolean;
  learnerName: string;
  onClose: () => void;
  onNavigateAction?: (action: ServiceActionId) => void;
}

export const InteractiveTourModal: React.FC<InteractiveTourModalProps> = ({
  isOpen,
  learnerName,
  onClose,
  onNavigateAction,
}) => {
  const { t } = useI18n();
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setStepIdx(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setStepIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const current = TOUR_STEPS[stepIdx];
  const Icon = current.Icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.guidedTourLabel}
    >
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-3 bg-[#EFF3F8] dark:bg-[#182235]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
                {current.subtitle}
              </div>
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {t.greetingPrefix} {learnerName.split(' ')[0]} · {current.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.a11yClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#475569] dark:text-[#94A3B8] hover:bg-white dark:hover:bg-[#111927] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Progress segments */}
          <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
            {TOUR_STEPS.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStepIdx(idx)}
                className={`h-1.5 rounded-full transition-colors cursor-pointer ${
                  idx <= stepIdx
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8]'
                    : 'bg-[#D9E1EC] dark:bg-[#243146]'
                }`}
              />
            ))}
          </div>

          <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
            {current.description}
          </p>

          <div className="p-3.5 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] text-xs text-[#0F172A] dark:text-[#F1F5F9] flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0 mt-0.5" />
            <span>{current.tip}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="min-h-10 px-3.5 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.tourPrevious}</span>
            </button>

            <div className="flex items-center gap-2">
              {onNavigateAction && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateAction(current.action);
                  }}
                  className="min-h-10 px-3.5 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] cursor-pointer"
                >
                  {current.actionLabel}
                </button>
              )}

              {stepIdx < TOUR_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))}
                  className="min-h-10 px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{t.tourNext}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-10 px-4 py-2 rounded-lg bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold cursor-pointer"
                >
                  {t.tourFinish}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
