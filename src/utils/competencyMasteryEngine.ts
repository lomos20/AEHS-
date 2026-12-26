import type { CompetencyMasteryRecord, MasteryStatus } from '../types/virtualLife';

export interface MasteryObservation {
  competencyId: string;
  correct: boolean;
  resolutionSeconds: number;
  explained: boolean;
  applied: boolean;
  novelProblem: boolean;
  confidence: 'maitrise' | 'hesite' | 'ne_sais_pas';
  observedAtIso: string;
}

export function evaluateMasteryStatus(params: {
  previous?: CompetencyMasteryRecord;
  observation: MasteryObservation;
}): CompetencyMasteryRecord {
  const { previous, observation } = params;
  const attempts = (previous?.attempts || 0) + 1;
  const previousSuccessRate = previous?.successRate ?? 0;
  const successRate = Math.round(
    ((previousSuccessRate * (attempts - 1)) + (observation.correct ? 100 : 0)) / attempts
  );
  const previousSeconds = previous?.averageResolutionSeconds ?? observation.resolutionSeconds;
  const averageResolutionSeconds = Math.round(
    ((previousSeconds * (attempts - 1)) + observation.resolutionSeconds) / attempts
  );

  const explanationScore = Math.round(
    ((previous?.explanationScore ?? 0) * (attempts - 1) + (observation.explained ? 100 : 0)) / attempts
  );
  const applicationScore = Math.round(
    ((previous?.applicationScore ?? 0) * (attempts - 1) + (observation.applied ? 100 : 0)) / attempts
  );
  const forgetResistanceScore = observation.correct && attempts >= 3 ? 85 : observation.correct ? 60 : 25;
  const novelProblemScore = Math.round(
    ((previous?.novelProblemScore ?? 0) * (attempts - 1) + (observation.novelProblem ? 100 : 0)) / attempts
  );

  let status: MasteryStatus = 'non_etudie';
  if (attempts >= 1) status = 'en_cours';
  if (successRate >= 60 && explanationScore >= 50) status = 'comprehension';
  if (successRate >= 75 && applicationScore >= 70 && attempts >= 3) status = 'maitrise';
  if (
    successRate >= 85 &&
    applicationScore >= 80 &&
    forgetResistanceScore >= 70 &&
    novelProblemScore >= 70 &&
    attempts >= 5
  ) {
    status = 'memorie_durable';
  }

  const reviewDays = status === 'memorie_durable' ? 30 : status === 'maitrise' ? 10 : status === 'comprehension' ? 3 : 1;
  const due = new Date(observation.observedAtIso);
  if (!Number.isNaN(due.getTime())) due.setUTCDate(due.getUTCDate() + reviewDays);

  return {
    competencyId: observation.competencyId,
    status,
    successRate,
    averageResolutionSeconds,
    explanationScore,
    applicationScore,
    forgetResistanceScore,
    novelProblemScore,
    lastUpdatedAtIso: observation.observedAtIso,
    dueReviewAtIso: due.toISOString(),
    attempts,
  };
}
