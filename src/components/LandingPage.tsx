import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { ACADEMIC_STAGES } from '../data/curriculumData';
import { ThemePreference } from '../types/virtualLife';
import { ThemeToggle } from './ThemeToggle';
import { BrandLogo } from './BrandLogo';
import {
  ArrowRight,
  Volume2,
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
} from 'lucide-react';

interface LandingPageProps {
  theme: ThemePreference;
  onToggleTheme: () => void;
  onLogin: () => void;
  onRegister: () => void;
  onStartGuest: () => void;
  onOpenVerifyCert: () => void;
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
  authLoading,
  authError,
}) => {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | 'mentions' | null>(null);
  const isEmbeddedBrowser = typeof window !== 'undefined' && window.self !== window.top;
  const isNativeApp = Capacitor.isNativePlatform();

  const pillars = [
    {
      num: '01.',
      title: 'Départ obligatoire à 2 ans en 1re Maternelle',
      desc: 'Chaque apprenant démarre virtuellement son parcours à 2 ans avec les couleurs, le partage et l’éveil doux (avec accord parental requis pour les moins de 18 ans), avant de gravir chaque classe par mérite.',
    },
    {
      num: '02.',
      title: 'Filière Patron de Soi-Même & Richesse Réelle',
      desc: 'Dès la Maternelle jusqu’au monde professionnel : capital productif, marge, BFR négatif, systèmes rentables, pactes d’associés, holdings OHADA et défense fiscale.',
    },
    {
      num: '03.',
      title: 'Pré-entraînement guidé avant chaque stage',
      desc: 'Avant tout stage, pratique ou projet tutoriel, une séance d’entraînement préalable obligatoire consolide vos réflexes chiffrés et bloque les erreurs avant l’évaluation.',
    },
    {
      num: '04.',
      title: 'Examens QI, Jury Oral & Carrière Mondiale',
      desc: 'Tests anti-IA, soutenances orales en direct, Assessment Center international, export CV PDF et portefeuille vérifiable pour accéder aux meilleures entreprises.',
    },
  ];

  const faqs = [
    {
      q: 'L’inscription se fait-elle une seule fois pour toute la vie ?',
      a: 'Oui. Vous ne vous inscrivez qu’une seule fois avec votre compte Google (dès la 1re Année Maternelle). Aucune réinitialisation n’est possible : votre compte grandit avec vous à vie. Sur un autre appareil, cliquez sur « Se connecter » avec la même adresse Google pour retrouver immédiatement votre parcours.',
    },
    {
      q: 'Comment un recruteur ou une entreprise vérifie-t-il le niveau de l’école ?',
      a: 'Tout responsable d’entreprise peut ouvrir un compte pour auditer le cursus depuis la 1re Maternelle, constater la sévérité des épreuves anti-IA et vérifier l’authenticité de tout code diplôme AEHS ou profil LinkedIn.',
    },
    {
      q: 'À quoi sert la réévaluation hebdomadaire du cerveau ?',
      a: 'Chaque semaine, un bilan cumulatif interroge l’apprenant depuis le tout début de son parcours jusqu’à sa classe actuelle afin de garantir que les acquis restent gravés durablement.',
    },
    {
      q: 'Quelle est l’institution qui délivre les brevets et diplômes ?',
      a: 'Les certificats et diplômes sont délivrés par l’Académie d’Excellence & Hautes Sciences (AEHS) à votre nom complet avec code QR public vérifiable et ajout direct sur LinkedIn.',
    },
  ];

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F0F2F5] dark:bg-[#18191A] text-[#050505] dark:text-[#E4E6EB] flex flex-col transition-colors">
      {/* Facebook-style Top Header Bar */}
      <header className="bg-white dark:bg-[#242526] border-b border-[#CED0D4] dark:border-[#3E4042] sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-8 min-h-14 py-2 flex flex-wrap items-center justify-between gap-2 lg:flex-wrap xl:flex-nowrap xl:gap-6">
          <a
            href="#top"
            className="flex items-center gap-2 text-sm sm:text-lg font-extrabold tracking-tight text-[#1877F2] whitespace-nowrap shrink-0 min-w-0"
          >
            <BrandLogo sizeClass="w-9 h-9 sm:w-10 sm:h-10" />
            <span className="hidden sm:inline">Académie AEHS</span>
            <span className="sm:hidden font-extrabold">AEHS</span>
          </a>

          <nav className="hidden xl:flex items-center gap-6 text-sm font-semibold text-[#65676B] dark:text-[#B0B3B8]">
            <a href="#methode" className="hover:text-[#1877F2] transition-colors whitespace-nowrap shrink-0">
              Méthode
            </a>
            <a href="#recruteurs" className="hover:text-[#1877F2] transition-colors whitespace-nowrap shrink-0">
              Entreprises
            </a>
            <a href="#classes" className="hover:text-[#1877F2] transition-colors whitespace-nowrap shrink-0">
              16 Paliers
            </a>
            <a href="#excellence" className="hover:text-[#1877F2] transition-colors whitespace-nowrap shrink-0">
              Jury & Entreprise
            </a>
            <a href="#faq" className="hover:text-[#1877F2] transition-colors whitespace-nowrap shrink-0">
              Questions
            </a>
          </nav>

          <div className="min-w-0 flex flex-1 flex-wrap items-center justify-end gap-1.5 xl:flex-none xl:flex-nowrap xl:gap-2">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
            <button
              type="button"
              onClick={onStartGuest}
              className="hidden lg:inline-flex min-h-11 px-3 py-2 bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] text-xs font-semibold rounded-lg items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Tester immédiatement l'académie sans compte Google"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1877F2]" />
              <span>Mode Découverte</span>
            </button>
            <button
              type="button"
              onClick={onOpenVerifyCert}
              className="hidden sm:inline-flex min-h-11 px-3 py-2 bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:bg-[#D8DADF] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] text-xs font-semibold rounded-lg items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SearchCheck className="w-3.5 h-3.5 text-[#1877F2] dark:text-[#4599FF]" />
              <span>Vérifier un diplôme</span>
            </button>
            <button
              type="button"
              onClick={onLogin}
              disabled={authLoading}
              className="min-h-11 px-2.5 sm:px-3.5 py-2 bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:bg-[#D8DADF] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] text-[11px] sm:text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="hidden sm:inline">Se connecter</span>
              <span className="sm:hidden">Connexion</span>
            </button>
            <button
              type="button"
              onClick={onRegister}
              disabled={authLoading}
              className="min-h-11 px-2.5 sm:px-4 py-2 bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white text-[11px] sm:text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {authLoading ? 'Chargement...' : "S'inscrire"}
            </button>
          </div>
        </div>
      </header>

      {/* Facebook-style Split Hero Section */}
      <section id="top" className="max-w-7xl w-full mx-auto px-4 sm:px-8 pt-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">
              <span>Académie AEHS · Éducation Gratuite, Architecture de la Richesse & Leadership</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#1877F2] leading-tight">
              académie aehs
            </h1>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#050505] dark:text-[#E4E6EB] leading-snug [text-wrap:balance]">
              Apprendre. Entreprendre. Devenir son propre patron.
            </h2>

            <p className="text-base text-[#65676B] dark:text-[#B0B3B8] leading-relaxed max-w-xl">
              De la 1re Année Maternelle (dès 2 ans) jusqu’aux plus hautes responsabilités d’entreprise ou d’État, bâtissez une maîtrise réelle et gratuite : filière rare d’Architecture de la Richesse dès la petite enfance, entraînements guidés avant chaque stage, multi-entreprises SYSCOHADA/IFRS et jurys oraux en direct.
            </p>

            <div className="rounded-xl overflow-hidden border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] shadow-xs max-w-xl">
              <img
                src="/images/stage_maternelle_blocks_1796920858752.jpg"
                alt="Bureau d'éveil en maternelle avec blocs numériques en bois et albums"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fbTried) {
                    img.dataset.fbTried = '1';
                    img.src = '/src/assets/images/stage_maternelle_blocks_1796920858752.jpg';
                  }
                }}
                className="w-full h-52 object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-6 sm:p-8 shadow-md space-y-4">

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onRegister}
                  disabled={authLoading}
                  className="w-full px-5 py-3.5 bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white text-sm font-bold rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer shadow-xs"
                >
                  <svg className="w-4 h-4 shrink-0 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.95H1.14v3.15C3.15 21.32 7.23 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.25c-.25-.72-.38-1.5-.38-2.25s.13-1.53.38-2.25V6.6H1.14C.41 8.08 0 9.74 0 12s.41 3.92 1.14 5.4l4.14-3.15z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.23 0 3.15 2.68 1.14 6.6l4.14 3.15c.95-2.84 3.6-4.95 6.72-4.95z" />
                  </svg>
                  <span>{authLoading ? 'Inscription...' : "S'inscrire (1re Maternelle)"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onLogin}
                  disabled={authLoading}
                  className="w-full px-5 py-3 bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:bg-[#D8DADF] dark:hover:bg-[#4E4F50] disabled:opacity-50 text-[#050505] dark:text-[#E4E6EB] text-sm font-bold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                  <span>{authLoading ? 'Connexion...' : 'Se connecter (Compte à vie)'}</span>
                </button>
              </div>

              <div className="border-t border-[#E4E6EB] dark:border-[#3E4042] pt-4 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={onStartGuest}
                  className="flex-1 px-4 py-2.5 bg-[#42B72A] hover:bg-[#36A420] text-white text-xs sm:text-sm font-bold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  title="Explorer et tester tout le cursus sans compte Google"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Mode Découverte</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenVerifyCert}
                  className="flex-1 px-4 py-2.5 bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] text-xs sm:text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <SearchCheck className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                  <span>Vérifier un diplôme</span>
                </button>
              </div>

              {authError && (
                <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/80 rounded-xl space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-red-900 dark:text-red-200">
                        La fenêtre Google n'a pas pu s'ouvrir dans ce navigateur
                      </div>
                      <p className="text-xs text-red-800 dark:text-red-300 leading-relaxed">
                        {authError}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-red-200/60 dark:border-red-900/60">
                    {isEmbeddedBrowser && !isNativeApp && (
                      <a
                        href={typeof window !== 'undefined' ? window.location.href : '/'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-11 px-3.5 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Ouvrir en plein écran</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={onStartGuest}
                      className="px-3.5 py-2 bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#1877F2]" />
                      <span>Continuer en mode Découverte</span>
                    </button>
                    <button
                      type="button"
                      onClick={onLogin}
                      disabled={authLoading}
                      className="px-3 py-2 text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8] hover:text-[#050505] dark:hover:text-white cursor-pointer"
                    >
                      Réessayer
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[#65676B] dark:text-[#B0B3B8] pt-1">
                <span>{ACADEMIC_STAGES.length} paliers de la Maternelle au Doctorat</span>
                <span aria-hidden="true">·</span>
                <span>CV & LinkedIn certifiés</span>
                <span aria-hidden="true">·</span>
                <span>100 % Apprenants réels</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Method Pillars */}
      <section id="methode" className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 space-y-6">
        <div className="max-w-2xl space-y-1.5">
          <div className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">Architecture de formation</div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#050505] dark:text-[#E4E6EB] tracking-tight">
            Un parcours exigeant qui forge des compétences réelles
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {pillars.map((p) => (
            <div key={p.num} className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-2.5 shadow-xs">
              <div className="text-xs font-mono font-bold text-[#1877F2] dark:text-[#4599FF]">{p.num}</div>
              <h3 className="text-base font-bold text-[#050505] dark:text-[#E4E6EB]">{p.title}</h3>
              <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* International Recruiter & Employer Reference Benchmark */}
      <section id="recruteurs" className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-8">
        <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-xs">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">
              <Globe className="w-4 h-4" />
              <span>Référence Entreprises & Recruteurs Internationaux</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#050505] dark:text-[#E4E6EB] [text-wrap:balance]">
              Un diplômé AEHS n’est jamais passé par hasard : testez vous-même notre rigueur dès la Maternelle.
            </h2>
            <p className="text-sm text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
              Lorsqu’une entreprise ou un cabinet international souhaite évaluer l’Académie AEHS avant de recruter un lauréat, tout responsable peut entrer en 1re Année Maternelle pour constater l’exigence réelle du cursus : 80 % d’heures obligatoires, cas comptables OHADA & DGI réels, matrices visuelles anti-IA, jury oral en direct, réévaluations hebdomadaires du cerveau et codes QR publics vérifiables.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onRegister}
                disabled={authLoading}
                className="px-5 py-3 bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Building2 className="w-4 h-4" />
                <span>Audit Entreprise : S’inscrire à l’éveil</span>
              </button>
              <button
                type="button"
                onClick={onOpenVerifyCert}
                className="px-4 py-3 bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:bg-[#D8DADF] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <SearchCheck className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                <span>Vérifier un Diplôme / Candidat</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              {
                icon: Shield,
                title: 'Anti-fraude & Anti-IA',
                text: 'Textes rendus sur canvas, captures bloquées, matrices SVG et audits piégés chronométrés.',
              },
              {
                icon: Brain,
                title: 'Réévaluation Hebdo',
                text: 'Chaque semaine, le cerveau est re-testé de la Maternelle à la classe actuelle.',
              },
              {
                icon: Award,
                title: 'CV & LinkedIn Certifiés',
                text: 'Export PDF complet + ajout direct de chaque brevet et diplôme sur LinkedIn.',
              },
              {
                icon: CheckCircle2,
                title: '100 % Utilisateurs Réels',
                text: 'Aucun faux profil : progression publique vérifiable en temps réel.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#E4E6EB] dark:border-[#3E4042] space-y-1.5"
              >
                <item.icon className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                <div className="font-bold text-[#050505] dark:text-[#E4E6EB]">{item.title}</div>
                <p className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Granular 16-Stage Roadmap Preview */}
      <section id="classes" className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-1.5">
            <div className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">Cursus complet AEHS</div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#050505] dark:text-[#E4E6EB] tracking-tight">
              Toutes les étapes, de 1re Maternelle au Doctorat & Carrière
            </h2>
          </div>
          <div className="text-xs font-mono text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
            {ACADEMIC_STAGES.length} paliers ·{' '}
            {ACADEMIC_STAGES.reduce((acc, s) => acc + s.totalHours, 0)}h structurées
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {ACADEMIC_STAGES.map((stage) => (
            <div
              key={stage.id}
              className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 flex flex-col justify-between space-y-3 shadow-xs"
            >
              <div className="space-y-1.5">
                <div className="text-xs font-mono font-bold text-[#1877F2] dark:text-[#4599FF]">
                  {stage.order}. {stage.ageLabel}
                </div>
                <h3 className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB] leading-snug">{stage.title}</h3>
                <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed line-clamp-3">
                  {stage.subtitle}
                </p>
              </div>
              <div className="pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between text-xs text-[#65676B] dark:text-[#B0B3B8] font-mono tabular-nums">
                <span>{stage.courses.length} cours</span>
                <span>{stage.totalHours}h</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Enterprise Practice & Live Jury Feature Showcase */}
      <section id="excellence" className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10">
        <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xs">
          <div className="lg:col-span-5 relative min-h-[260px] bg-[#F0F2F5] dark:bg-[#3A3B3C]">
            <img
              src="/images/stage_universite_campus_1796920859652.jpg"
              alt="Campus universitaire moderne et pôle d'excellence économique AEHS"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fbTried) {
                  img.dataset.fbTried = '1';
                  img.src = '/src/assets/images/stage_universite_campus_1796920859652.jpg';
                }
              }}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#42B72A]">
                Immersion professionnelle, stages & soutenance orale
              </div>
              <h2 className="text-2xl font-bold text-[#050505] dark:text-[#E4E6EB] tracking-tight">
                Apprendre en pratiquant la réalité de l’entreprise et de l’État
              </h2>
              <p className="text-sm text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
                Chaque cours comporte un poste de pratique réelle en entreprise. Dès que vous bloquez, l’IA pédagogique intervient pour expliquer la méthode exacte. En terminal, L3, Master, Doctorat et en missions libres (BCC, ZLECAf, M&A, Cyber-souveraineté), vous passez en direct face à un Jury oral.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#050505] dark:text-[#E4E6EB]">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF] shrink-0" />
                <span>Cas d’entreprise réels dans chaque cours</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF] shrink-0" />
                <span>Soutenances orales directes (Micro & Voix)</span>
              </div>
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[#42B72A] shrink-0" />
                <span>Lecture audio pour la petite enfance</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500 shrink-0" />
                <span>CV officiel PDF & Diplômes AEHS sur LinkedIn</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 space-y-6">
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">Questions fréquentes</div>
          <h2 className="text-2xl font-bold text-[#050505] dark:text-[#E4E6EB] tracking-tight">
            Règles d’admission et fonctionnement
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {faqs.map((item) => (
            <div key={item.q} className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-2 shadow-xs">
              <h3 className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">{item.q}</h3>
              <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white dark:bg-[#242526] border-t border-[#CED0D4] dark:border-[#3E4042] mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#65676B] dark:text-[#B0B3B8]">
          <div className="flex items-center gap-3">
            <BrandLogo sizeClass="w-10 h-10" />
            <div className="space-y-0.5">
              <div className="font-semibold text-[#050505] dark:text-[#E4E6EB]">
                Académie d’Excellence & Hautes Sciences (AEHS)
              </div>
              <div className="text-[11px]">
                Projet éducatif privé indépendant en cours d’immatriculation · Attestations internes (non diplômes d’État)
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setLegalModal('mentions')}
              className="hover:text-[#1877F2] transition-colors cursor-pointer"
            >
              Mentions légales & Contact
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:text-[#1877F2] transition-colors cursor-pointer"
            >
              Politique de Confidentialité
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="hover:text-[#1877F2] transition-colors cursor-pointer"
            >
              CGU
            </button>
          </div>
        </div>
      </footer>

      {/* Legal Information Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl w-full max-w-xl p-6 space-y-4 shadow-xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E6EB] dark:border-[#3E4042]">
              <div className="flex items-center gap-2 text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
                <Shield className="w-4 h-4 text-[#1877F2]" />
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
                className="w-8 h-8 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] flex items-center justify-center cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {legalModal === 'mentions' ? (
              <div className="space-y-3 text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
                <p>
                  <strong>Statut de l’éditeur :</strong> Académie d’Excellence & Hautes Sciences (AEHS) est un projet éducatif privé indépendant, actuellement en cours d’immatriculation commerciale.
                </p>
                <p>
                  <strong>Nature des attestations :</strong> Les brevets, certificats et badges délivrés attestent exclusivement la progression interne sur la plateforme AEHS. Ils ne constituent pas un diplôme d’État et ne remplacent pas un agrément ministériel officiel.
                </p>
                <p>
                  <strong>Contact officiel & réclamations :</strong> Pour toute question juridique, signalement ou demande concernant vos données, écrivez à{' '}
                  <a
                    href="mailto:joshmanlom@gmail.com"
                    className="text-[#1877F2] font-semibold hover:underline"
                  >
                    joshmanlom@gmail.com
                  </a>
                  .
                </p>
                <p>
                  <strong>Propriété intellectuelle :</strong> La structure pédagogique, les simulateurs, les scénarios et l’interface AEHS sont protégés. Toute reproduction commerciale non autorisée est interdite.
                </p>
              </div>
            ) : legalModal === 'privacy' ? (
              <div className="space-y-3 text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
                <p>
                  <strong>Données collectées :</strong> Votre compte Google authentifie de manière sécurisée votre identité, votre nom complet, votre date de naissance (mode de protection des mineurs), votre biographie, CV, photo éventuelle, vos heures d’étude, notes, livrables et certificats dans votre espace sécurisé.
                </p>
                <p>
                  <strong>Protection des mineurs :</strong> L’inscription des utilisateurs de moins de 18 ans requiert l’accord explicite d’un parent ou représentant légal. Pour les 2–12 ans, le classement public et l’exposition sociale sont désactivés par défaut.
                </p>
                <p>
                  <strong>Confidentialité stricte :</strong> Aucune donnée personnelle n’est vendue ni cédée à des tiers publicitaires. Vous pouvez demander la rectification ou la suppression de vos données via le contact officiel indiqué dans les Mentions légales.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
                <p>
                  <strong>Objet du service :</strong> L’Académie d’Excellence & Hautes Sciences (AEHS) propose un parcours éducatif et pratique progressif de la 1re Maternelle au Doctorat et aux carrières de direction.
                </p>
                <p>
                  <strong>Gratuité & évolution tarifaire :</strong> L’accès de base est gratuit au lancement. Des options ou abonnements premium individuels facultatifs pourront être proposés ultérieurement, toujours avec information claire et préavis avant toute souscription.
                </p>
                <p>
                  <strong>Intégrité & mérite :</strong> Toute promotion exige le respect du volume horaire minimal (80 %), la validation des ateliers/stages simulés, des livrables et des évaluations adaptatives. Tout compte créant des abus ou tentatives de contournement peut voir son accès restreint.
                </p>
                <p>
                  <strong>Avertissement sur les contenus IA & simulés :</strong> Les simulations (entreprise, stages virtuels, jurys) et retours d’intelligence artificielle ont une vocation strictement pédagogique et ne constituent pas un conseil juridique, fiscal ou financier professionnel.
                </p>
              </div>
            )}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold rounded-lg cursor-pointer"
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
