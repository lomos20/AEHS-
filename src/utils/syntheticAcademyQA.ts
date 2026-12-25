import { ACADEMIC_STAGES } from '../data/curriculumData';

export interface SyntheticAuditIssue {
  stageId: string;
  courseName: string;
  questionSnippet: string;
  issueType: 'ambigue' | 'doublon' | 'position_biais' | 'option_vide' | 'trop_courte';
  severity: 'info' | 'attention' | 'critique';
  detail: string;
}

export interface SyntheticAuditSummary {
  auditedAtIso: string;
  stagesScanned: number;
  coursesScanned: number;
  questionsScanned: number;
  correctIndexDistribution: Record<number, number>;
  issuesFound: SyntheticAuditIssue[];
  note: string;
}

/**
 * Synthetic Academy : contrôle qualité déterministe automatisé des banques de questions
 * (détection d'options vides, répétitions, biais de position et énoncés trop courts).
 * Ne remplace jamais les tests avec de vrais apprenants.
 */
export function runSyntheticAcademyAudit(maxStages = 16): SyntheticAuditSummary {
  const issuesFound: SyntheticAuditIssue[] = [];
  const correctIndexDistribution: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  let coursesScanned = 0;
  let questionsScanned = 0;

  for (const stage of ACADEMIC_STAGES.slice(0, maxStages)) {
    for (const course of stage.courses || []) {
      coursesScanned += 1;
      const seenStems = new Set<string>();
      for (const session of course.sessions || []) {
        const stem = (session.checkQuestion || '').trim();
        const opts = session.checkOptions || [];
        if (!stem) continue;
        questionsScanned += 1;

        const key = stem.toLowerCase().slice(0, 80);
        if (seenStems.has(key)) {
          issuesFound.push({
            stageId: stage.id,
            courseName: course.name,
            questionSnippet: stem.slice(0, 90),
            issueType: 'doublon',
            severity: 'attention',
            detail: 'Énoncé répété au sein du même cours.',
          });
        }
        seenStems.add(key);

        if (stem.length < 18) {
          issuesFound.push({
            stageId: stage.id,
            courseName: course.name,
            questionSnippet: stem,
            issueType: 'trop_courte',
            severity: 'info',
            detail: 'Énoncé très court — vérifier qu’il reste clair sans ambiguïté.',
          });
        }

        if (opts.some((o) => !o || o.trim().length === 0)) {
          issuesFound.push({
            stageId: stage.id,
            courseName: course.name,
            questionSnippet: stem.slice(0, 90),
            issueType: 'option_vide',
            severity: 'critique',
            detail: 'Au moins une option de réponse est vide.',
          });
        }

        const uniqueOpts = new Set(opts.map((o) => o.trim().toLowerCase()));
        if (uniqueOpts.size < opts.length) {
          issuesFound.push({
            stageId: stage.id,
            courseName: course.name,
            questionSnippet: stem.slice(0, 90),
            issueType: 'ambigue',
            severity: 'critique',
            detail: 'Options identiques détectées dans la même question.',
          });
        }

        const idx = typeof session.correctIndex === 'number' ? session.correctIndex : -1;
        if (idx >= 0 && idx <= 3) {
          correctIndexDistribution[idx] = (correctIndexDistribution[idx] || 0) + 1;
        }
      }
    }
  }

  return {
    auditedAtIso: new Date().toISOString(),
    stagesScanned: Math.min(maxStages, ACADEMIC_STAGES.length),
    coursesScanned,
    questionsScanned,
    correctIndexDistribution,
    issuesFound: issuesFound.slice(0, 40),
    note: 'Audit synthétique déterministe : permet de détecter les anomalies structurelles avant exposition, sans remplacer le suivi de vrais apprenants.',
  };
}
