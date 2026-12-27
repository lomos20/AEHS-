import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { ACADEMIC_STAGES } from '../data/curriculumData';
import { ThemePreference } from '../types/virtualLife';
import { ThemeToggle } from './ThemeToggle';
import { BrandLogo } from './BrandLogo';
import { AEHS_MONETIZATION_PLANS } from '../config/aehsEconomy';
import heroAtelierImg from '../assets/images/hero_atelier_academy_1798222998412.jpg';
import earlyAtelierImg from '../assets/images/stage_atelier_early_1798222998605.jpg';
import commerceAtelierImg from '../assets/images/stage_atelier_commerce_1798223000104.jpg';
import executiveAtelierImg from '../assets/images/stage_atelier_executive_1798223001911.jpg';
import {
  ArrowRight,
  Award,
  X,
  Shield,
  Users,
  Briefcase,
  SearchCheck,
  Building2,
  Brain,
  CheckCircle2,
  Globe,
  AlertTriangle,
  ExternalLink,
  Sparkles,
  User,
  FlaskConical,
  MessageSquare,
} from 'lucide-react';

interface LandingPageProps {
  theme: ThemePreference;
  onToggleTheme: () => void;
  onLogin: () => void;
  onRegister: () => void;
  onStartGuest: () => void;
  onOpenVerifyCert: () => void;
  onOpenAboutModal?: (tab: 'about' | 'changelog' | 'feedback') => void;
  authLoading: boolean;
  authError: string | null;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  theme,
  onToggleTheme,
  onLogin,
  onRegister,
  onStartGuest,
  onOpenVerifyCert,
  onOpenAboutModal,
  authLoading,
  authError,
}) => {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | 'mentions' | null>(null);
  const [activeCycleTab, setActiveCycleTab] = useState<
    'maternelle' | 'primaire' | 'secondaire' | 'universite'
  >('maternelle');

  const isEmbeddedBrowser = typeof window !== 'undefined' && window.self !== window.top;
  const isNativeApp = Capacitor.isNativePlatform();

  const maieuticSteps = [
    {
      num: '01.',
      tag: 'Hypothèse Socratique',
      title: 'Réfléchir avant de lire le corrigé',
      desc: 'Chaque séance démarre par une énigme concrète de terrain : l’apprenant formule son hypothèse personnelle avant de consulter la synthèse théorique.',
    },
    {
      num: '02.',
      tag: 'Micro-Labos Actifs',
      title: 'Manipuler chiffres, jetons et journaux',
      desc: 'Finis les exposés passifs : bouliers tactiles, équilibre comptable Débit/Crédit OHADA, simulations TVA 16 % et leviers de marge s’ajustent en direct.',
    },
    {
      num: '03.',
      tag: 'Pratique & Pré-entraînement',
      title: 'Audit d’anomalies avant chaque stage',
      desc: 'Un pré-entraînement chiffré et un repérage d’erreurs conditionnent l’accès aux ateliers, projets tutoriels et postes de direction.',
    },
    {
      num: '04.',
      tag: 'Synthèse Feynman & Jury Oral',
      title: 'Expliquer simplement et soutenir à l’oral',
      desc: 'Restitution en mots clairs (Test Feynman) suivie de jurys vocaux, examens QI anti-IA et diplômes publics vérifiables.',
    },
  ];

  const cycleGroups = [
    {
      id: 'maternelle' as const,
      label: 'Petite Enfance (2–5 ans)',
      image: earlyAtelierImg,
      alt: 'Atelier sensoriel Montessori AEHS pour petite enfance',
      summary: 'Éveil moteur, tri logique, narration orale bilingue et premiers réflexes de partage.',
      stages: ACADEMIC_STAGES.filter((s) => s.order <= 3),
    },
    {
      id: 'primaire' as const,
      label: 'Primaire & Collège (6–14 ans)',
      image: earlyAtelierImg,
      alt: 'Atelier de mathématiques et rédaction scientifique AEHS',
      summary: 'Calcul mental avancé, budget d’épargne, méthodologie expérimentale et expression claire.',
      stages: ACADEMIC_STAGES.filter((s) => s.order >= 4 && s.order <= 7),
    },
    {
      id: 'secondaire' as const,
      label: 'Humanités & Prépa (15–18 ans)',
      image: commerceAtelierImg,
      alt: 'Atelier comptable SYSCOHADA et audit financier AEHS',
      summary: 'Comptabilité SYSCOHADA Révisé, fiscalité DGI/ONEM/CNSS, micro-entreprise et esprit critique.',
      stages: ACADEMIC_STAGES.filter((s) => s.order >= 8 && s.order <= 10),
    },
    {
      id: 'universite' as const,
      label: 'Université, Doctorat & État (19+ ans)',
      image: executiveAtelierImg,
      alt: 'Salle de gouvernance exécutive et stratégie économique AEHS',
      summary: 'Corporate finance, gouvernance souveraine, ZLECAf, M&A, recherche doctorale et direction.',
      stages: ACADEMIC_STAGES.filter((s) => s.order >= 11),
    },
  ];

  const selectedCycle = cycleGroups.find((c) => c.id === activeCycleTab) || cycleGroups[0];

  const faqs = [
    {
      q: 'Pourquoi débuter obligatoirement à 2 ans en 1re Année Maternelle ?',
      a: 'Tout apprenant commence au Palier 1 (âge virtuel 2 ans) afin d’ancrer chaque fondation sans lacune. Votre dossier unique grandit à vie et reste synchronisé sur tous vos appareils via Google.',
    },
    {
      q: 'En quoi la Méthode Maïeutique AEHS diffère-t-elle d’un cours classique ?',
      a: 'Au lieu d’afficher un texte figé à mémoriser, chaque séance exige d’abord votre hypothèse, vous fait manipuler un micro-laboratoire interactif, puis vérifie votre explication personnelle (Test Feynman) avant toute validation.',
    },
    {
      q: 'Comment un recruteur ou dirigeant audite-t-il un lauréat AEHS ?',
      a: 'Tout employeur peut contrôler instantanément l’authenticité d’un certificat par code QR ou suivre le parcours complet depuis la Maternelle pour constater les épreuves QI anti-IA et jurys oraux.',
    },
    {
      q: 'Quelle est la politique économique actuelle (AEHS Coins) ?',
      a: 'L’accès complet aux 16 paliers et 168 cours est gratuit en phase de pré-monétisation : le solde AEHS Coins reste strictement à 0 AC et la progression récompense exclusivement l’effort par XP et compétences vérifiées.',
    },
  ];

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F7F8FA] dark:bg-[#0B111B] text-[#101828] dark:text-[#F1F5F9] flex flex-col transition-colors">
      {/* Crisp Top Bar */}
      <header className="bg-white/95 dark:bg-[#111927]/95 backdrop-blur-md border-b border-[#E2E6EC] dark:border-[#1F2A3C] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-3 sm:px-8 h-15 flex items-center justify-between gap-3">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-sm sm:text-base font-extrabold tracking-tight text-[#0F4C81] dark:text-[#F1F5F9] whitespace-nowrap shrink-0"
          >
            <BrandLogo sizeClass="w-9 h-9" />
            <span>Académie AEHS</span>
          </a>

          <nav className="hidden xl:flex items-center gap-7 text-xs font-semibold text-[#475467] dark:text-[#94A3B8]">
            <a href="#methode" className="hover:text-[#0F4C81] dark:hover:text-[#38BDF8] transition-colors whitespace-nowrap">
              Méthode Maïeutique
            </a>
            <a href="#cycles" className="hover:text-[#0F4C81] dark:hover:text-[#38BDF8] transition-colors whitespace-nowrap">
              4 Cycles · 16 Paliers
            </a>
            <a href="#recruteurs" className="hover:text-[#0F4C81] dark:hover:text-[#38BDF8] transition-colors whitespace-nowrap">
              Audit Entreprises
            </a>
            <a href="#faq" className="hover:text-[#0F4C81] dark:hover:text-[#38BDF8] transition-colors whitespace-nowrap">
              Questions
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
            <button
              type="button"
              onClick={onOpenVerifyCert}
              className="hidden sm:inline-flex min-h-10 px-3 py-2 bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 text-[#101828] dark:text-[#F1F5F9] text-xs font-semibold rounded-lg items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SearchCheck className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
              <span>Vérifier un diplôme</span>
            </button>
            <button
              type="button"
              onClick={onLogin}
              disabled={authLoading}
              className="min-h-10 px-3 py-2 bg-white dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 text-[#101828] dark:text-[#F1F5F9] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={onRegister}
              disabled={authLoading}
              className="min-h-10 px-3.5 py-2 bg-[#0F4C81] hover:bg-[#0B3A63] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {authLoading ? 'Chargement...' : "S'inscrire"}
            </button>
          </div>
        </div>
      </header>

      {/* Editorial Hero Section */}
      <section id="top" className="max-w-7xl w-full mx-auto px-4 sm:px-8 pt-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Focal Carrier (7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
                Académie d’Excellence & Hautes Sciences · Pédagogie Active
              </div>

              <h1 className="text-[clamp(2.15rem,4vw,3.35rem)] font-extrabold tracking-tight text-[#101828] dark:text-[#F1F5F9] leading-[1.08] [text-wrap:balance]">
                Comprendre en pratiquant, de la Maternelle à la Direction Générale.
              </h1>

              <p className="text-sm sm:text-base text-[#475467] dark:text-[#94A3B8] leading-relaxed max-w-2xl">
                Un curriculum souverain de <strong className="text-[#101828] dark:text-[#F1F5F9]">16 paliers et 168 cours</strong> reconstruits autour de la <strong className="text-[#101828] dark:text-[#F1F5F9]">Méthode Maïeutique en 4 Temps</strong> : hypothèse initiale, micro-laboratoires interactifs, cas réels SYSCOHADA/DGI et jurys oraux en direct.
              </p>
            </div>

            <div className="rounded-2xl overflow-hidden border border-[#E2E6EC] dark:border-[#1F2A3C] bg-white dark:bg-[#111927]">
              <img
                src={heroAtelierImg}
                alt="Campus d'apprentissage moderne AEHS avec architecture lumineuse et espaces collaboratifs"
                className="w-full aspect-video object-cover"
              />
            </div>
          </div>

          {/* Right Enrollment & Quick Discovery Card (5 cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#B45309] dark:text-[#F59E0B]">
                  Admission Unique à Vie
                </div>
                <h2 className="text-xl font-bold text-[#101828] dark:text-[#F1F5F9]">
                  Démarrer votre dossier académique (Palier 1 · 2 ans)
                </h2>
                <p className="text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                  Un seul dossier permanent synchronisé par Google, ou un accès immédiat hors-compte en mode Découverte pour explorer la méthode.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={onRegister}
                  disabled={authLoading}
                  className="w-full px-5 py-3.5 bg-[#0F4C81] hover:bg-[#0B3A63] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.95H1.14v3.15C3.15 21.32 7.23 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.25c-.25-.72-.38-1.5-.38-2.25s.13-1.53.38-2.25V6.6H1.14C.41 8.08 0 9.74 0 12s.41 3.92 1.14 5.4l4.14-3.15z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.23 0 3.15 2.68 1.14 6.6l4.14 3.15c.95-2.84 3.6-4.95 6.72-4.95z" />
                  </svg>
                  <span>{authLoading ? 'Ouverture...' : "S'inscrire avec Google (1re Maternelle)"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onLogin}
                  disabled={authLoading}
                  className="w-full px-5 py-3 bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 disabled:opacity-50 text-[#101828] dark:text-[#F1F5F9] text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                  <span>{authLoading ? 'Connexion...' : 'Se connecter à mon dossier à vie'}</span>
                </button>
              </div>

              <div className="pt-3 border-t border-[#E2E6EC] dark:border-[#1F2A3C] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onStartGuest}
                  className="px-4 py-2.5 bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Mode Découverte</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenVerifyCert}
                  className="px-4 py-2.5 bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 text-[#101828] dark:text-[#F1F5F9] text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <SearchCheck className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                  <span>Vérifier un diplôme</span>
                </button>
              </div>

              {authError && (
                <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/80 rounded-xl space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-red-900 dark:text-red-200">
                        Ouverture Google bloquée par ce navigateur
                      </div>
                      <p className="text-xs text-red-800 dark:text-red-300 leading-relaxed">
                        {authError}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-red-200/60 dark:border-red-900/60">
                    {isEmbeddedBrowser && !isNativeApp && (
                      <a
                        href={typeof window !== 'undefined' ? window.location.href : '/'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Ouvrir en plein écran</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={onStartGuest}
                      className="px-3.5 py-2 bg-white dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#047857]" />
                      <span>Continuer sans compte</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Key Architectural Specs */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#E2E6EC] dark:border-[#1F2A3C] text-center">
              <div className="p-2.5 rounded-xl bg-[#F7F8FA] dark:bg-[#182235]">
                <div className="text-base font-mono font-extrabold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                  {ACADEMIC_STAGES.length}
                </div>
                <div className="text-[11px] text-[#475467] dark:text-[#94A3B8]">Paliers complets</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F7F8FA] dark:bg-[#182235]">
                <div className="text-base font-mono font-extrabold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                  168
                </div>
                <div className="text-[11px] text-[#475467] dark:text-[#94A3B8]">Cours pratiques</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F7F8FA] dark:bg-[#182235]">
                <div className="text-base font-mono font-extrabold text-[#047857] dark:text-[#10B981] tabular-nums">
                  358
                </div>
                <div className="text-[11px] text-[#475467] dark:text-[#94A3B8]">Séances actives</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Maieutic Methodology */}
      <section id="methode" className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 space-y-6">
        <div className="max-w-2xl space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
            Nouvelle Pédagogie AEHS
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#101828] dark:text-[#F1F5F9] tracking-tight">
            La Méthode Maïeutique en 4 Temps
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {maieuticSteps.map((step) => (
            <div
              key={step.num}
              className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-2xl p-5 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">{step.num}</span>
                  <span className="text-[11px] font-semibold text-[#B45309] dark:text-[#F59E0B]">
                    {step.tag}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#101828] dark:text-[#F1F5F9]">
                  {step.title}
                </h3>
                <p className="text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive 4-Cycle Explorer */}
      <section id="cycles" className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
              Architecture du Cursus
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#101828] dark:text-[#F1F5F9] tracking-tight">
              Explorer les 4 cycles académiques
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {cycleGroups.map((cycle) => {
              const active = cycle.id === activeCycleTab;
              return (
                <button
                  key={cycle.id}
                  type="button"
                  onClick={() => setActiveCycleTab(cycle.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B]'
                      : 'bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#475467] dark:text-[#94A3B8] hover:text-[#101828] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {cycle.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-4 bg-[#F7F8FA] dark:bg-[#182235] flex flex-col justify-between">
            <img
              src={selectedCycle.image}
              alt={selectedCycle.alt}
              loading="lazy"
              className="w-full h-56 lg:h-64 object-cover"
            />
            <div className="p-5 space-y-2">
              <div className="text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                {selectedCycle.label}
              </div>
              <p className="text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                {selectedCycle.summary}
              </p>
            </div>
          </div>

          <div className="lg:col-span-8 p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5 content-start">
            {selectedCycle.stages.map((stage) => (
              <div
                key={stage.id}
                className="p-4 rounded-xl bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] flex flex-col justify-between space-y-2.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                    <span>Palier {stage.order}</span>
                    <span className="text-[#475467] dark:text-[#94A3B8]">{stage.ageLabel}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#101828] dark:text-[#F1F5F9] leading-snug">
                    {stage.title}
                  </h3>
                  <p className="text-xs text-[#475467] dark:text-[#94A3B8] line-clamp-2">
                    {stage.subtitle}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#E2E6EC] dark:border-[#1F2A3C] flex items-center justify-between text-[11px] font-mono text-[#475467] dark:text-[#94A3B8] tabular-nums">
                  <span>{stage.courses.length} matières</span>
                  <span>{stage.totalHours}h d’atelier</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Enterprise Audit & Rigor Section */}
      <section id="recruteurs" className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-8">
        <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
              <Globe className="w-4 h-4" />
              <span>Contrôle Entreprises & Institutions</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101828] dark:text-[#F1F5F9] [text-wrap:balance]">
              Vérifiez la maîtrise réelle avant de recruter ou promouvoir.
            </h2>
            <p className="text-sm text-[#475467] dark:text-[#94A3B8] leading-relaxed">
              Chaque certificat interne AEHS repose sur 80 % de présence horaire, des bilans SYSCOHADA/DGI équilibrés au franc près, des matrices QI anti-copie, des rappels espacés obligatoires (J+1 à J+30) et une soutenance devant jury oral.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onRegister}
                disabled={authLoading}
                className="px-5 py-3 bg-[#0F4C81] hover:bg-[#0B3A63] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Building2 className="w-4 h-4" />
                <span>Auditer le cursus en direct</span>
              </button>
              <button
                type="button"
                onClick={onOpenVerifyCert}
                className="px-4 py-3 bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <SearchCheck className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                <span>Vérifier un code diplôme</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            {[
              {
                icon: Shield,
                title: 'Épreuves Anti-IA & Anti-Fraude',
                text: 'Questions paramétriques chiffrées, textes protégés et matrices visuelles chronométrées.',
              },
              {
                icon: FlaskConical,
                title: 'Ateliers Comptables & Fiscaux',
                text: 'Journaux Débit/Crédit, réparation de bilans déséquilibrés et audit de clauses OHADA.',
              },
              {
                icon: MessageSquare,
                title: 'Test Feynman & Jury Oral',
                text: 'Explication structurée vérifiée + soutenance vocale devant trois examinateurs.',
              },
              {
                icon: Brain,
                title: 'Mémoire Longue J+1 à J+30',
                text: 'Réévaluation hebdomadaire cumulative pour ancrer durablement chaque notion clé.',
              },
              {
                icon: Briefcase,
                title: '16 Stages & Projets Tutoriels',
                text: 'Pré-entraînement obligatoire avant tout stage d’observation, pratique ou exécutif.',
              },
              {
                icon: Award,
                title: 'CV PDF & Portefeuille Vérifié',
                text: 'Historique horodaté consultable par code public et partage LinkedIn structuré.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-4 rounded-xl bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] space-y-1.5"
              >
                <item.icon className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                <div className="font-bold text-[#101828] dark:text-[#F1F5F9]">{item.title}</div>
                <p className="text-[11px] text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Transparent Freemium & Pre-Monetization Plans */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 space-y-5">
        <div className="space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#047857] dark:text-[#10B981]">
            Accès Universel &amp; Pré-Monétisation Active
          </div>
          <h2 className="text-2xl font-extrabold text-[#101828] dark:text-[#F1F5F9] tracking-tight">
            100 % gratuit pendant le lancement (Gratuit · Vérifié · Premium)
          </h2>
          <p className="text-xs sm:text-sm text-[#475467] dark:text-[#94A3B8] max-w-3xl">
            Les 16 paliers, 168 cours et examens restent intégralement gratuits. Aucun paiement ni retrait n’est activé tant que le mode pré-monétisation est en place (0 AC).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {AEHS_MONETIZATION_PLANS.map((plan) => (
            <div
              key={plan.id}
              className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-2xl p-5 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#101828] dark:text-[#F1F5F9]">
                    {plan.name}
                  </h3>
                  <span className="text-xs font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                    {plan.billingLabel}
                  </span>
                </div>
                <p className="text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                  {plan.summary}
                </p>
                <ul className="space-y-1.5 pt-1 text-[11px] text-[#101828] dark:text-[#F1F5F9]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] dark:text-[#10B981] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-2 border-t border-[#E2E6EC] dark:border-[#1F2A3C] text-[10px] text-[#475467] dark:text-[#94A3B8]">
                {plan.id === 'gratuit'
                  ? 'Actif par défaut pour tous les apprenants.'
                  : 'Aperçu transparent — facturation désactivée en mode gelé.'}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 space-y-6">
        <div className="space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
            Questions fréquentes
          </div>
          <h2 className="text-2xl font-extrabold text-[#101828] dark:text-[#F1F5F9] tracking-tight">
            Règles d’admission et garanties pédagogiques
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {faqs.map((item) => (
            <div
              key={item.q}
              className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-2xl p-5 space-y-2"
            >
              <h3 className="text-sm font-bold text-[#101828] dark:text-[#F1F5F9] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-[#10B981] shrink-0 mt-0.5" />
                <span>{item.q}</span>
              </h3>
              <p className="text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed pl-6">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-white dark:bg-[#111927] border-t border-[#E2E6EC] dark:border-[#1F2A3C] mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#475467] dark:text-[#94A3B8]">
          <div className="flex items-center gap-3">
            <BrandLogo sizeClass="w-9 h-9" />
            <div className="space-y-0.5">
              <div className="font-bold text-[#101828] dark:text-[#F1F5F9]">
                Académie d’Excellence & Hautes Sciences (AEHS)
              </div>
              <div className="text-[11px]">
                Projet éducatif privé indépendant en cours d’immatriculation · Attestations internes (non diplômes d’État)
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            {onOpenAboutModal && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAboutModal('about')}
                  className="hover:text-[#0F4C81] dark:hover:text-[#38BDF8] transition-colors cursor-pointer"
                >
                  À propos &amp; Mission
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAboutModal('changelog')}
                  className="hover:text-[#0F4C81] dark:hover:text-[#38BDF8] transition-colors cursor-pointer"
                >
                  Changelog
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAboutModal('feedback')}
                  className="hover:text-[#0F4C81] dark:hover:text-[#38BDF8] transition-colors cursor-pointer"
                >
                  Feedback
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setLegalModal('mentions')}
              className="hover:text-[#0F4C81] dark:hover:text-[#38BDF8] transition-colors cursor-pointer"
            >
              Mentions légales & Contact
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:text-[#0F4C81] dark:hover:text-[#38BDF8] transition-colors cursor-pointer"
            >
              Confidentialité
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="hover:text-[#0F4C81] dark:hover:text-[#38BDF8] transition-colors cursor-pointer"
            >
              CGU
            </button>
          </div>
        </div>
      </footer>

      {/* Legal Information Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-2xl w-full max-w-xl p-6 space-y-4 shadow-xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E6EC] dark:border-[#1F2A3C]">
              <div className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                <Shield className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                <span>
                  {legalModal === 'privacy'
                    ? 'Politique de Confidentialité'
                    : legalModal === 'mentions'
                    ? 'Mentions légales & Contact officiel'
                    : 'Conditions Générales d’Utilisation (CGU)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="w-8 h-8 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] flex items-center justify-center cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {legalModal === 'mentions' ? (
              <div className="space-y-3 text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                <p>
                  <strong className="text-[#101828] dark:text-[#F1F5F9]">Statut de l’éditeur :</strong> Académie d’Excellence & Hautes Sciences (AEHS) est un projet éducatif privé indépendant, actuellement en cours d’immatriculation commerciale.
                </p>
                <p>
                  <strong className="text-[#101828] dark:text-[#F1F5F9]">Nature des attestations :</strong> Les brevets, certificats et badges délivrés attestent exclusivement la progression interne sur la plateforme AEHS. Ils ne constituent pas un diplôme d’État et ne remplacent pas un agrément ministériel officiel.
                </p>
                <p>
                  <strong className="text-[#101828] dark:text-[#F1F5F9]">Contact officiel & réclamations :</strong> Pour toute question juridique, signalement ou demande concernant vos données, écrivez à{' '}
                  <a
                    href="mailto:joshmanlom@gmail.com"
                    className="text-[#0F4C81] dark:text-[#38BDF8] font-semibold hover:underline"
                  >
                    joshmanlom@gmail.com
                  </a>
                  .
                </p>
                <p>
                  <strong className="text-[#101828] dark:text-[#F1F5F9]">Propriété intellectuelle :</strong> La structure pédagogique, les simulateurs, les scénarios et l’interface AEHS sont protégés. Toute reproduction commerciale non autorisée est interdite.
                </p>
              </div>
            ) : legalModal === 'privacy' ? (
              <div className="space-y-3 text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                <p>
                  <strong className="text-[#101828] dark:text-[#F1F5F9]">Données collectées :</strong> Votre compte Google authentifie de manière sécurisée votre identité, votre nom complet, votre date de naissance (mode de protection des mineurs), votre biographie, CV, photo éventuelle, vos heures d’étude, notes, livrables et certificats dans votre espace sécurisé.
                </p>
                <p>
                  <strong className="text-[#101828] dark:text-[#F1F5F9]">Protection des mineurs :</strong> L’inscription des utilisateurs de moins de 18 ans requiert l’accord explicite d’un parent ou représentant légal. Pour les 2–12 ans, le classement public et l’exposition sociale sont désactivés par défaut.
                </p>
                <p>
                  <strong className="text-[#101828] dark:text-[#F1F5F9]">Confidentialité stricte :</strong> Aucune donnée personnelle n’est vendue ni cédée à des tiers publicitaires. Vous pouvez demander la rectification ou la suppression de vos données via le contact officiel indiqué dans les Mentions légales.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                <p>
                  <strong className="text-[#101828] dark:text-[#F1F5F9]">Objet du service :</strong> L’Académie d’Excellence & Hautes Sciences (AEHS) propose un parcours éducatif et pratique progressif de la 1re Maternelle au Doctorat et aux carrières de direction.
                </p>
                <p>
                  <strong className="text-[#101828] dark:text-[#F1F5F9]">Gratuité & évolution tarifaire :</strong> L’accès de base est gratuit au lancement. Des options ou abonnements premium individuels facultatifs pourront être proposés ultérieurement, toujours avec information claire et préavis avant toute souscription.
                </p>
                <p>
                  <strong className="text-[#101828] dark:text-[#F1F5F9]">Intégrité & mérite :</strong> Toute promotion exige le respect du volume horaire minimal (80 %), la validation des ateliers/stages simulés, des livrables et des évaluations adaptatives.
                </p>
                <p>
                  <strong className="text-[#101828] dark:text-[#F1F5F9]">Avertissement sur les contenus IA & simulés :</strong> Les simulations (entreprise, stages virtuels, jurys) et retours d’intelligence artificielle ont une vocation strictement pédagogique et ne constituent pas un conseil juridique, fiscal ou financier professionnel.
                </p>
              </div>
            )}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 bg-[#0F4C81] hover:bg-[#0B3A63] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                Compris
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
