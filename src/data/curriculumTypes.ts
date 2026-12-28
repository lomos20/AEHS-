export type SkillDomain = 'langage' | 'logique' | 'economie' | 'social';

export type SimType =
  | 'sensory'
  | 'counting'
  | 'reading'
  | 'pocket_money'
  | 'budget'
  | 'accounting'
  | 'finance'
  | 'tax'
  | 'bureau_excel'
  | 'math_analysis'
  | 'math_fin'
  | 'hr_payroll'
  | 'production_ro'
  | 'marketing'
  | 'project_gantt'
  | 'law_case'
  | 'survey_stats'
  | 'entrepreneurship'
  | 'macro_policy'
  | 'thesis_defense'
  | 'general';

export interface PracticeScenario {
  roleTitle: string;
  companyContext: string;
  taskPrompt: string;
  inputType: 'number' | 'choice' | 'text';
  inputLabel: string;
  unit?: string;
  options?: string[];
  expectedNumber?: number;
  tolerance?: number;
  expectedOptionIndex?: number;
  keywords?: string[];
  stepByStepHint: string;
}

export interface DetailedLectureSection {
  title: string;
  subtitle?: string;
  content: string;
  keyPoints?: string[];
  formulaOrRule?: string;
  exampleBox?: string;
}

export interface LessonExercise {
  id: string;
  type: 'concept' | 'calcul' | 'analyse' | 'piege';
  typeLabel: string;
  difficulty: 'Fondamental' | 'Approfondi' | 'Excellence & Blocus';
  question: string;
  contextPrompt?: string;
  options: string[];
  correctIndex: number;
  itemFormat?: 'single' | 'tf_just';
  tfJust?: {
    statementIsTrue: boolean;
    justifications: Array<{
      id: string;
      text: string;
      correct: boolean;
      feedback?: string;
    }>;
  };
  explanation: string;
  detailedResolution?: string;
  corePrinciple?: string;
  trapBreakdown?: string;
  memoryAnchor?: string;
}

export interface DetailedLectureNotes {
  introduction: string;
  sections: DetailedLectureSection[];
  lexique?: { term: string; definition: string }[];
  pitfallsToAvoid?: string[];
  blocusReviewQuestions?: string[];
}

export interface LessonSession {
  id: string;
  title: string;
  durationHours: number;
  objective: string;
  socraticHook?: string;
  lessonBody: string;
  concreteExample: string;
  feynmanPrompt?: string;
  checkQuestion: string;
  checkOptions: string[];
  correctIndex: number;
  checkExplanation: string;
  detailedLectureNotes?: DetailedLectureNotes;
  drillExercises?: LessonExercise[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty?: 'base' | 'intermediaire' | 'avance';
  isDynamicIQ?: boolean;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  totalHours: number;
  skillDomain: SkillDomain;
  semester?: 1 | 2;
  optionTag?: string;
  description: string;
  simType: SimType;
  keyTopics: string[];
  prerequisites?: string[];
  practiceScenario?: PracticeScenario;
  sessions: LessonSession[];
  quizQuestions: QuizQuestion[];
}

export interface StageWorkshop {
  id: string;
  typeLabel?: string;
  title: string;
  location: string;
  description: string;
  situation: string;
  tasks: string[];
  reflectionPrompt: string;
}

export interface AcademicStage {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  category: 'maternelle' | 'primaire' | 'secondaire' | 'universite' | 'carriere';
  ageLabel: string;
  nextAge: number;
  years: string;
  image: string;
  teacherTitle: string;
  totalHours: number;
  description: string;
  milestoneTitle: string;
  curriculumTrackId?: string;
  requiresOptionChoice?: boolean;
  hasJuryDefense?: boolean;
  juryTitle?: string;
  juryTopicPrompt?: string;
  iqTimerSeconds?: number;
  courses: Course[];
  workshop: StageWorkshop;
  passageExamQuestions: QuizQuestion[];
}

export interface SecondaryOption {
  id: string;
  title: string;
  subtitle: string;
  crossCourses: string[];
}

export interface BeyondMission {
  id: string;
  categoryLabel: string;
  title: string;
  institution: string;
  difficulty: string;
  description: string;
  situation: string;
  deliverables: string[];
  reflectionPrompt: string;
  supportsLiveJury?: boolean;
}
