import type { EvaluationRubricDisplayData } from '../components/EvaluationRubricCard';

export type SubmissionArchiveKind = 'tutoriel' | 'stage' | 'mission' | 'pratique';

export interface ArchivedSubmission {
  id: string;
  kind: SubmissionArchiveKind;
  title: string;
  stageTitle: string;
  submittedText: string;
  submittedAt: string;
  feedback: string;
  rubric: EvaluationRubricDisplayData;
}

const ARCHIVE_PREFIX = 'aehs_submission_archive_v1_';

function getStorageKey(kind: SubmissionArchiveKind, id: string): string {
  return `${ARCHIVE_PREFIX}${kind}_${id}`;
}

export function saveSubmissionRecord(record: ArchivedSubmission): void {
  if (typeof window === 'undefined' || !record.id) return;
  try {
    window.localStorage.setItem(getStorageKey(record.kind, record.id), JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
}

export function getSubmissionRecord(
  kind: SubmissionArchiveKind,
  id: string
): ArchivedSubmission | null {
  if (typeof window === 'undefined' || !id) return null;
  try {
    const raw = window.localStorage.getItem(getStorageKey(kind, id));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ArchivedSubmission;
    if (
      !parsed ||
      typeof parsed.submittedText !== 'string' ||
      !parsed.rubric ||
      !Array.isArray(parsed.rubric.rubricBreakdown)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function formatSubmissionDate(isoDate?: string): string {
  if (!isoDate) return '';
  try {
    return new Date(isoDate).toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoDate;
  }
}
