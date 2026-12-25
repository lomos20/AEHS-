import React from 'react';
import { Lock } from 'lucide-react';
import { AcademicStage } from '../data/curriculumData';
import { VirtualLifeState } from '../types/virtualLife';
import {
  checkServiceAccess,
  LearnerUIMode,
  ServiceActionId,
} from '../config/navigationConfig';
import { ServiceIcon } from './ServiceIcon';

interface QuickActionEntry {
  id: string;
  label: string;
  sublabel: string;
  iconName: string;
  toneClass: string;
  action: ServiceActionId;
}

interface QuickActionsProps {
  uiMode: LearnerUIMode;
  life: VirtualLifeState;
  currentStage: AcademicStage;
  onSelectAction: (action: ServiceActionId) => void;
  founderUnlimited?: boolean;
}

export const QuickActions: React.FC<QuickActionsProps> = ({
  uiMode,
  life,
  currentStage,
  onSelectAction,
  founderUnlimited = false,
}) => {
  const actions: QuickActionEntry[] = (() => {
    if (uiMode === 'maternelle_primaire') {
      return [
        {
          id: 'qa_class',
          label: 'Ma Classe',
          sublabel: 'Ateliers & jeux',
          iconName: 'BookOpen',
          toneClass: 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]',
          action: { kind: 'primary', tab: 'etudier', studyView: 'classe' },
        },
        {
          id: 'qa_tutoriel',
          label: 'Mon Projet',
          sublabel: 'Atelier créatif',
          iconName: 'Layers',
          toneClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-400',
          action: { kind: 'primary', tab: 'etudier', studyView: 'tutoriel' },
        },
        {
          id: 'qa_coach',
          label: 'Tuteur Oral',
          sublabel: 'Aide guidée simple',
          iconName: 'Bot',
          toneClass: 'bg-amber-50 dark:bg-amber-950/60 text-[#B45309] dark:text-amber-400',
          action: { kind: 'primary', tab: 'etudier', studyView: 'coach' },
        },
      ];
    }

    if (uiMode === 'universite' || uiMode === 'secondaire') {
      return [
        {
          id: 'qa_courses',
          label: 'Mes Matières',
          sublabel: 'Plan & maïeutique',
          iconName: 'BookOpen',
          toneClass: 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]',
          action: { kind: 'primary', tab: 'etudier', studyView: 'classe' },
        },
        {
          id: 'qa_library',
          label: 'Bibliothèque',
          sublabel: 'SYSCOHADA 1–9 & Lois',
          iconName: 'Library',
          toneClass: 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]',
          action: { kind: 'primary', tab: 'ressources', resourceTab: 'library' },
        },
        {
          id: 'qa_coach',
          label: 'Mentors IA',
          sublabel: 'Méthode Socrate',
          iconName: 'Bot',
          toneClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-400',
          action: { kind: 'primary', tab: 'etudier', studyView: 'coach' },
        },
        {
          id: 'qa_enterprise',
          label: 'Multi-Entreprises',
          sublabel: 'Cas pratiques',
          iconName: 'Building2',
          toneClass: 'bg-amber-50 dark:bg-amber-950/60 text-[#B45309] dark:text-amber-400',
          action: { kind: 'route', service: 'enterprise' },
        },
      ];
    }

    if (uiMode === 'admin') {
      return [
        {
          id: 'qa_director',
          label: 'Direction IA',
          sublabel: 'Pilotage global',
          iconName: 'Activity',
          toneClass: 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]',
          action: { kind: 'modal', modal: 'director' },
        },
        {
          id: 'qa_audit',
          label: 'Audit Cursus',
          sublabel: 'Conformité',
          iconName: 'ClipboardCheck',
          toneClass: 'bg-amber-50 dark:bg-amber-950/60 text-[#B45309] dark:text-amber-400',
          action: { kind: 'modal', modal: 'audit' },
        },
        {
          id: 'qa_republic',
          label: 'République AEHS',
          sublabel: 'Gouvernance',
          iconName: 'Landmark',
          toneClass: 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]',
          action: { kind: 'route', service: 'republic' },
        },
        {
          id: 'qa_tools',
          label: 'Outils Pro',
          sublabel: 'SYSCOHADA & DGI',
          iconName: 'Calculator',
          toneClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-400',
          action: { kind: 'route', service: 'tools_syscohada' },
        },
      ];
    }

    return [
      {
        id: 'qa_ent',
        label: 'Entreprises',
        sublabel: 'Simulateur PME',
        iconName: 'Building2',
        toneClass: 'bg-amber-50 dark:bg-amber-950/60 text-[#B45309] dark:text-amber-400',
        action: { kind: 'route', service: 'enterprise' },
      },
      {
        id: 'qa_tools',
        label: 'SYSCOHADA & Paie',
        sublabel: 'Suite financière',
        iconName: 'Calculator',
        toneClass: 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]',
        action: { kind: 'route', service: 'tools_syscohada' },
      },
      {
        id: 'qa_career',
        label: 'Emploi & CV',
        sublabel: 'Offres & écarts',
        iconName: 'Briefcase',
        toneClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-400',
        action: { kind: 'route', service: 'career_search' },
      },
      {
        id: 'qa_jury',
        label: 'Jurys & Défis',
        sublabel: 'Soutenances',
        iconName: 'Trophy',
        toneClass: 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]',
        action: { kind: 'primary', tab: 'defis' },
      },
    ];
  })();

  const isKids = uiMode === 'maternelle_primaire';

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
          {isKids ? 'Tes raccourcis Atelier' : 'Accès directs Atelier'}
        </h2>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {actions.map((item) => {
          const access = checkServiceAccess(item.action, life, currentStage, { founderUnlimited });
          const locked = !access.allowed;
          return (
            <button
              key={item.id}
              type="button"
              disabled={locked}
              aria-disabled={locked}
              onClick={() => {
                if (!locked) onSelectAction(item.action);
              }}
              className={`p-3.5 rounded-xl border text-left transition-colors flex items-center gap-3 min-h-[62px] ${
                locked
                  ? 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] opacity-75 cursor-not-allowed'
                  : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81] dark:hover:border-[#38BDF8] cursor-pointer shadow-xs'
              }`}
            >
              <span
                className={`${
                  isKids ? 'w-11 h-11' : 'w-10 h-10'
                } rounded-lg flex items-center justify-center shrink-0 ${
                  locked
                    ? 'bg-[#D9E1EC] dark:bg-[#243146] text-[#475569] dark:text-[#94A3B8]'
                    : item.toneClass
                }`}
              >
                {locked ? (
                  <Lock className="w-4.5 h-4.5" />
                ) : (
                  <ServiceIcon name={item.iconName} className={isKids ? 'w-5.5 h-5.5' : 'w-5 h-5'} />
                )}
              </span>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                  {item.label}
                </div>
                <div
                  className={`text-[11px] truncate ${
                    locked
                      ? 'font-semibold text-[#B45309] dark:text-amber-400'
                      : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {locked ? `Palier ${access.requiredStageOrder} requis` : item.sublabel}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
