import React, { useMemo, useState } from 'react';
import {
  Archive,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileText,
  Lock,
  Scale,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { ACADEMIC_STAGES, AcademicStage, Course } from '../data/curriculumData';
import { isCourseValidated } from '../config/navigationConfig';
import { TUTORIAL_PROJECTS } from '../data/tutorialProjectsData';
import { VirtualLifeState } from '../types/virtualLife';
import { getSubmissionRecord, formatSubmissionDate } from '../utils/submissionArchive';

interface AcademicArchivePanelProps {
  life: VirtualLifeState;
  currentStage: AcademicStage;
  onOpenCourseReview?: (stageId: string, course: Course) => void;
}

interface StoredExamReviewEntry {
  title: string;
  mode?: string;
  ok: boolean;
  timedOut?: boolean;
  userAnswer: string;
  expectedAnswer: string;
  aiFeedback?: string;
  explanation: string;
}

interface StoredExamReview {
  score: number;
  passed: boolean;
  completedAt: string;
  entries: StoredExamReviewEntry[];
}

function readStoredExamReview(stageId: string): StoredExamReview | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`aehs_iq_last_result_v1_${stageId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredExamReview;
    if (parsed && typeof parsed.score === 'number' && Array.isArray(parsed.entries)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export const AcademicArchivePanel: React.FC<AcademicArchivePanelProps> = ({
  life,
  currentStage,
  onOpenCourseReview,
}) => {
  const archivedStages = useMemo(
    () =>
      ACADEMIC_STAGES.filter((st) => st.order <= currentStage.order).sort(
        (a, b) => b.order - a.order
      ),
    [currentStage.order]
  );

  const defaultSelected =
    archivedStages.find((s) => s.order < currentStage.order)?.id ||
    archivedStages[0]?.id ||
    currentStage.id;

  const [selectedStageId, setSelectedStageId] = useState<string>(defaultSelected);
  const [section, setSection] = useState<'notes' | 'plans' | 'travaux' | 'jury'>('notes');

  const stage =
    archivedStages.find((s) => s.id === selectedStageId) ||
    archivedStages[0] ||
    currentStage;

  const examReview = useMemo(() => readStoredExamReview(stage.id), [stage.id]);
  const juryRecord = life.progressionRecords?.juryRecordsByStage?.[stage.id] || null;
  const juryPassed = life.passedJuryStageIds.includes(stage.id) || Boolean(juryRecord?.passed);
  const entryDiagScore = life.progressionRecords?.entryDiagnosticScores?.[stage.id];
  const stagePenalties = (life.progressionRecords?.stagePenalties || []).filter(
    (p) => p.stageId === stage.id
  );
  const stageTutorial = TUTORIAL_PROJECTS.find((p) => p.stageId === stage.id);

  const stageHoursDone = stage.courses.reduce(
    (sum, c) =>
      sum +
      c.sessions
        .filter((s) => life.completedSessionIds.includes(s.id))
        .reduce((ss, s) => ss + s.durationHours, 0),
    0
  );

  const stageSubmissions = useMemo(() => {
    const items: Array<{
      id: string;
      kindLabel: string;
      title: string;
      text: string;
      feedback?: string;
      submittedAt: string;
    }> = [];

    stage.courses.forEach((c) => {
      const rec = getSubmissionRecord('pratique', c.id);
      if (rec) {
        items.push({
          id: `prat_${c.id}`,
          kindLabel: 'Cas en entreprise',
          title: c.name,
          text: rec.submittedText,
          feedback: rec.feedback,
          submittedAt: rec.submittedAt,
        });
      }
    });

    const stageRec = getSubmissionRecord('stage', stage.id);
    if (stageRec) {
      items.push({
        id: `stage_${stage.id}`,
        kindLabel: 'Stage de classe',
        title: stage.workshop.title,
        text: stageRec.submittedText,
        feedback: stageRec.feedback,
        submittedAt: stageRec.submittedAt,
      });
    }

    if (stageTutorial) {
      stageTutorial.steps.forEach((st) => {
        const tutRec = getSubmissionRecord('tutoriel', st.id);
        if (tutRec) {
          items.push({
            id: `tut_${st.id}`,
            kindLabel: 'Projet tutoriel',
            title: st.title,
            text: tutRec.submittedText,
            feedback: tutRec.feedback,
            submittedAt: tutRec.submittedAt,
          });
        }
      });
    }

    return items;
  }, [stage, stageTutorial]);

  const weeklyReports = life.progressionRecords?.weeklyAutoReports || [];

  return (
    <div className="space-y-4">
      {/* Header & Stage Selector */}
      <div className="rounded-2xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">
              <Archive className="w-4 h-4" />
              <span>Archives Académiques & Années Précédentes</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[#050505] dark:text-[#E4E6EB]">
              Revoir vos notes, plans de cours, corrections et jurys
            </h2>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
              Même après une promotion en classe supérieure, toutes vos années antérieures restent intégralement consultables en lecture seule.
            </p>
          </div>
          <div className="w-full sm:w-auto min-w-[230px]">
            <label htmlFor="archive-stage-select" className="block text-[10px] font-bold uppercase tracking-wide text-[#65676B] dark:text-[#B0B3B8] mb-1">
              Classe / Année à consulter
            </label>
            <select
              id="archive-stage-select"
              value={stage.id}
              onChange={(e) => setSelectedStageId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A] text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]"
            >
              {archivedStages.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.title} {st.order < currentStage.order ? '(Année précédente)' : '(Actuelle)'}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042]">
            <div className="text-[10px] text-[#65676B] dark:text-[#B0B3B8]">Volume suivi</div>
            <div className="font-mono font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums">
              {stageHoursDone}h / {stage.totalHours}h
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042]">
            <div className="text-[10px] text-[#65676B] dark:text-[#B0B3B8]">Examen QI de sortie</div>
            <div className="font-mono font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums">
              {examReview ? `${examReview.score}%` : '—'}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042]">
            <div className="text-[10px] text-[#65676B] dark:text-[#B0B3B8]">Jury IA</div>
            <div className="font-mono font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums">
              {juryRecord ? `${juryRecord.finalScoreOn20}/20` : juryPassed ? 'Validé' : 'En attente'}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042]">
            <div className="text-[10px] text-[#65676B] dark:text-[#B0B3B8]">Pénalités</div>
            <div className="font-mono font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums">
              {stagePenalties.length}
            </div>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex flex-wrap gap-2 pt-1">
          {[
            { id: 'notes' as const, label: 'Notes & Corrections QI', icon: Award },
            { id: 'plans' as const, label: 'Plans de cours & Leçons', icon: BookOpen },
            { id: 'travaux' as const, label: 'Travaux & Tutoriel', icon: ClipboardList },
            { id: 'jury' as const, label: 'Verdict du Jury IA', icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer border transition-colors ${
                  section === tab.id
                    ? 'bg-[#1877F2] text-white border-[#1877F2]'
                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] border-[#CED0D4] dark:border-[#3E4042]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section: Notes & Exam Corrections */}
      {section === 'notes' && (
        <div className="rounded-2xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 space-y-4">
          {typeof entryDiagScore === 'number' && (
            <div className="p-3.5 rounded-xl bg-[#E7F3FF] dark:bg-[#263951] border border-[#1877F2]/30 text-xs flex items-center justify-between gap-2">
              <span className="font-semibold text-[#050505] dark:text-white">
                Test QI d’entrée sur les notions de {stage.title}
              </span>
              <span className="font-mono font-bold text-[#1877F2] dark:text-[#4599FF] tabular-nums">
                {entryDiagScore}%
              </span>
            </div>
          )}

          {stagePenalties.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-red-700 dark:text-red-400 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Pénalités enregistrées sur cette classe</span>
              </h3>
              <div className="space-y-1.5">
                {stagePenalties.map((pen) => (
                  <div
                    key={pen.id}
                    className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-950 dark:text-red-200 flex flex-wrap items-center justify-between gap-2"
                  >
                    <span>{pen.reason}</span>
                    <span className="font-mono text-[11px] font-bold">
                      -{pen.pointsPenalty} pts · -{pen.energyPenalty}% énergie
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {examReview ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
                  Correction détaillée de l’Examen QI de sortie
                </h3>
                <span
                  className={`px-3 py-1 rounded-lg font-mono text-xs font-bold tabular-nums ${
                    examReview.passed
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                      : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {examReview.score}% · {examReview.passed ? 'Validé' : 'À reprendre'}
                </span>
              </div>
              <div className="space-y-2">
                {examReview.entries.map((entry, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                      entry.ok
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
                        : 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-950 dark:text-red-100'
                    }`}
                  >
                    <div className="font-bold">
                      {entry.ok ? '✓' : '✕'} Q{idx + 1} · {entry.title}
                    </div>
                    <div>
                      <strong>Votre réponse :</strong> {entry.userAnswer}
                    </div>
                    {!entry.ok && (
                      <div>
                        <strong>Attendue :</strong> {entry.expectedAnswer}
                      </div>
                    )}
                    <div className="opacity-90">
                      <strong>Explication :</strong> {entry.explanation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] text-xs text-[#65676B] dark:text-[#B0B3B8]">
              Aucune copie d’examen QI de sortie enregistrée sur cet appareil pour {stage.title}.
            </div>
          )}

          {weeklyReports.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042]">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#65676B] dark:text-[#B0B3B8]">
                Bilans hebdomadaires automatiques récents
              </h3>
              <div className="space-y-2">
                {weeklyReports.slice(0, 4).map((rep) => (
                  <div
                    key={rep.weekKey}
                    className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold text-[#050505] dark:text-[#E4E6EB]">
                      <span>Semaine {rep.weekKey} · {rep.stageTitle}</span>
                      <span className="font-mono text-[11px] text-[#1877F2] dark:text-[#4599FF]">
                        {rep.autoDifficulty}
                      </span>
                    </div>
                    <p className="text-[#65676B] dark:text-[#B0B3B8]">{rep.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Section: Course Plans & Review */}
      {section === 'plans' && (
        <div className="rounded-2xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
            Plans de cours & syllabus complet — {stage.title}
          </h3>
          <div className="space-y-2.5">
            {stage.courses.map((course) => {
              const doneCount = course.sessions.filter((s) =>
                life.completedSessionIds.includes(s.id)
              ).length;
              const isPastStage = stage.order < currentStage.order;
              const courseValidated = isCourseValidated(
                course,
                life.completedSessionIds,
                life.completedCourseIds
              );
              const canReviewCourse = courseValidated || (isPastStage && doneCount > 0);
              return (
                <div
                  key={course.id}
                  className={`p-4 rounded-xl border space-y-2 ${
                    canReviewCourse
                      ? 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042]'
                      : 'bg-[#F0F2F5]/60 dark:bg-[#18191A]/60 border-[#CED0D4] dark:border-[#3E4042] opacity-75'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB] flex items-center gap-1.5">
                        {!canReviewCourse && <Lock className="w-3.5 h-3.5 text-[#65676B] shrink-0" />}
                        <span>{course.name}</span>
                      </div>
                      <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
                        {doneCount}/{course.sessions.length} séances validées · {course.totalHours}h
                        {!canReviewCourse ? ' · Verrouillé (non encore validé)' : ''}
                      </div>
                    </div>
                    {canReviewCourse && onOpenCourseReview ? (
                      <button
                        type="button"
                        onClick={() => onOpenCourseReview(stage.id, course)}
                        className="px-3.5 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Revoir le cours validé</span>
                      </button>
                    ) : !canReviewCourse ? (
                      <span className="px-3 py-1.5 rounded-xl bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#65676B] dark:text-[#B0B3B8] text-[11px] font-semibold inline-flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        <span>Non validé</span>
                      </span>
                    ) : null}
                  </div>
                  {canReviewCourse ? (
                    <ul className="space-y-1 text-xs text-[#050505] dark:text-[#E4E6EB] pl-1">
                      {course.sessions.map((ses) => {
                        const sesDone = life.completedSessionIds.includes(ses.id);
                        return (
                          <li key={ses.id} className="flex items-start gap-2">
                            {sesDone ? (
                              <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0 text-emerald-600" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#65676B]/60" />
                            )}
                            <span className={sesDone ? '' : 'opacity-65'}>
                              <strong>{ses.title}</strong>
                              {sesDone ? ` — ${ses.objective}` : ' — Séance non encore validée'}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
                      Le contenu détaillé et les exercices de ce cours se débloquent uniquement dans votre parcours séquentiel après validation des cours précédents.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Section: Archived Submissions */}
      {section === 'travaux' && (
        <div className="rounded-2xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
            Travaux, Cas en entreprise, Stage & Projet tutoriel archivés
          </h3>
          {stageSubmissions.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] text-xs text-[#65676B] dark:text-[#B0B3B8]">
              Aucune soumission écrite archivée localement pour {stage.title}.
            </div>
          ) : (
            <div className="space-y-3">
              {stageSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#050505] dark:text-[#E4E6EB] flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#1877F2]" />
                      <span>{sub.kindLabel} · {sub.title}</span>
                    </span>
                    <span className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
                      {formatSubmissionDate(sub.submittedAt)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-[#050505] dark:text-[#E4E6EB] bg-white dark:bg-[#242526] p-3 rounded-lg border border-[#E4E6EB] dark:border-[#3E4042]">
                    {sub.text}
                  </p>
                  {sub.feedback && (
                    <div className="text-[11px] text-emerald-800 dark:text-emerald-300">
                      <strong>Retour :</strong> {sub.feedback}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Section: Jury IA Verdict & Transcript */}
      {section === 'jury' && (
        <div className="rounded-2xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 space-y-4">
          {juryRecord ? (
            <>
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-sm font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                    <Scale className="w-4 h-4" />
                    <span>{juryRecord.juryTitle}</span>
                  </div>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300">
                    {new Date(juryRecord.completedAtIso).toLocaleString('fr-FR')} · {juryRecord.maxRounds} échanges · {juryRecord.attemptsCount} tentative(s)
                  </p>
                </div>
                <span className="text-xl font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {juryRecord.finalScoreOn20}/20
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {[
                  { label: 'Président du Jury', score: juryRecord.memberScores.president, txt: juryRecord.memberReactions.president },
                  { label: 'Professeur Rapporteur', score: juryRecord.memberScores.rapporteur, txt: juryRecord.memberReactions.rapporteur },
                  { label: 'Membre Examinateur', score: juryRecord.memberScores.examinateur, txt: juryRecord.memberReactions.examinateur },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold text-[#050505] dark:text-[#E4E6EB]">
                      <span>{m.label}</span>
                      <span className="font-mono text-[#1877F2] dark:text-[#4599FF] tabular-nums">
                        {m.score}/20
                      </span>
                    </div>
                    <p className="text-[#65676B] dark:text-[#B0B3B8]">{m.txt}</p>
                  </div>
                ))}
              </div>

              {juryRecord.corrections.length > 0 && (
                <div className="space-y-1.5 text-xs">
                  <div className="font-bold text-[#050505] dark:text-[#E4E6EB]">Corrections du Jury</div>
                  <ul className="list-disc list-inside space-y-1 text-[#050505] dark:text-[#E4E6EB]">
                    {juryRecord.corrections.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              {juryRecord.transcript.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042]">
                  <div className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
                    Transcription des échanges
                  </div>
                  {juryRecord.transcript.map((turn, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl text-xs ${
                        turn.role === 'candidate'
                          ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#050505] dark:text-white'
                          : 'bg-[#F0F2F5] dark:bg-[#18191A] text-[#050505] dark:text-[#E4E6EB]'
                      }`}
                    >
                      <div className="font-bold text-[10px] mb-0.5 text-[#65676B] dark:text-[#B0B3B8]">
                        {turn.speaker}
                        {typeof turn.scoreOn20 === 'number' ? ` (${turn.scoreOn20}/20)` : ''}
                      </div>
                      <div>{turn.text}</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] text-xs text-[#65676B] dark:text-[#B0B3B8]">
              {juryPassed
                ? 'Le jury de ce niveau a été validé lors d’une session précédente.'
                : `Aucune soutenance Jury IA archivée pour ${stage.title}.`}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
