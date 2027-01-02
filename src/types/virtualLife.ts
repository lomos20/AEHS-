export interface SkillsState {
  langage: number;
  logique: number;
  economie: number;
  social: number;
}

export interface LifeJournalEntry {
  id: string;
  age: number;
  day: number;
  stageTitle: string;
  text: string;
}

export type CareerTrack = '' | 'salarie' | 'entrepreneur' | 'homme_etat';

export type ThemePreference = 'light' | 'dark';

export type LearningTrack = 'standard' | 'renforce' | 'accelere';

export type MasteryStatus =
  | 'non_etudie'
  | 'en_cours'
  | 'comprehension'
  | 'maitrise'
  | 'memorie_durable';

export interface CompetencyMasteryRecord {
  competencyId: string;
  status: MasteryStatus;
  successRate: number;
  averageResolutionSeconds: number;
  explanationScore: number;
  applicationScore: number;
  forgetResistanceScore: number;
  novelProblemScore: number;
  lastUpdatedAtIso: string;
  dueReviewAtIso?: string;
  attempts: number;
}

export interface CognitiveProfile {
  memoire: number;
  logique: number;
  communication: number;
  leadership: number;
  creativite: number;
  capaciteFinanciere: number;
  capaciteEntrepreneuriale: number;
  lastSummary?: string;
}

export interface ReputationIndices {
  academique: number;
  entrepreneurial: number;
  leadership: number;
  ethique: number;
}

export interface AccessibilityPrefs {
  dyslexiaMode: boolean;
  colorblindMode: boolean;
  lowDataMode: boolean;
  falcMode: boolean;
  fontScale: 'normal' | 'large' | 'xlarge';
  preferredLanguage: 'fr' | 'en' | 'ln' | 'sw';
}

export interface NotebookNote {
  id: string;
  courseId: string;
  title: string;
  content: string;
  tags: string[];
  updatedAtMs: number;
}

export interface CurriculumEnrichment {
  id: string;
  title: string;
  sourceFileName: string;
  targetStageId: string;
  targetCourseId: string;
  bloomLevel: string;
  summary: string;
  keyAdditions: string[];
  practicePrompt: string;
  beforeAfterReason: string;
  validationStatus: 'Brouillon' | 'En verification' | 'Valide' | 'Publie';
  createdAtMs: number;
}

export type ConfidenceLevel = 'maitrise' | 'hesite' | 'ne_sais_pas';

export interface WeeklyQuestStats {
  weekKey: string;
  sessionsCount: number;
  mockExamsCount: number;
  simulatorCasesCount: number;
}

export interface MemoryReviewItem {
  id: string;
  courseId: string;
  courseName: string;
  stageTitle: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  nextReviewDay: number;
  intervalDays: number;
  masteryLevel: number;
  leitnerBox?: 1 | 2 | 3 | 4 | 5;
  lastConfidence?: ConfidenceLevel;
  highConfidenceMistake?: boolean;
  lastReviewedDateKey?: string;
  lastResult?: 'correct' | 'wrong';
  sm2EaseFactor?: number;
  sm2Repetitions?: number;
  retentionScore?: number;
  skillId?: string;
  misconceptionId?: string;
}

export interface WeeklyQuizResultItem {
  id: string;
  completedAt: number;
  stageTitle: string;
  scorePct: number;
  questionsCount: number;
}

export interface EnterpriseSimState {
  companyName: string;
  sector: string;
  month: number;
  cashCdf: number;
  equityCdf: number;
  debtCdf: number;
  monthlyRevenueCdf: number;
  monthlyCostCdf: number;
  employeesCount: number;
  taxComplianceScore: number;
  reputationScore: number;
  lastEventSummary: string;
  templateId?: string;
  employeeRole?: string;
  isBankrupt?: boolean;
}

export type MandatoryCycleLabel = 'J+1' | 'J+3' | 'J+7' | 'J+30';

export interface MandatoryChallengeState {
  active: boolean;
  cycleLabel: MandatoryCycleLabel;
  failureCount: number;
  attemptSeed: number;
  failedCourseIds: string[];
  failedCourseNames: string[];
  failedStageIds: string[];
  mustReviseCourseId?: string;
  revisionConfirmed: boolean;
  lastScorePct?: number;
  consequencesLog: string[];
  triggeredDay: number;
}

export interface FocusModeStats {
  totalFocusSeconds: number;
  bonusesEarned: number;
  penaltiesCount: number;
  distractionsCount: number;
}

export interface VirtualLifeState {
  learnerName: string;
  username?: string;
  birthDate?: string;
  realAgeYears?: number;
  registrationAgeYears?: number;
  isMinorProtected?: boolean;
  bio: string;
  photoUrl: string;
  coverPhotoUrl?: string;
  coverTheme?: string;
  school?: string;
  headline: string;
  location: string;
  linkedinUrl: string;
  themePreference: ThemePreference;
  startingAge: 2 | 3;
  age: number;
  schoolYear: number;
  virtualDay: number;
  dailyEnergy: number;
  timeZone?: string;
  lastRealDateKey?: string;
  currentStageId: string;
  chosenOption: string;
  careerTrack: CareerTrack;
  learningTrack?: LearningTrack;
  initialDiagnosticDone?: boolean;
  initialDiagnosticScore?: number;
  portfolioOptIn?: boolean;
  aehsCoins?: number;
  reputationIndices?: ReputationIndices;
  cognitiveProfile?: CognitiveProfile;
  masteryByCourse?: Record<string, MasteryStatus>;
  competencyMastery?: Record<string, CompetencyMasteryRecord>;
  accessibilityPrefs?: AccessibilityPrefs;
  interfaceProfile?: {
    current: {
      navigationLayout: 'bottom' | 'sidebar';
      contentDensity: 'comfortable' | 'compact';
      textScale: 'normal' | 'large' | 'extra-large';
      reducedMotion: boolean;
      preferredView: 'list' | 'grid';
      profileVersion: number;
    };
    previous?: {
      navigationLayout: 'bottom' | 'sidebar';
      contentDensity: 'comfortable' | 'compact';
      textScale: 'normal' | 'large' | 'extra-large';
      reducedMotion: boolean;
      preferredView: 'list' | 'grid';
      profileVersion: number;
    };
    updatedAt: number;
  };
  notebookNotes?: NotebookNote[];
  curriculumEnrichments?: CurriculumEnrichment[];
  unlockedStageIds: string[];
  completedSessionIds: string[];
  completedCourseIds: string[];
  completedPracticeIds: string[];
  completedWorkshopIds: string[];
  passedJuryStageIds: string[];
  completedTutorialStepIds?: string[];
  completedPrepTrainingIds?: string[];
  wealthMilestonesCompleted?: string[];
  skills: SkillsState;
  memoryReviews: MemoryReviewItem[];
  mandatoryChallengeState?: MandatoryChallengeState;
  focusStats?: FocusModeStats;
  enterprise: EnterpriseSimState;
  activeEnterpriseId?: string;
  enterprisePortfolio?: Record<string, EnterpriseSimState>;
  leaderboardOptIn: boolean;
  eloquencePassedModes: string[];
  lastWeeklyQuizAt: number;
  weeklyQuizzesCompleted: number;
  weeklyQuizHistory: WeeklyQuizResultItem[];
  xpPoints?: number;
  xpPenaltyLog?: Array<{
    id: string;
    reasonCode: string;
    label: string;
    amountXp: number;
    detail: string;
    createdAtIso: string;
  }>;
  lastXpPenaltyDayKey?: string;
  activeAppSeconds?: number;
  activeDateKeys?: string[];
  skillSuccessDates?: Record<string, string[]>;
  weeklyQuestStats?: WeeklyQuestStats;
  earnedSkillBadges?: string[];
  studyCadence?: {
    sessionsPerWeek: 3 | 4 | 5;
    minutesPerSession: 25 | 30 | 35 | 40 | 45;
    remindersEnabled: boolean;
    preferredDays: string[];
  };
  justifiedPause?: {
    active: boolean;
    reason: 'travail' | 'sante' | 'famille' | 'examens_externes' | 'autre';
    note: string;
    startedAtIso: string;
    untilIso: string;
  };
  progressionRecords?: ProgressionRecordsMeta;
  stageIntuitionResults?: Record<string, StageIntuitionRecord>;
  journal: LifeJournalEntry[];
}

export interface JuryMemberScores {
  president: number;
  rapporteur: number;
  specialiste?: number;
  critique?: number;
  examinateur?: number;
}

export interface JuryMemberReactions {
  president: string;
  rapporteur: string;
  specialiste?: string;
  critique?: string;
  examinateur?: string;
}

export interface JuryTranscriptTurn {
  speaker: string;
  role: 'jury' | 'candidate';
  memberKey?: 'president' | 'rapporteur' | 'specialiste' | 'critique' | 'examinateur';
  text: string;
  scoreOn20?: number | null;
  reactions?: JuryMemberReactions;
}

export interface JuryArchiveRecord {
  stageId: string;
  stageTitle: string;
  juryTitle: string;
  passed: boolean;
  finalScoreOn20: number;
  passingThreshold: number;
  maxRounds: number;
  attemptsCount: number;
  completedAtIso: string;
  memberScores: JuryMemberScores;
  memberReactions: JuryMemberReactions;
  verdictSummary: string;
  corrections: string[];
  coachingPlan?: string[];
  transcript: JuryTranscriptTurn[];
}

export interface StagePenaltyRecord {
  id: string;
  stageId: string;
  type: 'jury_fail' | 'jury_abandon' | 'exam_fail' | 'mandatory_revision_fail' | 'quiz_fail';
  pointsPenalty: number;
  energyPenalty: number;
  reason: string;
  createdAtIso: string;
}

export interface DemotionEventRecord {
  id: string;
  fromStageId: string;
  fromStageTitle: string;
  toStageId: string;
  toStageTitle: string;
  tier: 'standard' | 'severe' | 'admin_decision';
  inefficiencyPointsAtDemotion: number;
  triggeredCriteria: string[];
  reason: string;
  triggeredBy: 'system_rules' | 'admin';
  actorEmail?: string;
  createdAtIso: string;
}

export interface WeeklyAutoReportEntry {
  weekKey: string;
  generatedAtIso: string;
  stageId: string;
  stageTitle: string;
  sessionsCompleted: number;
  coursesCompleted: number;
  practicesCompleted: number;
  penaltiesCount: number;
  autoDifficulty: string;
  summary: string;
  nextPriority: string;
}

export interface ProgressionRecordsMeta {
  juryRecordsByStage?: Record<string, JuryArchiveRecord>;
  juryAttemptsByStage?: Record<string, number>;
  pendingEntryDiagnosticStageId?: string;
  completedEntryDiagnosticStageIds?: string[];
  entryDiagnosticScores?: Record<string, number>;
  stagePenalties?: StagePenaltyRecord[];
  inefficiencyPoints?: number;
  consecutiveFailures?: number;
  demotionHistory?: DemotionEventRecord[];
  historicalValidatedStageIds?: string[];
  completedAdminPrepIds?: string[];
  lastDemotionAlert?: {
    id: string;
    fromStageId: string;
    toStageId: string;
    tier: 'warning' | 'standard' | 'severe' | 'admin_decision';
    reason: string;
    createdAtIso: string;
  } | null;
  weeklyAutoReports?: WeeklyAutoReportEntry[];
  lastAutoWeekKey?: string;
}

export interface PublicCertificateRecord {
  certCode: string;
  ownerUid: string;
  holderName: string;
  milestoneTitle: string;
  stageTitle: string;
  totalHours: number;
  issuedYear: number;
  issuedAtIso?: string;
  signatureHash?: string;
  isInternalAttestation?: boolean;
}

export interface LeaderboardEntry {
  uid: string;
  optIn: boolean;
  displayName: string;
  username?: string;
  photoUrl: string;
  currentStageTitle: string;
  stageOrder: number;
  totalHours: number;
  juriesPassed: number;
  weeklyQuizzesPassed: number;
  lastMilestone: string;
  meritScore: number;
}

export interface LiveMilestoneRecord {
  id: string;
  uid: string;
  displayName: string;
  stageTitle: string;
  summary: string;
  category: 'promotion' | 'weekly_quiz' | 'jury' | 'enterprise' | 'eloquence' | 'study';
  createdAtMs: number;
}

export interface UserPresenceRecord {
  uid: string;
  displayLabel: string;
  username: string;
  isMinor: boolean;
  isOnline: boolean;
  stageTitle: string;
  lastSeenAtMs: number;
  disconnectedAtMs: number;
  sessionStartedAtMs: number;
}

export interface EnterpriseRankingRecord {
  id: string;
  ownerUid: string;
  ownerName: string;
  companyName: string;
  sector: string;
  performanceScore: number;
  cashCdf: number;
  equityCdf: number;
  monthlyRevenueCdf: number;
  employeesCount: number;
  taxComplianceScore: number;
  reputationScore: number;
  isBankrupt: boolean;
  updatedAtMs: number;
}

export interface RepublicRoleRecord {
  roleId: string;
  roleTitle: string;
  holderType: 'ai' | 'user';
  holderUid: string;
  holderUsername: string;
  holderName: string;
  recommendedByUsername: string;
  competenceScore: number;
  lastPolicySummary: string;
  updatedAtMs: number;
}

export interface CurriculumProposalRecord {
  id: string;
  authorUid: string;
  authorName: string;
  title: string;
  targetStageId: string;
  targetCourseId: string;
  summary: string;
  bloomLevel: string;
  beforeAfterReason: string;
  status: 'Brouillon' | 'En verification' | 'Valide' | 'Publie';
  createdAtMs: number;
}

export interface SupportClaimRecord {
  id: string;
  uid: string;
  authorName: string;
  category: 'note_jury' | 'contenu_cours' | 'bug_technique' | 'suggestion';
  subject: string;
  description: string;
  aiResolution: string;
  status: 'En traitement IA' | 'Resolu par IA';
  createdAtMs: number;
}

export interface PublicPortfolioRecord {
  username: string;
  ownerUid: string;
  displayName: string;
  headline: string;
  location: string;
  currentStageTitle: string;
  totalHours: number;
  aehsCoins: number;
  tierLabel: string;
  reputationIndices: ReputationIndices;
  enterpriseCount: number;
  attestedStages: string[];
  isMinor: boolean;
  optIn: boolean;
  updatedAtMs: number;
}

export interface StageIntuitionRecord {
  stageId: string;
  stageTitle: string;
  scorePct: number;
  deterministicScorePct: number;
  aiScorePct?: number;
  hybridMode: 'deterministic_only' | 'hybrid_deterministic_ai';
  xpAwarded: number;
  impactLabel: string;
  impactSummary: string;
  aiSummary?: string;
  answers: Record<string, string>;
  unlocked: boolean;
  completedAtIso: string;
}
