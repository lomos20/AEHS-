import React, { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  Clock,
  Layers,
  RefreshCw,
  ShieldCheck,
  Target,
  TrendingUp,
} from 'lucide-react';
import { ACADEMIC_STAGES } from '../data/curriculumData';
import type { VirtualLifeState } from '../types/virtualLife';
import { useI18n } from '../contexts/I18nContext';
import { sortLeitnerDeck } from '../utils/spiralEngine';

export interface LearnerProgressDashboardProps {
  life: VirtualLifeState;
  todayDateKey: string;
  onContinueLearning: () => void;
  onOpenSpacedRepetition: () => void;
}

function formatUtcIso(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate()
  ).padStart(2, '0')}`;
}

function parseIsoUtc(dateKey: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? null : d;
}

export const LearnerProgressDashboard: React.FC<LearnerProgressDashboardProps> = ({
  life,
  todayDateKey,
  onContinueLearning,
  onOpenSpacedRepetition,
}) => {
  const { t } = useI18n();
  const activeDateKeys = life.activeDateKeys ?? [];

  // 1) 30-day activity series (100% client-side)
  const last30Days = useMemo(() => {
    const base = parseIsoUtc(todayDateKey) ?? new Date();
    const activeSet = new Set(activeDateKeys);
    const points: Array<{ key: string; label: string; active: boolean; cumulative: number }> = [];
    let running = 0;
    for (let offset = 29; offset >= 0; offset--) {
      const d = new Date(base.getTime() - offset * 86400000);
      const iso = formatUtcIso(d);
      const active = activeSet.has(iso);
      if (active) running += 1;
      points.push({
        key: iso,
        label: `${d.getUTCDate()}/${d.getUTCMonth() + 1}`,
        active,
        cumulative: running,
      });
    }
    return points;
  }, [activeDateKeys, todayDateKey]);

  const activeInLast30 = last30Days.filter((p) => p.active).length;
  const maxCumulative = Math.max(1, activeInLast30);

  // SVG polyline points for cumulative 30-day curve
  const polylinePoints = useMemo(() => {
    const w = 300;
    const h = 90;
    const padX = 8;
    const padY = 10;
    return last30Days
      .map((pt, idx) => {
        const x = padX + (idx / Math.max(1, last30Days.length - 1)) * (w - padX * 2);
        const y = h - padY - (pt.cumulative / maxCumulative) * (h - padY * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [last30Days, maxCumulative]);

  // 2) Estimated study hours (pure client formula from completed sessions/courses/practices)
  const estimatedStudyHours = useMemo(() => {
    const sessionMins = (life.completedSessionIds?.length || 0) * 25;
    const practiceMins = (life.completedPracticeIds?.length || 0) * 15;
    const workshopMins = (life.completedWorkshopIds?.length || 0) * 45;
    const quizMins = (life.weeklyQuizzesCompleted || 0) * 12;
    const totalHours = (sessionMins + practiceMins + workshopMins + quizMins) / 60;
    return Math.round(totalHours * 10) / 10;
  }, [
    life.completedSessionIds,
    life.completedPracticeIds,
    life.completedWorkshopIds,
    life.weeklyQuizzesCompleted,
  ]);

  // 3) Weakest competencies (from competencyMastery + foundational skills)
  const weakestCompetencies = useMemo(() => {
    const records = Object.values(life.competencyMastery ?? {});
    if (records.length > 0) {
      return records
        .map((r) => ({
          id: r.competencyId,
          label: r.competencyId.replace(/[_-]+/g, ' '),
          score: Math.round(Math.max(0, Math.min(100, r.successRate))),
          attempts: r.attempts,
        }))
        .sort((a, b) => a.score - b.score)
        .slice(0, 5);
    }
    const baseSkills = [
      { id: 'langage', label: 'Langage & Expression', score: Math.min(100, Math.round(life.skills.langage)) },
      { id: 'logique', label: 'Logique & Sciences', score: Math.min(100, Math.round(life.skills.logique)) },
      { id: 'economie', label: 'Économie & SYSCOHADA', score: Math.min(100, Math.round(life.skills.economie)) },
      { id: 'social', label: 'Leadership & Civisme', score: Math.min(100, Math.round(life.skills.social)) },
    ];
    return baseSkills
      .map((s) => ({ ...s, attempts: 0 }))
      .sort((a, b) => a.score - b.score);
  }, [life.competencyMastery, life.skills]);

  // 4) Upcoming SM-2 reviews
  const upcomingReviews = useMemo(() => {
    const sorted = sortLeitnerDeck(life.memoryReviews ?? [], life.virtualDay || 1);
    const dueNow = sorted.filter((r) => r.nextReviewDay <= (life.virtualDay || 1));
    return {
      dueCount: dueNow.length,
      preview: sorted.slice(0, 5),
    };
  }, [life.memoryReviews, life.virtualDay]);

  // 5) 16-stage summary
  const stageRows = useMemo(() => {
    const completedSet = new Set(life.completedCourseIds ?? []);
    const jurySet = new Set(life.passedJuryStageIds ?? []);
    const unlockedSet = new Set(life.unlockedStageIds ?? []);
    return ACADEMIC_STAGES.map((stage) => {
      const totalCourses = stage.courses.length;
      const doneCourses = stage.courses.filter((c) => completedSet.has(c.id)).length;
      const pct = totalCourses > 0 ? Math.round((doneCourses / totalCourses) * 100) : 0;
      const passed = jurySet.has(stage.id);
      const isCurrent = stage.id === life.currentStageId;
      const isUnlocked = unlockedSet.has(stage.id) || isCurrent;
      return {
        id: stage.id,
        order: stage.order,
        title: stage.title,
        doneCourses,
        totalCourses,
        pct,
        passed,
        isCurrent,
        isUnlocked,
      };
    });
  }, [life.completedCourseIds, life.passedJuryStageIds, life.unlockedStageIds, life.currentStageId]);

  const stagesPassedCount = stageRows.filter((s) => s.passed).length;

  // 6) Recommended next step (deterministic, zero AI)
  const recommendedStep = useMemo(() => {
    if (upcomingReviews.dueCount > 0) {
      return {
        title: `Consolider ${upcomingReviews.dueCount} révision(s) SM-2 due(s)`,
        description:
          'Des notions déjà étudiées arrivent à échéance de consolidation pour renforcer la rétention à long terme.',
        ctaLabel: 'Ouvrir les révisions',
        onClick: onOpenSpacedRepetition,
      };
    }
    const currentStage = stageRows.find((s) => s.isCurrent) ?? stageRows[0];
    if (currentStage && currentStage.doneCourses < currentStage.totalCourses) {
      return {
        title: `Poursuivre le Palier ${currentStage.order}/16`,
        description: `${currentStage.doneCourses}/${currentStage.totalCourses} cours terminés sur « ${currentStage.title} ».`,
        ctaLabel: t.continueWorkshop,
        onClick: onContinueLearning,
      };
    }
    return {
      title: 'Préparer le jury de passage du palier',
      description: 'Les cours actifs sont complétés. Consolidez vos exercices ou passez un examen blanc chronométré.',
      ctaLabel: t.continueWorkshop,
      onClick: onContinueLearning,
    };
  }, [upcomingReviews.dueCount, stageRows, onContinueLearning, onOpenSpacedRepetition, t.continueWorkshop]);

  return (
    <div className="space-y-5" aria-label={t.progressTabTitle}>
      {/* Header banner */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {t.progressTabTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {t.progressTabSubtitle}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 px-3 py-1 text-xs font-semibold text-sky-800 dark:text-sky-200">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.progressZeroAiNotice}</span>
        </span>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <Activity className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            <span>30 derniers jours</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {activeInLast30} <span className="text-xs font-semibold text-slate-500">jours</span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <Clock className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            <span>{t.progressStudyHoursLabel}</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {estimatedStudyHours} <span className="text-xs font-semibold text-slate-500">h</span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <RefreshCw className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>Révisions SM-2 dues</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {upcomingReviews.dueCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>Paliers franchis</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {stagesPassedCount} <span className="text-xs font-semibold text-slate-500">/ 16</span>
          </p>
        </div>
      </div>

      {/* Recommended Next Step */}
      <section
        aria-labelledby="progress-next-step"
        className="rounded-3xl border border-sky-200 dark:border-sky-800/80 bg-sky-50/80 dark:bg-sky-950/30 p-5 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wide text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" aria-hidden="true" />
            <span id="progress-next-step">{t.progressNextStepTitle}</span>
          </p>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            {recommendedStep.title}
          </h3>
          <p className="text-xs text-slate-700 dark:text-slate-300">
            {recommendedStep.description}
          </p>
        </div>
        <button
          type="button"
          onClick={recommendedStep.onClick}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-700 hover:bg-sky-800 dark:bg-sky-500 dark:hover:bg-sky-400 px-4 py-2.5 text-xs font-bold text-white dark:text-slate-950 transition-colors cursor-pointer"
        >
          <span>{recommendedStep.ctaLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>

      {/* 30-day activity curve */}
      <section
        aria-labelledby="progress-curve-heading"
        className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3
            id="progress-curve-heading"
            className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2"
          >
            <TrendingUp className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            <span>{t.progressCurveTitle}</span>
          </h3>
          <span className="text-xs text-slate-600 dark:text-slate-400">
            {activeInLast30} / 30 jours actifs
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 300 96"
            className="w-full h-32 text-sky-600 dark:text-sky-400"
            role="img"
            aria-label={`Courbe cumulative des 30 derniers jours : ${activeInLast30} jours actifs`}
          >
            <line x1="8" y1="80" x2="292" y2="80" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
            <line x1="8" y1="45" x2="292" y2="45" stroke="currentColor" strokeOpacity="0.12" strokeDasharray="3 3" strokeWidth="1" />
            <line x1="8" y1="10" x2="292" y2="10" stroke="currentColor" strokeOpacity="0.12" strokeDasharray="3 3" strokeWidth="1" />
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          </svg>
        </div>

        {/* Daily active bars */}
        <div
          className="mt-2 grid grid-cols-15 sm:grid-cols-30 gap-1"
          aria-hidden="true"
        >
          {last30Days.map((d) => (
            <div
              key={d.key}
              title={`${d.key} : ${d.active ? 'actif' : 'repos'}`}
              className={`h-3 rounded-sm ${
                d.active
                  ? 'bg-emerald-500 dark:bg-emerald-400'
                  : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>{last30Days[0]?.label}</span>
          <span>Aujourd&apos;hui ({last30Days[last30Days.length - 1]?.label})</span>
        </div>
      </section>

      {/* Two-column: Weakest competencies + Upcoming SM-2 reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section
          aria-labelledby="progress-weak-heading"
          className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <h3
            id="progress-weak-heading"
            className="text-sm font-bold text-slate-900 dark:text-white mb-3"
          >
            {t.progressWeakSkillsTitle}
          </h3>
          <ul className="space-y-3">
            {weakestCompetencies.map((comp) => (
              <li key={comp.id}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 capitalize">
                    {comp.label}
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    {comp.score}%
                  </span>
                </div>
                <div
                  className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={comp.score}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={comp.label}
                >
                  <div
                    className={`h-full rounded-full ${
                      comp.score < 40
                        ? 'bg-rose-500'
                        : comp.score < 70
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${comp.score}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="progress-sm2-heading"
          className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3
              id="progress-sm2-heading"
              className="text-sm font-bold text-slate-900 dark:text-white"
            >
              {t.progressSm2DueTitle}
            </h3>
            <button
              type="button"
              onClick={onOpenSpacedRepetition}
              className="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Ouvrir ({upcomingReviews.dueCount})
            </button>
          </div>
          {upcomingReviews.preview.length === 0 ? (
            <p className="text-xs text-slate-600 dark:text-slate-400 py-4">
              Aucune carte de révision planifiée pour le moment. Terminez un exercice pour alimenter votre deck SM-2.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {upcomingReviews.preview.map((item) => {
                const daysUntil = item.nextReviewDay - (life.virtualDay || 1);
                const isDue = daysUntil <= 0;
                return (
                  <li
                    key={item.id}
                    className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {item.courseName}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                        {item.stageTitle} · Boîte {item.leitnerBox ?? 1}/5
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        isDue
                          ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isDue ? 'Due' : `J+${daysUntil}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* 16 Stages Matrix */}
      <section
        aria-labelledby="progress-stages-heading"
        className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
      >
        <h3
          id="progress-stages-heading"
          className="text-sm font-bold text-slate-900 dark:text-white mb-3"
        >
          {t.progressStagesTitle}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {stageRows.map((stage) => (
            <div
              key={stage.id}
              className={`rounded-2xl border p-3 ${
                stage.passed
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                  : stage.isCurrent
                  ? 'border-sky-400 dark:border-sky-700 bg-sky-50/70 dark:bg-sky-950/30'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
                <span>Palier {stage.order}</span>
                <span>{stage.passed ? 'Validé' : `${stage.pct}%`}</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                {stage.title}
              </p>
              <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    stage.passed ? 'bg-emerald-500' : 'bg-sky-600 dark:bg-sky-400'
                  }`}
                  style={{ width: `${stage.passed ? 100 : stage.pct}%` }}
                />
              </div>
              <p className="mt-1 text-[10px] text-slate-600 dark:text-slate-400">
                {stage.doneCourses}/{stage.totalCourses} cours
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
