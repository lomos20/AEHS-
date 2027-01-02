import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  GraduationCap,
  Layers,
  Lock,
  NotebookPen,
} from 'lucide-react';
import {
  ACADEMIC_STAGES,
  AcademicStage,
  Course,
} from '../data/curriculumData';
import { CareerTrack, StageIntuitionRecord, VirtualLifeState } from '../types/virtualLife';
import { StageIntuitionGateModal } from './StageIntuitionGateModal';
import { getStageIntuitionQuestions } from '../data/stageIntuitionBank';
import {
  checkCourseSequentialAccess,
  checkServiceAccess,
  checkStageThresholdAccess,
  getStageCycleLabel,
  StudySubView,
} from '../config/navigationConfig';
import { AiCoachTab } from './AiCoachTab';
import { TutorialProjectHub } from './TutorialProjectHub';
import { AcademicArchivePanel } from './AcademicArchivePanel';
import { formatFrenchCount } from '../utils/frenchGrammar';
import {
  getLinksForStage,
  getRecommendedNextCompetency,
} from '../data/interdisciplinaryGraph';
import { CurriculumProfilePanel } from './CurriculumProfilePanel';
import { getClassFormationBridge, loadFormationProgress } from '../utils/formationProgression';
import { getPillarsUnlockedByStage } from '../data/masterTrainingCatalog';

interface StudyHubViewProps {
  life: VirtualLifeState;
  currentStage: AcademicStage;
  viewingStage: AcademicStage;
  activeSubView: StudySubView;
  onChangeSubView: (view: StudySubView) => void;
  onSelectViewingStage: (stageId: string) => void;
  onOpenCourse: (
    course: Course,
    initialTab?: 'plan' | 'cours',
    sessionIdx?: number,
    explicitStageId?: string
  ) => void;
  onUpdateOptionOrTrack: (nextOption: string, nextTrack: CareerTrack) => void;
  onCompleteTutorialStep: (stepId: string, stageTitle: string, stepTitle: string) => void;
  onRewardCoins: (amount: number, reason: string) => void;
  onOpenSpacedRepetition: () => void;
  onOpenPersonalNotebook: () => void;
  onOpenEnterpriseSimulator: () => void;
  onCompletePrepTraining?: (prepId: string, stageTitle: string, prepTitle: string) => void;
  onCompleteWealthMilestone?: (wealthId: string, stageTitle: string, wealthTitle: string) => void;
  onOpenEntryDiagnostic?: () => void;
  onCompleteStageIntuition?: (record: StageIntuitionRecord) => void;
  founderUnlimited?: boolean;
  onRequestIdToken?: () => Promise<string | null>;
}

const CYCLE_ORDER = [
  'Maternelle',
  'Primaire',
  "Cycle d'Orientation",
  'Humanités',
  'Année Préparatoire',
  'Licence 1',
  'Licence 2',
  'Licence 3',
  'Master Professionnel',
  'Doctorat & Carrière',
];

export const StudyHubView: React.FC<StudyHubViewProps> = ({
  life,
  currentStage,
  viewingStage,
  activeSubView,
  onChangeSubView,
  onSelectViewingStage,
  onOpenCourse,
  onUpdateOptionOrTrack,
  onCompleteTutorialStep,
  onRewardCoins,
  onOpenSpacedRepetition,
  onOpenPersonalNotebook,
  onOpenEnterpriseSimulator,
  onCompletePrepTraining,
  onCompleteWealthMilestone,
  onOpenEntryDiagnostic,
  onCompleteStageIntuition,
  founderUnlimited = false,
  onRequestIdToken,
}) => {
  const [semesterFilter, setSemesterFilter] = useState<'all' | 1 | 2>('all');
  const [expandedCoursePlanId, setExpandedCoursePlanId] = useState<string | null>(null);
  const [cycleFilter, setCycleFilter] = useState<string>('ALL');
  const [intuitionModalOpen, setIntuitionModalOpen] = useState(false);
  const [evoSpecializations, setEvoSpecializations] = useState<Array<{ id: string; title: string; cycleCadence: string }>>([]);
  const [evoVersions, setEvoVersions] = useState<Array<Record<string, any>>>([]);
  const [evoTopic, setEvoTopic] = useState('');
  const [evoStatusMsg, setEvoStatusMsg] = useState<string | null>(null);
  const [evoLoading, setEvoLoading] = useState(false);

  useEffect(() => {
    fetch('/api/evolution/overview', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success) {
          setEvoSpecializations(Array.isArray(d.specializations) ? d.specializations : []);
          setEvoVersions(Array.isArray(d.courseVersions) ? d.courseVersions : []);
        }
      })
      .catch(() => {});
  }, []);

  const handleRequestAiDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (evoTopic.trim().length < 4) return;
    setEvoLoading(true);
    setEvoStatusMsg(null);
    try {
      const token = onRequestIdToken ? await onRequestIdToken() : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const resp = await fetch('/api/evolution/ai-suggest', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          stageId: viewingStage.id,
          courseId: 'univ_permanente',
          topic: evoTopic.trim(),
          cycle: 'continu',
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setEvoStatusMsg(data.error || 'Proposition refusée.');
        return;
      }
      setEvoVersions((prev) => [data.draft, ...prev]);
      setEvoTopic('');
      setEvoStatusMsg('Brouillon généré (Ch. 11.5 : validation éditoriale humaine obligatoire avant publication).');
    } catch {
      setEvoStatusMsg('Erreur réseau lors de la veille continue.');
    } finally {
      setEvoLoading(false);
    }
  };

  const memoryAccess = checkServiceAccess({ kind: 'modal', modal: 'memory' }, life, currentStage, { founderUnlimited });
  const notebookAccess = checkServiceAccess(
    { kind: 'primary', tab: 'ressources', resourceTab: 'notebook' },
    life,
    currentStage,
    { founderUnlimited }
  );
  const enterpriseAccess = checkServiceAccess(
    { kind: 'route', service: 'enterprise' },
    life,
    currentStage,
    { founderUnlimited }
  );
  const univPermanenteAccess = checkStageThresholdAccess(
    11,
    'Université Permanente & Évolution Continue',
    life,
    currentStage,
    founderUnlimited
  );

  const skillDomainLabels: Record<Course['skillDomain'], string> = {
    langage: 'Langage & Comm.',
    logique: 'Logique & Quantitatif',
    economie: 'Gestion & Finance',
    social: 'Droit, RH & État',
  };

  const hasSemesters = viewingStage.courses.some((c) => c.semester !== undefined);
  const displayedCourses =
    hasSemesters && semesterFilter !== 'all'
      ? viewingStage.courses.filter((c) => c.semester === semesterFilter)
      : viewingStage.courses;

  const getStageCompletedHours = (stageId: string) => {
    const st = ACADEMIC_STAGES.find((s) => s.id === stageId);
    if (!st) return 0;
    return st.courses.reduce((cSum, course) => {
      const done = course.sessions
        .filter((ses) => life.completedSessionIds.includes(ses.id))
        .reduce((sSum, ses) => sSum + ses.durationHours, 0);
      return cSum + done;
    }, 0);
  };

  const dueMemoryCount = (life.memoryReviews || []).filter(
    (m) => m.nextReviewDay <= life.virtualDay
  ).length;

  const isStageAccessible = (stage: AcademicStage) =>
    stage.order <= currentStage.order &&
    ((life.unlockedStageIds || []).includes(stage.id) || stage.id === currentStage.id);

  const isReviewingPreviousStage = viewingStage.order < currentStage.order;

  const groupedStages = CYCLE_ORDER.map((cycle) => ({
    cycle,
    stages: ACADEMIC_STAGES.filter((st) => getStageCycleLabel(st) === cycle),
  })).filter((g) => g.stages.length > 0 && (cycleFilter === 'ALL' || g.cycle === cycleFilter));

  return (
    <div className="space-y-5">
      {/* Atelier Study Toolbar */}
      <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shadow-xs">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'classe', label: 'Ma Classe', Icon: BookOpen },
              { id: 'paliers', label: '16 Paliers', Icon: GraduationCap },
              { id: 'coach', label: 'Mentors IA', Icon: Bot },
              { id: 'tutoriel', label: 'Projet Fil Rouge', Icon: Layers },
              { id: 'archives', label: 'Archives', Icon: Archive },
            ] as const
          ).map((tab) => {
            const Icon = tab.Icon;
            const active = activeSubView === tab.id;
            const tabAccess = checkServiceAccess(
              { kind: 'primary', tab: 'etudier', studyView: tab.id },
              life,
              currentStage,
              { founderUnlimited }
            );
            return (
              <button
                key={tab.id}
                type="button"
                disabled={!tabAccess.allowed}
                title={tabAccess.allowed ? tab.label : tabAccess.reason}
                onClick={() => {
                  if (!tabAccess.allowed) return;
                  onChangeSubView(tab.id);
                }}
                className={`min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-center sm:justify-start gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  !tabAccess.allowed
                    ? 'bg-[#EFF3F8] dark:bg-[#182235] text-[#64748B] dark:text-[#64748B] opacity-70 cursor-not-allowed border border-[#D9E1EC] dark:border-[#243146]'
                    : active
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] cursor-pointer'
                    : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] cursor-pointer'
                }`}
              >
                {tabAccess.allowed ? (
                  <Icon className="w-4 h-4 shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">
                  {tab.label}
                  {!tabAccess.allowed ? ` (P.${tabAccess.requiredStageOrder})` : ''}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#D9E1EC] dark:border-[#243146]">
          <button
            type="button"
            disabled={!memoryAccess.allowed}
            onClick={memoryAccess.allowed ? onOpenSpacedRepetition : undefined}
            title={memoryAccess.allowed ? 'Répétition espacée' : memoryAccess.reason}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              memoryAccess.allowed
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[#047857] dark:text-emerald-300 cursor-pointer'
                : 'bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#475569] cursor-not-allowed opacity-75'
            }`}
          >
            {memoryAccess.allowed ? (
              <Brain className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              Rappels espacés
              {!memoryAccess.allowed
                ? ` (Palier ${memoryAccess.requiredStageOrder})`
                : dueMemoryCount > 0
                ? ` (${dueMemoryCount})`
                : ''}
            </span>
          </button>
          <button
            type="button"
            disabled={!notebookAccess.allowed}
            onClick={notebookAccess.allowed ? onOpenPersonalNotebook : undefined}
            title={notebookAccess.allowed ? 'Cahier personnel' : notebookAccess.reason}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              notebookAccess.allowed
                ? 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] cursor-pointer'
                : 'bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#475569] cursor-not-allowed opacity-75'
            }`}
          >
            {notebookAccess.allowed ? (
              <NotebookPen className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
            ) : (
              <Lock className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              Cahier personnel{!notebookAccess.allowed ? ` (Palier ${notebookAccess.requiredStageOrder})` : ''}
            </span>
          </button>
          <button
            type="button"
            disabled={!enterpriseAccess.allowed}
            onClick={enterpriseAccess.allowed ? onOpenEnterpriseSimulator : undefined}
            title={enterpriseAccess.allowed ? 'Simulateurs multi-entreprises' : enterpriseAccess.reason}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              enterpriseAccess.allowed
                ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[#B45309] dark:text-amber-300 cursor-pointer'
                : 'bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#475569] cursor-not-allowed opacity-75'
            }`}
          >
            {enterpriseAccess.allowed ? (
              <Briefcase className="w-3.5 h-3.5 text-[#B45309] dark:text-amber-400" />
            ) : (
              <Lock className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              Simulateurs{!enterpriseAccess.allowed ? ` (Palier ${enterpriseAccess.requiredStageOrder})` : ''}
            </span>
          </button>
        </div>
      </div>

      <CurriculumProfilePanel stage={viewingStage} />

      {/* VIEW 1: MA CLASSE — Classification Niveau -> Matière -> Chapitre */}
      {activeSubView === 'classe' && (
        <div className="space-y-5">
          {life.progressionRecords?.pendingEntryDiagnosticStageId === viewingStage.id && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950 dark:text-amber-100">
              <div className="space-y-1 max-w-2xl">
                <div className="font-bold flex items-center gap-1.5 text-sm">
                  <Lock className="w-4 h-4 text-[#B45309] dark:text-amber-400" />
                  <span>Test QI d’entrée obligatoire pour débloquer {viewingStage.title}</span>
                </div>
                <p>
                  Avant de démarrer les séances de cette nouvelle classe, passez le test QI de positionnement sur ses notions clés. Vos archives antérieures demeurent accessibles librement.
                </p>
              </div>
              {onOpenEntryDiagnostic && (
                <button
                  type="button"
                  onClick={onOpenEntryDiagnostic}
                  className="px-4 py-2.5 rounded-lg bg-[#B45309] hover:bg-amber-800 text-white font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  Passer le test QI d’entrée →
                </button>
              )}
            </div>
          )}

          {/* Level Selector & Class Overview */}
          <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                  Niveau Atelier · {getStageCycleLabel(viewingStage)} · {viewingStage.years}
                </div>
                <h1 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {viewingStage.title}
                </h1>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] max-w-2xl">
                  {viewingStage.description}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                <label className="sr-only" htmlFor="stage-level-select">
                  Changer de classe débloquée
                </label>
                <select
                  id="stage-level-select"
                  value={viewingStage.id}
                  onChange={(e) => {
                    onSelectViewingStage(e.target.value);
                    setSemesterFilter('all');
                  }}
                  className="min-h-[42px] px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  {ACADEMIC_STAGES.filter((st) => isStageAccessible(st)).map((st) => (
                    <option key={st.id} value={st.id}>
                      Palier {st.order} · {st.title}
                      {st.id === life.currentStageId
                        ? ' (Actuelle)'
                        : st.order < currentStage.order
                        ? ' (Révision)'
                        : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {isReviewingPreviousStage && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] border border-[#0F4C81]/25 dark:border-[#38BDF8]/30 text-xs">
                <div className="text-[#0F172A] dark:text-[#F1F5F9] min-w-0">
                  <strong className="text-[#0F4C81] dark:text-[#38BDF8]">Mode révision :</strong>{' '}
                  vous consultez librement une classe précédente ({viewingStage.title}). Vos cours et exercices restent accessibles à tout moment.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectViewingStage(currentStage.id);
                    setSemesterFilter('all');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white font-bold shrink-0 cursor-pointer whitespace-nowrap"
                >
                  Revenir à {currentStage.title}
                </button>
              </div>
            )}

            {hasSemesters && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
                {[
                  { val: 'all', label: `Toutes les matières (${viewingStage.courses.length})` },
                  { val: 1, label: 'Semestre 1' },
                  { val: 2, label: 'Semestre 2' },
                ].map((tab) => (
                  <button
                    key={String(tab.val)}
                    type="button"
                    onClick={() => setSemesterFilter(tab.val as 'all' | 1 | 2)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      semesterFilter === tab.val
                        ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                        : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Tronc Unifié AEHS + Apprentissage Entrelacé */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-5 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#0F4C81]/25 dark:border-[#38BDF8]/25 p-4 sm:p-5 space-y-2.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>Tronc Souverain Unifié AEHS</span>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-100 text-[#047857] dark:bg-emerald-950/70 dark:text-emerald-300">
                  Entrelacement actif
                </span>
              </div>
              <p className="text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                Parcours unique combinant l’alternance raisonnée (comptabilité, droit OHADA, logique mathématique et stratégie) par <strong>maïeutique active</strong> et révision spiralaire.
              </p>
            </section>

            {(() => {
              const links = getLinksForStage(viewingStage.order);
              const nextComp = getRecommendedNextCompetency(viewingStage.order, []);
              if (links.length === 0) return null;
              const bridge = links[0];
              return (
                <section className="lg:col-span-7 rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-2.5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                      <Layers className="w-4 h-4" />
                      <span>Pont Interdisciplinaire · {bridge.fromDomain} → {bridge.toDomain}</span>
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]">
                      Cap : {nextComp.title}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">Raison pédagogique</div>
                      <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">{bridge.pedagogicalReason}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
                      <div className="font-bold text-[#047857] dark:text-emerald-400">Ancrage réel</div>
                      <p className="text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">{bridge.integrativeProject}</p>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{nextComp.realWorldAnchor}</p>
                    </div>
                  </div>
                </section>
              );
            })()}
          </div>

          {/* Pont Formation Pratique A→Z ↔ Classe */}
          {(() => {
            const fProgress = loadFormationProgress();
            const fBridge = getClassFormationBridge(viewingStage.order, fProgress);
            const unlockedHere = getPillarsUnlockedByStage(viewingStage.order);
            if (fBridge.recommendedPillars.length === 0 && unlockedHere.length === 0) return null;
            return (
              <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-2.5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                    <Compass className="w-4 h-4" />
                    <span>Pont Formation Pratique A→Z ↔ Classe (Palier {viewingStage.order})</span>
                  </div>
                  <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                    {unlockedHere.length} / 12 pôles ouverts à ce palier
                  </span>
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  {fBridge.recommendedPillars.length > 0
                    ? `Pour consolider et franchir sereinement ce palier, pratiquez dans le Centre de Formation A→Z : ${fBridge.recommendedPillars
                        .map((r) => `${r.pillar.code} ${r.pillar.shortTitle} (${r.completed}/${r.total})`)
                        .join(' · ')}.`
                    : `Ce palier vous ouvre l’accès progressif à ${unlockedHere.length} pôle${unlockedHere.length > 1 ? 's' : ''} pratique${unlockedHere.length > 1 ? 's' : ''} dans « Plus → Centre de Formation Pratique A→Z ».`}{' '}
                  Les questions actives de vos formations sont automatiquement intégrées au bilan hebdomadaire de classe.
                </p>
              </section>
            );
          })()}

          {/* Career Posture Selector (Stage 16) */}
          {viewingStage.category === 'carriere' && (
            <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-3 shadow-xs">
              <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                <Briefcase className="w-4 h-4" />
                <span>Posture de carrière active</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    id: 'salarie' as CareerTrack,
                    title: 'Cadre Salarié & DAF',
                    desc: 'Performance financière, trésorerie et gouvernance.',
                  },
                  {
                    id: 'entrepreneur' as CareerTrack,
                    title: 'Entrepreneur PDG',
                    desc: 'Création d’entreprise, levée de fonds et marché.',
                  },
                  {
                    id: 'homme_etat' as CareerTrack,
                    title: 'Professeur & Homme d’État',
                    desc: 'Enseignement supérieur et politiques publiques.',
                  },
                ].map((track) => {
                  const selected = life.careerTrack === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() =>
                        onUpdateOptionOrTrack(
                          life.chosenOption || 'commerciale_egpme',
                          track.id
                        )
                      }
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
                        selected
                          ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] ring-1 ring-[#0F4C81] dark:ring-[#38BDF8]'
                          : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146]'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {track.title}
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{track.desc}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Déclencheur Socratique unique d'entrée de palier (5 questions, note /100% hybride) */}
          {!isReviewingPreviousStage && (() => {
            const stageIntuition = life.stageIntuitionResults?.[viewingStage.id];
            const intuitionQuestionsCount = getStageIntuitionQuestions(viewingStage.id).length;
            const intuitionUnlocked = Boolean(stageIntuition?.unlocked);
            return (
              <section
                className={`rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs ${
                  intuitionUnlocked
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-700/60'
                    : 'bg-[#0F4C81]/6 dark:bg-[#38BDF8]/10 border-[#0F4C81]/30 dark:border-[#38BDF8]/35'
                }`}
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
                    Déclencheur Socratique d’entrée du palier · {intuitionQuestionsCount} questions · Note /100%
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {intuitionUnlocked
                      ? `Intuitions validées : ${stageIntuition?.scorePct}% (${stageIntuition?.impactLabel})`
                      : `Avant de débloquer les cours de « ${viewingStage.title} »`}
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    {intuitionUnlocked
                      ? `Évaluation enregistrée (${
                          stageIntuition?.hybridMode === 'hybrid_deterministic_ai'
                            ? `hybride : grille ${stageIntuition.deterministicScorePct}% + IA ${stageIntuition.aiScorePct}%`
                            : `grille déterministe ${stageIntuition?.deterministicScorePct}%`
                        }). Gain : +${stageIntuition?.xpAwarded || 0} XP (0 AC — gel pré-monétisation). Ce test ne se répète pas à chaque chapitre.`
                      : `Répondez aux ${intuitionQuestionsCount} questions d’intuition de ce nouveau palier. Correction hybride (70 % grille déterministe + 30 % IA optionnelle) avec impact réel sur votre XP et le déblocage des matières.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIntuitionModalOpen(true)}
                  className="px-4 py-2.5 rounded-lg bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  {intuitionUnlocked
                    ? 'Consulter / Réévaluer'
                    : `Passer le déclencheur (${intuitionQuestionsCount} questions)`}
                </button>
              </section>
            );
          })()}

          {/* Subject -> Chapter Hierarchy Grid */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Matières & Ateliers ({displayedCourses.length})
              </h2>
              <span className="text-xs text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
                {getStageCompletedHours(viewingStage.id)}h / {viewingStage.totalHours}h
              </span>
            </div>

            <div
              className={
                life.interfaceProfile?.current?.preferredView === 'list'
                  ? 'grid grid-cols-1 gap-3'
                  : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
              }
            >
              {displayedCourses.map((course) => {
                const hoursDone = course.sessions
                  .filter((s) => life.completedSessionIds.includes(s.id))
                  .reduce((acc, s) => acc + s.durationHours, 0);
                const sessionsDoneCount = course.sessions.filter((s) =>
                  life.completedSessionIds.includes(s.id)
                ).length;
                const isCourseDone = hoursDone >= course.totalHours;
                const isPracticeDone = life.completedPracticeIds.includes(course.id);
                const missingCount = course.sessions.length - sessionsDoneCount;
                const planExpanded = expandedCoursePlanId === course.id;
                const seqAccess = checkCourseSequentialAccess(
                  viewingStage,
                  course.id,
                  life.completedSessionIds,
                  life.completedCourseIds
                );
                const stageIntuitionDone = Boolean(
                  life.stageIntuitionResults?.[viewingStage.id]?.unlocked
                );
                const isEntryDiagnosticPending =
                  !isReviewingPreviousStage &&
                  life.progressionRecords?.pendingEntryDiagnosticStageId === viewingStage.id;
                const isIntuitionGateBlocked =
                  !isReviewingPreviousStage &&
                  !stageIntuitionDone &&
                  !isCourseDone &&
                  sessionsDoneCount === 0;
                const isCourseLocked =
                  isEntryDiagnosticPending ||
                  isIntuitionGateBlocked ||
                  (!isReviewingPreviousStage && !seqAccess.allowed && !isCourseDone);

                return (
                  <div
                    key={course.id}
                    className={`rounded-xl bg-white dark:bg-[#111927] border p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs ${
                      isCourseLocked
                        ? 'border-[#D9E1EC] dark:border-[#243146] opacity-80'
                        : isCourseDone
                        ? 'border-emerald-300 dark:border-emerald-700'
                        : sessionsDoneCount > 0
                        ? 'border-amber-300 dark:border-amber-700'
                        : 'border-[#D9E1EC] dark:border-[#243146]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                        <span className="truncate">
                          <span className="font-mono">{course.code}</span>
                          {' · '}
                          {skillDomainLabels[course.skillDomain]}
                        </span>
                        {isCourseLocked ? (
                          <span className="text-[#475569] dark:text-[#94A3B8] font-semibold flex items-center gap-1 shrink-0">
                            <Lock className="w-3.5 h-3.5" /> Verrouillé
                          </span>
                        ) : isCourseDone ? (
                          <span className="text-[#047857] dark:text-emerald-400 font-semibold flex items-center gap-1 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Validé
                          </span>
                        ) : sessionsDoneCount > 0 ? (
                          <span className="text-[#B45309] dark:text-amber-400 font-semibold flex items-center gap-1 shrink-0">
                            <AlertTriangle className="w-3.5 h-3.5" /> {missingCount} manq.
                          </span>
                        ) : null}
                      </div>

                      <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                        {course.name}
                      </h3>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] line-clamp-2 leading-relaxed">
                        {isEntryDiagnosticPending
                          ? `Passez d’abord le test QI d’entrée obligatoire pour débloquer les cours de « ${viewingStage.title} ».`
                          : isIntuitionGateBlocked
                          ? 'Complétez d’abord le Déclencheur Socratique du palier (5 questions, note /100%) pour débloquer ce cours.'
                          : isCourseLocked && seqAccess.blockingCourse
                          ? `Validez d’abord le cours précédent (« ${seqAccess.blockingCourse.name} ») pour débloquer ce cours.`
                          : course.description}
                      </p>

                      {/* Expandable Chapter Plan */}
                      <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
                        <button
                          type="button"
                          disabled={isCourseLocked}
                          onClick={() => {
                            if (isCourseLocked) return;
                            setExpandedCoursePlanId(planExpanded ? null : course.id);
                          }}
                          className={`w-full flex items-center justify-between text-xs font-semibold py-1 ${
                            isCourseLocked
                              ? 'text-[#64748B] cursor-not-allowed'
                              : 'text-[#0F4C81] dark:text-[#38BDF8] cursor-pointer'
                          }`}
                        >
                          <span>
                            Plan & Séances ({sessionsDoneCount}/{course.sessions.length})
                          </span>
                          {isCourseLocked ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : planExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        {planExpanded && !isCourseLocked && (
                          <div className="mt-2 space-y-1.5">
                            {course.sessions.map((ses, sIdx) => {
                              const done = life.completedSessionIds.includes(ses.id);
                              const firstUnfinishedIdx = course.sessions.findIndex(
                                (s) => !life.completedSessionIds.includes(s.id)
                              );
                              const maxUnlockedIdx =
                                firstUnfinishedIdx === -1
                                  ? Math.max(0, course.sessions.length - 1)
                                  : firstUnfinishedIdx;
                              const isSessionLocked = !isReviewingPreviousStage && sIdx > maxUnlockedIdx && !done;

                              return (
                                <button
                                  key={ses.id}
                                  type="button"
                                  disabled={isSessionLocked}
                                  onClick={() => {
                                    if (isSessionLocked) return;
                                    onOpenCourse(course, 'cours', sIdx);
                                  }}
                                  className={`w-full p-2.5 rounded-lg border text-left text-xs transition-colors flex items-center justify-between gap-2 ${
                                    isSessionLocked
                                      ? 'bg-[#EFF3F8] dark:bg-[#0B111B] border-[#D9E1EC] dark:border-[#243146] opacity-60 cursor-not-allowed'
                                      : done
                                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 cursor-pointer'
                                      : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81] dark:hover:border-[#38BDF8] cursor-pointer'
                                  }`}
                                >
                                  <span className="truncate font-medium text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                                    {isSessionLocked && <Lock className="w-3 h-3 shrink-0 text-[#475569]" />}
                                    <span>
                                      {sIdx + 1}. {ses.title.replace(/^Séance \d+\s*:\s*/, '')}
                                    </span>
                                  </span>
                                  <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] shrink-0 tabular-nums">
                                    {done ? 'OK' : isSessionLocked ? 'Verrouillé' : `${ses.durationHours}h`}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
                      <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#94A3B8]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {course.practiceScenario
                              ? isPracticeDone
                                ? 'Pratique OK'
                                : 'TD/TP à faire'
                              : formatFrenchCount(course.sessions.length, 'chapitre')}
                          </span>
                        </span>
                        <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                          {hoursDone}h / {course.totalHours}h
                        </span>
                      </div>

                      <div className="h-1.5 bg-[#D9E1EC] dark:bg-[#182235] rounded-md overflow-hidden">
                        <div
                          className={`h-full rounded-md transition-all ${
                            isCourseDone
                              ? 'bg-[#047857]'
                              : sessionsDoneCount > 0
                              ? 'bg-[#B45309]'
                              : 'bg-[#0F4C81] dark:bg-[#38BDF8]'
                          }`}
                          style={{
                            width: `${Math.min(100, Math.round((hoursDone / course.totalHours) * 100))}%`,
                          }}
                        />
                      </div>

                      <button
                        type="button"
                        disabled={isCourseLocked}
                        onClick={() => {
                          if (!isCourseLocked) onOpenCourse(course, 'plan');
                        }}
                        className={`w-full min-h-[44px] py-2.5 px-4 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 ${
                          isCourseLocked
                            ? 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8] cursor-not-allowed'
                            : sessionsDoneCount > 0 && !isCourseDone
                            ? 'bg-[#B45309] hover:bg-amber-800 text-white cursor-pointer'
                            : 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-sky-300 text-white dark:text-[#0B111B] cursor-pointer'
                        }`}
                      >
                        {isCourseLocked ? <Lock className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                        <span>
                          {isEntryDiagnosticPending
                            ? 'Test QI d’entrée requis'
                            : isIntuitionGateBlocked
                            ? 'Déclencheur Socratique requis'
                            : isCourseLocked
                            ? 'Cours précédent requis'
                            : isCourseDone || isReviewingPreviousStage
                            ? 'Revoir & Exercices'
                            : sessionsDoneCount > 0
                            ? `Continuer (${sessionsDoneCount}/${course.sessions.length})`
                            : 'Ouvrir atelier & cours'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* VIEW 2: LES 16 PALIERS PAR CYCLE */}
      {activeSubView === 'paliers' && (
        <div className="space-y-4">
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Cursus Complet : 16 Paliers de la Maternelle au Doctorat
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Chaque classe se débloque au mérite (heures, pratique, stage, jury et examen QI ≥ 80 %).
              </p>
            </div>
            <select
              value={cycleFilter}
              onChange={(e) => setCycleFilter(e.target.value)}
              className="min-h-[40px] px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="ALL">Tous les cycles</option>
              {CYCLE_ORDER.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-5">
            {groupedStages.map((group) => (
              <section key={group.cycle} className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {group.cycle}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {group.stages.map((stage) => {
                    const isUnlocked = isStageAccessible(stage);
                    const isCurrent = life.currentStageId === stage.id;
                    const isPastStage = stage.order < currentStage.order;
                    const doneHours = getStageCompletedHours(stage.id);
                    const missingCount = stage.courses.reduce(
                      (acc, c) =>
                        acc + c.sessions.filter((s) => !life.completedSessionIds.includes(s.id)).length,
                      0
                    );

                    return (
                      <div
                        key={stage.id}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 shadow-xs ${
                          isCurrent
                            ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8]'
                            : isUnlocked
                            ? 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146]'
                            : 'bg-[#EFF3F8] dark:bg-[#0B111B] border-[#D9E1EC] dark:border-[#243146] opacity-75'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#475569] dark:text-[#94A3B8] font-medium tabular-nums">
                              Palier {stage.order} · {stage.ageLabel} · {stage.totalHours}h
                            </span>
                            {isCurrent ? (
                              <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">Classe actuelle</span>
                            ) : isUnlocked ? (
                              missingCount > 0 ? (
                                <span className="font-semibold text-[#B45309] dark:text-amber-400">
                                  {missingCount} manq.
                                </span>
                              ) : (
                                <span className="font-semibold text-[#047857] dark:text-emerald-400">
                                  Validé
                                </span>
                              )
                            ) : (
                              <span className="text-[#475569] flex items-center gap-1">
                                <Lock className="w-3.5 h-3.5" /> À mériter
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                            {stage.title}
                          </div>
                          <p className="text-xs text-[#475569] dark:text-[#94A3B8] line-clamp-2">
                            {stage.subtitle}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between">
                          <span className="text-xs font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                            {doneHours}h / {stage.totalHours}h · {stage.courses.length} matières
                          </span>
                          {isUnlocked && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectViewingStage(stage.id);
                                onChangeSubView('classe');
                              }}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <span>{isPastStage ? 'Revoir' : 'Ouvrir'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          {/* Université Permanente & Évolution Continue (Ch. 11) */}
          <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                  {!univPermanenteAccess.allowed && <Lock className="w-3.5 h-3.5 text-[#B45309]" />}
                  <span>Université Permanente &amp; Moteur d’Évolution Continue (Ch. 11)</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                  10 Spécialisations Ouvertes &amp; Programmes Versionnés
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Après les 16 paliers gratuits, poursuivez dans des domaines évolutifs. Toute suggestion IA reste un <strong>brouillon</strong> jusqu’à validation humaine éditoriale (versions archivées et restaurables).
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-[#EFF3F8] dark:bg-[#182235] text-[11px] font-semibold flex items-center gap-1">
                {!univPermanenteAccess.allowed && <Lock className="w-3 h-3 text-[#B45309]" />}
                <span>
                  {!univPermanenteAccess.allowed
                    ? `Verrouillé · Palier ${univPermanenteAccess.requiredStageOrder}`
                    : `${evoSpecializations.length || 10} domaines actifs`}
                </span>
              </span>
            </div>

            {!univPermanenteAccess.allowed ? (
              <div className="p-3.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-xs text-[#475569] dark:text-[#94A3B8] flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#B45309] shrink-0" />
                <span>{univPermanenteAccess.reason}</span>
              </div>
            ) : (
              <>
                {evoSpecializations.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
                    {evoSpecializations.map((sp) => (
                      <div
                        key={sp.id}
                        className="p-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]"
                      >
                        <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate" title={sp.title}>
                          {sp.title}
                        </div>
                        <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">Cycle : {sp.cycleCadence}</div>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleRequestAiDraft} className="flex flex-wrap items-center gap-2 text-xs">
                  <input
                    type="text"
                    value={evoTopic}
                    onChange={(e) => setEvoTopic(e.target.value)}
                    placeholder="Proposer une actualisation scientifique / normative (ex: IA agentique, IFRS S1/S2)..."
                    className="flex-1 min-w-[240px] px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]"
                  />
                  <button
                    type="submit"
                    disabled={evoLoading || evoTopic.trim().length < 4}
                    className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 text-white font-bold cursor-pointer whitespace-nowrap"
                  >
                    {evoLoading ? 'Veille en cours...' : 'Générer un brouillon IA (non publié)'}
                  </button>
                </form>
                {evoStatusMsg && (
                  <div className="text-xs font-semibold text-[#047857] dark:text-emerald-300">{evoStatusMsg}</div>
                )}

                {evoVersions.length > 0 && (
                  <div className="space-y-1.5 text-xs">
                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      Historique récent des révisions de cours ({evoVersions.length})
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {evoVersions.slice(0, 4).map((v) => (
                        <div
                          key={v.id}
                          className="p-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-bold truncate">v{v.versionNumber} · {v.title}</div>
                            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                              Responsable : {v.editorialOwner} · Statut : <strong>{v.status}</strong>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {/* VIEW 3: MENTORS IA */}
      {activeSubView === 'coach' && (
        <AiCoachTab life={life} currentStage={currentStage} onRewardCoins={onRewardCoins} />
      )}

      {/* VIEW 4: PROJET TUTORIEL FIL ROUGE */}
      {activeSubView === 'tutoriel' && (
        <TutorialProjectHub
          life={life}
          learnerName={life.learnerName}
          learnerAge={life.age}
          currentStageId={viewingStage.id}
          unlockedStageIds={life.unlockedStageIds}
          completedTutorialStepIds={life.completedTutorialStepIds || []}
          completedPrepTrainingIds={life.completedPrepTrainingIds || []}
          wealthMilestonesCompleted={life.wealthMilestonesCompleted || []}
          founderUnlimited={founderUnlimited}
          onCompleteTutorialStep={onCompleteTutorialStep}
          onCompletePrepTraining={onCompletePrepTraining}
          onCompleteWealthMilestone={onCompleteWealthMilestone}
        />
      )}

      {/* VIEW 5: ARCHIVES & ANNÉES PRÉCÉDENTES */}
      {activeSubView === 'archives' && (
        <AcademicArchivePanel
          life={life}
          currentStage={currentStage}
          onOpenCourseReview={(stageId, course) => {
            onOpenCourse(course, 'plan', 0, stageId);
          }}
        />
      )}
      <StageIntuitionGateModal
        isOpen={intuitionModalOpen}
        stage={viewingStage}
        learnerName={life.learnerName || 'Apprenant'}
        existingRecord={life.stageIntuitionResults?.[viewingStage.id]}
        onClose={() => setIntuitionModalOpen(false)}
        onComplete={(record) => {
          onCompleteStageIntuition?.(record);
        }}
      />
    </div>
  );
};
