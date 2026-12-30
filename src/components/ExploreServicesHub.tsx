import React, { useMemo, useState } from 'react';
import { ArrowLeft, Lock, Search } from 'lucide-react';
import { AcademicStage } from '../data/curriculumData';
import { VirtualLifeState } from '../types/virtualLife';
import {
  canAccessAdminCategory,
  checkServiceAccess,
  PlusServiceRoute,
  SERVICE_CATEGORIES,
  ServiceActionId,
} from '../config/navigationConfig';
import { FeatureCategory } from './FeatureCategory';

interface ExploreServicesHubProps {
  life: VirtualLifeState;
  currentStage: AcademicStage;
  activeService: PlusServiceRoute;
  onBackToOverview: () => void;
  onSelectAction: (action: ServiceActionId) => void;
  renderActiveService: () => React.ReactNode;
  founderUnlimited?: boolean;
  canAccessAdminDashboard?: boolean;
}

const ROUTE_TITLES: Record<PlusServiceRoute, string> = {
  overview: 'Atelier · Tous les services',
  aicoach: 'Mentors IA Maïeutiques',
  labs_sciences: 'Laboratoire Scientifique & Informatique',
  labs_langues: 'Laboratoire de Langues',
  labs_comm: 'Recherche & Rédaction Pro',
  labs_groupe: 'Groupes de Travail IA',
  enterprise: 'Entreprises Virtuelles & Multi-Secteurs',
  integrated_passport: 'Passeport de compétences & Gouvernance AEHS',
  tools_training_center: 'Centre de Formation Pratique A→Z & Machine Virtuelle',
  tools_syscohada: 'Comptabilité SYSCOHADA & Audit',
  tools_calc: 'Calculatrice Financière & Gestion',
  tools_paie: 'Simulateur de Paie & Fiscalité RDC',
  tools_fiscalite_rdc: 'Simulateur Fiscal & Social Versionné RDC (80)',
  tools_business_academy: 'Pôle Économique, Commerce & Pro (76–90)',
  tools_rapprochement: 'Rapprochement Bancaire & Trésorerie',
  tools_juridique: 'Outils Juridiques OHADA',
  tools_metiers: 'Répertoire des Métiers & Orientation',
  career_search: 'Offres d’Emploi Officielles',
  career_analyzer: 'Analyseur CV & Prépa Entretiens',
  career_cv: 'CV Professionnel',
  republic: 'République AEHS & Gouvernance',
  workshops: 'Stages & Missions Pratiques',
  journal: 'Historique & Journal de Vie',
  paliers: 'Les 16 Paliers',
};

export const ExploreServicesHub: React.FC<ExploreServicesHubProps> = ({
  life,
  currentStage,
  activeService,
  onBackToOverview,
  onSelectAction,
  renderActiveService,
  founderUnlimited = false,
  canAccessAdminDashboard = false,
}) => {
  const [filterText, setFilterText] = useState('');
  const adminAllowed = canAccessAdminCategory(life, currentStage, canAccessAdminDashboard);
  const realAge = life.realAgeYears ?? life.age;

  const filteredCategories = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return SERVICE_CATEGORIES.filter((cat) => !cat.adminOnly || adminAllowed)
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => {
          if (item.adminOnly && !adminAllowed) return false;
          if (item.minAge && (life.isMinorProtected || realAge < item.minAge)) return false;
          if (!q) return true;
          return `${cat.title} ${item.title} ${item.subtitle}`.toLowerCase().includes(q);
        }),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [filterText, adminAllowed, life.isMinorProtected, realAge]);

  const unlockStats = useMemo(() => {
    let total = 0;
    let unlocked = 0;
    for (const cat of filteredCategories) {
      for (const item of cat.items) {
        total += 1;
        if (
          checkServiceAccess(item.action, life, currentStage, {
            minAge: item.minAge,
            adminOnly: item.adminOnly,
            founderUnlimited,
            serverAdminVerified: canAccessAdminDashboard,
          }).allowed
        ) {
          unlocked += 1;
        }
      }
    }
    return { total, unlocked };
  }, [filteredCategories, life, currentStage, founderUnlimited]);

  if (activeService !== 'overview') {
    const routeAccess = checkServiceAccess(
      { kind: 'route', service: activeService },
      life,
      currentStage,
      { founderUnlimited }
    );

    if (!routeAccess.allowed) {
      return (
        <div className="space-y-4">
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] px-4 py-3 flex items-center justify-between gap-3 shadow-xs">
            <button
              type="button"
              onClick={onBackToOverview}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
              <span>Tous les services</span>
            </button>
            <span className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
              {ROUTE_TITLES[activeService] || 'Service AEHS'}
            </span>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#111927] border border-amber-300 dark:border-amber-800 p-6 sm:p-8 text-center space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-[#B45309] dark:text-amber-300 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Service verrouillé à votre niveau actuel
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] max-w-lg mx-auto leading-relaxed">
              {routeAccess.reason}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onSelectAction({ kind: 'primary', tab: 'etudier', studyView: 'classe' })}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                Revenir à Ma Classe
              </button>
              <button
                type="button"
                onClick={onBackToOverview}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Voir les services accessibles
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] px-4 py-3 flex items-center justify-between gap-3 shadow-xs">
          <button
            type="button"
            onClick={onBackToOverview}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
            <span>Tous les services</span>
          </button>
          <span className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
            {ROUTE_TITLES[activeService] || 'Service AEHS'}
          </span>
        </div>

        {renderActiveService()}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Catalogue Atelier des Services
            </h1>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Déblocage progressif au mérite : avancez dans vos classes pour ouvrir laboratoires, simulateurs, outils SYSCOHADA et carrière.
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-md bg-[#EBF3FA] dark:bg-[#162B44] border border-[#0F4C81]/20 dark:border-[#38BDF8]/30 text-xs font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] shrink-0 tabular-nums">
            {unlockStats.unlocked} / {unlockStats.total} débloqués · Palier {currentStage.order}
          </span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filtrer un outil ou laboratoire (ex: SYSCOHADA, Mentor, Emploi, Paie, Audit...)"
            className="w-full min-h-[42px] pl-10 pr-4 py-2 text-sm rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] placeholder-[#475569] dark:placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
          />
        </div>
      </div>

      {filteredCategories.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-8 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
          Aucun service ne correspond à « {filterText} ».
        </div>
      ) : (
        <div className="space-y-6">
          {filteredCategories.map((cat) => (
            <FeatureCategory
              key={cat.id}
              category={cat}
              life={life}
              currentStage={currentStage}
              onSelectAction={onSelectAction}
              founderUnlimited={founderUnlimited}
            />
          ))}
        </div>
      )}
    </div>
  );
};
