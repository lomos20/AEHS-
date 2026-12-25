import React, { useMemo, useState, useEffect } from 'react';
import { ArrowRight, BookOpen, Compass, FileText, Lock, Search, Users, X } from 'lucide-react';
import { ACADEMIC_STAGES, AcademicStage, Course } from '../data/curriculumData';
import { UserPresenceRecord, VirtualLifeState } from '../types/virtualLife';
import {
  filterAndSortPresence,
  formatPresenceStatus,
  getMemberInitials,
  isPresenceOnline,
} from '../utils/presence';
import {
  canAccessAdminCategory,
  checkCourseSequentialAccess,
  checkServiceAccess,
  SERVICE_CATEGORIES,
  ServiceActionId,
} from '../config/navigationConfig';
import { ServiceIcon } from './ServiceIcon';
import { formatFrenchCount } from '../utils/frenchGrammar';

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
  life: VirtualLifeState;
  currentStage: AcademicStage;
  onOpenCourseSession: (stageId: string, course: Course, sessionIdx?: number) => void;
  onExecuteServiceAction: (action: ServiceActionId) => void;
  members?: UserPresenceRecord[];
  currentUid?: string;
  onOpenMembers?: (initialSearch?: string) => void;
}

interface SearchHit {
  id: string;
  kindLabel: string;
  title: string;
  subtitle: string;
  iconName: string;
  locked?: boolean;
  lockLabel?: string;
  statusDotOnline?: boolean;
  avatarInitials?: string;
  onSelect: () => void;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({
  isOpen,
  onClose,
  life,
  currentStage,
  onOpenCourseSession,
  onExecuteServiceAction,
  members = [],
  currentUid,
  onOpenMembers,
}) => {
  const [queryText, setQueryText] = useState('');
  const [filterKind, setFilterKind] = useState<'all' | 'members' | 'courses' | 'services' | 'notes'>('all');

  useEffect(() => {
    if (!isOpen) {
      setQueryText('');
      setFilterKind('all');
    }
  }, [isOpen]);

  const adminAllowed = canAccessAdminCategory(life, currentStage, false);
  const realAge = life.realAgeYears ?? life.age;

  const hits = useMemo<SearchHit[]>(() => {
    const q = queryText.trim().toLowerCase();
    const results: SearchHit[] = [];

    // 0. Members & live online status (searchable by name, @username or stage)
    if ((filterKind === 'all' || filterKind === 'members') && onOpenMembers && members.length > 0) {
      const nowMs = Date.now();
      const matchedMembers = filterAndSortPresence(members, queryText, 'all', nowMs).slice(
        0,
        filterKind === 'members' ? 20 : 5
      );
      for (const rec of matchedMembers) {
        const displayName = rec.isMinor ? 'Apprenant Mode Enfant' : rec.displayLabel;
        const isSelf = Boolean(currentUid && rec.uid === currentUid);
        const online = isPresenceOnline(rec, nowMs);
        results.push({
          id: `member_${rec.uid}`,
          kindLabel: `Membre${isSelf ? ' (Vous)' : ''} · ${online ? 'En ligne' : 'Hors ligne'}`,
          title: `${displayName}${!rec.isMinor && rec.username ? ` (@${rec.username})` : ''}`,
          subtitle: `${rec.stageTitle || 'Académie AEHS'} · ${formatPresenceStatus(rec, nowMs)}`,
          iconName: 'Users',
          statusDotOnline: online,
          avatarInitials: getMemberInitials(displayName),
          onSelect: () => {
            onOpenMembers(rec.isMinor ? '' : rec.displayLabel);
            onClose();
          },
        });
      }
    }

    // 1. Services & Simulators & Tools & Professors
    if (filterKind === 'all' || filterKind === 'services') {
      for (const cat of SERVICE_CATEGORIES) {
        if (cat.adminOnly && !adminAllowed) continue;
        for (const item of cat.items) {
          if (item.adminOnly && !adminAllowed) continue;
          if (item.minAge && (life.isMinorProtected || realAge < item.minAge)) continue;
          const haystack = `${cat.title} ${item.title} ${item.subtitle}`.toLowerCase();
          if (!q || haystack.includes(q)) {
            const access = checkServiceAccess(item.action, life, currentStage, {
              minAge: item.minAge,
              adminOnly: item.adminOnly,
            });
            results.push({
              id: `svc_${item.id}`,
              kindLabel: cat.title,
              title: item.title,
              subtitle: access.allowed
                ? item.subtitle
                : `Verrouillé · Débloqué au ${access.requiredStageTitle}`,
              iconName: item.iconName,
              locked: !access.allowed,
              lockLabel: access.allowed ? undefined : `Palier ${access.requiredStageOrder}`,
              onSelect: () => {
                if (!access.allowed) return;
                onExecuteServiceAction(item.action);
                onClose();
              },
            });
          }
        }
      }
    }

    // 2. Courses, Chapters & Exercises across current & previous stages (never future stages)
    if (filterKind === 'all' || filterKind === 'courses') {
      const isStageOpen = (s: AcademicStage) => s.order <= currentStage.order;
      const openStages = ACADEMIC_STAGES.filter((s) => isStageOpen(s)).sort(
        (a, b) => b.order - a.order
      );

      for (const stage of openStages) {
        const isPastStage = stage.order < currentStage.order;
        for (const course of stage.courses) {
          const isCourseDone =
            life.completedCourseIds.includes(course.id) ||
            (course.sessions.length > 0 &&
              course.sessions.every((s) => life.completedSessionIds.includes(s.id)));

          const seqAccess =
            isPastStage || isCourseDone
              ? { allowed: true, courseIndex: 0, blockingCourse: undefined, reason: undefined }
              : checkCourseSequentialAccess(
                  stage,
                  course.id,
                  life.completedSessionIds,
                  life.completedCourseIds
                );

          const firstUnfinishedIdx = course.sessions.findIndex(
            (s) => !life.completedSessionIds.includes(s.id)
          );
          const maxUnlockedSessionIdx =
            isPastStage || isCourseDone || firstUnfinishedIdx === -1
              ? Math.max(0, course.sessions.length - 1)
              : firstUnfinishedIdx;

          const courseMatch =
            !q ||
            course.name.toLowerCase().includes(q) ||
            course.code.toLowerCase().includes(q) ||
            course.description.toLowerCase().includes(q) ||
            course.keyTopics.some((t) => t.toLowerCase().includes(q));

          if (courseMatch) {
            results.push({
              id: `course_${stage.id}_${course.id}`,
              kindLabel: `Cours · ${stage.title}${isPastStage ? ' (Révision)' : isCourseDone ? ' (Validé)' : ''}`,
              title: course.name,
              subtitle: seqAccess.allowed
                ? `${course.code} · ${course.totalHours}h · ${formatFrenchCount(course.sessions.length, 'chapitre')}`
                : `Verrouillé · Validez d’abord « ${seqAccess.blockingCourse?.name} »`,
              iconName: 'BookOpen',
              locked: !seqAccess.allowed,
              lockLabel: seqAccess.allowed ? undefined : 'Cours requis',
              onSelect: () => {
                if (!seqAccess.allowed) return;
                onOpenCourseSession(stage.id, course);
                onClose();
              },
            });
          }

          if (q) {
            course.sessions.forEach((ses, sIdx) => {
              const sesDone = life.completedSessionIds.includes(ses.id);
              const sesLocked =
                !seqAccess.allowed || (!isPastStage && !isCourseDone && sIdx > maxUnlockedSessionIdx && !sesDone);
              const sesHay = `${ses.title} ${ses.objective} ${ses.checkQuestion}`.toLowerCase();
              if (sesHay.includes(q)) {
                results.push({
                  id: `ses_${ses.id}`,
                  kindLabel: `Chapitre & Exercices · ${course.code}`,
                  title: ses.title,
                  subtitle: !seqAccess.allowed
                    ? `Verrouillé · Validez d’abord « ${seqAccess.blockingCourse?.name} »`
                    : sesLocked
                    ? `Verrouillé · Validez d’abord la Séance ${maxUnlockedSessionIdx + 1}`
                    : `${stage.title} · ${ses.objective}`,
                  iconName: 'Compass',
                  locked: sesLocked,
                  lockLabel: !seqAccess.allowed
                    ? 'Cours requis'
                    : sesLocked
                    ? 'Séance requise'
                    : undefined,
                  onSelect: () => {
                    if (sesLocked) return;
                    onOpenCourseSession(stage.id, course, sIdx);
                    onClose();
                  },
                });
              }
            });
          }
        }
      }
    }

    // 3. Personal Notes & Enriched Documents
    if (filterKind === 'all' || filterKind === 'notes') {
      const noteAction: ServiceActionId = {
        kind: 'primary',
        tab: 'ressources',
        resourceTab: 'notebook',
      };
      const noteAccess = checkServiceAccess(noteAction, life, currentStage);
      for (const note of life.notebookNotes || []) {
        const hay = `${note.title} ${note.content} ${note.tags.join(' ')}`.toLowerCase();
        if (!q || hay.includes(q)) {
          results.push({
            id: `note_${note.id}`,
            kindLabel: 'Cahier Personnel',
            title: note.title,
            subtitle: noteAccess.allowed
              ? note.content.slice(0, 90)
              : `Verrouillé · Débloqué au ${noteAccess.requiredStageTitle}`,
            iconName: 'FileEdit',
            locked: !noteAccess.allowed,
            lockLabel: noteAccess.allowed ? undefined : `Palier ${noteAccess.requiredStageOrder}`,
            onSelect: () => {
              if (!noteAccess.allowed) return;
              onExecuteServiceAction(noteAction);
              onClose();
            },
          });
        }
      }

      const docAction: ServiceActionId = {
        kind: 'primary',
        tab: 'ressources',
        resourceTab: 'documents',
      };
      const docAccess = checkServiceAccess(docAction, life, currentStage);
      for (const docItem of life.curriculumEnrichments || []) {
        const hay = `${docItem.title} ${docItem.summary} ${docItem.sourceFileName}`.toLowerCase();
        if (!q || hay.includes(q)) {
          results.push({
            id: `doc_${docItem.id}`,
            kindLabel: 'Document Enrichi',
            title: docItem.title,
            subtitle: docAccess.allowed
              ? `${docItem.sourceFileName} · ${docItem.bloomLevel}`
              : `Verrouillé · Débloqué au ${docAccess.requiredStageTitle}`,
            iconName: 'BookOpen',
            locked: !docAccess.allowed,
            lockLabel: docAccess.allowed ? undefined : `Palier ${docAccess.requiredStageOrder}`,
            onSelect: () => {
              if (!docAccess.allowed) return;
              onExecuteServiceAction(docAction);
              onClose();
            },
          });
        }
      }
    }

    // Prioritize unlocked hits first
    results.sort((a, b) => Number(Boolean(a.locked)) - Number(Boolean(b.locked)));

    return results.slice(0, 24);
  }, [
    queryText,
    filterKind,
    adminAllowed,
    life,
    currentStage,
    realAge,
    members,
    currentUid,
    onOpenMembers,
    onExecuteServiceAction,
    onOpenCourseSession,
    onClose,
  ]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 pt-10 sm:pt-16"
      role="dialog"
      aria-modal="true"
      aria-label="Recherche globale Académie AEHS"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-3 sm:p-4 border-b border-[#E4E6EB] dark:border-[#3E4042] space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="flex-1 flex items-center gap-2.5 bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-full px-3.5 py-2">
              <Search className="w-4 h-4 text-[#65676B] dark:text-[#B0B3B8] shrink-0" />
              <input
                type="text"
                autoFocus
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Rechercher un membre par nom, cours, chapitre, exercice, outil..."
                className="w-full text-sm bg-transparent text-[#050505] dark:text-[#E4E6EB] placeholder-[#65676B] dark:placeholder-[#B0B3B8] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:bg-[#D8DADF] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] flex items-center justify-center cursor-pointer transition-colors shrink-0"
              aria-label="Fermer la recherche"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Tout' },
                { id: 'members', label: 'Membres' },
                { id: 'courses', label: 'Cours & Chapitres' },
                { id: 'services', label: 'Services & Outils' },
                { id: 'notes', label: 'Cahier & Docs' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterKind(f.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  filterKind === f.id
                    ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF]'
                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-y-auto divide-y divide-[#E4E6EB] dark:divide-[#3E4042]">
          {hits.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <FileText className="w-8 h-8 text-[#65676B] dark:text-[#B0B3B8] mx-auto" />
              <div className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB]">
                Aucun résultat correspondant
              </div>
              <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                Essayez un autre mot-clé : Maternelle, Clarisse, Cours, Projet ou Exercices.
              </p>
            </div>
          ) : (
            hits.map((hit) => (
              <button
                key={hit.id}
                type="button"
                disabled={hit.locked}
                aria-disabled={hit.locked}
                onClick={hit.onSelect}
                className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                  hit.locked
                    ? 'opacity-65 cursor-not-allowed bg-[#F0F2F5]/70 dark:bg-[#18191A]/60'
                    : 'hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C] cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`relative w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      hit.locked
                        ? 'bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#65676B]'
                        : 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF]'
                    }`}
                  >
                    {hit.locked ? (
                      <Lock className="w-4 h-4" />
                    ) : hit.avatarInitials ? (
                      <>
                        <span className="text-[11px] font-bold">{hit.avatarInitials}</span>
                        <span
                          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-[#242526] ${
                            hit.statusDotOnline ? 'bg-[#31A24C]' : 'bg-[#8D949E]'
                          }`}
                        />
                      </>
                    ) : hit.iconName === 'Users' ? (
                      <Users className="w-4 h-4" />
                    ) : hit.iconName === 'BookOpen' ? (
                      <BookOpen className="w-4 h-4" />
                    ) : hit.iconName === 'Compass' ? (
                      <Compass className="w-4 h-4" />
                    ) : (
                      <ServiceIcon name={hit.iconName} className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-[#65676B] dark:text-[#B0B3B8] truncate">
                      {hit.kindLabel}
                    </div>
                    <div className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
                      {hit.title}
                    </div>
                    <div
                      className={`text-xs truncate ${
                        hit.locked
                          ? 'font-semibold text-amber-700 dark:text-amber-400'
                          : 'text-[#65676B] dark:text-[#B0B3B8]'
                      }`}
                    >
                      {hit.subtitle}
                    </div>
                  </div>
                </div>
                {hit.locked ? (
                  <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-400 shrink-0">
                    {hit.lockLabel}
                  </span>
                ) : (
                  <ArrowRight className="w-4 h-4 text-[#65676B] dark:text-[#B0B3B8] shrink-0" />
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
