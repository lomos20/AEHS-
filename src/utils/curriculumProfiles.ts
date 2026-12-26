import type { AcademicStage, Course } from '../data/curriculumTypes';

export type CurriculumMasteryStatus =
  | 'non_etudie'
  | 'en_cours'
  | 'comprehension'
  | 'maitrise'
  | 'memorie_durable';

export interface CurriculumProfile {
  stageId: string;
  version: string;
  title: string;
  disclaimer: string;
  prerequisites: string[];
  learningObjectives: string[];
  indicativeHours: number;
  courseCount: number;
  sessionCount: number;
  assessments: string[];
  passageCriteria: string[];
  subjects: Array<{ id: string; name: string; code: string; hours: number; sessions: number }>;
}

export function buildCurriculumProfile(stage: AcademicStage): CurriculumProfile {
  const prerequisites =
    stage.order <= 1
      ? ['Aucun prérequis académique formel']
      : [
          `Acquis validés du palier ${stage.order - 1}`,
          'Compétences essentielles du parcours précédent',
        ];

  const learningObjectives = stage.courses
    .flatMap((course) => course.keyTopics)
    .slice(0, 8);

  if (learningObjectives.length === 0) {
    learningObjectives.push(stage.description);
  }

  return {
    stageId: stage.id,
    version: 'AEHS-PROGRAMME-1.0',
    title: stage.title,
    disclaimer:
      'Programme pédagogique propre à l’académie AEHS. Cette fiche ne vaut pas automatiquement une équivalence officielle ou une certification externe.',
    prerequisites,
    learningObjectives,
    indicativeHours: stage.totalHours,
    courseCount: stage.courses.length,
    sessionCount: stage.courses.reduce((total, course) => total + course.sessions.length, 0),
    assessments: [
      'Quiz de compréhension',
      'Exercices d’application',
      'Contrôle continu',
      'Interrogation écrite',
      'Évaluation orale',
      'Examen pratique',
      'Examen de passage',
    ],
    passageCriteria: [
      'Réussite des cours obligatoires',
      'Exercices d’application validés',
      'Évaluation de passage conforme au seuil AEHS',
      'Révisions des erreurs persistantes',
      'Validation finale humaine pour toute certification',
    ],
    subjects: stage.courses.map((course: Course) => ({
      id: course.id,
      name: course.name,
      code: course.code,
      hours: course.totalHours,
      sessions: course.sessions.length,
    })),
  };
}
