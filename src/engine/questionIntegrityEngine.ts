// Proposition n° 50 — AEHS Question Exposure & Integrity Engine
// + Assessment Condition Profile (autonomie vs assistance)

export type QuestionIntegrityStatus =
  | 'available'
  | 'monitor'
  | 'quarantined'
  | 'retired';

export type ExposureContextType =
  | 'practice'
  | 'formative'
  | 'certificative'
  | 'transfer';

export interface QuestionExposureRecord {
  questionId: string;
  questionVersion: number;
  assessmentId: string;
  learnerId: string;
  exposureType: ExposureContextType;
  exposedAt: number;
  integrityStatus: QuestionIntegrityStatus;
}

export interface QuestionIntegrityProfile {
  questionId: string;
  competencyIds: string[];
  cognitiveFamilyId: string;
  exposureCount: number;
  certificativeExposureCount: number;
  knownVariants: string[];
  integrityStatus: QuestionIntegrityStatus;
  quarantineReason?: string;
}

export type AssistanceConditionMode =
  | 'no_assistance'
  | 'documents_allowed'
  | 'calculator_allowed'
  | 'ai_assisted'
  | 'collaborative'
  | 'practical_simulation';

export interface AssessmentConditionProfile {
  mode: AssistanceConditionMode;
  declaredByLearner: boolean;
  verifiedByPlatform: boolean;
  allowedResourcesNote: string;
  interpretationLabel: string;
}

export const CONDITION_MODE_LABELS: Record<AssistanceConditionMode, string> = {
  no_assistance: 'Sans assistance (maîtrise autonome)',
  documents_allowed: 'Documents autorisés',
  calculator_allowed: 'Calculatrice autorisée',
  ai_assisted: 'Assistance IA autorisée (capacité instrumentée)',
  collaborative: 'Travail collaboratif',
  practical_simulation: 'Simulation pratique encadrée',
};

function tokenizeNormalized(text: string): Set<string> {
  const cleaned = String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');
  return new Set(
    cleaned
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !['dans', 'pour', 'avec', 'plus', 'quel', 'quelle', 'cette'].includes(w))
  );
}

/**
 * Détection multi-niveaux de similarité cognitive (lexicale + structure + compétence)
 * pour repérer des variantes reformulées qui sollicitent exactement le même raisonnement.
 */
export function computeCognitiveSimilarity(
  a: { text: string; competencyId: string; methodSignature?: string },
  b: { text: string; competencyId: string; methodSignature?: string }
): { score: number; sameCognitiveFamily: boolean; reason: string } {
  const ta = tokenizeNormalized(a.text);
  const tb = tokenizeNormalized(b.text);
  const intersection = [...ta].filter((w) => tb.has(w)).length;
  const union = new Set([...ta, ...tb]).size || 1;
  const lexical = intersection / union;
  const sameCompetency = a.competencyId === b.competencyId ? 1 : 0;
  const sameMethod =
    a.methodSignature && b.methodSignature && a.methodSignature === b.methodSignature ? 1 : 0;
  const score = Math.round((lexical * 0.4 + sameCompetency * 0.3 + sameMethod * 0.3) * 100) / 100;
  const sameCognitiveFamily = sameMethod === 1 || (sameCompetency === 1 && lexical >= 0.45);
  return {
    score,
    sameCognitiveFamily,
    reason: sameCognitiveFamily
      ? 'Compétence et structure cognitive similaires détectées (variante probable).'
      : 'Questions suffisamment distinctes.',
  };
}

export function canSelectQuestionForAssessment(
  profile: QuestionIntegrityProfile,
  exposureType: ExposureContextType,
  thresholds: { maxCertificative?: number; maxTotalMonitor?: number } = {}
): { allowed: boolean; status: QuestionIntegrityStatus; reason: string } {
  const maxCert = thresholds.maxCertificative ?? 12;
  const maxMonitor = thresholds.maxTotalMonitor ?? 25;

  if (profile.integrityStatus === 'quarantined' || profile.integrityStatus === 'retired') {
    if (exposureType === 'certificative') {
      return {
        allowed: false,
        status: profile.integrityStatus,
        reason: 'Question mise en quarantaine/retirée : exclue des examens certificatifs (historique conservé).',
      };
    }
    return {
      allowed: profile.integrityStatus === 'quarantined',
      status: profile.integrityStatus,
      reason:
        profile.integrityStatus === 'retired'
          ? 'Question retirée définitivement.'
          : 'Utilisable uniquement en révision formative, pas en examen certificatif.',
    };
  }
  if (exposureType === 'certificative' && profile.certificativeExposureCount >= maxCert) {
    return {
      allowed: false,
      status: 'quarantined',
      reason: `Seuil d’exposition certificative atteint (${profile.certificativeExposureCount}/${maxCert}).`,
    };
  }
  if (profile.exposureCount >= maxMonitor) {
    return {
      allowed: true,
      status: 'monitor',
      reason: 'Question très exposée : maintenue sous surveillance.',
    };
  }
  return {
    allowed: true,
    status: profile.integrityStatus,
    reason: 'Question disponible et intègre.',
  };
}

export function describeConditionProfile(
  mode: AssistanceConditionMode,
  verifiedByPlatform: boolean
): AssessmentConditionProfile {
  return {
    mode,
    declaredByLearner: !verifiedByPlatform,
    verifiedByPlatform,
    allowedResourcesNote: CONDITION_MODE_LABELS[mode],
    interpretationLabel:
      mode === 'no_assistance'
        ? verifiedByPlatform
          ? 'Maîtrise autonome vérifiée.'
          : 'Autonomie déclarée (non vérifiée techniquement).'
        : 'Réussite obtenue en contexte assisté ou instrumenté (distincte d’une maîtrise autonome nue).',
  };
}
