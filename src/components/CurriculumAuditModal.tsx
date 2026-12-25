import React from 'react';
import { AcademicStage, Course } from '../data/curriculumData';
import { formatFrenchCount } from '../utils/frenchGrammar';
import { checkCourseSequentialAccess } from '../config/navigationConfig';
import {
  ShieldCheck,
  X,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  GraduationCap,
  Sparkles,
  BookOpen,
  Award,
  Lock,
} from 'lucide-react';

interface CurriculumAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  stages: AcademicStage[];
  unlockedStageIds: string[];
  completedSessionIds: string[];
  currentStageId: string;
  learnerName: string;
  onOpenSession: (stageId: string, courseId: string, sessionIdx: number) => void;
  founderUnlimited?: boolean;
}

export const CurriculumAuditModal: React.FC<CurriculumAuditModalProps> = ({
  isOpen,
  onClose,
  stages,
  unlockedStageIds,
  completedSessionIds,
  currentStageId,
  learnerName,
  onOpenSession,
  founderUnlimited = false,
}) => {
  if (!isOpen) return null;

  // Compute overall curriculum metrics across all unlocked & previous stages
  const currentStageOrder =
    stages.find((st) => st.id === currentStageId)?.order ?? 1;
  const unlockedStages = stages.filter(
    (st) => founderUnlimited || st.order <= currentStageOrder
  );

  let totalUnlockedSessions = 0;
  let completedUnlockedSessions = 0;

  const stageAudits = unlockedStages.map((stage) => {
    let stageTotalSessions = 0;
    let stageCompletedSessions = 0;
    const missingCoursesAndSessions: {
      course: Course;
      missingSessions: { id: string; title: string; durationHours: number; idx: number }[];
    }[] = [];

    stage.courses.forEach((course) => {
      let courseTotal = course.sessions.length;
      let courseDone = 0;
      const missing: { id: string; title: string; durationHours: number; idx: number }[] = [];

      course.sessions.forEach((session, sIdx) => {
        stageTotalSessions++;
        totalUnlockedSessions++;
        if (completedSessionIds.includes(session.id)) {
          courseDone++;
          stageCompletedSessions++;
          completedUnlockedSessions++;
        } else {
          missing.push({
            id: session.id,
            title: session.title,
            durationHours: session.durationHours,
            idx: sIdx,
          });
        }
      });

      if (missing.length > 0) {
        missingCoursesAndSessions.push({
          course,
          missingSessions: missing,
        });
      }
    });

    const isFullyCompleted = stageTotalSessions > 0 && stageCompletedSessions === stageTotalSessions;
    const missingCount = stageTotalSessions - stageCompletedSessions;

    return {
      stage,
      stageTotalSessions,
      stageCompletedSessions,
      missingCount,
      isFullyCompleted,
      missingCoursesAndSessions,
    };
  });

  const totalMissingSessions = totalUnlockedSessions - completedUnlockedSessions;
  const overallPct =
    totalUnlockedSessions > 0
      ? Math.round((completedUnlockedSessions / totalUnlockedSessions) * 100)
      : 100;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-fade-in my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4E6EB] dark:border-[#3E4042] shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Contrôle de Conformité Académique & Protection des Acquis</span>
            </div>
            <h2 className="text-xl font-extrabold text-[#050505] dark:text-[#E4E6EB]">
              Mise à Niveau du Cursus de {learnerName}
            </h2>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
              Vérification stricte de la complétion des cours ajoutés et mis à jour par l’Académie.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#65676B] hover:text-[#050505] dark:text-[#B0B3B8] dark:hover:text-[#E4E6EB] hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Data Persistence Guarantee Banner */}
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-2xl p-4 text-xs text-emerald-950 dark:text-emerald-200 flex items-start gap-3 shrink-0">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold text-sm">Garantie Totale de Conservation des Données</div>
            <p className="leading-relaxed">
              Vos heures déjà validées, vos mentions, votre progression, vos notes et vos accomplissements antérieurs ne sont <strong>jamais perdus ni réinitialisés</strong>. 
              Pour garantir la valeur irréprochable de votre diplôme, il vous suffit de pratiquer et valider les nouvelles séances ajoutées au programme.
            </p>
          </div>
        </div>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center shrink-0">
          <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] rounded-2xl p-3.5 space-y-1">
            <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] font-medium">Séances Validées</div>
            <div className="text-lg font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
              {completedUnlockedSessions}
            </div>
          </div>

          <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] rounded-2xl p-3.5 space-y-1">
            <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] font-medium">Séances au Programme</div>
            <div className="text-lg font-mono font-extrabold text-[#050505] dark:text-[#E4E6EB]">
              {totalUnlockedSessions}
            </div>
          </div>

          <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] rounded-2xl p-3.5 space-y-1">
            <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] font-medium">À Compléter</div>
            <div
              className={`text-lg font-mono font-extrabold ${
                totalMissingSessions === 0 ? 'text-emerald-600' : 'text-amber-600'
              }`}
            >
              {totalMissingSessions}
            </div>
          </div>

          <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] rounded-2xl p-3.5 space-y-1">
            <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] font-medium">Couverture Réelle</div>
            <div className="text-lg font-mono font-extrabold text-[#1877F2] dark:text-[#4599FF]">
              {overallPct}%
            </div>
          </div>
        </div>

        {/* Scrollable Stage-by-Stage Detailed Status */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 custom-scrollbar">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
            <span>État Détaillé des Paliers Débloqués</span>
            <span className="text-slate-500 font-normal">
              {stageAudits.filter((s) => s.isFullyCompleted).length} / {stageAudits.length} paliers complets à 100%
            </span>
          </div>

          {stageAudits.map((audit) => (
            <div
              key={audit.stage.id}
              className={`rounded-2xl p-5 border space-y-3 transition-colors ${
                audit.isFullyCompleted
                  ? 'bg-emerald-50/30 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800'
                  : 'bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-700/70 shadow-xs'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                      {audit.stage.title}
                    </span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      ({audit.stage.ageLabel})
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {audit.stageCompletedSessions} / {audit.stageTotalSessions} séances validées
                  </div>
                </div>

                <div>
                  {audit.isFullyCompleted ? (
                    <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-xs flex items-center gap-1 border border-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Validé à 100%</span>
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold text-xs flex items-center gap-1 border border-amber-400">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Mise à niveau : {formatFrenchCount(audit.missingCount, 'séance restante', 'séances restantes')}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* List of missing courses / sessions if any */}
              {!audit.isFullyCompleted && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    Séances à pratiquer pour finaliser ce palier :
                  </div>
                  <div className="space-y-1.5">
                    {audit.missingCoursesAndSessions.map(({ course, missingSessions }) => {
                      const isPastStage = audit.stage.order < currentStageOrder;
                      const seqAccess =
                        founderUnlimited || isPastStage
                          ? { allowed: true, courseIndex: 0, blockingCourse: undefined, reason: undefined }
                          : checkCourseSequentialAccess(
                              audit.stage,
                              course.id,
                              completedSessionIds
                            );
                      return (
                        <div
                          key={course.id}
                          className={`bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs ${
                            !seqAccess.allowed ? 'opacity-75' : ''
                          }`}
                        >
                          <div className="space-y-0.5 max-w-md">
                            <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                              {seqAccess.allowed ? (
                                <BookOpen className="w-3.5 h-3.5 text-[#1877F2] dark:text-[#4599FF]" />
                              ) : (
                                <Lock className="w-3.5 h-3.5 text-slate-400" />
                              )}
                              <span>{course.name} ({course.code})</span>
                            </div>
                            <div className="text-slate-500 dark:text-slate-400 text-[11px]">
                              {seqAccess.allowed
                                ? missingSessions.map((s) => s.title.replace(/^Séance \d+\s*:\s*/, '')).join(', ')
                                : `Validez d'abord le cours précédent : « ${seqAccess.blockingCourse?.name} »`}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={!seqAccess.allowed}
                            onClick={() => {
                              if (!seqAccess.allowed) return;
                              onClose();
                              onOpenSession(audit.stage.id, course.id, missingSessions[0].idx);
                            }}
                            className={`px-3 py-1.5 font-bold text-xs rounded-lg flex items-center gap-1 transition-colors shrink-0 ${
                              seqAccess.allowed
                                ? 'bg-[#1877F2] hover:bg-[#166FE5] text-white cursor-pointer shadow-xs'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {seqAccess.allowed ? (
                              <>
                                <span>Étudier & Pratiquer</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>Cours précédent requis</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {totalMissingSessions === 0
              ? '✨ Félicitations ! Votre cursus est rigoureusement à jour sur tous vos paliers ouverts.'
              : 'Cliquez sur « Étudier & Pratiquer » pour accéder directement aux séances à compléter.'}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors"
          >
            Fermer l'audit
          </button>
        </div>
      </div>
    </div>
  );
};
