import React, { useState, useEffect, useRef } from 'react';
import { User } from 'firebase/auth';
import {
  applyInterfacePreferencesToDom,
  loadInterfaceProfile,
  mapFontScaleToTextScale,
  mapTextScaleToFontScale,
  mergeInterfaceProfiles,
  saveInterfaceProfileLocal,
  type StoredInterfaceProfile,
} from './utils/interfacePreferences';
import {
  ACADEMIC_STAGES,
  Course,
} from './data/curriculumData';
import { TUTORIAL_PROJECTS } from './data/tutorialProjectsData';
import {
  VirtualLifeState,
  LifeJournalEntry,
  CareerTrack,
  ThemePreference,
  MemoryReviewItem,
  EnterpriseSimState,
  WeeklyQuizResultItem,
  LearningTrack,
  CognitiveProfile,
  AccessibilityPrefs,
  NotebookNote,
  CurriculumEnrichment,
  MasteryStatus,
  MandatoryChallengeState,
  MandatoryCycleLabel,
  UserPresenceRecord,
  JuryArchiveRecord,
  StagePenaltyRecord,
  WeeklyAutoReportEntry,
  StageIntuitionRecord,
  ProgressionRecordsMeta,
} from './types/virtualLife';
import {
  auth,
  subscribeAuth,
  signInWithGooglePopup,
  signInWithGoogleRedirect,
  consumeGoogleRedirectResult,
  isRunningInIframe,
  signOutUser,
  signUpWithEmailPassword,
  signInWithEmailPassword,
  requestPasswordResetEmail,
  parseEmailPasswordAuthError,
  isEmailProviderDisabledError,
  resendVerificationEmail,
  refreshCurrentUserVerification,
  sanitizeUsername,
  loadCloudLife,
  createCloudLife,
  updateCloudLifeFields,
  addCloudJournalEntry,
  sanitizePhotoUrl,
  sanitizeLinkedinUrl,
  createDefaultEnterprise,
  sanitizeEnterprise,
  sanitizeEnterprisePortfolio,
  sanitizeActiveEnterpriseId,
  sanitizeCompletedTutorialSteps,
  syncLeaderboardEntry,
  publishLiveMilestone,
  parseGoogleAuthError,
  reserveUniqueUsername,
  upsertUserPresence,
  fetchAllUserPresence,
  subscribeUserPresence,
  defaultAccessibilityPrefs,
  defaultCognitiveProfile,
  defaultReputationIndices,
  AEHS_SCRATCH_VERSION,
} from './firebase';
import {
  applyXpPenalty,
  computeExamFailurePenalty,
  evaluateDailyXpDecay,
} from './engine/xpPenaltyEngine';
import { createEnterpriseFromTemplate } from './data/enterpriseTemplates';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { SectionErrorBoundary } from './components/ErrorBoundary';
const LandingPage = lazyWithRetry(() => import('./components/LandingPage').then((m) => ({ default: m.LandingPage })));
const OnboardingScreen = lazyWithRetry(() => import('./components/OnboardingScreen').then((m) => ({ default: m.OnboardingScreen })));
const ClassroomStudio = lazyWithRetry(() => import('./components/ClassroomStudio').then((m) => ({ default: m.ClassroomStudio })));
import type { LiveJuryLaunchConfig } from './components/InternshipsHub';
import { SecurityShield } from './components/SecurityShield';
import { SafeLazyBoundary } from './components/SafeLazyBoundary';
import { useI18n } from './contexts/I18nContext';
import {
  detectNewlyCompatibleOpportunities,
  NewlyUnlockedOpportunity,
} from './utils/competencyGating';
import {
  computeStreakXpMultiplier,
  evaluateWeeklyStreakWithGrace,
  getCurrentIsoWeekKey,
  isLeaderboardAllowedForStage,
} from './utils/spiralEngine';
import {
  buildSmartStudyReminder,
  dispatchBrowserReminderOncePerDay,
  syncSmartPushReminderToServer,
} from './utils/pushReminders';
import { syncCompetencyProgress } from './utils/learnerRecordSync';
import {
  applyDemotionToLifeState,
  evaluateInefficiencyStatus,
  type DemotionTriggerSource,
} from './config/stageDemotionRules';
import { maskEmailForDisplay } from './utils/safetyGuards';
import type { EloquenceMode } from './components/EloquenceArenaModal';
import { isPresenceOnline } from './utils/presence';
import { OfflineIndicator } from './components/PWAInstallBanner';
import type { ProfessionalToolTab } from './components/ProfessionalToolsHub';
import type { CareerTab } from './components/CareerAndJobsHub';
import type { LabTab } from './components/LabsAndGroupHub';
const AccessibilityDrawer = lazyWithRetry(() => import('./components/AccessibilityDrawer').then((m) => ({ default: m.AccessibilityDrawer })));
const TopHeader = lazyWithRetry(() => import('./components/TopHeader').then((m) => ({ default: m.TopHeader })));
import { BrandLogo } from './components/BrandLogo';
const MobileNavigation = lazyWithRetry(() => import('./components/MobileNavigation').then((m) => ({ default: m.MobileNavigation })));
const PrivacyConsentBanner = lazyWithRetry(() => import('./components/PrivacyConsentBanner').then((m) => ({ default: m.PrivacyConsentBanner })));
const LearningFeedbackPrompt = lazyWithRetry(() => import('./components/LearningFeedbackPrompt').then((m) => ({ default: m.LearningFeedbackPrompt })));
const DesktopSidebar = lazyWithRetry(() => import('./components/DesktopSidebar').then((m) => ({ default: m.DesktopSidebar })));
const GlobalSearch = lazyWithRetry(() => import('./components/GlobalSearch').then((m) => ({ default: m.GlobalSearch })));
const NotificationCenter = lazyWithRetry(() => import('./components/NotificationCenter').then((m) => ({ default: m.NotificationCenter })));
import type { AcademicNotificationItem } from './components/NotificationCenter';
import {
  loadNotificationState,
  loadStoredInboxEvents,
  saveNotificationState,
  type PersistedNotificationState,
  type StoredInboxEvent,
} from './utils/notificationInbox';
const HomeDashboard = lazyWithRetry(() => import('./components/HomeDashboard').then((m) => ({ default: m.HomeDashboard })));
const StudyHubView = lazyWithRetry(() => import('./components/StudyHubView').then((m) => ({ default: m.StudyHubView })));
const ChallengesHub = lazyWithRetry(() => import('./components/ChallengesHub').then((m) => ({ default: m.ChallengesHub })));
const ExploreServicesHub = lazyWithRetry(() => import('./components/ExploreServicesHub').then((m) => ({ default: m.ExploreServicesHub })));
const AiCoachTab = lazyWithRetry(() => import('./components/AiCoachTab').then((m) => ({ default: m.AiCoachTab })));

const StageTransitionExam = lazyWithRetry(() => import('./components/StageTransitionExam').then((m) => ({ default: m.StageTransitionExam })));
const InternshipsHub = lazyWithRetry(() => import('./components/InternshipsHub').then((m) => ({ default: m.InternshipsHub })));
const ProfileModal = lazyWithRetry(() => import('./components/ProfileModal').then((m) => ({ default: m.ProfileModal })));
const SocialMediaHub = lazyWithRetry(() => import('./components/SocialMediaHub').then((m) => ({ default: m.SocialMediaHub })));
import { SpatialModeProvider } from './contexts/SpatialModeContext';
import {
  isGameSoundMuted,
  toggleGameSoundMuted,
} from './utils/gameSoundEngine';
const ArcadeLeaderboardModal = lazyWithRetry(() => import('./components/arcade/ArcadeLeaderboardModal').then((m) => ({ default: m.ArcadeLeaderboardModal })));
const LiveJuryModal = lazyWithRetry(() => import('./components/LiveJuryModal').then((m) => ({ default: m.LiveJuryModal })));
const SpacedRepetitionModal = lazyWithRetry(() => import('./components/SpacedRepetitionModal').then((m) => ({ default: m.SpacedRepetitionModal })));
const EnterpriseSimulator = lazyWithRetry(() => import('./components/EnterpriseSimulator').then((m) => ({ default: m.EnterpriseSimulator })));
const EloquenceArenaModal = lazyWithRetry(() => import('./components/EloquenceArenaModal').then((m) => ({ default: m.EloquenceArenaModal })));
const HonorsAndVerifyModal = lazyWithRetry(() => import('./components/HonorsAndVerifyModal').then((m) => ({ default: m.HonorsAndVerifyModal })));
const MembersDirectoryModal = lazyWithRetry(() => import('./components/MembersDirectoryModal').then((m) => ({ default: m.MembersDirectoryModal })));
const WeeklyBrainQuizModal = lazyWithRetry(() => import('./components/WeeklyBrainQuizModal').then((m) => ({ default: m.WeeklyBrainQuizModal })));
const CurriculumAuditModal = lazyWithRetry(() => import('./components/CurriculumAuditModal').then((m) => ({ default: m.CurriculumAuditModal })));
const ProfessionalToolsHub = lazyWithRetry(() => import('./components/ProfessionalToolsHub').then((m) => ({ default: m.ProfessionalToolsHub })));
const LibraryAndDocsHub = lazyWithRetry(() => import('./components/LibraryAndDocsHub').then((m) => ({ default: m.LibraryAndDocsHub })));
const CareerAndJobsHub = lazyWithRetry(() => import('./components/CareerAndJobsHub').then((m) => ({ default: m.CareerAndJobsHub })));
const VirtualRepublicHub = lazyWithRetry(() => import('./components/VirtualRepublicHub').then((m) => ({ default: m.VirtualRepublicHub })));
const LabsAndGroupHub = lazyWithRetry(() => import('./components/LabsAndGroupHub').then((m) => ({ default: m.LabsAndGroupHub })));
const DirectorAndAnalyticsModal = lazyWithRetry(() => import('./components/DirectorAndAnalyticsModal').then((m) => ({ default: m.DirectorAndAnalyticsModal })));
const InitialDiagnosticModal = lazyWithRetry(() => import('./components/InitialDiagnosticModal').then((m) => ({ default: m.InitialDiagnosticModal })));
const AdminEconomyDashboard = lazyWithRetry(() => import('./components/AdminEconomyDashboard').then((m) => ({ default: m.AdminEconomyDashboard })));
const AdminCentralPortal = lazyWithRetry(() => import('./components/AdminCentralPortal').then((m) => ({ default: m.AdminCentralPortal })));
const AiVisionUploadModal = lazyWithRetry(() => import('./components/AiVisionUploadModal').then((m) => ({ default: m.AiVisionUploadModal })));
const VirtualStudyCoworkingModal = lazyWithRetry(() => import('./components/VirtualStudyCoworkingModal').then((m) => ({ default: m.VirtualStudyCoworkingModal })));
const InteractiveTourModal = lazyWithRetry(() => import('./components/InteractiveTourModal').then((m) => ({ default: m.InteractiveTourModal })));
const AboutAndFeedbackModal = lazyWithRetry(() => import('./components/AboutAndFeedbackModal').then((m) => ({ default: m.AboutAndFeedbackModal })));
const IntegratedLearningPassportHub = lazyWithRetry(() => import('./components/IntegratedLearningPassportHub').then((m) => ({ default: m.IntegratedLearningPassportHub })));
import {
  PrimaryTabId,
  StudySubView,
  ResourceSubTab,
  PlusServiceRoute,
  ServiceActionId,
  checkCourseSequentialAccess,
  checkResourceSubTabAccess,
  checkServiceAccess,
  isCourseValidated,
  sanitizeTabFromUrl,
  syncTabToUrl,
} from './config/navigationConfig';
import {
  AEHS_INITIAL_COINS,
  DEFAULT_ORDINARY_ENTITLEMENTS,
  isCoinsMintingEnabled,
  resolvePolicyCoinBalance,
  type ServerEntitlements,
} from './config/aehsEconomy';
import {
  clearAllOfflineCache,
  clearOfflineMutations,
  enqueueOfflineMutation,
  listOfflineMutations,
  resolveOfflineSyncConflicts,
  saveOfflineNotebook,
  saveOfflineStageCourses,
  subscribeServiceWorkerSyncTrigger,
} from './utils/offlineCache';
import {
  applyAutomaticDayRollover,
  detectUserTimeZone,
  getDateKeyInTimeZone,
  getRealTimeClockSummary,
} from './utils/realTimeCalendar';
import { Calendar, Sparkles, CheckCircle2, ChevronRight, X } from 'lucide-react';

const STORAGE_KEY_PREFIX = 'aehs_virtual_life_v3_';
const THEME_STORAGE_KEY = 'aehs_theme_v1';
const GUIDED_TOUR_DONE_KEY = 'aehs_guided_tour_done_v1';

function createInitialLife(
  name: string,
  startingAge: 2 | 3 = 2,
  bio = '',
  themePreference: ThemePreference = 'light',
  profileMeta?: {
    birthDate: string;
    realAgeYears: number;
    isMinorProtected: boolean;
    username: string;
  }
): VirtualLifeState {
  const firstStage = ACADEMIC_STAGES[0];
  const isMinor = Boolean(profileMeta?.isMinorProtected);
  const initialTz = detectUserTimeZone();
  const initialDateKey = getDateKeyInTimeZone(new Date(), initialTz);
  const enforcedStartAge: 2 = 2;
  return {
    learnerName: name.trim().slice(0, 80) || 'Jeune Apprenant',
    username: isMinor ? '' : (profileMeta?.username || ''),
    birthDate: profileMeta?.birthDate || '',
    realAgeYears: profileMeta?.realAgeYears ?? enforcedStartAge,
    registrationAgeYears: profileMeta?.realAgeYears ?? enforcedStartAge,
    isMinorProtected: isMinor,
    bio: bio.trim().slice(0, 400),
    photoUrl: '',
    coverPhotoUrl: '',
    coverTheme: 'cobalt',
    school: '',
    headline: '',
    location: 'Kinshasa, RDC',
    linkedinUrl: '',
    themePreference,
    startingAge: startingAge === 2 ? 2 : enforcedStartAge,
    age: enforcedStartAge,
    schoolYear: 1,
    virtualDay: 1,
    dailyEnergy: 100,
    timeZone: initialTz,
    lastRealDateKey: initialDateKey,
    currentStageId: firstStage.id,
    chosenOption: 'commerciale_egpme',
    careerTrack: '',
    learningTrack: 'standard',
    initialDiagnosticDone: false,
    portfolioOptIn: false,
    aehsCoins: AEHS_INITIAL_COINS,
    reputationIndices: defaultReputationIndices(),
    cognitiveProfile: defaultCognitiveProfile(),
    masteryByCourse: {},
    accessibilityPrefs: defaultAccessibilityPrefs(),
    notebookNotes: [],
    curriculumEnrichments: [],
    unlockedStageIds: [firstStage.id],
    completedSessionIds: [],
    completedCourseIds: [],
    completedPracticeIds: [],
    completedWorkshopIds: [],
    passedJuryStageIds: [],
    completedTutorialStepIds: [],
    completedPrepTrainingIds: [],
    wealthMilestonesCompleted: [],
    skills: {
      langage: 5,
      logique: 5,
      economie: 3,
      social: 5,
    },
    memoryReviews: [],
    enterprise: createEnterpriseFromTemplate('commerce_distrib', name),
    activeEnterpriseId: 'commerce_distrib',
    enterprisePortfolio: {
      commerce_distrib: createEnterpriseFromTemplate('commerce_distrib', name),
    },
    leaderboardOptIn: !isMinor,
    eloquencePassedModes: [],
    lastWeeklyQuizAt: Date.now(),
    weeklyQuizzesCompleted: 0,
    weeklyQuizHistory: [],
    journal: [
      {
        id: 'j_init',
        age: enforcedStartAge,
        day: 1,
        stageTitle: firstStage.title,
        text: `Première rentrée scolaire virtuelle à ${enforcedStartAge} ans en ${firstStage.title}. Tout commence par le mérite, l’observation, le partage et l’éveil progressif.`,
      },
    ],
  };
}

function normalizeLocalLife(raw: VirtualLifeState): VirtualLifeState {
  const activeId = sanitizeActiveEnterpriseId(raw.activeEnterpriseId);
  const fallbackEnt = raw.enterprise || createDefaultEnterprise(raw.learnerName);
  const portfolio = sanitizeEnterprisePortfolio(
    raw.enterprisePortfolio,
    activeId,
    fallbackEnt,
    raw.learnerName
  );
  const isMinor = Boolean(raw.isMinorProtected);
  return {
    ...raw,
    isMinorProtected: isMinor,
    username: isMinor ? '' : (raw.username || ''),
    leaderboardOptIn: isMinor ? false : raw.leaderboardOptIn,
    learningTrack: raw.learningTrack || 'standard',
    initialDiagnosticDone: Boolean(raw.initialDiagnosticDone),
    initialDiagnosticScore:
      typeof raw.initialDiagnosticScore === 'number' ? raw.initialDiagnosticScore : undefined,
    portfolioOptIn: isMinor ? false : Boolean(raw.portfolioOptIn),
    aehsCoins: resolvePolicyCoinBalance(raw.aehsCoins),
    reputationIndices: raw.reputationIndices || defaultReputationIndices(),
    cognitiveProfile: raw.cognitiveProfile || defaultCognitiveProfile(),
    masteryByCourse: raw.masteryByCourse || {},
    accessibilityPrefs: { ...defaultAccessibilityPrefs(), ...(raw.accessibilityPrefs || {}) },
    notebookNotes: Array.isArray(raw.notebookNotes) ? raw.notebookNotes : [],
    curriculumEnrichments: Array.isArray(raw.curriculumEnrichments) ? raw.curriculumEnrichments : [],
    completedTutorialStepIds: sanitizeCompletedTutorialSteps(raw.completedTutorialStepIds),
    completedPrepTrainingIds: Array.isArray(raw.completedPrepTrainingIds)
      ? raw.completedPrepTrainingIds.slice(0, 40)
      : [],
    wealthMilestonesCompleted: Array.isArray(raw.wealthMilestonesCompleted)
      ? raw.wealthMilestonesCompleted.slice(0, 40)
      : [],
    timeZone: raw.timeZone || detectUserTimeZone(),
    lastRealDateKey: raw.lastRealDateKey,
    activeEnterpriseId: activeId,
    enterprisePortfolio: portfolio,
    enterprise: portfolio[activeId] || fallbackEnt,
  };
}

let didScratchPurgeOnBoot = false;
function ensureScratchVersionLocal(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const v = localStorage.getItem('aehs_scratch_version');
    if (v !== AEHS_SCRATCH_VERSION) {
      localStorage.clear();
      localStorage.setItem('aehs_scratch_version', AEHS_SCRATCH_VERSION);
      didScratchPurgeOnBoot = true;
    }
  } catch {}
}

export default function App() {
  ensureScratchVersionLocal();

  const [theme, setTheme] = useState<ThemePreference>(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem(THEME_STORAGE_KEY) === 'dark'
        ? 'dark'
        : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    if (didScratchPurgeOnBoot) {
      didScratchPurgeOnBoot = false;
      clearAllOfflineCache().catch(() => {});
    }
  }, []);

  const [life, setLife] = useState<VirtualLifeState | null>(null);
  const lifeRef = useRef<VirtualLifeState | null>(life);
  useEffect(() => {
    lifeRef.current = life;
  }, [life]);

  const [viewState, setViewState] = useState<'landing' | 'onboarding' | 'app'>('landing');
  const [isAdminPortalRoute, setIsAdminPortalRoute] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return (
      window.location.pathname === '/admin' ||
      params.get('portal') === 'admin' ||
      Boolean(params.get('invite')?.trim())
    );
  });
  const isAdminPortalRouteRef = useRef<boolean>(isAdminPortalRoute);
  useEffect(() => {
    isAdminPortalRouteRef.current = isAdminPortalRoute;
  }, [isAdminPortalRoute]);
  const isAdminUrlActive = (): boolean => {
    if (isAdminPortalRouteRef.current) return true;
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return (
      window.location.pathname === '/admin' ||
      params.get('portal') === 'admin' ||
      Boolean(params.get('invite')?.trim())
    );
  };
  const [inviteTokenFromUrl, setInviteTokenFromUrl] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('invite')?.trim() || '';
  });
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const requestFreshIdToken = async (forceRefresh = false): Promise<string | null> => {
    try {
      const current = auth.currentUser || firebaseUser;
      return current ? await current.getIdToken(forceRefresh) : null;
    } catch {
      return null;
    }
  };
  // Strictly ephemeral server-verified entitlements (never stored in localStorage or Firestore)
  const [serverEntitlements, setServerEntitlements] = useState<ServerEntitlements>(
    DEFAULT_ORDINARY_ENTITLEMENTS
  );
  const [entitlementsLoading, setEntitlementsLoading] = useState(false);
  const [entitlementsError, setEntitlementsError] = useState<string | null>(null);
  const entitlementsReqIdRef = useRef(0);
  // Tous les comptes suivent exactement les mêmes verrous, paliers et règles.
  // Seul le plafond d'encaissement XP/Coins est levé côté serveur pour les 4 comptes autorisés.
  const founderUnlimited = false;
  const [authInitializing, setAuthInitializing] = useState(true);
  const [authTakingLong, setAuthTakingLong] = useState(false);
  const [authIntent, setAuthIntent] = useState<'login' | 'register' | null>(null);
  const authIntentRef = useRef<'login' | 'register' | null>(null);
  const [cloudLoadError, setCloudLoadError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authProviderDisabled, setAuthProviderDisabled] = useState(false);
  const [emailVerifyBusy, setEmailVerifyBusy] = useState(false);
  const [emailVerifyFeedback, setEmailVerifyFeedback] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const sessionStartedAtRef = useRef<number>(Date.now());
  const [primaryTab, setPrimaryTab] = useState<PrimaryTabId>(() => {
    if (typeof window !== 'undefined') {
      return sanitizeTabFromUrl(window.location.search) || 'accueil';
    }
    return 'accueil';
  });
  const { t } = useI18n();
  const [homeSubTab, setHomeSubTab] = useState<'overview' | 'progress'>('overview');
  const [studySubView, setStudySubView] = useState<StudySubView>('classe');
  const [resourceSubTab, setResourceSubTab] = useState<ResourceSubTab>('library');
  const [plusService, setPlusService] = useState<PlusServiceRoute>('overview');
  const [workshopsInitialTab, setWorkshopsInitialTab] = useState<'tutorial' | 'aligned' | 'beyond'>('tutorial');
  const [viewingStageId, setViewingStageId] = useState<string>('stage_m1');
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);
  const [courseInitialTab, setCourseInitialTab] = useState<'plan' | 'cours'>('plan');
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifState, setNotifState] = useState<PersistedNotificationState>(() =>
    loadNotificationState(null)
  );
  const [storedInboxEvents, setStoredInboxEvents] = useState<StoredInboxEvent[]>(() =>
    loadStoredInboxEvents(null)
  );
  useEffect(() => {
    const uidKey = firebaseUser?.uid || null;
    setNotifState(loadNotificationState(uidKey));
    setStoredInboxEvents(loadStoredInboxEvents(uidKey));
  }, [firebaseUser?.uid]);
  const handleMarkNotifRead = (id: string) => {
    setNotifState((prev) => {
      if (prev.readIds.includes(id)) return prev;
      const next = { ...prev, readIds: [...prev.readIds, id] };
      saveNotificationState(next, firebaseUser?.uid || null);
      return next;
    });
  };
  const handleMarkAllNotifRead = (ids: string[]) => {
    setNotifState((prev) => {
      const next = { ...prev, readIds: Array.from(new Set([...prev.readIds, ...ids])) };
      saveNotificationState(next, firebaseUser?.uid || null);
      return next;
    });
  };
  const handleDismissNotif = (id: string) => {
    setNotifState((prev) => {
      const next = {
        ...prev,
        readIds: prev.readIds.includes(id) ? prev.readIds : [...prev.readIds, id],
        dismissedIds: prev.dismissedIds.includes(id) ? prev.dismissedIds : [...prev.dismissedIds, id],
      };
      saveNotificationState(next, firebaseUser?.uid || null);
      return next;
    });
  };
  const handleRefreshNotifInbox = () => {
    setStoredInboxEvents(loadStoredInboxEvents(firebaseUser?.uid || null));
  };
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSocialMediaOpen, setIsSocialMediaOpen] = useState(false);
  const [arcadeLeaderboard, setArcadeLeaderboard] = useState<{ open: boolean }>({ open: false });
  const [soundMuted, setSoundMuted] = useState<boolean>(() => isGameSoundMuted());
  const [systemPrefersReducedMotion, setSystemPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (ev: MediaQueryListEvent) => setSystemPrefersReducedMotion(ev.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  const handleToggleSound = () => {
    const nextMuted = toggleGameSoundMuted();
    setSoundMuted(nextMuted);
  };
  const [isExamOpen, setIsExamOpen] = useState(false);
  const [isMemoryOpen, setIsMemoryOpen] = useState(false);
  const [isWeeklyQuizOpen, setIsWeeklyQuizOpen] = useState(false);
  const [isEloquenceOpen, setIsEloquenceOpen] = useState(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);
  const [isDirectorModalOpen, setIsDirectorModalOpen] = useState(false);
  const [directorInitialTab, setDirectorInitialTab] = useState<'director' | 'tutor'>('director');
  const [isAccessibilityOpen, setIsAccessibilityOpen] = useState(false);
  const [isGuidedTourOpen, setIsGuidedTourOpen] = useState(false);
  const [aboutModal, setAboutModal] = useState<{
    open: boolean;
    tab: 'about' | 'changelog' | 'feedback';
  }>({ open: false, tab: 'about' });
  const [membersModal, setMembersModal] = useState<{ open: boolean; initialSearch: string }>({
    open: false,
    initialSearch: '',
  });
  const [presenceMembers, setPresenceMembers] = useState<UserPresenceRecord[]>([]);
  const [auditTargetSessionIdx, setAuditTargetSessionIdx] = useState<number | undefined>(undefined);
  const [liveJuryConfig, setLiveJuryConfig] = useState<LiveJuryLaunchConfig | null>(null);
  const [isInitialDiagnosticOpen, setIsInitialDiagnosticOpen] = useState(false);
  const [isMandatoryRevisionMode, setIsMandatoryRevisionMode] = useState(false);
  const [newlyUnlockedNotice, setNewlyUnlockedNotice] = useState<NewlyUnlockedOpportunity | null>(null);
  const [isVisionModalOpen, setIsVisionModalOpen] = useState(false);
  const [isCoworkingModalOpen, setIsCoworkingModalOpen] = useState(false);
  const prevLifeForGatingRef = useRef<VirtualLifeState | null>(null);

  // Auto-open mandatory J+1 / J+3 / J+7 / J+30 spaced-repetition challenge when due or failed
  useEffect(() => {
    if (viewState !== 'app' || !life || !life.initialDiagnosticDone) return;
    if (isMandatoryRevisionMode || isInitialDiagnosticOpen) return;
    const dueNow = (life.memoryReviews || []).some(
      (m) => m.highConfidenceMistake || m.nextReviewDay <= life.virtualDay
    );
    const activeMandatory = Boolean(life.mandatoryChallengeState?.active);
    if ((dueNow || activeMandatory) && !isMemoryOpen) {
      setIsMemoryOpen(true);
    }
  }, [
    viewState,
    life?.virtualDay,
    life?.initialDiagnosticDone,
    life?.memoryReviews?.length,
    life?.mandatoryChallengeState?.active,
    isMandatoryRevisionMode,
    isInitialDiagnosticOpen,
    isMemoryOpen,
  ]);

  // Auto-open mandatory Entry Diagnostic test when promoted to a new stage
  useEffect(() => {
    if (viewState !== 'app' || !life) return;
    const pendingStageId = life.progressionRecords?.pendingEntryDiagnosticStageId;
    if (pendingStageId && pendingStageId === life.currentStageId && !isInitialDiagnosticOpen) {
      setIsInitialDiagnosticOpen(true);
    }
  }, [
    viewState,
    life?.currentStageId,
    life?.progressionRecords?.pendingEntryDiagnosticStageId,
    isInitialDiagnosticOpen,
  ]);

  // Automatically generate weekly progress report on new ISO week (no manual launch needed)
  useEffect(() => {
    if (viewState !== 'app' || !life) return;
    const currentWeekKey = getCurrentIsoWeekKey(new Date().toISOString().slice(0, 10));
    const prevWeekKey = life.progressionRecords?.lastAutoWeekKey;
    if (prevWeekKey === currentWeekKey) return;

    const activeStage = ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];
    const penaltiesCount = (life.progressionRecords?.stagePenalties || []).length;
    const autoDifficulty =
      life.learningTrack === 'accelere'
        ? 'Avancé (adaptatif)'
        : life.learningTrack === 'renforce'
        ? 'Guidé (adaptatif)'
        : 'Intermédiaire (adaptatif)';
    const entry: WeeklyAutoReportEntry = {
      weekKey: currentWeekKey,
      generatedAtIso: new Date().toISOString(),
      stageId: activeStage.id,
      stageTitle: activeStage.title,
      sessionsCompleted: life.completedSessionIds.length,
      coursesCompleted: life.completedCourseIds.length,
      practicesCompleted: life.completedPracticeIds.length,
      penaltiesCount,
      autoDifficulty,
      summary: `Bilan automatique semaine ${currentWeekKey} : ${life.completedSessionIds.length} séance(s), ${life.completedCourseIds.length} cours validé(s), ${life.completedPracticeIds.length} cas pratique(s) et ${penaltiesCount} pénalité(s).`,
      nextPriority: `Poursuivre les étapes séquentielles de ${activeStage.title}.`,
    };
    const nextMeta = {
      ...(life.progressionRecords || {}),
      lastAutoWeekKey: currentWeekKey,
      weeklyAutoReports: [entry, ...(life.progressionRecords?.weeklyAutoReports || [])].slice(0, 12),
    };
    setLife((prev) => (prev ? { ...prev, progressionRecords: nextMeta } : prev));
    void safeCloudUpdate({ progressionRecords: nextMeta });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewState, life?.currentStageId, life?.progressionRecords?.lastAutoWeekKey]);

  // Monitor competency progression to detect newly unlocked compatible opportunities
  useEffect(() => {
    if (!life) return;
    if (prevLifeForGatingRef.current) {
      const unlocked = detectNewlyCompatibleOpportunities(prevLifeForGatingRef.current, life);
      if (unlocked.length > 0) {
        setNewlyUnlockedNotice(unlocked[0]);
      }
    }
    prevLifeForGatingRef.current = life;
  }, [life]);

  // Sync primary tab to URL without reload & support Ctrl/Cmd+K global search
  useEffect(() => {
    if (!isAdminPortalRoute) {
      syncTabToUrl(primaryTab);
    }
  }, [primaryTab, isAdminPortalRoute]);

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const adminRoute =
        window.location.pathname === '/admin' ||
        params.get('portal') === 'admin' ||
        Boolean(params.get('invite')?.trim());
      setIsAdminPortalRoute(adminRoute);
      setInviteTokenFromUrl(params.get('invite')?.trim() || '');
      const tabFromUrl = sanitizeTabFromUrl(window.location.search);
      if (tabFromUrl) {
        setPrimaryTab(tabFromUrl);
        setActiveCourse(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsGlobalSearchOpen((v) => !v);
      }
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
  const [honorsModal, setHonorsModal] = useState<{
    open: boolean;
    tab: 'leaderboard' | 'live' | 'verify' | 'portfolio';
    certCode: string;
    portfolioUsername: string;
  }>(() => {
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const cert = params?.get('cert')?.trim() || '';
    const portfolio = params?.get('portfolio')?.trim() || '';
    return {
      open: Boolean(cert || portfolio),
      tab: portfolio ? 'portfolio' : cert ? 'verify' : 'leaderboard',
      certCode: cert,
      portfolioUsername: portfolio,
    };
  });

  const resolveAuthenticatedUser = async (user: User, triggeredByUserAction = false) => {
    setCloudLoadError(null);
    const userCacheKey = `${STORAGE_KEY_PREFIX}${user.uid}`;
    try {
      const cloudLife = await loadCloudLife(user.uid);
      if (cloudLife) {
        const decayed = evaluateDailyXpDecay(cloudLife);
        const resolvedLife = decayed.nextLife;
        setLife(resolvedLife);
        setViewingStageId(resolvedLife.currentStageId);
        if (resolvedLife.themePreference === 'dark' || resolvedLife.themePreference === 'light') {
          setTheme(resolvedLife.themePreference);
        }
        if (decayed.events.length > 0) {
          updateCloudLifeFields(user.uid, {
            xpPoints: resolvedLife.xpPoints,
            xpPenaltyLog: resolvedLife.xpPenaltyLog,
            lastXpPenaltyDayKey: resolvedLife.lastXpPenaltyDayKey,
            journal: resolvedLife.journal,
          }).catch(() => {});
          const totalLost = decayed.events.reduce((s, e) => s + e.amountXp, 0);
          setSyncNotice(`Déduction d’XP appliquée (${totalLost} XP) : consultez Social Media → Concours & Règles XP.`);
        } else if (authIntentRef.current === 'register') {
          setSyncNotice(
            `Bon retour, ${resolvedLife.learnerName} ! Votre compte AEHS à vie existait déjà — votre progression a été restaurée automatiquement.`
          );
        } else {
          setSyncNotice(null);
        }
        setViewState('app');
      } else {
        let cached: VirtualLifeState | null = null;
        try {
          const raw = localStorage.getItem(userCacheKey);
          if (raw) cached = JSON.parse(raw);
        } catch {}

        if (cached) {
          const normalized = normalizeLocalLife(cached);
          const createResult = await createCloudLife(user.uid, normalized);
          if (createResult === 'already_exists') {
            const restored = await loadCloudLife(user.uid);
            if (restored) {
              setLife(restored);
              setViewingStageId(restored.currentStageId);
              setViewState('app');
              setSyncNotice('Compte à vie restauré depuis le cloud.');
              return;
            }
          }
          setLife(normalized);
          setViewingStageId(normalized.currentStageId);
          setViewState('app');
          setSyncNotice(null);
        } else if (isAdminUrlActive()) {
          // Portail administratif séparé : conserver la session Google pour les administrateurs ou invités sans profil apprenant
          setLife(null);
          setSyncNotice(null);
        } else if (triggeredByUserAction || authIntentRef.current !== null) {
          setLife(null);
          setViewState('onboarding');
          setSyncNotice(null);
        } else {
          // À l'ouverture de l'application : si aucun dossier AEHS n'est encore créé,
          // ne pas ouvrir directement le formulaire d'inscription avec un e-mail préconnecté.
          // L'ouverture doit toujours commencer sur la page d'accueil.
          setLife(null);
          setFirebaseUser(null);
          setSyncNotice(null);
          setViewState('landing');
          signOutUser().catch(() => {});
        }
      }
    } catch {
      try {
        const raw = localStorage.getItem(userCacheKey);
        if (raw) {
          const cached = normalizeLocalLife(JSON.parse(raw) as VirtualLifeState);
          setLife(cached);
          setViewingStageId(cached.currentStageId);
          setViewState('app');
          setSyncNotice(
            'La sauvegarde cloud est temporairement hors ligne. Vos progrès restent sécurisés localement.'
          );
          return;
        }
      } catch {}
      setCloudLoadError(
        'Impossible de contacter la base de données pour vérifier votre compte AEHS. Vérifiez votre connexion internet et réessayez.'
      );
    }
  };

  const fetchServerEntitlements = async (
    user: User,
    options?: { forceRefreshFirst?: boolean; maxRetries?: number }
  ): Promise<ServerEntitlements | null> => {
    const reqId = ++entitlementsReqIdRef.current;
    const maxRetries = options?.maxRetries ?? 2;
    setEntitlementsLoading(true);
    setEntitlementsError(null);

    let forceTokenRefresh = Boolean(options?.forceRefreshFirst);
    let lastError = '';

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 10000);
      try {
        const idToken = await user.getIdToken(forceTokenRefresh);
        const entResp = await fetch('/api/auth/entitlements', {
          headers: { Authorization: `Bearer ${idToken}` },
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!entResp.ok) {
          lastError = `HTTP ${entResp.status}`;
          forceTokenRefresh = true;
          if (attempt < maxRetries) {
            await new Promise((r) => window.setTimeout(r, attempt === 0 ? 350 : 850));
            continue;
          }
          break;
        }
        const entData = (await entResp.json()) as Partial<ServerEntitlements> & {
          verified?: boolean;
        };
        // Server returns 200 with verified:false if the ID token couldn't be cryptographically verified (e.g. rotated cert/expired token)
        if (entData.verified !== true && attempt < maxRetries) {
          lastError = 'Vérification du jeton Google en cours de renouvellement.';
          forceTokenRefresh = true;
          await new Promise((r) => window.setTimeout(r, attempt === 0 ? 350 : 850));
          continue;
        }
        const resolved: ServerEntitlements = {
          ...DEFAULT_ORDINARY_ENTITLEMENTS,
          ...entData,
          isFounder: entData.isFounder === true,
          unlimitedAccess: entData.unlimitedAccess === true,
          allStagesUnlocked: entData.allStagesUnlocked === true,
          coinRestrictionsBypassed: entData.coinRestrictionsBypassed === true,
          illustrativeCoinsOnly: entData.illustrativeCoinsOnly === true,
          isSuperAdmin: entData.isSuperAdmin === true,
          teamRole: entData.teamRole ?? null,
          canAccessAdminDashboard: entData.canAccessAdminDashboard === true,
          adminPermissions: Array.isArray(entData.adminPermissions)
            ? entData.adminPermissions.filter((p): p is string => typeof p === 'string')
            : [],
        };
        if (reqId === entitlementsReqIdRef.current) {
          setServerEntitlements(resolved);
          if (entData.verified !== true) {
            setEntitlementsError(
              'Le serveur n’a pas encore pu confirmer la signature de votre jeton Google. Cliquez sur « Réessayer la vérification ».'
            );
          } else {
            setEntitlementsError(null);
          }
          setEntitlementsLoading(false);
        }
        return resolved;
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Erreur réseau';
        forceTokenRefresh = true;
        if (attempt < maxRetries) {
          await new Promise((r) => window.setTimeout(r, attempt === 0 ? 350 : 850));
          continue;
        }
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    if (reqId === entitlementsReqIdRef.current) {
      setServerEntitlements(DEFAULT_ORDINARY_ENTITLEMENTS);
      setEntitlementsError(
        `Impossible de vérifier vos droits administrateur auprès du serveur (${lastError || 'délai dépassé'}). Vérifiez la connexion et réessayez.`
      );
      setEntitlementsLoading(false);
    }
    return null;
  };

  // Strict Google Account Gate + Real-Time Cloud Profile Sync + Guest Mode Support
  useEffect(() => {
    let active = true;
    const slowTimer = window.setTimeout(() => {
      if (active) setAuthTakingLong(true);
    }, 4000);
    const safetyTimer = window.setTimeout(() => {
      if (active) {
        setAuthInitializing(false);
      }
    }, 9000);

    // Complete any mobile redirect sign-in returned by Google before settling auth state
    consumeGoogleRedirectResult()
      .then(async (redirectUser) => {
        if (!active || !redirectUser) return;
        setAuthError(null);
        setFirebaseUser(redirectUser);
        void fetchServerEntitlements(redirectUser, { forceRefreshFirst: true });
      })
      .catch((err: unknown) => {
        if (!active) return;
        const parsed = parseGoogleAuthError(err);
        if (parsed.code) {
          setAuthError(parsed.message);
        }
      });

    const unsubscribe = subscribeAuth(async (user) => {
      if (!active) return;
      setFirebaseUser(user);
      if (user) {
        setAuthError(null);
        const onAdminRoute = isAdminUrlActive();
        if (onAdminRoute) {
          // Portail d'administration isolé : ne jamais bloquer l'accès admin par un chargement Firestore apprenant
          setLife(null);
          setCloudLoadError(null);
          setSyncNotice(null);
          setAuthInitializing(false);
          window.clearTimeout(slowTimer);
          window.clearTimeout(safetyTimer);
          void fetchServerEntitlements(user);
          return;
        }
        // Lancer la vérification des droits serveur en arrière-plan pour ne jamais bloquer le démarrage de l'app
        void fetchServerEntitlements(user);
        try {
          await resolveAuthenticatedUser(user, authIntentRef.current !== null);
        } finally {
          if (active) {
            setAuthInitializing(false);
            window.clearTimeout(slowTimer);
            window.clearTimeout(safetyTimer);
          }
        }
      } else {
        entitlementsReqIdRef.current += 1;
        setServerEntitlements(DEFAULT_ORDINARY_ENTITLEMENTS);
        setEntitlementsLoading(false);
        setEntitlementsError(null);
        setCloudLoadError(null);
        setLife(null);
        setActiveCourse(null);
        setViewState('landing');
        setAuthInitializing(false);
        window.clearTimeout(slowTimer);
        window.clearTimeout(safetyTimer);
      }
    });
    return () => {
      active = false;
      window.clearTimeout(slowTimer);
      window.clearTimeout(safetyTimer);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (life) {
      setViewingStageId(life.currentStageId);
    }
  }, [life?.currentStageId]);

  useEffect(() => {
    if (!life || !firebaseUser?.uid) return;
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${firebaseUser.uid}`, JSON.stringify(life));
    } catch {}
  }, [life, firebaseUser?.uid]);

  // Apply unified accessibility & interface continuity preferences globally (single source of truth)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const prefs = life?.accessibilityPrefs;
    const uidKey = firebaseUser?.uid || 'guest';
    const localProfile = loadInterfaceProfile(uidKey);
    const mergedProfile = mergeInterfaceProfiles(localProfile, life?.interfaceProfile);
    if (
      !life?.interfaceProfile &&
      prefs?.fontScale &&
      mergedProfile.current.textScale !== mapFontScaleToTextScale(prefs.fontScale)
    ) {
      mergedProfile.current = {
        ...mergedProfile.current,
        textScale: mapFontScaleToTextScale(prefs.fontScale),
      };
    }
    applyInterfacePreferencesToDom(mergedProfile.current);
    root.classList.toggle('aehs-dyslexia', Boolean(prefs?.dyslexiaMode));
    root.classList.toggle('aehs-colorblind', Boolean(prefs?.colorblindMode));
    root.classList.toggle('aehs-low-data', Boolean(prefs?.lowDataMode));
    root.classList.toggle('aehs-font-large', mergedProfile.current.textScale === 'large');
    root.classList.toggle('aehs-font-xlarge', mergedProfile.current.textScale === 'extra-large');
  }, [
    firebaseUser?.uid,
    life?.accessibilityPrefs?.dyslexiaMode,
    life?.accessibilityPrefs?.colorblindMode,
    life?.accessibilityPrefs?.lowDataMode,
    life?.accessibilityPrefs?.fontScale,
    life?.interfaceProfile?.updatedAt,
  ]);

  // Real-Time User Presence Heartbeat (active / connected / disconnection duration)
  useEffect(() => {
    if (!firebaseUser?.uid || !life) return;
    const stageObj =
      ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];
    const sendPresence = (online: boolean) => {
      upsertUserPresence({
        uid: firebaseUser.uid,
        learnerName: life.learnerName,
        username: life.username,
        isMinor: Boolean(life.isMinorProtected),
        isOnline: online,
        stageTitle: stageObj.title,
        sessionStartedAtMs: sessionStartedAtRef.current,
      }).catch(() => {});
    };

    sendPresence(true);
    // Low-bandwidth heartbeat: every 5 minutes while the tab is visible
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendPresence(true);
      }
    }, 300000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        sendPresence(true);
      }
    };
    const onUnload = () => {
      sendPresence(false);
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeunload', onUnload);
    window.addEventListener('pagehide', onUnload);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeunload', onUnload);
      window.removeEventListener('pagehide', onUnload);
    };
  }, [firebaseUser?.uid, life?.learnerName, life?.username, life?.isMinorProtected, life?.currentStageId]);

  // Bandwidth-safe presence: single lightweight fetch on login, live onSnapshot only when directory modal is open
  useEffect(() => {
    if (!firebaseUser?.uid) {
      setPresenceMembers([]);
      return;
    }
    let cancelled = false;
    void fetchAllUserPresence().then((rows) => {
      if (!cancelled && rows.length > 0) {
        setPresenceMembers(rows);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (!firebaseUser?.uid || !membersModal.open) return;
    const unsub = subscribeUserPresence((rows) => {
      setPresenceMembers(rows);
    });
    return () => {
      unsub();
    };
  }, [firebaseUser?.uid, membersModal.open]);

  useEffect(() => {
    if (!life || !firebaseUser?.uid) return;
    const stageObj =
      ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];
    const hours = ACADEMIC_STAGES.reduce(
      (sum, st) =>
        sum +
        st.courses.reduce(
          (cSum, c) =>
            cSum +
            c.sessions
              .filter((ses) => life.completedSessionIds.includes(ses.id))
              .reduce((sSum, ses) => sSum + ses.durationHours, 0),
          0
        ),
      0
    );
    const meritScore = Math.min(
      100000,
      Math.round(
        hours * 10 +
          life.passedJuryStageIds.length * 150 +
          life.completedWorkshopIds.length * 80 +
          (life.eloquencePassedModes?.length || 0) * 100 +
          (life.weeklyQuizzesCompleted || 0) * 90
      )
    );

    const timer = window.setTimeout(async () => {
      if (
        isLeaderboardAllowedForStage(life.currentStageId, life.isMinorProtected) &&
        firebaseUser.emailVerified &&
        life.leaderboardOptIn
      ) {
        syncLeaderboardEntry(firebaseUser.uid, true, {
          displayName: life.learnerName,
          photoUrl: life.photoUrl,
          currentStageTitle: stageObj.title,
          stageOrder: stageObj.order,
          totalHours: hours,
          juriesPassed: life.passedJuryStageIds.length,
          weeklyQuizzesPassed: life.weeklyQuizzesCompleted || 0,
          lastMilestone: life.journal[0]?.text?.slice(0, 180) || '',
          meritScore,
        }).catch(() => {});
      }

      try {
        const token = await requestFreshIdToken(false);
        if (!token) return;
        const avgSkill = Math.round(
          ((life.skills.langage || 0) +
            (life.skills.logique || 0) +
            (life.skills.economie || 0) +
            (life.skills.social || 0)) /
            4
        );
        const memoryPct = Math.min(100, Math.round((life.weeklyQuizzesCompleted || 0) * 12 + avgSkill * 0.4));
        const applyPct = Math.min(
          100,
          Math.round(
            (life.completedPracticeIds.length * 8 + life.completedWorkshopIds.length * 12 + avgSkill * 0.35)
          )
        );
        const perfectPct = Math.min(
          100,
          Math.round((life.passedJuryStageIds.length * 15 + (life.eloquencePassedModes?.length || 0) * 12 + avgSkill * 0.4))
        );
        const bestQuizPct = (life.weeklyQuizHistory || []).reduce(
          (mx, q) => Math.max(mx, Number((q as { scorePct?: number }).scorePct) || 0),
          0
        );
        const bestIqScore = Math.max(
          life.initialDiagnosticScore ? Math.round(70 + life.initialDiagnosticScore * 0.65) : 0,
          bestQuizPct > 0 ? Math.round(70 + bestQuizPct * 0.65) : 0
        );
        await fetch('/api/social/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            displayName: life.learnerName,
            username: life.username || '',
            photoUrl: life.photoUrl || '',
            coverTheme: life.coverTheme || 'cobalt',
            stageOrder: stageObj.order,
            stageTitle: stageObj.title,
            registrationAgeYears: life.registrationAgeYears ?? life.realAgeYears ?? null,
            xpTotal: Math.max(0, Math.round(life.xpPoints || 0)),
            studySecondsTotal: Math.round(hours * 3600),
            bestIqScore,
            referralCount: 0,
            masteryScore: avgSkill,
            memoryScore: memoryPct,
            applyScore: applyPct,
            perfectScore: perfectPct,
            completedCoursesCount: life.completedCourseIds.length,
            completedSessionsCount: life.completedSessionIds.length,
            passedJuriesCount: life.passedJuryStageIds.length,
            leaderboardOptIn: Boolean(life.leaderboardOptIn && !life.isMinorProtected),
          }),
        });
      } catch {}
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [
    firebaseUser?.uid,
    firebaseUser?.emailVerified,
    life?.isMinorProtected,
    life?.leaderboardOptIn,
    life?.learnerName,
    life?.username,
    life?.photoUrl,
    life?.coverTheme,
    life?.currentStageId,
    life?.completedSessionIds.length,
    life?.xpPoints,
    life?.passedJuryStageIds.length,
    life?.completedWorkshopIds.length,
    life?.eloquencePassedModes?.length,
    life?.weeklyQuizzesCompleted,
    life?.journal[0]?.id,
  ]);

  // Auto-launch mandatory initial positioning test on first entry after onboarding (cannot be skipped)
  useEffect(() => {
    if (
      viewState === 'app' &&
      life &&
      !life.initialDiagnosticDone &&
      !honorsModal.open
    ) {
      setIsInitialDiagnosticOpen(true);
    }
  }, [
    viewState,
    life?.initialDiagnosticDone,
    honorsModal.open,
  ]);

  // Auto-open 5-step interactive guided tour once right after initial diagnostic completion
  useEffect(() => {
    if (viewState !== 'app' || !life || !life.initialDiagnosticDone) return;
    if (isInitialDiagnosticOpen || isMemoryOpen || honorsModal.open) return;
    try {
      if (!localStorage.getItem(GUIDED_TOUR_DONE_KEY)) {
        setIsGuidedTourOpen(true);
      }
    } catch {}
  }, [viewState, life?.initialDiagnosticDone, isInitialDiagnosticOpen, isMemoryOpen, honorsModal.open]);

  // Smart rhythm reminder push dispatcher (respects opt-in + max once/day)
  useEffect(() => {
    if (viewState !== 'app' || !life) return;
    const st = ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];
    const dueCount = (life.memoryReviews || []).filter(
      (m) => m.highConfidenceMistake || m.nextReviewDay <= life.virtualDay
    ).length;
    const reminder = buildSmartStudyReminder(life, st, dueCount);
    if (reminder) {
      dispatchBrowserReminderOncePerDay(reminder);
      if (firebaseUser?.uid && !life.isMinorProtected) {
        void firebaseUser
          .getIdToken()
          .then((idToken) =>
            syncSmartPushReminderToServer({
              reminder,
              idToken,
              isMinorProtected: false,
            })
          )
          .catch(() => {});
      }
    }
  }, [viewState, life?.virtualDay, life?.currentStageId, life?.memoryReviews?.length, life?.isMinorProtected, firebaseUser?.uid]);

  // Auto-sync active stage syllabus & lessons into IndexedDB for offline / low-data mode
  useEffect(() => {
    if (viewState !== 'app' || !life) return;
    const st =
      ACADEMIC_STAGES.find((s) => s.id === viewingStageId) ||
      ACADEMIC_STAGES.find((s) => s.id === life.currentStageId);
    if (st) {
      saveOfflineStageCourses(st).catch(() => {});
    }
  }, [viewState, viewingStageId, life?.currentStageId]);

  const safeCloudUpdate = async (
    fields: Record<string, unknown>,
    journalEntry?: LifeJournalEntry
  ): Promise<boolean> => {
    if (!firebaseUser?.uid || !firebaseUser.emailVerified) return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncNotice('Mode hors-ligne : vos progrès sont enregistrés localement pour synchronisation différée.');
      return false;
    }
    try {
      await updateCloudLifeFields(firebaseUser.uid, fields);
      if (journalEntry) {
        await addCloudJournalEntry(firebaseUser.uid, journalEntry);
      }
      return true;
    } catch {
      setSyncNotice('Sauvegarde locale conservée (synchronisation différée au retour réseau).');
      return false;
    }
  };

  const performOfflineSync = async () => {
    const localCurrent = lifeRef.current;
    if (!localCurrent || !firebaseUser?.uid || !firebaseUser.emailVerified) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const [cloudRaw, pending] = await Promise.all([
        loadCloudLife(firebaseUser.uid),
        listOfflineMutations(),
      ]);
      if (!cloudRaw && pending.length === 0) return;
      const remoteSanitized = cloudRaw ? normalizeLocalLife(cloudRaw) : localCurrent;
      const { mergedLife, conflicts, changedCloudFields } = resolveOfflineSyncConflicts(
        localCurrent,
        remoteSanitized,
        pending
      );
      await updateCloudLifeFields(firebaseUser.uid, changedCloudFields as Record<string, unknown>);
      await clearOfflineMutations();
      setLife(mergedLife);
      if (conflicts.length > 0) {
        setSyncNotice(
          `Synchronisation réussie : ${conflicts.length} écart${conflicts.length > 1 ? 's' : ''} fusionné${conflicts.length > 1 ? 's' : ''} sans perte.`
        );
      }
    } catch {
      // keep queue intact for next retry
    }
  };

  useEffect(() => {
    if (viewState !== 'app' || !firebaseUser?.uid) return;
    const onOnline = () => {
      performOfflineSync();
    };
    window.addEventListener('online', onOnline);
    const unsubscribeSwSync = subscribeServiceWorkerSyncTrigger(() => {
      void performOfflineSync();
    });
    return () => {
      window.removeEventListener('online', onOnline);
      unsubscribeSwSync();
    };
  }, [viewState, firebaseUser?.uid]);

  // Real-Time Automatic Day Rollover based on User's Real Timezone (replaces manual Nouveau jour button)
  useEffect(() => {
    if (viewState !== 'app' || !life) return;

    const runRolloverCheck = () => {
      const current = lifeRef.current;
      if (!current) return;
      const stObj =
        ACADEMIC_STAGES.find((s) => s.id === current.currentStageId) || ACADEMIC_STAGES[0];
      const res = applyAutomaticDayRollover(current, stObj.title, new Date());
      if (res.hasChanges) {
        lifeRef.current = res.updatedLife;
        setLife(res.updatedLife);
        safeCloudUpdate(res.changedFields, res.journalEntry);
      }
    };

    runRolloverCheck();

    const clockInfo = getRealTimeClockSummary(life.timeZone);
    const midnightTimer = window.setTimeout(
      runRolloverCheck,
      Math.min(86400000, clockInfo.msUntilMidnight + 1200)
    );
    const interval = window.setInterval(runRolloverCheck, 60000);
    const onFocus = () => runRolloverCheck();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        runRolloverCheck();
      }
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(midnightTimer);
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [viewState, life?.virtualDay, life?.lastRealDateKey, life?.timeZone, firebaseUser?.uid]);

  // Strict Progressive Unlock Guard on Routes, Tabs & Modals
  useEffect(() => {
    if (viewState !== 'app' || !life) return;
    const stObj =
      ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];

    if (primaryTab === 'etudier' && studySubView !== 'classe') {
      const studyTabAccess = checkServiceAccess(
        { kind: 'primary', tab: 'etudier', studyView: studySubView },
        life,
        stObj,
        { founderUnlimited }
      );
      if (!studyTabAccess.allowed) {
        setStudySubView('classe');
      }
    }

    if (primaryTab === 'plus' && plusService !== 'overview') {
      const routeAccess = checkServiceAccess(
        { kind: 'route', service: plusService },
        life,
        stObj,
        { founderUnlimited }
      );
      if (!routeAccess.allowed) {
        setPlusService('overview');
      }
    }

    if (primaryTab === 'ressources') {
      const resAccess = checkResourceSubTabAccess(resourceSubTab, life, stObj, founderUnlimited);
      if (!resAccess.allowed) {
        if (checkResourceSubTabAccess('notebook', life, stObj, founderUnlimited).allowed) {
          setResourceSubTab('notebook');
        } else if (checkResourceSubTabAccess('documents', life, stObj, founderUnlimited).allowed) {
          setResourceSubTab('documents');
        }
      }
    }

    if (
      isMemoryOpen &&
      !checkServiceAccess({ kind: 'modal', modal: 'memory' }, life, stObj, { founderUnlimited }).allowed
    ) {
      setIsMemoryOpen(false);
    }
    if (
      isWeeklyQuizOpen &&
      !checkServiceAccess({ kind: 'modal', modal: 'weekly_quiz' }, life, stObj, { founderUnlimited }).allowed
    ) {
      setIsWeeklyQuizOpen(false);
    }
    if (
      isEloquenceOpen &&
      !checkServiceAccess({ kind: 'modal', modal: 'eloquence' }, life, stObj, { founderUnlimited }).allowed
    ) {
      setIsEloquenceOpen(false);
    }
    if (
      isDirectorModalOpen &&
      !checkServiceAccess({ kind: 'modal', modal: 'director' }, life, stObj, { founderUnlimited }).allowed
    ) {
      setIsDirectorModalOpen(false);
    }
    if (
      isVisionModalOpen &&
      !checkServiceAccess({ kind: 'modal', modal: 'vision_ia' }, life, stObj, { founderUnlimited }).allowed
    ) {
      setIsVisionModalOpen(false);
    }
    if (
      isCoworkingModalOpen &&
      !checkServiceAccess({ kind: 'modal', modal: 'coworking_study' }, life, stObj, { founderUnlimited }).allowed
    ) {
      setIsCoworkingModalOpen(false);
    }
    if (
      membersModal.open &&
      !checkServiceAccess({ kind: 'modal', modal: 'members' }, life, stObj, { founderUnlimited }).allowed
    ) {
      setMembersModal({ open: false, initialSearch: '' });
    }
    if (honorsModal.open) {
      const honorsModalType =
        honorsModal.tab === 'verify'
          ? 'verify_cert'
          : honorsModal.tab === 'portfolio'
          ? 'portfolio'
          : 'honors';
      if (
        !checkServiceAccess({ kind: 'modal', modal: honorsModalType }, life, stObj, { founderUnlimited }).allowed
      ) {
        setHonorsModal({ open: false, tab: 'leaderboard', certCode: '', portfolioUsername: '' });
      }
    }
  }, [
    viewState,
    life,
    founderUnlimited,
    primaryTab,
    studySubView,
    plusService,
    resourceSubTab,
    isMemoryOpen,
    isWeeklyQuizOpen,
    isEloquenceOpen,
    isDirectorModalOpen,
    isVisionModalOpen,
    isCoworkingModalOpen,
    membersModal.open,
    honorsModal.open,
    honorsModal.tab,
  ]);

  const handleToggleTheme = async () => {
    const nextTheme: ThemePreference = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    if (life) {
      setLife({ ...life, themePreference: nextTheme });
    }
    if (firebaseUser?.uid && firebaseUser.emailVerified && life) {
      try {
        await updateCloudLifeFields(firebaseUser.uid, { themePreference: nextTheme });
      } catch {}
    }
  };

  const handleGoogleSignIn = async (intent: 'login' | 'register' = 'login') => {
    if (authLoading) return;
    setAuthIntent(intent);
    authIntentRef.current = intent;
    setAuthLoading(true);
    setAuthError(null);
    setAuthProviderDisabled(false);
    setEntitlementsError(null);
    setCloudLoadError(null);
    try {
      const signedInUser = await signInWithGooglePopup();
      setFirebaseUser(signedInUser);
      await fetchServerEntitlements(signedInUser, { forceRefreshFirst: true });
      if (!isAdminUrlActive()) {
        await resolveAuthenticatedUser(signedInUser, true);
      }
    } catch (err: unknown) {
      const parsed = parseGoogleAuthError(err);
      // Mobile browsers outside an iframe often block popups on first tap: automatically fall back to redirect
      if (parsed.isPopupBlocked && !isRunningInIframe()) {
        try {
          await signInWithGoogleRedirect();
          return;
        } catch (redirectErr: unknown) {
          const parsedRedirect = parseGoogleAuthError(redirectErr);
          console.warn('Google Redirect Sign-In warning:', parsedRedirect.code, parsedRedirect.message);
          setAuthError(parsedRedirect.message);
          return;
        }
      }
      if (parsed.code !== 'auth/cancelled-popup-request') {
        console.warn('Google Sign-In warning:', parsed.code, parsed.message);
        setAuthError(parsed.message);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const resolveIdentifierToEmail = async (rawIdentifier: string): Promise<string> => {
    const trimmed = rawIdentifier.trim().toLowerCase();
    if (trimmed.includes('@') && !trimmed.startsWith('@')) return trimmed;
    const resp = await fetch('/api/auth/resolve-identifier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: trimmed }),
    });
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok || !json.email) {
      throw new Error(json.error || 'Identifiant introuvable. Utilisez votre adresse e-mail.');
    }
    return String(json.email);
  };

  const handleEmailAuth = async (payload: {
    mode: 'login' | 'register';
    identifier: string;
    password: string;
  }) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthProviderDisabled(false);
    setAuthIntent(payload.mode);
    authIntentRef.current = payload.mode;
    try {
      const targetEmail =
        payload.mode === 'register'
          ? payload.identifier.trim().toLowerCase()
          : await resolveIdentifierToEmail(payload.identifier);
      if (payload.mode === 'register' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
        setAuthError('Adresse e-mail invalide. Vérifiez son orthographe (ex : nom@domaine.com).');
        return;
      }
      const user =
        payload.mode === 'register'
          ? await signUpWithEmailPassword(targetEmail, payload.password)
          : await signInWithEmailPassword(targetEmail, payload.password);
      setFirebaseUser(user);
      setEmailVerifyFeedback(null);
      void fetchServerEntitlements(user, { forceRefreshFirst: true });
      if (!isAdminUrlActive()) {
        await resolveAuthenticatedUser(user, true);
      }
    } catch (err) {
      setAuthProviderDisabled(isEmailProviderDisabledError(err));
      const msg = parseEmailPasswordAuthError(err);
      setAuthError(msg || 'Impossible de finaliser l’authentification pour le moment.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordReset = async (
    rawIdentifier: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const email = await resolveIdentifierToEmail(rawIdentifier);
      await requestPasswordResetEmail(email);
      setAuthProviderDisabled(false);
      return {
        ok: true,
        message: `Un lien de réinitialisation a été envoyé à ${maskEmailForDisplay(email)}. Vérifiez votre boîte mail (et les spams).`,
      };
    } catch (err) {
      setAuthProviderDisabled(isEmailProviderDisabledError(err));
      const msg = parseEmailPasswordAuthError(err);
      return {
        ok: false,
        message: msg || 'Impossible d’envoyer le lien de récupération pour le moment.',
      };
    }
  };

  const handleResendVerificationEmail = async (): Promise<boolean> => {
    if (!firebaseUser || firebaseUser.emailVerified) return false;
    setEmailVerifyBusy(true);
    setEmailVerifyFeedback(null);
    try {
      const sent = await resendVerificationEmail(firebaseUser);
      setEmailVerifyFeedback(
        sent
          ? 'E-mail de vérification renvoyé. Ouvrez votre boîte de réception (et les spams).'
          : 'Votre adresse e-mail est déjà vérifiée.'
      );
      return sent;
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      setEmailVerifyFeedback(
        code === 'auth/too-many-requests'
          ? 'Veuillez patienter quelques minutes avant de demander un nouvel e-mail.'
          : 'Impossible de renvoyer l’e-mail de vérification pour le moment.'
      );
      return false;
    } finally {
      setEmailVerifyBusy(false);
    }
  };

  const handleRefreshEmailVerification = async (): Promise<boolean> => {
    if (!firebaseUser) return false;
    setEmailVerifyBusy(true);
    setEmailVerifyFeedback(null);
    try {
      const refreshed = await refreshCurrentUserVerification();
      if (refreshed) {
        setFirebaseUser(refreshed);
        if (refreshed.emailVerified) {
          setEmailVerifyFeedback('Adresse e-mail vérifiée ! Synchronisation cloud activée.');
          void fetchServerEntitlements(refreshed, { forceRefreshFirst: true });
          void performOfflineSync();
          return true;
        }
      }
      setEmailVerifyFeedback('Adresse non encore vérifiée. Cliquez sur le lien reçu par e-mail.');
      return false;
    } catch {
      setEmailVerifyFeedback('Impossible de vérifier le statut pour le moment. Réessayez.');
      return false;
    } finally {
      setEmailVerifyBusy(false);
    }
  };

  const handleOpenAuthPage = (intent: 'login' | 'register') => {
    setAuthIntent(intent);
    authIntentRef.current = intent;
    setAuthError(null);
    setAuthProviderDisabled(false);
    setViewState('onboarding');
  };

  const handleSignOut = async () => {
    try {
      if (firebaseUser?.uid) {
        localStorage.removeItem(`${STORAGE_KEY_PREFIX}${firebaseUser.uid}`);
      }
      setAuthIntent(null);
      authIntentRef.current = null;
      setCloudLoadError(null);
      await signOutUser();
      setFirebaseUser(null);
      setLife(null);
      setActiveCourse(null);
      setIsProfileOpen(false);
      setIsSocialMediaOpen(false);
      setViewState('landing');
    } catch {
      setSyncNotice('Impossible de fermer la session pour le moment.');
    }
  };

  const handleStartLife = async (
    name: string,
    _startingAge: 2 | 3,
    bio: string,
    profileMeta?: {
      birthDate: string;
      realAgeYears: number;
      isMinorProtected: boolean;
      username: string;
    }
  ) => {
    const startingAge = 2 as const;
    const initial = createInitialLife(name, startingAge, bio, theme, profileMeta);

    if (firebaseUser?.uid) {
      setAuthLoading(true);
      setAuthError(null);
      try {
        if (!initial.isMinorProtected && initial.username) {
          await reserveUniqueUsername(
            firebaseUser.uid,
            initial.username,
            initial.learnerName,
            ACADEMIC_STAGES[0].title,
            false
          );
          try {
            const token = await requestFreshIdToken(false);
            if (token) {
              await fetch('/api/auth/register-username', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ username: initial.username }),
              });
            }
          } catch {}
        }
        const createResult = await createCloudLife(firebaseUser.uid, initial);
        if (createResult === 'already_exists') {
          const existingLife = await loadCloudLife(firebaseUser.uid);
          if (existingLife) {
            setLife(existingLife);
            setViewingStageId(existingLife.currentStageId);
            setPrimaryTab('accueil');
            setPlusService('overview');
            setActiveCourse(null);
            setViewState('app');
            setSyncNotice(
              `Bon retour, ${existingLife.learnerName} ! Votre compte à vie existait déjà et a été restauré.`
            );
            return;
          }
        }
        setLife(initial);
        setViewingStageId(initial.currentStageId);
        setPrimaryTab('accueil');
        setPlusService('overview');
        setActiveCourse(null);
        setViewState('app');
        setSyncNotice(null);
        if (!initial.isMinorProtected) {
          publishLiveMilestone(
            firebaseUser.uid,
            initial.learnerName,
            ACADEMIC_STAGES[0].title,
            `Nouvelle rentrée en ${ACADEMIC_STAGES[0].title} (${startingAge} ans).`,
            'study'
          ).catch(() => {});
        }
      } catch {
        setAuthError(
          'Impossible d’enregistrer votre compte à vie dans le cloud pour le moment. Vérifiez votre connexion internet et réessayez.'
        );
      } finally {
        setAuthLoading(false);
      }
    } else {
      setAuthError('Connectez-vous ou créez votre compte avant de démarrer votre parcours AEHS.');
    }
  };

  if (authInitializing) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B111B] flex items-center justify-center p-6">
        <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-2xl px-8 py-6 text-center space-y-3 shadow-sm max-w-sm w-full">
          <BrandLogo sizeClass="w-16 h-16 mx-auto" />
          <div className="text-sm font-bold text-[#0F4C81] dark:text-[#38BDF8]">
            Académie AEHS
          </div>
          <p className="text-xs text-[#475467] dark:text-[#94A3B8]">
            Chargement de l’Atelier AEHS...
          </p>
          {authTakingLong && (
            <div className="pt-3 border-t border-[#E2E6EC] dark:border-[#1F2A3C] space-y-2">
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                La connexion prend plus de temps que prévu.
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Actualiser
                </button>
                <button
                  type="button"
                  onClick={() => setAuthInitializing(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-xs font-semibold text-white cursor-pointer"
                >
                  Continuer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (cloudLoadError && firebaseUser && !isAdminPortalRoute) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B111B] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <h1 className="text-lg font-bold text-[#101828] dark:text-[#F1F5F9]">
            Restauration du compte interrompue
          </h1>
          <p className="text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed">
            {cloudLoadError}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => resolveAuthenticatedUser(firebaseUser, true)}
              className="px-5 py-2.5 bg-[#0F4C81] hover:bg-[#0B3A63] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-semibold rounded-xl cursor-pointer"
            >
              Réessayer la connexion
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl cursor-pointer"
            >
              Changer de compte
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isAdminPortalRoute) {
    return (
      <>
        <SecurityShield />
        <OfflineIndicator />
        <SafeLazyBoundary compact fallback={<span />}>
          <PrivacyConsentBanner />
        </SafeLazyBoundary>
        <SafeLazyBoundary label="Chargement du portail d’administration...">
          <AdminCentralPortal
            isAuthenticated={Boolean(firebaseUser)}
            userEmail={firebaseUser?.email || ''}
            entitlements={serverEntitlements}
            inviteTokenFromUrl={inviteTokenFromUrl}
            authLoading={authLoading}
            authError={authError}
            entitlementsLoading={entitlementsLoading}
            entitlementsError={entitlementsError}
            onSignInGoogle={() => handleGoogleSignIn('login')}
            onRetryEntitlements={() => {
              const current = auth.currentUser || firebaseUser;
              if (current) {
                void fetchServerEntitlements(current, { forceRefreshFirst: true });
              }
            }}
            onSignOut={() => {
              void handleSignOut();
            }}
            onRequestIdToken={requestFreshIdToken}
            onOpenEconomyDashboard={() => setIsAdminDashboardOpen(true)}
            onExitPortal={() => {
              if (typeof window !== 'undefined') {
                const url = new URL(window.location.href);
                url.pathname = '/';
                url.searchParams.delete('portal');
                url.searchParams.delete('invite');
                window.history.replaceState({}, '', `${url.pathname}${url.search}`);
              }
              setInviteTokenFromUrl('');
              setIsAdminPortalRoute(false);
              setIsAdminDashboardOpen(false);
            }}
          />
        </SafeLazyBoundary>
        {serverEntitlements.canAccessAdminDashboard && isAdminDashboardOpen && (
          <SafeLazyBoundary
            label="Chargement du tableau économique..."
            onDismiss={() => setIsAdminDashboardOpen(false)}
          >
            <AdminEconomyDashboard
              isOpen={isAdminDashboardOpen}
              onClose={() => setIsAdminDashboardOpen(false)}
              entitlements={serverEntitlements}
              onRequestIdToken={requestFreshIdToken}
            />
          </SafeLazyBoundary>
        )}
      </>
    );
  }

  if (viewState === 'landing') {
    return (
      <SpatialModeProvider
        value={{
          darkTheme: theme === 'dark',
          reducedMotion: systemPrefersReducedMotion,
        }}
      >
        <SecurityShield />
        <OfflineIndicator />
        <div key="landing" className="aehs-view-enter">
          <SafeLazyBoundary label="Chargement de l’accueil AEHS...">
            <LandingPage
              theme={theme}
              onToggleTheme={handleToggleTheme}
              onLogin={() => handleOpenAuthPage('login')}
              onRegister={() => handleOpenAuthPage('register')}
              onOpenVerifyCert={() =>
                setHonorsModal({
                  open: true,
                  tab: 'verify',
                  certCode: honorsModal.certCode,
                  portfolioUsername: '',
                })
              }
              onOpenAboutModal={(tab) => setAboutModal({ open: true, tab })}
              authLoading={authLoading}
              authError={authError}
            />
          </SafeLazyBoundary>
        </div>
        {honorsModal.open && (
          <SafeLazyBoundary onDismiss={() => setHonorsModal((prev) => ({ ...prev, open: false }))}>
            <HonorsAndVerifyModal
              isOpen={honorsModal.open}
              onClose={() => setHonorsModal((prev) => ({ ...prev, open: false }))}
              initialTab={honorsModal.tab === 'portfolio' ? 'portfolio' : 'verify'}
              initialCertCode={honorsModal.certCode}
              initialPortfolioUsername={honorsModal.portfolioUsername}
              isAuthenticated={false}
            />
          </SafeLazyBoundary>
        )}
        {aboutModal.open && (
          <SafeLazyBoundary onDismiss={() => setAboutModal((prev) => ({ ...prev, open: false }))}>
            <AboutAndFeedbackModal
              isOpen={aboutModal.open}
              initialTab={aboutModal.tab}
              onClose={() => setAboutModal((prev) => ({ ...prev, open: false }))}
            />
          </SafeLazyBoundary>
        )}
      </SpatialModeProvider>
    );
  }

  if (viewState === 'onboarding' || !life || !firebaseUser) {
    return (
      <SpatialModeProvider
        value={{
          darkTheme: theme === 'dark',
          reducedMotion: systemPrefersReducedMotion,
        }}
      >
        <SecurityShield />
        <OfflineIndicator />
        <div key="onboarding" className="aehs-view-enter">
          <SafeLazyBoundary
            label="Chargement de l’inscription..."
            onDismiss={() => {
              setAuthIntent(null);
              authIntentRef.current = null;
              setViewState('landing');
            }}
          >
            <OnboardingScreen
              key={firebaseUser?.uid || 'auth_onboarding'}
              initialName={firebaseUser?.displayName || ''}
              userEmail={firebaseUser?.email || null}
              authIntent={authIntent}
              isGoogleAuthenticated={Boolean(firebaseUser)}
              onStartLife={handleStartLife}
              onGoogleLogin={(intent) => handleGoogleSignIn(intent || 'register')}
              onEmailAuth={handleEmailAuth}
              onPasswordReset={handlePasswordReset}
              onSwitchGoogleAccount={() => handleGoogleSignIn(authIntent || 'login')}
              onBackToLanding={() => {
                setAuthIntent(null);
                authIntentRef.current = null;
                setAuthError(null);
                setAuthProviderDisabled(false);
                if (!life && firebaseUser) {
                  signOutUser().catch(() => {});
                  setFirebaseUser(null);
                }
                setViewState('landing');
              }}
              authLoading={authLoading}
              authError={authError}
              onClearAuthError={() => {
                setAuthError(null);
                setAuthProviderDisabled(false);
              }}
              isEmailProviderDisabled={authProviderDisabled}
              emailVerified={Boolean(firebaseUser?.emailVerified)}
              authProviderIsGoogle={Boolean(
                firebaseUser?.providerData?.some((p) => p.providerId === 'google.com')
              )}
              onResendVerification={handleResendVerificationEmail}
              onRefreshVerification={handleRefreshEmailVerification}
              theme={theme}
              onToggleTheme={handleToggleTheme}
            />
          </SafeLazyBoundary>
        </div>
      </SpatialModeProvider>
    );
  }

  const isCloudSynced = Boolean(firebaseUser);

  const currentStage =
    ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];
  const viewingStage =
    ACADEMIC_STAGES.find((s) => s.id === viewingStageId) || currentStage;
  const nextStage =
    ACADEMIC_STAGES.find((s) => s.order === currentStage.order + 1) || null;

  const totalHoursCompleted = ACADEMIC_STAGES.reduce((sum, stage) => {
    return (
      sum +
      stage.courses.reduce((cSum, course) => {
        const doneInCourse = course.sessions
          .filter((ses) => life.completedSessionIds.includes(ses.id))
          .reduce((sSum, ses) => sSum + ses.durationHours, 0);
        return cSum + doneInCourse;
      }, 0)
    );
  }, 0);

  const getStageCompletedHours = (stageId: string) => {
    const st = ACADEMIC_STAGES.find((s) => s.id === stageId);
    if (!st) return 0;
    return st.courses.reduce((cSum, course) => {
      const done = course.sessions
        .filter((ses) => life.completedSessionIds.includes(ses.id))
        .reduce((sSum, ses) => sSum + ses.durationHours, 0);
      return cSum + done;
    }, 0);
  };

  // Strict sequential merit prerequisites for ALL 16 stages:
  // 1. Cours (>=80%) -> 2. Cas en entreprise -> 3. Stage & Projet tutoriel -> 4. Jury IA (obligatoire) -> 5. Examen QI
  const currentStageHoursDone = getStageCompletedHours(currentStage.id);
  const requiredHoursForExam = Math.ceil(currentStage.totalHours * 0.8);
  const hoursMet = currentStageHoursDone >= requiredHoursForExam;

  const stagePracticeCourses = currentStage.courses.filter((c) => Boolean(c.practiceScenario));
  const donePracticesCount = stagePracticeCourses.filter((c) =>
    life.completedPracticeIds.includes(c.id)
  ).length;
  const practicesUnlocked = hoursMet;
  const practicesMet =
    practicesUnlocked && (stagePracticeCourses.length === 0 || donePracticesCount >= stagePracticeCourses.length);

  const stageTutorialProject = TUTORIAL_PROJECTS.find((p) => p.stageId === currentStage.id);
  const stageTutorialDone =
    !stageTutorialProject ||
    stageTutorialProject.steps.every((st) =>
      (life.completedTutorialStepIds || []).includes(st.id)
    );
  const workshopUnlocked = practicesMet;
  const workshopMet =
    workshopUnlocked &&
    life.completedWorkshopIds.includes(currentStage.workshop.id) &&
    stageTutorialDone;

  const juryUnlocked = workshopMet;
  const juryMet = juryUnlocked && life.passedJuryStageIds.includes(currentStage.id);

  const canTakePassageExam = nextStage !== null && hoursMet && practicesMet && workshopMet && juryMet;

  const isWeeklyQuizDue =
    (life.weeklyQuizzesCompleted || 0) === 0 ||
    Date.now() - (life.lastWeeklyQuizAt || 0) >= 7 * 86400000;

  const emitMilestoneIfPublic = (
    stageTitle: string,
    summary: string,
    category: 'promotion' | 'weekly_quiz' | 'jury' | 'enterprise' | 'eloquence' | 'study'
  ) => {
    if (life.isMinorProtected || !life.leaderboardOptIn || !firebaseUser?.uid || !firebaseUser.emailVerified) return;
    publishLiveMilestone(firebaseUser.uid, life.learnerName, stageTitle, summary, category).catch(
      () => {}
    );
  };

  const trackUserActivity = (params: {
    category:
      | 'session'
      | 'exam'
      | 'jury'
      | 'demotion'
      | 'prep_admin'
      | 'job_search'
      | 'cv_gap'
      | 'recruitment'
      | 'enterprise'
      | 'system';
    action: string;
    detail: string;
    stageId?: string;
    stageOrder?: number;
    inefficiencyPoints?: number;
    riskFlag?: 'normal' | 'warning' | 'critical';
  }) => {
    const targetStageObj =
      ACADEMIC_STAGES.find((s) => s.id === (params.stageId || life.currentStageId)) || currentStage;
    void (async () => {
      try {
        const token = firebaseUser?.emailVerified ? await requestFreshIdToken(false) : null;
        await fetch('/api/activity/track', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            uid: firebaseUser?.uid || 'guest',
            learnerName: life.learnerName,
            stageId: targetStageObj.id,
            stageOrder: params.stageOrder ?? targetStageObj.order,
            category: params.category,
            action: params.action,
            detail: params.detail,
            inefficiencyPoints: params.inefficiencyPoints ?? life.progressionRecords?.inefficiencyPoints ?? 0,
            riskFlag: params.riskFlag || 'normal',
          }),
        });
      } catch {
        // Non-blocking activity tracking
      }
    })();
  };

  const handleCompleteSession = async (
    course: Course,
    sessionId: string,
    durationHours: number,
    meta?: {
      focusActive?: boolean;
      confidenceSummary?: { highConfidenceMistakes: number; unsureCount: number };
    }
  ) => {
    if (life.completedSessionIds.includes(sessionId)) return;

    const focusActive = Boolean(meta?.focusActive);
    const hasHighConfMistake = (meta?.confidenceSummary?.highConfidenceMistakes || 0) > 0;

    const updatedSessionIds = [...life.completedSessionIds, sessionId].slice(0, 1000);
    const allCourseSessionsDone = course.sessions.every((s) =>
      updatedSessionIds.includes(s.id)
    );
    const updatedCourseIds =
      allCourseSessionsDone && !life.completedCourseIds.includes(course.id)
        ? [...life.completedCourseIds, course.id].slice(0, 400)
        : life.completedCourseIds.slice(0, 400);

    const nextMasteryMap: Record<string, MasteryStatus> = {
      ...(life.masteryByCourse || {}),
      [course.id]: allCourseSessionsDone
        ? life.completedPracticeIds.includes(course.id)
          ? 'maitrise'
          : 'comprehension'
        : 'en_cours',
    };

    const nextCoins = resolvePolicyCoinBalance(life.aehsCoins);
    const streakRefDate = life.lastRealDateKey || new Date().toISOString().slice(0, 10);
    const previewDates = (life.activeDateKeys || []).includes(streakRefDate)
      ? (life.activeDateKeys || [])
      : [...(life.activeDateKeys || []), streakRefDate];
    const currentStreak = evaluateWeeklyStreakWithGrace(previewDates, streakRefDate);
    const streakMult = computeStreakXpMultiplier(currentStreak.streakDays);
    const baseSessionXp = allCourseSessionsDone ? 30 : 18;
    const sessionEarnedXp = Math.round(
      baseSessionXp * (focusActive ? 1.25 : 1) * streakMult.multiplier
    );

    const updatedSkills = {
      langage: Math.min(100, Math.round(life.skills.langage + (course.skillDomain === 'langage' ? 4 : 0))),
      logique: Math.min(100, Math.round(life.skills.logique + (course.skillDomain === 'logique' ? 4 : 0))),
      economie: Math.min(100, Math.round(life.skills.economie + (course.skillDomain === 'economie' ? 4 : 0))),
      social: Math.min(100, Math.round(life.skills.social + (course.skillDomain === 'social' ? 4 : 0))),
    };
    const energyCost = focusActive ? 20 : 25;
    const nextEnergy = Math.max(0, Math.round(life.dailyEnergy - energyCost));

    const sessionObj = course.sessions.find((s) => s.id === sessionId);
    const journalEntry = {
      id: `j_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: currentStage.title,
      text: `Séance validée (${durationHours}h${focusActive ? ' · Mode Focus' : ''}${
        streakMult.multiplier > 1 ? ` · Série ${streakMult.label}` : ''
      }) : "${sessionObj?.title}" dans ${course.name} (+${sessionEarnedXp} XP).`,
    };

    const existingMemory = Array.isArray(life.memoryReviews) ? life.memoryReviews : [];
    const memId = `mem_${course.id}`;
    const qSource = course.quizQuestions[0] || {
      question: course.sessions[0]?.checkQuestion,
      options: course.sessions[0]?.checkOptions,
      correctIndex: course.sessions[0]?.correctIndex ?? 0,
      explanation: course.sessions[0]?.checkExplanation || '',
    };
    const updatedMemoryReviews: MemoryReviewItem[] =
      !existingMemory.some((m) => m.id === memId) && qSource.question && qSource.options
        ? [
            ...existingMemory,
            {
              id: memId,
              courseId: course.id,
              courseName: course.name,
              stageTitle: viewingStage.title,
              prompt: qSource.question,
              options: qSource.options,
              correctIndex: qSource.correctIndex,
              explanation: qSource.explanation,
              nextReviewDay: life.virtualDay + 1,
              intervalDays: 1,
              masteryLevel: 1,
              leitnerBox: 1 as const,
              highConfidenceMistake: hasHighConfMistake,
            },
          ].slice(0, 80)
        : existingMemory.map((m) =>
            m.id === memId && hasHighConfMistake
              ? { ...m, highConfidenceMistake: true, nextReviewDay: life.virtualDay + 1, intervalDays: 1 }
              : m
          ).slice(0, 80);

    const todayKey = life.lastRealDateKey || new Date().toISOString().slice(0, 10);
    const weekKey = getCurrentIsoWeekKey(todayKey);
    const prevDates = life.activeDateKeys || [];
    const nextActiveDateKeys = prevDates.includes(todayKey)
      ? prevDates.slice(-90)
      : [...prevDates, todayKey].slice(-90);
    const prevQuestStats =
      life.weeklyQuestStats?.weekKey === weekKey
        ? life.weeklyQuestStats
        : { weekKey, sessionsCount: 0, mockExamsCount: 0, simulatorCasesCount: 0 };
    const nextWeeklyQuestStats = {
      ...prevQuestStats,
      sessionsCount: prevQuestStats.sessionsCount + 1,
    };
    const skillBucket =
      course.skillDomain === 'logique'
        ? 'comp_calcul'
        : course.skillDomain === 'economie'
        ? 'comp_gestion'
        : 'comp_observation';
    const prevSkillDates = life.skillSuccessDates?.[skillBucket] || [];
    const nextSkillSuccessDates = {
      ...(life.skillSuccessDates || {}),
      [skillBucket]: prevSkillDates.includes(todayKey)
        ? prevSkillDates
        : [...prevSkillDates, todayKey].slice(-30),
    };
    const earnedXp = sessionEarnedXp;
    const nextXpPoints = Math.min(1000000, (life.xpPoints ?? 0) + earnedXp);

    setLife({
      ...life,
      dailyEnergy: nextEnergy,
      aehsCoins: nextCoins,
      xpPoints: nextXpPoints,
      activeDateKeys: nextActiveDateKeys,
      skillSuccessDates: nextSkillSuccessDates,
      weeklyQuestStats: nextWeeklyQuestStats,
      masteryByCourse: nextMasteryMap,
      completedSessionIds: updatedSessionIds,
      completedCourseIds: updatedCourseIds,
      memoryReviews: updatedMemoryReviews,
      skills: updatedSkills,
      journal: [journalEntry, ...life.journal],
    });

    const synced = await safeCloudUpdate(
      {
        dailyEnergy: nextEnergy,
        aehsCoins: nextCoins,
        xpPoints: nextXpPoints,
        activeDateKeys: nextActiveDateKeys,
        skillSuccessDates: nextSkillSuccessDates,
        weeklyQuestStats: nextWeeklyQuestStats,
        masteryByCourse: nextMasteryMap,
        completedSessionIds: updatedSessionIds,
        completedCourseIds: updatedCourseIds,
        completedPracticeIds: life.completedPracticeIds.slice(0, 400),
        memoryReviews: updatedMemoryReviews,
        skills: updatedSkills,
      },
      journalEntry
    );
    const doneInCourse = course.sessions.filter((s) => updatedSessionIds.includes(s.id)).length;
    const totalInCourse = Math.max(1, course.sessions.length);
    const courseMasteryPct = Math.round((doneInCourse / totalInCourse) * 100);
    void syncCompetencyProgress({
      competencyId: `course_${course.id}`,
      attempts: doneInCourse,
      successfulAttempts: doneInCourse,
      masteryLevel: courseMasteryPct,
      retentionScore: allCourseSessionsDone ? 85 : 65,
      status: allCourseSessionsDone
        ? life.completedPracticeIds.includes(course.id)
          ? 'mastered'
          : 'provisional'
        : 'learning',
    });
    if (!synced) {
      enqueueOfflineMutation({
        id: `mut_ses_${sessionId}`,
        type: 'complete_session',
        sessionId,
        courseId: course.id,
        updatedAtMs: Date.now(),
      }).catch(() => {});
      if (allCourseSessionsDone) {
        enqueueOfflineMutation({
          id: `mut_crs_${course.id}`,
          type: 'complete_course',
          courseId: course.id,
          updatedAtMs: Date.now(),
        }).catch(() => {});
      }
    }
    if (allCourseSessionsDone) {
      emitMilestoneIfPublic(
        viewingStage.title,
        `A validé l’intégralité du cours "${course.name}" (${course.totalHours}h).`,
        'study'
      );
    }
    trackUserActivity({
      category: 'session',
      action: allCourseSessionsDone ? 'COURS_VALIDE' : 'SEANCE_VALIDEE',
      detail: `${course.name} · Séance ${sessionId} (${durationHours}h)`,
      stageId: viewingStage.id,
      stageOrder: viewingStage.order,
    });
  };

  const handleCompletePractice = async (courseId: string) => {
    if (life.completedPracticeIds.includes(courseId)) return;

    const updatedPractices = [...life.completedPracticeIds, courseId].slice(0, 400);
    const updatedSkills = {
      ...life.skills,
      economie: Math.min(100, Math.round(life.skills.economie + 3)),
      logique: Math.min(100, Math.round(life.skills.logique + 2)),
    };

    const courseObj = viewingStage.courses.find((c) => c.id === courseId);
    const journalEntry = {
      id: `j_pr_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: viewingStage.title,
      text: `Pratique réelle en entreprise réussie pour le cours "${courseObj?.name || courseId}".`,
    };

    setLife({
      ...life,
      completedPracticeIds: updatedPractices,
      skills: updatedSkills,
      journal: [journalEntry, ...life.journal],
    });

    const synced = await safeCloudUpdate(
      {
        dailyEnergy: life.dailyEnergy,
        completedSessionIds: life.completedSessionIds.slice(0, 1000),
        completedCourseIds: life.completedCourseIds.slice(0, 400),
        completedPracticeIds: updatedPractices,
        memoryReviews: (life.memoryReviews || []).slice(0, 80),
        skills: updatedSkills,
      },
      journalEntry
    );
    void syncCompetencyProgress({
      competencyId: `practice_${courseId}`,
      attempts: 1,
      successfulAttempts: 1,
      masteryLevel: 100,
      retentionScore: 90,
      status: 'mastered',
    });
    if (!synced) {
      enqueueOfflineMutation({
        id: `mut_prac_${courseId}`,
        type: 'complete_practice',
        practiceId: courseId,
        updatedAtMs: Date.now(),
      }).catch(() => {});
    }
  };

  const handleRecordMemoryReviews = async (
    updatedItems: MemoryReviewItem[],
    scorePct: number,
    xpEarned = 0
  ) => {
    const cleanItems = updatedItems.slice(0, 80);
    const todayKey = life.lastRealDateKey || new Date().toISOString().slice(0, 10);
    const weekKey = getCurrentIsoWeekKey(todayKey);
    const prevDates = life.activeDateKeys || [];
    const nextActiveDateKeys = prevDates.includes(todayKey)
      ? prevDates.slice(-90)
      : [...prevDates, todayKey].slice(-90);
    const prevQuestStats =
      life.weeklyQuestStats?.weekKey === weekKey
        ? life.weeklyQuestStats
        : { weekKey, sessionsCount: 0, mockExamsCount: 0, simulatorCasesCount: 0 };
    const nextWeeklyQuestStats = {
      ...prevQuestStats,
      sessionsCount: prevQuestStats.sessionsCount + 1,
    };
    const nextXpPoints = Math.min(1000000, (life.xpPoints ?? 0) + (xpEarned || 15));
    const updatedSkills = {
      ...life.skills,
      logique: Math.min(100, Math.round(life.skills.logique + (scorePct >= 60 ? 2 : 1))),
    };
    const journalEntry = {
      id: `j_mem_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: currentStage.title,
      text: `Session Leitner & Mémoire Longue achevée (${scorePct}%, +${xpEarned || 15} XP).`,
    };

    setLife({
      ...life,
      memoryReviews: cleanItems,
      xpPoints: nextXpPoints,
      activeDateKeys: nextActiveDateKeys,
      weeklyQuestStats: nextWeeklyQuestStats,
      skills: updatedSkills,
      journal: [journalEntry, ...life.journal],
    });

    await safeCloudUpdate(
      {
        memoryReviews: cleanItems,
        skills: updatedSkills,
      },
      journalEntry
    );
  };

  const handleFocusReward = (xpDelta: number, reason: string) => {
    const nextFocusStats = {
      totalFocusSeconds: (life.focusStats?.totalFocusSeconds || 0) + 120,
      bonusesEarned: (life.focusStats?.bonusesEarned || 0) + 1,
      penaltiesCount: life.focusStats?.penaltiesCount || 0,
      distractionsCount: life.focusStats?.distractionsCount || 0,
    };
    const journalEntry = {
      id: `j_focus_ok_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: currentStage.title,
      text: `Bonus Mode Focus (+${xpDelta} XP) : ${reason}.`,
    };
    setLife((prev) =>
      prev
        ? {
            ...prev,
            xpPoints: Math.min(1000000, (prev.xpPoints ?? 0) + xpDelta),
            focusStats: nextFocusStats,
            journal: [journalEntry, ...prev.journal].slice(0, 200),
          }
        : prev
    );
    safeCloudUpdate({ focusStats: nextFocusStats }, journalEntry).catch(() => {});
  };

  const handleFocusPenalty = (_coinsDelta: number, energyDelta: number, reason: string) => {
    const nextCoins = resolvePolicyCoinBalance(life.aehsCoins);
    const nextEnergy = Math.max(0, Math.round(life.dailyEnergy - energyDelta));
    const nextFocusStats = {
      totalFocusSeconds: life.focusStats?.totalFocusSeconds || 0,
      bonusesEarned: life.focusStats?.bonusesEarned || 0,
      penaltiesCount: (life.focusStats?.penaltiesCount || 0) + 1,
      distractionsCount: (life.focusStats?.distractionsCount || 0) + 1,
    };
    const journalEntry = {
      id: `j_focus_pen_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: currentStage.title,
      text: `Pénalité Mode Focus (-${energyDelta}% énergie) : ${reason}.`,
    };
    setLife((prev) =>
      prev
        ? {
            ...prev,
            aehsCoins: nextCoins,
            dailyEnergy: nextEnergy,
            focusStats: nextFocusStats,
            journal: [journalEntry, ...prev.journal].slice(0, 200),
          }
        : prev
    );
    safeCloudUpdate(
      { aehsCoins: nextCoins, dailyEnergy: nextEnergy, focusStats: nextFocusStats },
      journalEntry
    ).catch(() => {});
  };

  const handleMandatoryFail = async (
    failedCourseIds: string[],
    failedStageIds: string[],
    scorePct: number
  ) => {
    const prevState = life.mandatoryChallengeState;
    const nextFailures = (prevState?.failureCount || 0) + 1;
    const nextAttemptSeed = (prevState?.attemptSeed || 0) + 1;

    // Conséquences progressives selon le nombre d'échecs (aucune pénalité monétaire en pré-monétisation)
    const energyPenalty = nextFailures === 1 ? 10 : nextFailures === 2 ? 20 : 30;
    const skillPenalty = nextFailures === 1 ? 0 : nextFailures === 2 ? 1 : 2;

    const nextEnergy = Math.max(0, Math.round(life.dailyEnergy - energyPenalty));
    const nextCoins = resolvePolicyCoinBalance(life.aehsCoins);
    const nextSkills = {
      langage: Math.max(0, life.skills.langage - skillPenalty),
      logique: Math.max(0, life.skills.logique - skillPenalty),
      economie: Math.max(0, life.skills.economie - skillPenalty),
      social: Math.max(0, life.skills.social - skillPenalty),
    };

    const failedNames = failedCourseIds.map((cid) => {
      for (const st of ACADEMIC_STAGES) {
        const c = st.courses.find((cr) => cr.id === cid);
        if (c) return `${c.name} (${st.title})`;
      }
      return cid;
    });

    const consequenceMsg = `Échec #${nextFailures} (${scorePct}%) : -${energyPenalty}% énergie${
      skillPenalty > 0 ? `, -${skillPenalty} pt sur les compétences` : ''
    }. Révision obligatoire.`;

    const nextMandatoryState: MandatoryChallengeState = {
      active: true,
      cycleLabel: prevState?.cycleLabel || activeMandatoryCycleLabel,
      failureCount: nextFailures,
      attemptSeed: nextAttemptSeed,
      failedCourseIds: failedCourseIds.length > 0 ? failedCourseIds : [currentStage.courses[0]?.id || ''],
      failedCourseNames: failedNames.length > 0 ? failedNames : [currentStage.title],
      failedStageIds: failedStageIds.length > 0 ? failedStageIds : [currentStage.id],
      mustReviseCourseId: failedCourseIds[0] || currentStage.courses[0]?.id,
      revisionConfirmed: false,
      lastScorePct: scorePct,
      consequencesLog: [consequenceMsg, ...(prevState?.consequencesLog || [])].slice(0, 10),
      triggeredDay: life.virtualDay,
    };

    const journalEntry = {
      id: `j_mand_fail_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: currentStage.title,
      text: `Défi obligatoire ${nextMandatoryState.cycleLabel} échoué — ${consequenceMsg}`,
    };

    const baseFailedLife: VirtualLifeState = {
      ...life,
      dailyEnergy: nextEnergy,
      aehsCoins: nextCoins,
      skills: nextSkills,
      mandatoryChallengeState: nextMandatoryState,
      journal: [journalEntry, ...life.journal].slice(0, 200),
    };

    const evalDemotion = founderUnlimited
      ? null
      : evaluateInefficiencyStatus(baseFailedLife, {
          source: 'mandatory_revision_fail',
          reason: `Échec révision obligatoire ${nextMandatoryState.cycleLabel} (${scorePct}%)`,
        });

    if (
      evalDemotion &&
      (evalDemotion.decision === 'standard_demotion' || evalDemotion.decision === 'severe_demotion')
    ) {
      const { nextLife, demotionEvent } = applyDemotionToLifeState(baseFailedLife, {
        targetStageId: evalDemotion.targetStage.id,
        tier: evalDemotion.decision === 'severe_demotion' ? 'severe' : 'standard',
        reason: evalDemotion.summary,
        triggeredCriteria: evalDemotion.triggeredCriteria,
        inefficiencyPointsAtDemotion: evalDemotion.nextInefficiencyPoints,
        triggeredBy: 'system_rules',
      });
      setLife(nextLife);
      setViewingStageId(nextLife.currentStageId);
      setIsMemoryOpen(false);
      setActiveCourse(null);
      setSyncNotice(evalDemotion.summary);
      await safeCloudUpdate(
        {
          age: nextLife.age,
          schoolYear: nextLife.schoolYear,
          currentStageId: nextLife.currentStageId,
          unlockedStageIds: nextLife.unlockedStageIds,
          dailyEnergy: nextLife.dailyEnergy,
          aehsCoins: nextCoins,
          skills: nextSkills,
          mandatoryChallengeState: nextMandatoryState,
          progressionRecords: nextLife.progressionRecords,
        },
        nextLife.journal[0]
      );
      trackUserActivity({
        category: 'demotion',
        action: 'RETROGRADATION_AUTOMATIQUE',
        detail: `${demotionEvent.fromStageId} → ${demotionEvent.toStageId} : ${evalDemotion.summary}`,
        stageId: nextLife.currentStageId,
        inefficiencyPoints: evalDemotion.nextInefficiencyPoints,
        riskFlag: 'critical',
      });
      return;
    }

    const nextMeta = {
      ...(baseFailedLife.progressionRecords || {}),
      inefficiencyPoints:
        evalDemotion?.nextInefficiencyPoints ??
        (baseFailedLife.progressionRecords?.inefficiencyPoints || 0),
      consecutiveFailures:
        evalDemotion?.nextConsecutiveFailures ??
        (baseFailedLife.progressionRecords?.consecutiveFailures || 0),
      ...(evalDemotion?.decision === 'warning'
        ? {
            lastDemotionAlert: {
              id: `warn_${Date.now()}`,
              fromStageId: life.currentStageId,
              toStageId: life.currentStageId,
              tier: 'warning' as const,
              reason: evalDemotion.summary,
              createdAtIso: new Date().toISOString(),
            },
          }
        : {}),
    };

    setLife({
      ...baseFailedLife,
      progressionRecords: nextMeta,
    });

    await safeCloudUpdate(
      {
        dailyEnergy: nextEnergy,
        aehsCoins: nextCoins,
        skills: nextSkills,
        mandatoryChallengeState: nextMandatoryState,
        progressionRecords: nextMeta,
      },
      journalEntry
    );
    trackUserActivity({
      category: 'exam',
      action: 'REVISION_OBLIGATOIRE_ECHOUEE',
      detail: consequenceMsg,
      inefficiencyPoints: nextMeta.inefficiencyPoints,
      riskFlag: nextMeta.inefficiencyPoints >= 2 ? 'warning' : 'normal',
    });
  };

  const handleMandatoryRevisionClick = (courseId: string, stageId: string) => {
    const st =
      ACADEMIC_STAGES.find((s) => s.id === stageId) ||
      ACADEMIC_STAGES.find((s) => s.courses.some((c) => c.id === courseId)) ||
      currentStage;
    const courseToRevise = st.courses.find((c) => c.id === courseId) || st.courses[0];
    if (!courseToRevise) return;

    setIsMemoryOpen(false);
    setViewingStageId(st.id);
    setActiveCourse(courseToRevise);
    setCourseInitialTab('cours');
    setIsMandatoryRevisionMode(true);
  };

  const handleConfirmMandatoryRevision = async () => {
    const prevState = life.mandatoryChallengeState;
    const nextMandatoryState: MandatoryChallengeState = {
      active: true,
      cycleLabel: prevState?.cycleLabel || activeMandatoryCycleLabel,
      failureCount: prevState?.failureCount || 0,
      attemptSeed: prevState?.attemptSeed || 1,
      failedCourseIds: prevState?.failedCourseIds || [],
      failedCourseNames: prevState?.failedCourseNames || [],
      failedStageIds: prevState?.failedStageIds || [currentStage.id],
      mustReviseCourseId: prevState?.mustReviseCourseId,
      revisionConfirmed: true,
      lastScorePct: prevState?.lastScorePct,
      consequencesLog: prevState?.consequencesLog || [],
      triggeredDay: prevState?.triggeredDay || life.virtualDay,
    };
    setLife((prev) =>
      prev ? { ...prev, mandatoryChallengeState: nextMandatoryState } : prev
    );
    await safeCloudUpdate({ mandatoryChallengeState: nextMandatoryState });
    setIsMandatoryRevisionMode(false);
    setActiveCourse(null);
    setIsMemoryOpen(true);
  };

  const handleMandatoryPass = async () => {
    const label = life.mandatoryChallengeState?.cycleLabel || activeMandatoryCycleLabel;
    const nextCoins = resolvePolicyCoinBalance(life.aehsCoins);
    const nextXp = Math.min(1000000, (life.xpPoints ?? 0) + 40);
    const bumpedMemoryReviews: MemoryReviewItem[] = (life.memoryReviews || []).map((m) =>
      m.nextReviewDay <= life.virtualDay || m.highConfidenceMistake
        ? {
            ...m,
            highConfidenceMistake: false,
            intervalDays: Math.min(30, m.intervalDays >= 7 ? 30 : m.intervalDays >= 3 ? 7 : 3),
            nextReviewDay:
              life.virtualDay +
              Math.min(30, m.intervalDays >= 7 ? 30 : m.intervalDays >= 3 ? 7 : 3),
          }
        : m
    );
    const clearedState: MandatoryChallengeState = {
      active: false,
      cycleLabel: label,
      failureCount: 0,
      attemptSeed: 0,
      failedCourseIds: [],
      failedCourseNames: [],
      failedStageIds: [],
      revisionConfirmed: false,
      consequencesLog: [],
      triggeredDay: life.virtualDay,
    };
    const journalEntry = {
      id: `j_mand_pass_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: currentStage.title,
      text: `Défi obligatoire ${label} réussi (+40 XP) !`,
    };
    setLife((prev) =>
      prev
        ? {
            ...prev,
            aehsCoins: nextCoins,
            xpPoints: nextXp,
            memoryReviews: bumpedMemoryReviews,
            mandatoryChallengeState: clearedState,
            journal: [journalEntry, ...prev.journal].slice(0, 200),
          }
        : prev
    );
    setIsMandatoryRevisionMode(false);
    await safeCloudUpdate(
      {
        aehsCoins: nextCoins,
        memoryReviews: bumpedMemoryReviews,
        mandatoryChallengeState: clearedState,
      },
      journalEntry
    );
  };

  const handleCompleteWeeklyQuiz = async (
    scorePct: number,
    questionsCount: number,
    stageSpan: string
  ) => {
    const now = Date.now();
    const nextCount = Math.min(1000, (life.weeklyQuizzesCompleted || 0) + 1);
    const newItem: WeeklyQuizResultItem = {
      id: `wq_${now}`,
      completedAt: now,
      stageTitle: stageSpan.slice(0, 120),
      scorePct,
      questionsCount,
    };
    const nextHistory = [newItem, ...(life.weeklyQuizHistory || [])].slice(0, 30);
    const delta = scorePct >= 75 ? 2 : 1;
    const updatedSkills = {
      ...life.skills,
      logique: Math.min(100, Math.round(life.skills.logique + delta)),
      langage: Math.min(100, Math.round(life.skills.langage + delta)),
      economie: Math.min(100, Math.round(life.skills.economie + delta)),
    };
    const journalEntry = {
      id: `j_wq_${now}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: currentStage.title,
      text: `Bilan Hebdomadaire Cumulatif réussi (${scorePct}% sur ${questionsCount} épreuves — ${stageSpan}).`,
    };

    const todayKey = life.lastRealDateKey || new Date().toISOString().slice(0, 10);
    const weekKey = getCurrentIsoWeekKey(todayKey);
    const prevQuestStats =
      life.weeklyQuestStats?.weekKey === weekKey
        ? life.weeklyQuestStats
        : { weekKey, sessionsCount: 0, mockExamsCount: 0, simulatorCasesCount: 0 };
    const nextWeeklyQuestStats = {
      ...prevQuestStats,
      mockExamsCount: prevQuestStats.mockExamsCount + (scorePct >= 50 ? 1 : 0),
    };
    const nextXpPoints = Math.min(1000000, (life.xpPoints ?? 0) + Math.round(scorePct / 2));

    setLife({
      ...life,
      lastWeeklyQuizAt: now,
      weeklyQuizzesCompleted: nextCount,
      weeklyQuizHistory: nextHistory,
      weeklyQuestStats: nextWeeklyQuestStats,
      xpPoints: nextXpPoints,
      skills: updatedSkills,
      journal: [journalEntry, ...life.journal],
    });

    await safeCloudUpdate(
      {
        lastWeeklyQuizAt: now,
        weeklyQuizzesCompleted: nextCount,
        weeklyQuizHistory: nextHistory,
        skills: updatedSkills,
      },
      journalEntry
    );
    emitMilestoneIfPublic(
      currentStage.title,
      `Bilan Hebdomadaire cumulatif validé à ${scorePct}% (${stageSpan}).`,
      'weekly_quiz'
    );
  };

  const handleAdvanceEnterprise = async (
    nextEnterprise: EnterpriseSimState,
    economieDelta: number,
    logSummary: string
  ) => {
    const activeId = sanitizeActiveEnterpriseId(life.activeEnterpriseId);
    const currentPortfolio = sanitizeEnterprisePortfolio(
      life.enterprisePortfolio,
      activeId,
      life.enterprise || createDefaultEnterprise(life.learnerName),
      life.learnerName
    );
    const updatedPortfolio = {
      ...currentPortfolio,
      [activeId]: nextEnterprise,
    };
    const coreEnterprise = sanitizeEnterprise(nextEnterprise, life.learnerName);
    const updatedSkills = {
      ...life.skills,
      economie: Math.min(100, Math.round(life.skills.economie + economieDelta)),
    };
    const journalEntry = {
      id: `j_ent_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: nextEnterprise.companyName,
      text: logSummary.slice(0, 400),
    };

    const todayKey = life.lastRealDateKey || new Date().toISOString().slice(0, 10);
    const weekKey = getCurrentIsoWeekKey(todayKey);
    const prevQuestStats =
      life.weeklyQuestStats?.weekKey === weekKey
        ? life.weeklyQuestStats
        : { weekKey, sessionsCount: 0, mockExamsCount: 0, simulatorCasesCount: 0 };
    const nextWeeklyQuestStats = {
      ...prevQuestStats,
      simulatorCasesCount: prevQuestStats.simulatorCasesCount + 1,
    };
    const nextXpPoints = Math.min(1000000, (life.xpPoints ?? 0) + 35);

    setLife({
      ...life,
      enterprise: nextEnterprise,
      activeEnterpriseId: activeId,
      enterprisePortfolio: updatedPortfolio,
      weeklyQuestStats: nextWeeklyQuestStats,
      xpPoints: nextXpPoints,
      skills: updatedSkills,
      journal: [journalEntry, ...life.journal],
    });

    await safeCloudUpdate(
      {
        enterprise: coreEnterprise,
        activeEnterpriseId: activeId,
        enterprisePortfolio: updatedPortfolio,
        skills: updatedSkills,
      },
      journalEntry
    );
    emitMilestoneIfPublic(
      nextEnterprise.companyName,
      `Mois ${nextEnterprise.month} clôturé (${nextEnterprise.taxComplianceScore}% DGI) — ${logSummary.slice(0, 120)}`,
      'enterprise'
    );
  };

  const handleSwitchEnterprise = async (
    enterpriseId: string,
    createdState?: EnterpriseSimState
  ) => {
    const cleanId = sanitizeActiveEnterpriseId(enterpriseId);
    const currentPortfolio = sanitizeEnterprisePortfolio(
      life.enterprisePortfolio,
      sanitizeActiveEnterpriseId(life.activeEnterpriseId),
      life.enterprise || createDefaultEnterprise(life.learnerName),
      life.learnerName
    );
    const targetEnterprise =
      createdState ||
      currentPortfolio[cleanId] ||
      createEnterpriseFromTemplate(cleanId, life.learnerName);

    const updatedPortfolio = {
      ...currentPortfolio,
      [cleanId]: targetEnterprise,
    };
    const coreEnterprise = sanitizeEnterprise(targetEnterprise, life.learnerName);

    const journalEntry = {
      id: `j_sw_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: targetEnterprise.companyName,
      text: `Immersion multi-entreprises : prise de poste (${targetEnterprise.employeeRole || 'Analyste'}) chez "${targetEnterprise.companyName}".`,
    };

    setLife({
      ...life,
      activeEnterpriseId: cleanId,
      enterprise: targetEnterprise,
      enterprisePortfolio: updatedPortfolio,
      journal: [journalEntry, ...life.journal],
    });

    await safeCloudUpdate(
      {
        activeEnterpriseId: cleanId,
        enterprise: coreEnterprise,
        enterprisePortfolio: updatedPortfolio,
      },
      journalEntry
    );
  };

  const handleUpdateEnterpriseRole = async (roleTitle: string) => {
    const cleanRole = roleTitle.trim().slice(0, 60);
    if (!cleanRole) return;
    const activeId = sanitizeActiveEnterpriseId(life.activeEnterpriseId);
    const currentPortfolio = sanitizeEnterprisePortfolio(
      life.enterprisePortfolio,
      activeId,
      life.enterprise || createDefaultEnterprise(life.learnerName),
      life.learnerName
    );
    const activeEnt = currentPortfolio[activeId] || life.enterprise;
    const updatedEnt: EnterpriseSimState = {
      ...activeEnt,
      employeeRole: cleanRole,
      lastEventSummary: `Poste simulé mis à jour : ${cleanRole}.`,
    };
    const updatedPortfolio = {
      ...currentPortfolio,
      [activeId]: updatedEnt,
    };

    setLife({
      ...life,
      enterprise: updatedEnt,
      enterprisePortfolio: updatedPortfolio,
    });

    await safeCloudUpdate({
      enterprisePortfolio: updatedPortfolio,
    });
  };

  const handleCompleteTutorialStep = async (
    stepId: string,
    stageTitle: string,
    stepTitle: string
  ) => {
    const existing = Array.isArray(life.completedTutorialStepIds)
      ? life.completedTutorialStepIds
      : [];
    if (existing.includes(stepId)) return;

    const updatedSteps = [...existing, stepId].slice(0, 100);
    const updatedSkills = {
      ...life.skills,
      logique: Math.min(100, Math.round(life.skills.logique + 2)),
      economie: Math.min(100, Math.round(life.skills.economie + 1)),
      langage: Math.min(100, Math.round(life.skills.langage + 1)),
    };
    const journalEntry = {
      id: `j_tut_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle,
      text: `Étape du Projet Tutoriel validée (${stageTitle}) : ${stepTitle}.`,
    };

    setLife({
      ...life,
      completedTutorialStepIds: updatedSteps,
      skills: updatedSkills,
      journal: [journalEntry, ...life.journal],
    });

    await safeCloudUpdate(
      {
        completedTutorialStepIds: updatedSteps,
        skills: updatedSkills,
      },
      journalEntry
    );
    emitMilestoneIfPublic(
      stageTitle,
      `Projet Tutoriel avancé : "${stepTitle}".`,
      'study'
    );
  };

  const handleCompletePrepTraining = async (
    prepId: string,
    stageTitle: string,
    prepTitle: string
  ) => {
    const existing = Array.isArray(life.completedPrepTrainingIds)
      ? life.completedPrepTrainingIds
      : [];
    if (existing.includes(prepId)) return;

    const updatedPrepIds = [...existing, prepId].slice(0, 40);
    const nextCoins = resolvePolicyCoinBalance(life.aehsCoins);
    const nextXp = Math.min(1000000, (life.xpPoints ?? 0) + 25);
    const updatedSkills = {
      ...life.skills,
      economie: Math.min(100, Math.round(life.skills.economie + 2)),
      logique: Math.min(100, Math.round(life.skills.logique + 2)),
    };
    const journalEntry = {
      id: `j_prep_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle,
      text: `Pré-entraînement validé & verrouillé (${stageTitle}) : ${prepTitle} (+25 XP).`,
    };

    setLife({
      ...life,
      completedPrepTrainingIds: updatedPrepIds,
      aehsCoins: nextCoins,
      xpPoints: nextXp,
      skills: updatedSkills,
      journal: [journalEntry, ...life.journal],
    });

    await safeCloudUpdate(
      {
        completedPrepTrainingIds: updatedPrepIds,
        aehsCoins: nextCoins,
        xpPoints: nextXp,
        skills: updatedSkills,
      },
      journalEntry
    );
  };

  const handleCompleteAdminPrep = async (
    prepId: string,
    prepTitle: string,
    xpReward: number
  ) => {
    const existingLegacy = Array.isArray(life.completedPrepTrainingIds)
      ? life.completedPrepTrainingIds
      : [];
    const existingAdmin = Array.isArray(life.progressionRecords?.completedAdminPrepIds)
      ? life.progressionRecords!.completedAdminPrepIds!
      : [];
    if (existingAdmin.includes(prepId) && existingLegacy.includes(prepId)) return;

    const updatedAdminPrepIds = Array.from(new Set([...existingAdmin, prepId])).slice(0, 20);
    const updatedLegacyPrepIds = Array.from(new Set([...existingLegacy, prepId])).slice(0, 40);
    const nextXp = Math.min(1000000, (life.xpPoints ?? 0) + Math.max(15, xpReward));
    const updatedSkills = {
      ...life.skills,
      economie: Math.min(100, Math.round(life.skills.economie + 2)),
      social: Math.min(100, Math.round(life.skills.social + 2)),
    };
    const nextMeta = {
      ...(life.progressionRecords || {}),
      completedAdminPrepIds: updatedAdminPrepIds,
    };
    const journalEntry: LifeJournalEntry = {
      id: `j_admp_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: 'Préparation Administration AEHS',
      text: `Module préparatoire administration validé (${prepId}) : ${prepTitle} (+${xpReward} XP).`,
    };

    setLife((prev) =>
      prev
        ? {
            ...prev,
            completedPrepTrainingIds: updatedLegacyPrepIds,
            xpPoints: nextXp,
            skills: updatedSkills,
            progressionRecords: nextMeta,
            journal: [journalEntry, ...prev.journal].slice(0, 200),
          }
        : prev
    );

    await safeCloudUpdate(
      {
        completedPrepTrainingIds: updatedLegacyPrepIds,
        xpPoints: nextXp,
        skills: updatedSkills,
        progressionRecords: nextMeta,
      },
      journalEntry
    );
    trackUserActivity({
      category: 'prep_admin',
      action: 'MODULE_PREPA_ADMIN_VALIDE',
      detail: `${prepId} — ${prepTitle}`,
    });
  };

  const handleCompleteWealthMilestone = async (
    wealthId: string,
    stageTitle: string,
    wealthTitle: string
  ) => {
    const existing = Array.isArray(life.wealthMilestonesCompleted)
      ? life.wealthMilestonesCompleted
      : [];
    if (existing.includes(wealthId)) return;

    const updatedWealthIds = [...existing, wealthId].slice(0, 40);
    const nextCoins = resolvePolicyCoinBalance(life.aehsCoins);
    const nextXp = Math.min(1000000, (life.xpPoints ?? 0) + 20);
    const updatedSkills = {
      ...life.skills,
      economie: Math.min(100, Math.round(life.skills.economie + 3)),
      social: Math.min(100, Math.round(life.skills.social + 1)),
    };
    const journalEntry = {
      id: `j_wlth_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle,
      text: `Pilier Architecture de la Richesse maîtrisé (${stageTitle}) : ${wealthTitle} (+20 XP).`,
    };

    setLife({
      ...life,
      wealthMilestonesCompleted: updatedWealthIds,
      aehsCoins: nextCoins,
      xpPoints: nextXp,
      skills: updatedSkills,
      journal: [journalEntry, ...life.journal],
    });

    await safeCloudUpdate(
      {
        wealthMilestonesCompleted: updatedWealthIds,
        aehsCoins: nextCoins,
        xpPoints: nextXp,
        skills: updatedSkills,
      },
      journalEntry
    );
  };

  const handlePassEloquenceMode = async (mode: EloquenceMode, scoreOn20: number) => {
    const existingModes = Array.isArray(life.eloquencePassedModes) ? life.eloquencePassedModes : [];
    const nextModes = existingModes.includes(mode)
      ? existingModes
      : [...existingModes, mode].slice(0, 10);
    const updatedSkills = {
      ...life.skills,
      langage: Math.min(100, Math.round(life.skills.langage + 4)),
      social: Math.min(100, Math.round(life.skills.social + 4)),
    };
    const journalEntry = {
      id: `j_elo_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: currentStage.title,
      text: `Atelier d’Éloquence & Crise validé (${scoreOn20}/20) — Mode : ${mode}.`,
    };

    setLife({
      ...life,
      eloquencePassedModes: nextModes,
      skills: updatedSkills,
      journal: [journalEntry, ...life.journal],
    });

    await safeCloudUpdate(
      {
        eloquencePassedModes: nextModes,
        skills: updatedSkills,
      },
      journalEntry
    );
    emitMilestoneIfPublic(
      currentStage.title,
      `Épreuve d’Éloquence & Crise validée (${scoreOn20}/20 · ${mode}).`,
      'eloquence'
    );
  };

  const handleToggleLeaderboardOptIn = async (optIn: boolean) => {
    if (life.isMinorProtected) {
      setSyncNotice('Protection Mode Enfant (2–12 ans) : la visibilité publique reste désactivée.');
      return;
    }
    setLife({
      ...life,
      leaderboardOptIn: optIn,
    });
    const meritScore = Math.min(
      100000,
      Math.round(
        totalHoursCompleted * 10 +
          life.passedJuryStageIds.length * 150 +
          life.completedWorkshopIds.length * 80 +
          (life.eloquencePassedModes?.length || 0) * 100 +
          (life.weeklyQuizzesCompleted || 0) * 90
      )
    );
    if (firebaseUser?.uid && firebaseUser.emailVerified) {
      try {
        await updateCloudLifeFields(firebaseUser.uid, { leaderboardOptIn: optIn });
        await syncLeaderboardEntry(firebaseUser.uid, optIn, {
          displayName: life.learnerName,
          photoUrl: life.photoUrl,
          currentStageTitle: currentStage.title,
          stageOrder: currentStage.order,
          totalHours: totalHoursCompleted,
          juriesPassed: life.passedJuryStageIds.length,
          weeklyQuizzesPassed: life.weeklyQuizzesCompleted || 0,
          lastMilestone: life.journal[0]?.text?.slice(0, 180) || '',
          meritScore,
        });
      } catch {
        setSyncNotice('Préférence de classement enregistrée localement.');
      }
    }
  };

  const handleSelectViewingStage = (stageId: string) => {
    const targetStage = ACADEMIC_STAGES.find((s) => s.id === stageId);
    if (!targetStage) return;
    const curStageObj =
      ACADEMIC_STAGES.find((s) => s.id === life?.currentStageId) || ACADEMIC_STAGES[0];
    const isStageAccessible =
      targetStage.order <= curStageObj.order &&
      ((life?.unlockedStageIds || []).includes(targetStage.id) || targetStage.id === curStageObj.id);

    if (!isStageAccessible) {
      setSyncNotice(
        "Vous ne pouvez pas ouvrir une classe supérieure tant que votre classe actuelle n'est pas encore validée."
      );
      return;
    }
    setViewingStageId(stageId);
  };

  const handleRecordStagePenalty = async (
    stageId: string,
    type: StagePenaltyRecord['type'],
    pointsPenalty: number,
    energyPenalty: number,
    reason: string
  ) => {
    const newPenalty: StagePenaltyRecord = {
      id: `pen_${Date.now()}`,
      stageId,
      type,
      pointsPenalty,
      energyPenalty,
      reason,
      createdAtIso: new Date().toISOString(),
    };
    const prevMeta = {
      ...(life.progressionRecords || {}),
      stagePenalties: [newPenalty, ...(life.progressionRecords?.stagePenalties || [])].slice(0, 40),
    };
    const nextEnergy = Math.max(0, Math.round(life.dailyEnergy - energyPenalty));
    const journalEntry: LifeJournalEntry = {
      id: `j_pen_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: currentStage.title,
      text: `Pénalité académique (-${pointsPenalty} pts, -${energyPenalty}% énergie) : ${reason}`,
    };

    const updatedBaseLife: VirtualLifeState = {
      ...life,
      dailyEnergy: nextEnergy,
      progressionRecords: prevMeta,
      journal: [journalEntry, ...life.journal].slice(0, 200),
    };

    const triggerSource: DemotionTriggerSource =
      type === 'exam_fail'
        ? 'exam_fail'
        : type === 'jury_fail'
        ? 'jury_fail'
        : type === 'jury_abandon'
        ? 'jury_abandon'
        : type === 'mandatory_revision_fail'
        ? 'mandatory_revision_fail'
        : 'quiz_fail';

    const evalDemotion = founderUnlimited
      ? null
      : evaluateInefficiencyStatus(updatedBaseLife, {
          source: triggerSource,
          reason,
        });

    if (
      evalDemotion &&
      (evalDemotion.decision === 'standard_demotion' || evalDemotion.decision === 'severe_demotion')
    ) {
      const { nextLife, demotionEvent } = applyDemotionToLifeState(updatedBaseLife, {
        targetStageId: evalDemotion.targetStage.id,
        tier: evalDemotion.decision === 'severe_demotion' ? 'severe' : 'standard',
        reason: evalDemotion.summary,
        triggeredCriteria: evalDemotion.triggeredCriteria,
        inefficiencyPointsAtDemotion: evalDemotion.nextInefficiencyPoints,
        triggeredBy: 'system_rules',
      });
      setLife(nextLife);
      setViewingStageId(nextLife.currentStageId);
      setActiveCourse(null);
      setIsExamOpen(false);
      setSyncNotice(evalDemotion.summary);
      await safeCloudUpdate(
        {
          age: nextLife.age,
          schoolYear: nextLife.schoolYear,
          currentStageId: nextLife.currentStageId,
          unlockedStageIds: nextLife.unlockedStageIds,
          dailyEnergy: nextLife.dailyEnergy,
          progressionRecords: nextLife.progressionRecords,
        },
        nextLife.journal[0]
      );
      trackUserActivity({
        category: 'demotion',
        action: 'RETROGRADATION_AUTOMATIQUE',
        detail: `${demotionEvent.fromStageId} → ${demotionEvent.toStageId} : ${evalDemotion.summary}`,
        stageId: nextLife.currentStageId,
        inefficiencyPoints: evalDemotion.nextInefficiencyPoints,
        riskFlag: 'critical',
      });
      return;
    }

    const nextMeta = {
      ...prevMeta,
      inefficiencyPoints: evalDemotion?.nextInefficiencyPoints ?? (prevMeta.inefficiencyPoints || 0),
      consecutiveFailures: evalDemotion?.nextConsecutiveFailures ?? (prevMeta.consecutiveFailures || 0),
      ...(evalDemotion?.decision === 'warning'
        ? {
            lastDemotionAlert: {
              id: `warn_${Date.now()}`,
              fromStageId: life.currentStageId,
              toStageId: life.currentStageId,
              tier: 'warning' as const,
              reason: evalDemotion.summary,
              createdAtIso: new Date().toISOString(),
            },
          }
        : {}),
    };

    setLife({
      ...updatedBaseLife,
      progressionRecords: nextMeta,
    });
    if (evalDemotion?.decision === 'warning') {
      setSyncNotice(evalDemotion.summary);
    }
    await safeCloudUpdate(
      { dailyEnergy: nextEnergy, progressionRecords: nextMeta },
      journalEntry
    );
    trackUserActivity({
      category: type === 'exam_fail' ? 'exam' : 'jury',
      action: `PENALITE_${type.toUpperCase()}`,
      detail: reason,
      stageId,
      inefficiencyPoints: nextMeta.inefficiencyPoints,
      riskFlag: nextMeta.inefficiencyPoints >= 2 ? 'warning' : 'normal',
    });
  };

  const handleSaveJuryRecord = async (record: JuryArchiveRecord) => {
    const prevAttempts = life.progressionRecords?.juryAttemptsByStage?.[record.stageId] || 0;
    const nextMeta = {
      ...(life.progressionRecords || {}),
      juryAttemptsByStage: {
        ...(life.progressionRecords?.juryAttemptsByStage || {}),
        [record.stageId]: Math.max(prevAttempts + 1, record.attemptsCount),
      },
      juryRecordsByStage: {
        ...(life.progressionRecords?.juryRecordsByStage || {}),
        [record.stageId]: record,
      },
    };
    setLife((prev) => (prev ? { ...prev, progressionRecords: nextMeta } : prev));
    await safeCloudUpdate({ progressionRecords: nextMeta });
  };

  const handlePromoteToNextStage = async () => {
    if (!nextStage || life.unlockedStageIds.includes(nextStage.id)) return;
    const newAge = Math.min(45, Math.max(life.age + 1, nextStage.nextAge - 1));
    const nextSchoolYear = Math.min(30, life.schoolYear + 1);
    const unlocked = [...life.unlockedStageIds, nextStage.id].slice(0, 20);
    // Require mandatory Entry Diagnostic IQ Test on the upcoming class's notions before unlocking courses
    const nextMeta = {
      ...(life.progressionRecords || {}),
      pendingEntryDiagnosticStageId: nextStage.id,
      inefficiencyPoints: 0,
      consecutiveFailures: 0,
      lastDemotionAlert: null,
    };

    const journalEntry = {
      id: `j_promo_${nextStage.id}_${Date.now()}`,
      age: newAge,
      day: life.virtualDay,
      stageTitle: nextStage.title,
      text: `Promotion au mérite ! À ${newAge} ans, obtention de "${currentStage.milestoneTitle}" et entrée en ${nextStage.title} (test QI d’entrée obligatoire).`,
    };

    setLife({
      ...life,
      age: newAge,
      schoolYear: nextSchoolYear,
      dailyEnergy: 100,
      currentStageId: nextStage.id,
      unlockedStageIds: unlocked,
      progressionRecords: nextMeta,
      journal: [journalEntry, ...life.journal],
    });
    setViewingStageId(nextStage.id);
    setActiveCourse(null);
    setIsExamOpen(false);
    setIsInitialDiagnosticOpen(true);

    await safeCloudUpdate(
      {
        age: newAge,
        schoolYear: nextSchoolYear,
        dailyEnergy: 100,
        currentStageId: nextStage.id,
        unlockedStageIds: unlocked,
        passedJuryStageIds: life.passedJuryStageIds.slice(0, 20),
        chosenOption: life.chosenOption || 'commerciale_egpme',
        progressionRecords: nextMeta,
      },
      journalEntry
    );
    emitMilestoneIfPublic(
      nextStage.title,
      `Promu(e) par mérite en ${nextStage.title} après obtention de "${currentStage.milestoneTitle}".`,
      'promotion'
    );
    trackUserActivity({
      category: 'exam',
      action: 'PROMOTION_CLASSE_SUPERIEURE',
      detail: `${currentStage.id} -> ${nextStage.id}`,
      stageId: nextStage.id,
      stageOrder: nextStage.order,
      inefficiencyPoints: 0,
    });
  };

  const handlePassJury = async (
    targetId: string,
    scoreOn20: number,
    record?: JuryArchiveRecord
  ) => {
    if (life.passedJuryStageIds.includes(targetId)) return;
    const updatedJuries = [...life.passedJuryStageIds, targetId].slice(0, 20);
    const updatedSkills = {
      ...life.skills,
      langage: Math.min(100, Math.round(life.skills.langage + 5)),
      social: Math.min(100, Math.round(life.skills.social + 4)),
    };
    const reducedIneff = Math.max(0, (life.progressionRecords?.inefficiencyPoints || 0) - 2);
    const nextMeta = record
      ? {
          ...(life.progressionRecords || {}),
          inefficiencyPoints: reducedIneff,
          consecutiveFailures: 0,
          juryAttemptsByStage: {
            ...(life.progressionRecords?.juryAttemptsByStage || {}),
            [targetId]: record.attemptsCount,
          },
          juryRecordsByStage: {
            ...(life.progressionRecords?.juryRecordsByStage || {}),
            [targetId]: record,
          },
        }
      : {
          ...(life.progressionRecords || {}),
          inefficiencyPoints: reducedIneff,
          consecutiveFailures: 0,
        };

    const journalEntry = {
      id: `j_jury_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: liveJuryConfig?.stageTitle || currentStage.title,
      text: `Soutenance orale réussie devant les 3 membres du Jury IA (${scoreOn20}/20) : ${liveJuryConfig?.juryTitle || targetId}.`,
    };

    setLife({
      ...life,
      passedJuryStageIds: updatedJuries,
      skills: updatedSkills,
      progressionRecords: nextMeta,
      journal: [journalEntry, ...life.journal],
    });

    await safeCloudUpdate(
      {
        passedJuryStageIds: updatedJuries,
        skills: updatedSkills,
        progressionRecords: nextMeta,
      },
      journalEntry
    );
    emitMilestoneIfPublic(
      liveJuryConfig?.stageTitle || currentStage.title,
      `Soutenance orale admise devant les 3 membres du Jury IA (${scoreOn20}/20).`,
      'jury'
    );
    trackUserActivity({
      category: 'jury',
      action: 'JURY_ORAL_REUSSI',
      detail: `${targetId} (${scoreOn20}/20)`,
      inefficiencyPoints: reducedIneff,
    });
  };

  const handleCompleteWorkshop = async (workshopId: string, stageTitle: string) => {
    if (life.completedWorkshopIds.includes(workshopId)) return;

    const updatedWorkshops = [...life.completedWorkshopIds, workshopId].slice(0, 40);
    const updatedSkills = {
      ...life.skills,
      social: Math.min(100, Math.round(life.skills.social + 5)),
      economie: Math.min(100, Math.round(life.skills.economie + 3)),
    };
    const journalEntry = {
      id: `j_ws_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle,
      text: `Stage / Mission pratique accompli : ${stageTitle}.`,
    };

    setLife({
      ...life,
      completedWorkshopIds: updatedWorkshops,
      skills: updatedSkills,
      journal: [journalEntry, ...life.journal],
    });

    await safeCloudUpdate(
      {
        completedWorkshopIds: updatedWorkshops,
        skills: updatedSkills,
      },
      journalEntry
    );
    emitMilestoneIfPublic(stageTitle, `Stage / Mission accompli : ${stageTitle}.`, 'study');
  };

  const handleUpdateProfile = async (updates: {
    learnerName: string;
    username?: string;
    bio: string;
    photoUrl: string;
    coverPhotoUrl?: string;
    coverTheme?: string;
    school?: string;
    headline: string;
    location: string;
    linkedinUrl: string;
  }) => {
    const cleanedName = updates.learnerName.trim().slice(0, 80) || life.learnerName;
    const cleanedUsername =
      updates.username !== undefined ? sanitizeUsername(updates.username) : life.username || '';
    const cleanedBio = updates.bio.trim().slice(0, 400);
    const cleanedPhoto = sanitizePhotoUrl(updates.photoUrl);
    const cleanedCover =
      updates.coverPhotoUrl !== undefined
        ? sanitizePhotoUrl(updates.coverPhotoUrl)
        : life.coverPhotoUrl || '';
    const cleanedCoverTheme = updates.coverTheme || life.coverTheme || 'cobalt';
    const cleanedSchool =
      updates.school !== undefined ? updates.school.trim().slice(0, 100) : life.school || '';
    const cleanedHeadline = updates.headline.trim().slice(0, 120);
    const cleanedLocation = updates.location.trim().slice(0, 80);
    const cleanedLinkedin = sanitizeLinkedinUrl(updates.linkedinUrl);

    setLife({
      ...life,
      learnerName: cleanedName,
      username: cleanedUsername,
      bio: cleanedBio,
      photoUrl: cleanedPhoto,
      coverPhotoUrl: cleanedCover,
      coverTheme: cleanedCoverTheme,
      school: cleanedSchool,
      headline: cleanedHeadline,
      location: cleanedLocation,
      linkedinUrl: cleanedLinkedin,
    });

    await safeCloudUpdate({
      learnerName: cleanedName,
      username: cleanedUsername,
      bio: cleanedBio,
      photoUrl: cleanedPhoto,
      coverPhotoUrl: cleanedCover,
      coverTheme: cleanedCoverTheme,
      school: cleanedSchool,
      headline: cleanedHeadline,
      location: cleanedLocation,
      linkedinUrl: cleanedLinkedin,
    });

    if (firebaseUser?.uid && cleanedUsername && cleanedUsername.length >= 3) {
      try {
        const token = await requestFreshIdToken(false);
        if (token) {
          await fetch('/api/auth/register-username', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ username: cleanedUsername }),
          });
        }
      } catch {}
    }
  };

  const handleUpdateStudyCadence = async (updates: {
    studyCadence: NonNullable<VirtualLifeState['studyCadence']>;
    justifiedPause: NonNullable<VirtualLifeState['justifiedPause']>;
  }) => {
    setLife((prev) =>
      prev
        ? {
            ...prev,
            studyCadence: updates.studyCadence,
            justifiedPause: updates.justifiedPause,
          }
        : prev
    );
    await safeCloudUpdate({
      studyCadence: updates.studyCadence,
      justifiedPause: updates.justifiedPause,
    });
  };

  const handleUpdateOptionOrTrack = async (nextOption: string, nextTrack: CareerTrack) => {
    setLife({
      ...life,
      chosenOption: nextOption,
      careerTrack: nextTrack,
    });

    await safeCloudUpdate({
      chosenOption: nextOption.slice(0, 80),
      careerTrack: nextTrack,
    });
  };

  const handleRewardCoins = async (amount: number, reason: string) => {
    if (amount <= 0) return;
    // Phase pré-monétisation : aucun AEHS Coin n'est émis côté client.
    // L'effort pédagogique est récompensé exclusivement en XP.
    if (!isCoinsMintingEnabled()) {
      const xpBonus = Math.max(5, Math.min(40, Math.round(amount)));
      // Verified founder accounts receive illustrative coins only for UX parity (never financially eligible)
      const illustrativeAc = founderUnlimited ? Math.max(1, Math.min(20, Math.round(amount))) : 0;
      const journalEntry = {
        id: `j_xp_${Date.now()}`,
        age: life.age,
        day: life.virtualDay,
        stageTitle: currentStage.title,
        text: founderUnlimited
          ? `+${xpBonus} XP · +${illustrativeAc} AC illustratifs (Fondateur — non éligible financièrement) — ${reason}.`
          : `+${xpBonus} XP gagnés — ${reason} (AEHS Coins verrouillés à 0 en pré-monétisation).`,
      };
      setLife((prev) =>
        prev
          ? {
              ...prev,
              aehsCoins: founderUnlimited
                ? resolvePolicyCoinBalance((prev.aehsCoins ?? 0) + illustrativeAc, {
                    isFounderIllustrative: true,
                  })
                : AEHS_INITIAL_COINS,
              xpPoints: Math.min(1000000, (prev.xpPoints ?? 0) + xpBonus),
              journal: [journalEntry, ...prev.journal].slice(0, 200),
            }
          : prev
      );
      return;
    }
    const nextCoins = resolvePolicyCoinBalance(life.aehsCoins);
    const journalEntry = {
      id: `j_coin_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: currentStage.title,
      text: `Validation enregistrée — ${reason} (en attente de vérification serveur).`,
    };
    setLife((prev) =>
      prev
        ? {
            ...prev,
            aehsCoins: nextCoins,
            journal: [journalEntry, ...prev.journal].slice(0, 200),
          }
        : prev
    );
  };

  const handleSpendCoins = (cost: number, reason: string): boolean => {
    // En pré-monétisation, les simulations internes ne sont jamais bloquées à 0 AC.
    if (!isCoinsMintingEnabled()) {
      const journalEntry = {
        id: `j_sim_${Date.now()}`,
        age: life.age,
        day: life.virtualDay,
        stageTitle: currentStage.title,
        text: `Accès simulation interne (0 AC en pré-monétisation) — ${reason}.`,
      };
      setLife((prev) =>
        prev
          ? {
              ...prev,
              aehsCoins: AEHS_INITIAL_COINS,
              journal: [journalEntry, ...prev.journal].slice(0, 200),
            }
          : prev
      );
      return true;
    }
    const currentCoins = resolvePolicyCoinBalance(life.aehsCoins);
    if (currentCoins < cost) return false;
    return true;
  };

  const handleAddEnrichment = async (item: CurriculumEnrichment) => {
    const nextList = [item, ...(life.curriculumEnrichments || [])].slice(0, 40);
    setLife({ ...life, curriculumEnrichments: nextList });
    await safeCloudUpdate({ curriculumEnrichments: nextList });
  };

  const handleUpdateEnrichmentStatus = async (
    id: string,
    status: CurriculumEnrichment['validationStatus']
  ) => {
    const nextList = (life.curriculumEnrichments || []).map((it) =>
      it.id === id ? { ...it, validationStatus: status } : it
    );
    setLife({ ...life, curriculumEnrichments: nextList });
    await safeCloudUpdate({ curriculumEnrichments: nextList });
  };

  const handleSaveNotes = async (notes: NotebookNote[]) => {
    const prevNotes = life.notebookNotes || [];
    const cleanNotes = notes.slice(0, 60);
    setLife({ ...life, notebookNotes: cleanNotes });
    saveOfflineNotebook(cleanNotes).catch(() => {});
    const synced = await safeCloudUpdate({ notebookNotes: cleanNotes });
    if (!synced) {
      for (const n of cleanNotes) {
        if (!prevNotes.some((p) => p.id === n.id && p.updatedAtMs === n.updatedAtMs)) {
          enqueueOfflineMutation({
            id: `mut_note_up_${n.id}`,
            type: 'upsert_note',
            note: n,
            updatedAtMs: n.updatedAtMs,
          }).catch(() => {});
        }
      }
      for (const p of prevNotes) {
        if (!cleanNotes.some((n) => n.id === p.id)) {
          enqueueOfflineMutation({
            id: `mut_note_del_${p.id}`,
            type: 'delete_note',
            noteId: p.id,
            updatedAtMs: Date.now(),
          }).catch(() => {});
        }
      }
    }
  };

  const handleCompleteStageIntuition = async (record: StageIntuitionRecord) => {
    const prevResults = life.stageIntuitionResults || {};
    const prevRecord = prevResults[record.stageId];
    const xpDelta = prevRecord
      ? Math.max(0, record.xpAwarded - prevRecord.xpAwarded)
      : record.xpAwarded;

    const nextResults: Record<string, StageIntuitionRecord> = {
      ...prevResults,
      [record.stageId]: record,
    };
    const nextXp = Math.min(1000000, (life.xpPoints ?? 0) + xpDelta);
    const journalEntry = {
      id: `j_intuit_${record.stageId}_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: record.stageTitle,
      text: `Déclencheur Socratique (${record.stageTitle}) : ${record.scorePct} % (${record.impactLabel})${
        xpDelta > 0 ? ` — +${xpDelta} XP` : ''
      }.`,
    };

    setLife((prev) =>
      prev
        ? {
            ...prev,
            stageIntuitionResults: nextResults,
            xpPoints: nextXp,
            journal: [journalEntry, ...prev.journal].slice(0, 200),
          }
        : prev
    );

    if (record.unlocked) {
      setSyncNotice(
        `Palier « ${record.stageTitle} » débloqué ! Note d’intuition : ${record.scorePct} %${
          xpDelta > 0 ? ` (+${xpDelta} XP, 0 AC gelés)` : ''
        }.`
      );
    }

    await safeCloudUpdate(
      {
        stageIntuitionResults: nextResults,
        xpPoints: nextXp,
      },
      journalEntry
    );
  };

  const handleUpdateAccessibility = async (prefs: AccessibilityPrefs) => {
    const uidKey = firebaseUser?.uid || 'guest';
    const existing = mergeInterfaceProfiles(loadInterfaceProfile(uidKey), life.interfaceProfile);
    const nextTextScale = mapFontScaleToTextScale(prefs.fontScale);
    const shouldBumpProfile = existing.current.textScale !== nextTextScale;
    const nextProfile: StoredInterfaceProfile = shouldBumpProfile
      ? saveInterfaceProfileLocal(
          {
            previous: existing.current,
            current: { ...existing.current, textScale: nextTextScale, profileVersion: 1 },
            updatedAt: Date.now(),
          },
          uidKey
        )
      : existing;
    setLife({
      ...life,
      accessibilityPrefs: prefs,
      interfaceProfile: nextProfile,
    });
    await safeCloudUpdate({
      accessibilityPrefs: prefs,
      ...(shouldBumpProfile ? { interfaceProfile: nextProfile } : {}),
    });
  };

  const handleUpdateInterfaceProfile = async (nextProfile: StoredInterfaceProfile) => {
    const uidKey = firebaseUser?.uid || 'guest';
    const saved = saveInterfaceProfileLocal(nextProfile, uidKey);
    const baseA11y = life.accessibilityPrefs || defaultAccessibilityPrefs();
    const nextFontScale = mapTextScaleToFontScale(saved.current.textScale);
    const nextA11y: AccessibilityPrefs =
      baseA11y.fontScale === nextFontScale ? baseA11y : { ...baseA11y, fontScale: nextFontScale };
    setLife({
      ...life,
      interfaceProfile: saved,
      accessibilityPrefs: nextA11y,
    });
    await safeCloudUpdate({
      interfaceProfile: saved,
      ...(baseA11y.fontScale !== nextFontScale ? { accessibilityPrefs: nextA11y } : {}),
    });
  };

  const handleToggleReducedMotion = async () => {
    const uidKey = firebaseUser?.uid || 'guest';
    const existing = mergeInterfaceProfiles(loadInterfaceProfile(uidKey), life.interfaceProfile);
    const nextProfile: StoredInterfaceProfile = {
      previous: existing.current,
      current: {
        ...existing.current,
        reducedMotion: !existing.current.reducedMotion,
        profileVersion: 1,
      },
      updatedAt: Date.now(),
    };
    await handleUpdateInterfaceProfile(nextProfile);
  };

  const handleApplyDirectorUpdate = async (profile: CognitiveProfile, track: LearningTrack) => {
    setLife({ ...life, cognitiveProfile: profile, learningTrack: track });
    await safeCloudUpdate({ cognitiveProfile: profile, learningTrack: track });
  };

  const handleCompleteInitialDiagnostic = async (result: {
    scorePct: number;
    correctCount: number;
    totalCount: number;
    recommendedTrack: LearningTrack;
    cognitiveProfile: CognitiveProfile;
  }) => {
    const nextCoins = resolvePolicyCoinBalance(life.aehsCoins);
    const trackLabels: Record<LearningTrack, string> = {
      renforce: 'Renforcé',
      standard: 'Standard',
      accelere: 'Accéléré',
    };
    const completedEntries = Array.from(
      new Set([
        ...(life.progressionRecords?.completedEntryDiagnosticStageIds || []),
        currentStage.id,
      ])
    ).slice(0, 20);
    const { pendingEntryDiagnosticStageId: existingPendingDiag, ...restProgression } =
      life.progressionRecords || {};
    const shouldKeepOtherPending =
      typeof existingPendingDiag === 'string' &&
      existingPendingDiag.length > 0 &&
      existingPendingDiag !== currentStage.id;
    const nextMeta: ProgressionRecordsMeta = {
      ...restProgression,
      ...(shouldKeepOtherPending
        ? { pendingEntryDiagnosticStageId: existingPendingDiag }
        : {}),
      completedEntryDiagnosticStageIds: completedEntries,
      entryDiagnosticScores: {
        ...(life.progressionRecords?.entryDiagnosticScores || {}),
        [currentStage.id]: result.scorePct,
      },
    };
    const journalEntry: LifeJournalEntry = {
      id: `j_diag_${Date.now()}`,
      age: life.age,
      day: life.virtualDay,
      stageTitle: currentStage.title,
      text: `Test QI de positionnement (${currentStage.title}) validé : ${result.correctCount}/${result.totalCount} (${result.scorePct}%) · Parcours ${trackLabels[result.recommendedTrack]}.`,
    };
    const nextLife: VirtualLifeState = {
      ...life,
      initialDiagnosticDone: true,
      initialDiagnosticScore: result.scorePct,
      learningTrack: result.recommendedTrack,
      cognitiveProfile: result.cognitiveProfile,
      aehsCoins: nextCoins,
      progressionRecords: nextMeta,
      journal: [journalEntry, ...life.journal],
    };
    if (firebaseUser?.uid) {
      try {
        localStorage.setItem(`${STORAGE_KEY_PREFIX}${firebaseUser.uid}`, JSON.stringify(nextLife));
      } catch {}
    }
    setLife(nextLife);
    setIsInitialDiagnosticOpen(false);
    await safeCloudUpdate(
      {
        initialDiagnosticDone: true,
        initialDiagnosticScore: result.scorePct,
        learningTrack: result.recommendedTrack,
        cognitiveProfile: result.cognitiveProfile,
        aehsCoins: nextCoins,
        progressionRecords: nextMeta,
      },
      journalEntry
    );
  };

  const handlePortfolioOptInChange = async (optIn: boolean) => {
    const safeOptIn = life.isMinorProtected ? false : optIn;
    setLife((prev) => (prev ? { ...prev, portfolioOptIn: safeOptIn } : prev));
    await safeCloudUpdate({ portfolioOptIn: safeOptIn });
  };


  const dueMemoryItems = (life.memoryReviews || []).filter(
    (m) => m.highConfidenceMistake || m.nextReviewDay <= life.virtualDay
  );
  const dueMemoryCount = dueMemoryItems.length;
  const activeMandatoryCycleLabel: MandatoryCycleLabel = (() => {
    const intervals = dueMemoryItems.map((m) => m.intervalDays || 1);
    const maxI = intervals.length > 0 ? Math.max(...intervals) : 1;
    if (maxI >= 30) return 'J+30';
    if (maxI >= 7) return 'J+7';
    if (maxI >= 3) return 'J+3';
    return 'J+1';
  })();
  const isMandatoryChallengeActive = Boolean(
    dueMemoryCount > 0 || life.mandatoryChallengeState?.active
  );

  const unlockedStagesList = ACADEMIC_STAGES.filter((st) => life.unlockedStageIds.includes(st.id));
  const missingSessionsList = unlockedStagesList.flatMap((st) =>
    st.courses.flatMap((c) =>
      c.sessions
        .map((s, sIdx) => ({
          stageId: st.id,
          stageTitle: st.title,
          courseId: c.id,
          courseName: c.name,
          sessionIdx: sIdx,
          sessionTitle: s.title,
          done: life.completedSessionIds.includes(s.id),
        }))
        .filter((item) => !item.done)
        .map(({ done: _done, ...rest }) => rest)
    )
  );

  // Recent / next active course & session in viewingStage or currentStage
  const recentCourse =
    viewingStage.courses.find((c) =>
      c.sessions.some((s) => !life.completedSessionIds.includes(s.id))
    ) ||
    currentStage.courses.find((c) =>
      c.sessions.some((s) => !life.completedSessionIds.includes(s.id))
    ) ||
    viewingStage.courses[0] ||
    currentStage.courses[0];

  const recentSessionIdx = Math.max(
    0,
    recentCourse.sessions.findIndex((s) => !life.completedSessionIds.includes(s.id))
  );

  const stageProgressPct = Math.min(
    100,
    Math.round((currentStageHoursDone / Math.max(1, currentStage.totalHours)) * 100)
  );

  const handleOpenCourseSafely = (
    stageId: string,
    course: Course,
    initialTab: 'plan' | 'cours' = 'plan',
    sessionIdx?: number
  ) => {
    const targetStage = ACADEMIC_STAGES.find((s) => s.id === stageId);
    if (!targetStage) return;
    const isStageAccessible =
      targetStage.order <= currentStage.order &&
      ((life.unlockedStageIds || []).includes(targetStage.id) || targetStage.id === currentStage.id);
    if (!isStageAccessible) {
      setSyncNotice(
        "Vous ne pouvez pas ouvrir une classe supérieure tant que votre classe actuelle n'est pas encore validée."
      );
      return;
    }
    const isReviewingPreviousStage = targetStage.order < currentStage.order;
    if (
      !isReviewingPreviousStage &&
      life.progressionRecords?.pendingEntryDiagnosticStageId === stageId
    ) {
      setSyncNotice(
        `Passez d’abord le test QI d’entrée obligatoire sur les notions de ${targetStage.title} avant d’ouvrir ses cours.`
      );
      setIsInitialDiagnosticOpen(true);
      return;
    }
    const isTargetCourseDone =
      life.completedCourseIds.includes(course.id) ||
      (course.sessions.length > 0 &&
        course.sessions.every((s) => life.completedSessionIds.includes(s.id)));
    const hasStartedTargetCourse = course.sessions.some((s) =>
      life.completedSessionIds.includes(s.id)
    );

    if (
      !isReviewingPreviousStage &&
      !isTargetCourseDone &&
      !hasStartedTargetCourse &&
      !life.stageIntuitionResults?.[stageId]?.unlocked
    ) {
      setSyncNotice(
        `Complétez d’abord le Déclencheur Socratique d’entrée (5 questions, note /100%) de « ${targetStage.title} » pour débloquer ses cours.`
      );
      setPrimaryTab('etudier');
      setStudySubView('classe');
      setViewingStageId(stageId);
      return;
    }

    if (!isReviewingPreviousStage && !isTargetCourseDone) {
      const seqCheck = checkCourseSequentialAccess(
        targetStage,
        course.id,
        life.completedSessionIds,
        life.completedCourseIds
      );
      if (!seqCheck.allowed) {
        setSyncNotice(
          seqCheck.reason ||
            'Validez intégralement le cours précédent avant de passer au cours suivant.'
        );
        return;
      }
    }

    let safeSessionIdx = sessionIdx;
    if (!isReviewingPreviousStage && !isTargetCourseDone && sessionIdx !== undefined) {
      const firstUnfinishedIdx = course.sessions.findIndex(
        (s) => !life.completedSessionIds.includes(s.id)
      );
      const maxUnlockedSessionIdx =
        firstUnfinishedIdx === -1
          ? Math.max(0, course.sessions.length - 1)
          : firstUnfinishedIdx;
      if (sessionIdx > maxUnlockedSessionIdx) {
        setSyncNotice(
          `Validez d’abord la Séance ${maxUnlockedSessionIdx + 1} avant d’accéder à la Séance ${sessionIdx + 1} ou ses exercices.`
        );
        safeSessionIdx = maxUnlockedSessionIdx;
      }
    }

    setViewingStageId(stageId);
    setAuditTargetSessionIdx(safeSessionIdx);
    setCourseInitialTab(initialTab);
    setActiveCourse(course);
    setPrimaryTab('etudier');
    setStudySubView('classe');
  };

  const handleOpenAuditSession = (stageId: string, courseId: string, sessionIdx: number) => {
    const stage = ACADEMIC_STAGES.find((s) => s.id === stageId);
    if (!stage) return;
    const course = stage.courses.find((c) => c.id === courseId);
    if (!course) return;
    setIsAuditModalOpen(false);
    handleOpenCourseSafely(stageId, course, 'cours', sessionIdx);
  };

  const handleSelectPrimaryTab = (tab: PrimaryTabId) => {
    setPrimaryTab(tab);
    setActiveCourse(null);
    if (tab === 'plus') {
      setPlusService('overview');
    }
  };

  const executeServiceAction = (action: ServiceActionId) => {
    const access = checkServiceAccess(action, life, currentStage, {
      founderUnlimited,
      serverAdminVerified: serverEntitlements.canAccessAdminDashboard,
    });
    if (!access.allowed) {
      setSyncNotice(
        access.reason ||
          `Fonctionnalité verrouillée pour votre classe actuelle. Débloquée au ${access.requiredStageTitle}.`
      );
      return;
    }

    if (action.kind === 'primary') {
      setPrimaryTab(action.tab);
      if (action.studyView) setStudySubView(action.studyView);
      if (action.resourceTab) setResourceSubTab(action.resourceTab);
      setActiveCourse(null);
        return;
    }

    if (action.kind === 'route') {
      if (action.service === 'paliers') {
        setPrimaryTab('etudier');
        setStudySubView('paliers');
        setActiveCourse(null);
            return;
      }
      setPrimaryTab('plus');
      setPlusService(action.service);
      setActiveCourse(null);
        return;
    }

    // Modal & Live Camera shortcuts
    switch (action.modal) {
      case 'profile':
        setIsProfileOpen(true);
        break;
      case 'accessibility':
        setIsAccessibilityOpen(true);
        break;
      case 'director':
        setDirectorInitialTab('director');
        setIsDirectorModalOpen(true);
        break;
      case 'audit':
        setIsAuditModalOpen(true);
        break;
      case 'honors':
        setHonorsModal({ open: true, tab: 'leaderboard', certCode: '', portfolioUsername: '' });
        break;
      case 'portfolio':
        setHonorsModal({ open: true, tab: 'portfolio', certCode: '', portfolioUsername: '' });
        break;
      case 'verify_cert':
        setHonorsModal({ open: true, tab: 'verify', certCode: '', portfolioUsername: '' });
        break;
      case 'eloquence':
        setIsEloquenceOpen(true);
        break;
      case 'memory':
        setIsMemoryOpen(true);
        break;
      case 'weekly_quiz':
        setIsWeeklyQuizOpen(true);
        break;
      case 'diagnostic':
        setIsInitialDiagnosticOpen(true);
        break;
      case 'notifications':
        setIsNotificationsOpen(true);
        break;
      case 'members':
        setMembersModal({ open: true, initialSearch: '' });
        break;
      case 'live_jury':
        setLiveJuryConfig({
          id: viewingStage.id,
          category: viewingStage.category,
          stageTitle: viewingStage.title,
          juryTitle: viewingStage.juryTitle || `Jury Oral en Direct — ${viewingStage.title}`,
          topicPrompt:
            viewingStage.juryTopicPrompt ||
            `Échange oral en direct sur les acquis de ${viewingStage.title} et leur mise en pratique réelle.`,
        });
        break;
      case 'vision_ia':
        setIsVisionModalOpen(true);
        break;
      case 'coworking_study':
        setIsCoworkingModalOpen(true);
        break;
    }
  };

  const memoryFeatureAllowed = checkServiceAccess(
    { kind: 'modal', modal: 'memory' },
    life,
    currentStage,
    { founderUnlimited }
  ).allowed;
  const weeklyQuizFeatureAllowed = checkServiceAccess(
    { kind: 'modal', modal: 'weekly_quiz' },
    life,
    currentStage,
    { founderUnlimited }
  ).allowed;
  const enterpriseFeatureAccess = checkServiceAccess(
    { kind: 'route', service: 'enterprise' },
    life,
    currentStage,
    { founderUnlimited }
  );

  const rawNotifications: AcademicNotificationItem[] = [];
  for (const ev of storedInboxEvents) {
    rawNotifications.push({
      id: ev.id,
      level: ev.level,
      category: ev.category,
      title: ev.title,
      summary: ev.summary,
      createdAtIso: ev.createdAtIso,
      actionLabel: ev.actionLabel,
    });
  }
  if (missingSessionsList.length > 0) {
    rawNotifications.push({
      id: 'notif_catchup',
      level: 'important',
      category: 'progression',
      title: 'Mise à niveau académique requise',
      summary: `${missingSessionsList.length} séance${missingSessionsList.length > 1 ? 's' : ''} ajoutée${missingSessionsList.length > 1 ? 's' : ''} à vos classes ouvertes. Vos paliers validés restent 100 % acquis.`,
      actionLabel: 'Audit complet',
      onAction: () => setIsAuditModalOpen(true),
      details: missingSessionsList.slice(0, 10).map((entry) => ({
        id: `${entry.stageId}_${entry.courseId}_${entry.sessionIdx}`,
        label: entry.sessionTitle,
        sublabel: `${entry.stageTitle} · ${entry.courseName}`,
        onSelect: () => handleOpenAuditSession(entry.stageId, entry.courseId, entry.sessionIdx),
      })),
    });
  }
  if (canTakePassageExam && nextStage) {
    rawNotifications.push({
      id: 'notif_passage_exam',
      level: 'urgent',
      category: 'progression',
      title: `Examen de passage prêt : ${nextStage.title}`,
      summary: 'Tous vos prérequis sont validés. Passez l’examen adaptatif QI (≥ 80 %) pour monter de palier.',
      actionLabel: 'Passer l’examen',
      onAction: () => setIsExamOpen(true),
    });
  }
  if (weeklyQuizFeatureAllowed && isWeeklyQuizDue) {
    rawNotifications.push({
      id: 'notif_weekly_quiz',
      level: 'rappel',
      category: 'rappel',
      title: 'Bilan Hebdomadaire disponible',
      summary: 'Consolidez votre mémoire cumulée sur toutes vos classes débloquées.',
      actionLabel: 'Lancer le bilan',
      onAction: () => executeServiceAction({ kind: 'modal', modal: 'weekly_quiz' }),
    });
  }
  if (memoryFeatureAllowed && dueMemoryCount > 0) {
    rawNotifications.push({
      id: 'notif_memory_due',
      level: 'rappel',
      category: 'rappel',
      title: `${dueMemoryCount} révision${dueMemoryCount > 1 ? 's' : ''} espacée${dueMemoryCount > 1 ? 's' : ''}`,
      summary: 'Vos rappels actifs programmés sont prêts pour ancrer vos notions.',
      actionLabel: 'Réviser maintenant',
      onAction: () => executeServiceAction({ kind: 'modal', modal: 'memory' }),
    });
  }
  const smartReminder = buildSmartStudyReminder(life, currentStage, dueMemoryCount);
  if (smartReminder) {
    rawNotifications.unshift({
      id: smartReminder.id,
      level: smartReminder.level,
      category: 'rappel',
      title: smartReminder.title,
      summary: smartReminder.summary,
      actionLabel: smartReminder.actionLabel,
      onAction: () => {
        if (dueMemoryCount > 0 && memoryFeatureAllowed) {
          executeServiceAction({ kind: 'modal', modal: 'memory' });
        } else {
          handleOpenCourseSafely(currentStage.id, recentCourse, 'cours', recentSessionIdx);
        }
      },
    });
  }
  if (!life.initialDiagnosticDone) {
    rawNotifications.push({
      id: 'notif_diagnostic',
      level: 'information',
      category: 'progression',
      title: 'Test de positionnement initial (15 Q.)',
      summary: 'Évaluez vos 7 axes cognitifs pour adapter automatiquement la difficulté de vos cours.',
      actionLabel: 'Commencer le test',
      onAction: () => setIsInitialDiagnosticOpen(true),
    });
  }
  if (newlyUnlockedNotice) {
    rawNotifications.push({
      id: `notif_compat_${newlyUnlockedNotice.id}`,
      level: 'information',
      category: 'progression',
      title: `Opportunité débloquée : ${newlyUnlockedNotice.title}`,
      summary: newlyUnlockedNotice.humbleMessage,
      actionLabel: 'Découvrir en toute humilité',
      onAction: () => {
        if (newlyUnlockedNotice.id.startsWith('workshop_')) {
          executeServiceAction({ kind: 'route', service: 'workshops' });
        } else {
          executeServiceAction({ kind: 'route', service: 'enterprise' });
        }
        setNewlyUnlockedNotice(null);
      },
    });
  }
  // Surface recent real journal milestones so the notification center reflects actual activity
  for (const entry of (life.journal || []).slice(0, 6)) {
    rawNotifications.push({
      id: `notif_journal_${entry.id}`,
      level: 'information',
      category: 'progression',
      title: entry.stageTitle || currentStage.title,
      summary: entry.text,
    });
  }
  const dismissedSet = new Set(notifState.dismissedIds);
  const readSet = new Set(notifState.readIds);
  const notifications: AcademicNotificationItem[] = rawNotifications
    .filter((item) => !dismissedSet.has(item.id))
    .map((item) => ({
      ...item,
      read: readSet.has(item.id),
    }));
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  const challengesBadgeCount =
    (weeklyQuizFeatureAllowed && isWeeklyQuizDue ? 1 : 0) +
    (canTakePassageExam ? 1 : 0) +
    (memoryFeatureAllowed && dueMemoryCount > 0 ? 1 : 0);

  const renderPlusServiceContent = () => {
    switch (plusService) {
      case 'aicoach':
        return (
          <SafeLazyBoundary compact label="Chargement du coach IA...">
            <AiCoachTab
              life={life}
              currentStage={currentStage}
              onRewardCoins={handleRewardCoins}
            />
          </SafeLazyBoundary>
        );
      case 'labs_sciences':
      case 'labs_langues':
      case 'labs_comm':
      case 'labs_groupe': {
        const labMap: Record<
          'labs_sciences' | 'labs_langues' | 'labs_comm' | 'labs_groupe',
          LabTab
        > = {
          labs_sciences: 'sciences',
          labs_langues: 'langues',
          labs_comm: 'communication_pro',
          labs_groupe: 'groupe_ia',
        };
        return (
          <SafeLazyBoundary compact label="Chargement des laboratoires...">
            <LabsAndGroupHub
              life={life}
              initialTab={labMap[plusService]}
              onRewardCoins={handleRewardCoins}
              onRequestIdToken={requestFreshIdToken}
            />
          </SafeLazyBoundary>
        );
      }
      case 'enterprise':
        return (
          <SafeLazyBoundary compact label="Chargement du simulateur d’entreprise...">
            <EnterpriseSimulator
              enterprise={
                life.enterprise || createEnterpriseFromTemplate('commerce_distrib', life.learnerName)
              }
              activeEnterpriseId={life.activeEnterpriseId || 'commerce_distrib'}
              enterprisePortfolio={
                life.enterprisePortfolio || {
                  commerce_distrib:
                    life.enterprise ||
                    createEnterpriseFromTemplate('commerce_distrib', life.learnerName),
                }
              }
              learnerName={life.learnerName}
              stageTitle={currentStage.title}
              uid={firebaseUser?.uid || 'guest'}
              aehsCoins={resolvePolicyCoinBalance(life.aehsCoins, {
                isFounderIllustrative: founderUnlimited,
              })}
              life={life}
              onSpendCoins={handleSpendCoins}
              onAdvanceEnterprise={handleAdvanceEnterprise}
              onSwitchEnterprise={handleSwitchEnterprise}
              onUpdateRole={handleUpdateEnterpriseRole}
            />
          </SafeLazyBoundary>
        );
      case 'integrated_passport':
        return (
          <SafeLazyBoundary compact label="Chargement du Passeport AEHS...">
            <IntegratedLearningPassportHub
              life={life}
              currentStage={currentStage}
              uid={firebaseUser?.uid || 'guest'}
              founderUnlimited={founderUnlimited}
              canAccessAdminDashboard={serverEntitlements.canAccessAdminDashboard}
              onUpdateInterfaceProfile={handleUpdateInterfaceProfile}
            />
          </SafeLazyBoundary>
        );
      case 'tools_training_center':
      case 'tools_syscohada':
      case 'tools_calc':
      case 'tools_paie':
      case 'tools_fiscalite_rdc':
      case 'tools_business_academy':
      case 'tools_rapprochement':
      case 'tools_juridique':
      case 'tools_metiers': {
        const toolMap: Record<
          | 'tools_training_center'
          | 'tools_syscohada'
          | 'tools_calc'
          | 'tools_paie'
          | 'tools_fiscalite_rdc'
          | 'tools_business_academy'
          | 'tools_rapprochement'
          | 'tools_juridique'
          | 'tools_metiers',
          ProfessionalToolTab
        > = {
          tools_training_center: 'training_center',
          tools_syscohada: 'plan_comptable',
          tools_calc: 'calc_financiere',
          tools_paie: 'paie',
          tools_fiscalite_rdc: 'fiscalite_rdc',
          tools_business_academy: 'business_academy',
          tools_rapprochement: 'rapprochement',
          tools_juridique: 'modeles_juridiques',
          tools_metiers: 'metiers',
        };
        return (
          <SafeLazyBoundary compact label="Chargement des outils professionnels...">
            <ProfessionalToolsHub
              life={life}
              initialToolTab={toolMap[plusService]}
              founderUnlimited={founderUnlimited}
            />
          </SafeLazyBoundary>
        );
      }
      case 'career_search':
      case 'career_analyzer':
      case 'career_cv': {
        const careerMap: Record<'career_search' | 'career_analyzer' | 'career_cv', CareerTab> = {
          career_search: 'search',
          career_analyzer: 'analyzer',
          career_cv: 'cv',
        };
        return (
          <SafeLazyBoundary compact label="Chargement de l’espace carrière...">
            <CareerAndJobsHub
              life={life}
              initialTab={careerMap[plusService]}
              founderUnlimited={founderUnlimited}
              onRequestIdToken={requestFreshIdToken}
              onCompleteAdminPrep={handleCompleteAdminPrep}
              onNavigateHub={(hub) => {
                if (hub === 'library') {
                  executeServiceAction({ kind: 'primary', tab: 'ressources', resourceTab: 'library' });
                } else if (hub === 'labs') {
                  executeServiceAction({ kind: 'route', service: 'labs_sciences' });
                } else if (hub === 'aicoach') {
                  executeServiceAction({ kind: 'primary', tab: 'etudier', studyView: 'coach' });
                } else if (hub === 'tools') {
                  executeServiceAction({ kind: 'route', service: 'tools_syscohada' });
                } else if (hub === 'enterprise') {
                  executeServiceAction({ kind: 'route', service: 'enterprise' });
                } else if (hub === 'republic') {
                  executeServiceAction({ kind: 'route', service: 'republic' });
                } else if (hub === 'workshops') {
                  executeServiceAction({ kind: 'route', service: 'workshops' });
                } else if (hub === 'roadmap') {
                  executeServiceAction({ kind: 'primary', tab: 'etudier', studyView: 'paliers' });
                } else if (hub === 'journal') {
                  executeServiceAction({ kind: 'route', service: 'journal' });
                } else {
                  executeServiceAction({ kind: 'primary', tab: 'etudier', studyView: 'classe' });
                }
              }}
            />
          </SafeLazyBoundary>
        );
      }
      case 'republic':
        return (
          <SafeLazyBoundary compact label="Chargement de la République virtuelle...">
            <VirtualRepublicHub
              life={life}
              uid={firebaseUser?.uid || 'guest'}
              onRewardCoins={handleRewardCoins}
            />
          </SafeLazyBoundary>
        );
      case 'workshops':
        return (
          <SafeLazyBoundary compact label="Chargement des ateliers pratiques...">
            <InternshipsHub
              life={life}
              learnerName={life.learnerName}
              learnerAge={life.age}
              currentStageId={viewingStage.id}
              unlockedStageIds={life.unlockedStageIds}
              completedWorkshopIds={life.completedWorkshopIds}
              completedTutorialStepIds={life.completedTutorialStepIds || []}
              completedPrepTrainingIds={life.completedPrepTrainingIds || []}
              wealthMilestonesCompleted={life.wealthMilestonesCompleted || []}
              passedJuryStageIds={life.passedJuryStageIds}
              initialTab={workshopsInitialTab}
              founderUnlimited={founderUnlimited}
              onCompleteWorkshop={handleCompleteWorkshop}
              onCompleteTutorialStep={handleCompleteTutorialStep}
              onCompletePrepTraining={handleCompletePrepTraining}
              onCompleteWealthMilestone={handleCompleteWealthMilestone}
              onCompleteAdminPrep={handleCompleteAdminPrep}
              onRequestIdToken={requestFreshIdToken}
              onLaunchLiveJury={(cfg) => setLiveJuryConfig(cfg)}
              onOpenEloquence={() => setIsEloquenceOpen(true)}
            />
          </SafeLazyBoundary>
        );
      case 'journal':
        return (
          <div className="space-y-4">
            <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-2xl p-4 sm:p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
                <Calendar className="w-4 h-4" />
                <span>Chronologie officielle AEHS</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#101828] dark:text-[#F1F5F9]">
                Journal de Croissance & Hauts Faits de {life.learnerName}
              </h2>
              <p className="text-xs text-[#475467] dark:text-[#94A3B8]">
                Chaque séance validée, pratique en entreprise, bilan hebdomadaire, jury oral et passage de palier est conservé ici.
              </p>
            </div>

            <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-2xl divide-y divide-[#E2E6EC] dark:divide-[#1F2A3C]">
              {life.journal.map((entry) => (
                <div
                  key={entry.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="text-xs text-[#475467] dark:text-[#94A3B8] font-medium tabular-nums">
                      <span>{entry.age} ans</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>Jour {entry.day}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{entry.stageTitle}</span>
                    </div>
                    <p className="text-sm text-[#101828] dark:text-[#F1F5F9]">{entry.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const isSpatialReducedMotion =
    systemPrefersReducedMotion ||
    Boolean(life.accessibilityPrefs?.lowDataMode) ||
    Boolean(life.interfaceProfile?.current?.reducedMotion);

  return (
    <SpatialModeProvider
      value={{
        darkTheme: theme === 'dark',
        reducedMotion: isSpatialReducedMotion,
      }}
    >
    <div className="min-h-dvh overflow-x-clip bg-[#F7F8FA] dark:bg-[#0B111B] text-[#101828] dark:text-[#F1F5F9] flex flex-col">
      <div className="flex flex-col flex-1 min-w-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#0F4C81] focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        {t.navSkipToContent}
      </a>
      <SecurityShield
        strictExamActive={
          isExamOpen ||
          isMemoryOpen ||
          isWeeklyQuizOpen ||
          Boolean(liveJuryConfig) ||
          isEloquenceOpen
        }
        watermarkIdentity={`${life.learnerName} · ${firebaseUser?.email ? maskEmailForDisplay(firebaseUser.email) : 'Académie AEHS'}`}
      />
      <OfflineIndicator />
      <SafeLazyBoundary compact fallback={<span />}>
        <LearningFeedbackPrompt />
      </SafeLazyBoundary>

      {/* Atelier 3-Zone Top Header */}
      <SafeLazyBoundary
        compact
        fallback={
          <div className="h-15 bg-white/95 dark:bg-[#111927]/95 border-b border-[#E2E6EC] dark:border-[#1F2A3C]" />
        }
      >
        <TopHeader
          life={life}
          currentStage={currentStage}
          currentStageTitle={currentStage.title}
          activeTab={primaryTab}
          onSelectTab={handleSelectPrimaryTab}
          challengesBadgeCount={challengesBadgeCount}
          unreadNotificationsCount={unreadNotificationsCount}
          isCloudSynced={isCloudSynced}
          theme={theme}
          onOpenSearch={() => setIsGlobalSearchOpen(true)}
          onOpenNotifications={() => setIsNotificationsOpen(true)}
          onOpenProfileModal={() => setIsProfileOpen(true)}
          onOpenAccessibility={() => setIsAccessibilityOpen(true)}
          onToggleTheme={handleToggleTheme}
          onLinkGoogle={() => handleGoogleSignIn('register')}
          onSignOut={handleSignOut}
          onNavigateHome={() => handleSelectPrimaryTab('accueil')}
          isFounder={founderUnlimited}
          canAccessAdminDashboard={serverEntitlements.canAccessAdminDashboard}
          onOpenAdminDashboard={() => {
            if (!serverEntitlements.canAccessAdminDashboard) return;
            setIsAdminPortalRoute(true);
            setIsAdminDashboardOpen(true);
          }}
          onOpenVisionModal={() => executeServiceAction({ kind: 'modal', modal: 'vision_ia' })}
          onOpenCoworkingModal={() => executeServiceAction({ kind: 'modal', modal: 'coworking_study' })}
          onOpenGuidedTour={() => setIsGuidedTourOpen(true)}
          onOpenTutorView={() => {
            const acc = checkServiceAccess({ kind: 'modal', modal: 'director' }, life, currentStage, {
              founderUnlimited,
            });
            if (!acc.allowed) {
              setSyncNotice(
                acc.reason ||
                  `Fonctionnalité verrouillée pour votre classe actuelle. Débloquée au ${acc.requiredStageTitle}.`
              );
              return;
            }
            setDirectorInitialTab('tutor');
            setIsDirectorModalOpen(true);
          }}
          onOpenAboutFeedback={(tab = 'feedback') => setAboutModal({ open: true, tab })}
          soundMuted={soundMuted}
          onToggleSound={handleToggleSound}
        />
      </SafeLazyBoundary>

      <div className="flex-1 flex min-w-0">
        {/* Atelier Campus Sidebar Rail */}
        {life.interfaceProfile?.current?.navigationLayout !== 'bottom' && (
          <SafeLazyBoundary
            compact
            label="Chargement de la navigation latérale..."
            fallback={
              <aside
                aria-hidden="true"
                className="hidden md:flex md:flex-col md:w-20 lg:w-[264px] shrink-0 bg-white dark:bg-[#111927] border-r border-[#E2E6EC] dark:border-[#1F2A3C] sticky top-15 h-[calc(100vh-3.75rem)] p-3.5"
              >
                <div className="space-y-4">
                  <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800" />
                  <div className="h-9 rounded-lg bg-slate-100 dark:bg-slate-800" />
                  <div className="h-9 rounded-lg bg-slate-100 dark:bg-slate-800" />
                  <div className="h-9 rounded-lg bg-slate-100 dark:bg-slate-800" />
                </div>
              </aside>
            }
          >
            <DesktopSidebar
              activeTab={primaryTab}
              onSelectTab={handleSelectPrimaryTab}
              onSelectAction={executeServiceAction}
              life={life}
              currentStage={currentStage}
              currentStageTitle={currentStage.title}
              stageProgressPct={stageProgressPct}
              challengesBadgeCount={challengesBadgeCount}
              theme={theme}
              onToggleTheme={handleToggleTheme}
              onOpenAccessibility={() => setIsAccessibilityOpen(true)}
              onOpenProfile={() => setIsProfileOpen(true)}
              onOpenProgressTab={() => {
                setHomeSubTab('progress');
                handleSelectPrimaryTab('accueil');
              }}
              onlineMembersCount={
                isCloudSynced
                  ? presenceMembers.filter((m) => isPresenceOnline(m)).length
                  : 0
              }
              onOpenMembers={() => executeServiceAction({ kind: 'modal', modal: 'members' })}
              isFounder={founderUnlimited}
            />
          </SafeLazyBoundary>
        )}

        {/* Responsive Main Workspace (bottom safe spacing for 6-tab mobile/bottom nav) */}
        <main
          id="main-content"
          tabIndex={-1}
          className={`flex-1 min-w-0 max-w-6xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 ${
            life.interfaceProfile?.current?.navigationLayout === 'bottom'
              ? 'pb-[calc(5.5rem+env(safe-area-inset-bottom))]'
              : 'pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-8'
          } space-y-5 no-print focus:outline-none`}
        >
          {life.progressionRecords?.lastDemotionAlert && (
            <div
              className={`p-4 rounded-xl border text-xs flex flex-wrap items-start justify-between gap-3 ${
                life.progressionRecords.lastDemotionAlert.tier === 'warning'
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
              }`}
            >
              <div className="space-y-1 max-w-3xl">
                <div className="font-bold">
                  {life.progressionRecords.lastDemotionAlert.tier === 'warning'
                    ? `Avertissement d’inefficacité (${life.progressionRecords?.inefficiencyPoints || 0}/4 pts avant rétrogradation)`
                    : 'Rétrogradation académique effectuée — Classes supérieures reverrouillées'}
                </div>
                <p>{life.progressionRecords.lastDemotionAlert.reason}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextMeta = {
                    ...(life.progressionRecords || {}),
                    lastDemotionAlert: null,
                  };
                  setLife({ ...life, progressionRecords: nextMeta });
                  void safeCloudUpdate({ progressionRecords: nextMeta });
                }}
                className="font-semibold underline cursor-pointer shrink-0"
              >
                Compris
              </button>
            </div>
          )}

          {firebaseUser && !firebaseUser.emailVerified && (
            <div className="p-3 bg-sky-50 dark:bg-[#132238] border border-sky-200 dark:border-sky-800 rounded-xl text-xs text-sky-950 dark:text-sky-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <div className="space-y-0.5 min-w-0">
                <p className="font-semibold">
                  Vérifiez votre adresse e-mail ({maskEmailForDisplay(firebaseUser.email)}) pour activer la sauvegarde cloud et les classements.
                </p>
                {emailVerifyFeedback && (
                  <p className="text-[11px] text-sky-800 dark:text-sky-300">{emailVerifyFeedback}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={emailVerifyBusy}
                  onClick={() => {
                    void handleResendVerificationEmail();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111927] border border-sky-300 dark:border-sky-700 text-sky-900 dark:text-sky-200 font-semibold hover:bg-sky-100 dark:hover:bg-[#182235] cursor-pointer disabled:opacity-50"
                >
                  Renvoyer l’e-mail
                </button>
                <button
                  type="button"
                  disabled={emailVerifyBusy}
                  onClick={() => {
                    void handleRefreshEmailVerification();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-semibold cursor-pointer disabled:opacity-50"
                >
                  J’ai vérifié
                </button>
              </div>
            </div>
          )}

          {syncNotice && (
            <div className="p-3 bg-amber-50 dark:bg-[#182235] border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
              <span>{syncNotice}</span>
              <button
                type="button"
                onClick={() => setSyncNotice(null)}
                className="text-amber-800 dark:text-amber-300 font-semibold hover:underline cursor-pointer shrink-0"
              >
                Fermer
              </button>
            </div>
          )}

          {newlyUnlockedNotice && (
            <div className="p-4 bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 dark:from-[#0c242e] dark:via-[#09223a] dark:to-[#081a33] border border-emerald-300 dark:border-emerald-700/60 rounded-2xl shadow-sm space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>Compatibilité de Compétences Reconnue</span>
                  <span className="text-slate-400 dark:text-slate-500 font-normal">·</span>
                  <span className="text-slate-600 dark:text-slate-300 normal-case font-medium">{newlyUnlockedNotice.categoryLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setNewlyUnlockedNotice(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  aria-label="Ignorer la notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{newlyUnlockedNotice.title}</span>
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">({newlyUnlockedNotice.domain})</span>
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed italic">
                  « {newlyUnlockedNotice.humbleMessage} »
                </p>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (newlyUnlockedNotice.id.startsWith('workshop_')) {
                      executeServiceAction({ kind: 'route', service: 'workshops' });
                    } else {
                      executeServiceAction({ kind: 'route', service: 'enterprise' });
                    }
                    setNewlyUnlockedNotice(null);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs shadow-sm transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Rejoindre en toute humilité</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setNewlyUnlockedNotice(null)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800 text-xs transition-colors cursor-pointer"
                >
                  Consulter plus tard
                </button>
              </div>
            </div>
          )}

          <SectionErrorBoundary sectionLabel="Espace d’apprentissage">
          <SafeLazyBoundary label="Chargement de l’espace d’apprentissage...">
          <div key={primaryTab} className="aehs-view-enter">
          {activeCourse ? (
            <ClassroomStudio
              stage={viewingStage}
              course={activeCourse}
              uid={firebaseUser?.uid || 'guest'}
              learnerName={life.learnerName}
              learnerAge={life.age}
              dailyEnergy={life.dailyEnergy}
              timeZone={life.timeZone}
              completedSessionIds={life.completedSessionIds}
              initialSessionIdx={auditTargetSessionIdx}
              initialStudyTab={courseInitialTab}
              isPreviousStageReview={viewingStage.order < currentStage.order}
              isPracticeDone={life.completedPracticeIds.includes(activeCourse.id)}
              isCourseDone={isCourseValidated(
                activeCourse,
                life.completedSessionIds,
                life.completedCourseIds
              )}
              learningTrack={life.learningTrack}
              initialDiagnosticScore={life.initialDiagnosticScore}
              masteryStatus={
                life.masteryByCourse?.[activeCourse.id] ||
                (life.completedCourseIds.includes(activeCourse.id) ? 'comprehension' : 'en_cours')
              }
              appliedEnrichments={(life.curriculumEnrichments || []).filter(
                (e) =>
                  e.validationStatus === 'Publie' &&
                  (!e.targetStageId || e.targetStageId === viewingStage.id) &&
                  (!e.targetCourseId || e.targetCourseId === activeCourse.id)
              )}
              canOpenEnterprise={enterpriseFeatureAccess.allowed}
              enterpriseLockLabel={
                enterpriseFeatureAccess.allowed
                  ? undefined
                  : `Entreprise simulée (Palier ${enterpriseFeatureAccess.requiredStageOrder} requis)`
              }
              isMandatoryRevision={isMandatoryRevisionMode}
              mandatoryFailureCount={life.mandatoryChallengeState?.failureCount || 0}
              onConfirmMandatoryRevision={handleConfirmMandatoryRevision}
              onCompleteSession={handleCompleteSession}
              onFocusReward={handleFocusReward}
              onFocusPenalty={handleFocusPenalty}
              onCompletePractice={handleCompletePractice}
              completedPrepTrainingIds={life.completedPrepTrainingIds || []}
              wealthMilestonesCompleted={life.wealthMilestonesCompleted || []}
              onCompletePrepTraining={handleCompletePrepTraining}
              onCompleteWealthMilestone={handleCompleteWealthMilestone}
              onOpenEnterpriseSimulator={() =>
                executeServiceAction({ kind: 'route', service: 'enterprise' })
              }
              notebookNotes={life.notebookNotes || []}
              onSaveNotes={handleSaveNotes}
              stageIntuitionRecord={life.stageIntuitionResults?.[viewingStage.id]}
              onBack={() => {
                setActiveCourse(null);
                setAuditTargetSessionIdx(undefined);
                setCourseInitialTab('plan');
                if (isMandatoryRevisionMode) {
                  setIsMandatoryRevisionMode(false);
                  setIsMemoryOpen(true);
                }
              }}
            />
          ) : primaryTab === 'accueil' ? (
            <HomeDashboard
              life={life}
              currentStage={currentStage}
              totalHoursCompleted={totalHoursCompleted}
              stageHoursCompleted={currentStageHoursDone}
              recentCourse={recentCourse}
              recentSessionIdx={recentSessionIdx}
              dueMemoryCount={dueMemoryCount}
              isWeeklyQuizDue={isWeeklyQuizDue}
              missingSessions={missingSessionsList}
              onContinueLearning={() => {
                handleOpenCourseSafely(currentStage.id, recentCourse, 'cours', recentSessionIdx);
              }}
              onOpenMissingSession={(entry) =>
                handleOpenAuditSession(entry.stageId, entry.courseId, entry.sessionIdx)
              }
              onOpenAuditModal={() => setIsAuditModalOpen(true)}
              onOpenMemory={() => executeServiceAction({ kind: 'modal', modal: 'memory' })}
              onOpenWeeklyQuiz={() => executeServiceAction({ kind: 'modal', modal: 'weekly_quiz' })}
              onOpenDiagnostic={() => setIsInitialDiagnosticOpen(true)}
              onSelectAction={executeServiceAction}
              members={presenceMembers}
              isAuthenticated={isCloudSynced}
              currentUid={firebaseUser?.uid}
              onOpenMembers={(initialSearch = '') => {
                const acc = checkServiceAccess({ kind: 'modal', modal: 'members' }, life, currentStage, {
                  founderUnlimited,
                });
                if (!acc.allowed) {
                  setSyncNotice(
                    acc.reason ||
                      `Fonctionnalité verrouillée pour votre classe actuelle. Débloquée au ${acc.requiredStageTitle}.`
                  );
                  return;
                }
                setMembersModal({ open: true, initialSearch });
              }}
              onOpenGuidedTour={() => setIsGuidedTourOpen(true)}
              onOpenTutorView={() => {
                const acc = checkServiceAccess({ kind: 'modal', modal: 'director' }, life, currentStage, {
                  founderUnlimited,
                });
                if (!acc.allowed) {
                  setSyncNotice(
                    acc.reason ||
                      `Fonctionnalité verrouillée pour votre classe actuelle. Débloquée au ${acc.requiredStageTitle}.`
                  );
                  return;
                }
                setDirectorInitialTab('tutor');
                setIsDirectorModalOpen(true);
              }}
              founderUnlimited={founderUnlimited}
              activeSubTab={homeSubTab}
              onChangeSubTab={setHomeSubTab}
              onOpenSocialMedia={() => handleSelectPrimaryTab('social')}
            />
          ) : primaryTab === 'etudier' ? (
            <StudyHubView
              life={life}
              currentStage={currentStage}
              viewingStage={viewingStage}
              activeSubView={studySubView}
              onChangeSubView={setStudySubView}
              onSelectViewingStage={handleSelectViewingStage}
              onOpenCourse={(course, initialTab = 'plan', sessionIdx, explicitStageId) => {
                handleOpenCourseSafely(
                  explicitStageId || viewingStage.id,
                  course,
                  initialTab,
                  sessionIdx
                );
              }}
              onUpdateOptionOrTrack={handleUpdateOptionOrTrack}
              onCompleteTutorialStep={handleCompleteTutorialStep}
              onCompletePrepTraining={handleCompletePrepTraining}
              onCompleteWealthMilestone={handleCompleteWealthMilestone}
              onOpenEntryDiagnostic={() => setIsInitialDiagnosticOpen(true)}
              onCompleteStageIntuition={handleCompleteStageIntuition}
              onRewardCoins={handleRewardCoins}
              onOpenSpacedRepetition={() => executeServiceAction({ kind: 'modal', modal: 'memory' })}
              onOpenPersonalNotebook={() =>
                executeServiceAction({
                  kind: 'primary',
                  tab: 'ressources',
                  resourceTab: 'notebook',
                })
              }
              onOpenEnterpriseSimulator={() =>
                executeServiceAction({ kind: 'route', service: 'enterprise' })
              }
              founderUnlimited={founderUnlimited}
              onRequestIdToken={requestFreshIdToken}
            />
          ) : primaryTab === 'ressources' ? (
            <SectionErrorBoundary sectionLabel="Bibliothèque & Ressources">
            <SafeLazyBoundary compact label="Chargement de la bibliothèque...">
                <LibraryAndDocsHub
                  life={life}
                  currentStage={currentStage}
                  uid={firebaseUser?.uid || 'guest'}
                  initialTab={resourceSubTab}
                  founderUnlimited={founderUnlimited}
                  onAddEnrichment={handleAddEnrichment}
                  onUpdateEnrichmentStatus={handleUpdateEnrichmentStatus}
                  onSaveNotes={handleSaveNotes}
                  onManualSyncOffline={performOfflineSync}
                  onRequestIdToken={requestFreshIdToken}
                />
            </SafeLazyBoundary>
            </SectionErrorBoundary>
          ) : primaryTab === 'social' ? (
            <SectionErrorBoundary sectionLabel="Social Media AEHS">
              <SocialMediaHub
                mode="page"
                isOpen={true}
                onClose={() => handleSelectPrimaryTab('accueil')}
                life={life}
                currentStageTitle={currentStage.title}
                onOpenChallenges={() => handleSelectPrimaryTab('defis')}
              />
            </SectionErrorBoundary>
          ) : primaryTab === 'defis' ? (
            <ChallengesHub
              life={life}
              currentStage={currentStage}
              nextStage={nextStage}
              stageHoursDone={currentStageHoursDone}
              requiredHoursForExam={requiredHoursForExam}
              hoursMet={hoursMet}
              practicesUnlocked={practicesUnlocked}
              practicesMet={practicesMet}
              donePracticesCount={donePracticesCount}
              totalPracticesCount={stagePracticeCourses.length}
              workshopUnlocked={workshopUnlocked}
              workshopMet={workshopMet}
              juryUnlocked={juryUnlocked}
              juryMet={juryMet}
              canTakePassageExam={canTakePassageExam}
              isWeeklyQuizDue={isWeeklyQuizDue}
              dueMemoryCount={dueMemoryCount}
              onOpenPassageExam={() => setIsExamOpen(true)}
              onOpenWeeklyQuiz={() => executeServiceAction({ kind: 'modal', modal: 'weekly_quiz' })}
              onOpenMemory={() => executeServiceAction({ kind: 'modal', modal: 'memory' })}
              onOpenEloquence={() => executeServiceAction({ kind: 'modal', modal: 'eloquence' })}
              onLaunchLiveJury={(cfg) => {
                const isArchive = life.passedJuryStageIds.includes(cfg.id);
                const isUnlockedForCurrent = cfg.id === currentStage.id && juryUnlocked;
                if (isArchive || isUnlockedForCurrent) {
                  setLiveJuryConfig(cfg);
                } else {
                  setSyncNotice(
                    'Terminez d’abord les étapes 1 (Cours), 2 (Cas en entreprise) et 3 (Stage & Projet tutoriel) avant de passer devant le Jury IA.'
                  );
                }
              }}
              onOpenDiagnostic={() => setIsInitialDiagnosticOpen(true)}
              onOpenHonorsTab={(tab) => {
                const modalType =
                  tab === 'verify'
                    ? 'verify_cert'
                    : tab === 'portfolio'
                    ? 'portfolio'
                    : 'honors';
                const acc = checkServiceAccess({ kind: 'modal', modal: modalType }, life, currentStage, { founderUnlimited });
                if (acc.allowed) {
                  setHonorsModal({ open: true, tab, certCode: '', portfolioUsername: '' });
                } else if (acc.reason) {
                  setSyncNotice(acc.reason);
                }
              }}
              onOpenWorkshopsAligned={() => {
                if (!founderUnlimited && !workshopUnlocked) {
                  setSyncNotice(
                    'Terminez d’abord les cours et la pratique d’entreprise du palier pour débloquer ce stage.'
                  );
                  return;
                }
                setWorkshopsInitialTab('aligned');
                executeServiceAction({ kind: 'route', service: 'workshops' });
              }}
              entitlements={serverEntitlements}
              onRequestIdToken={requestFreshIdToken}
              onApplyCompetitionImpact={({ xp, skillDeltas, reason }) => {
                setLife((prev) => {
                  if (!prev) return prev;
                  const clampSkill = (val: number, delta: number) =>
                    Math.max(0, Math.min(100, Math.round(val + delta)));
                  const updated = {
                    ...prev,
                    xpPoints: (prev.xpPoints || 0) + Math.max(0, Math.round(xp || 0)),
                    skills: {
                      langage: clampSkill(prev.skills.langage, skillDeltas.langage ?? 0),
                      logique: clampSkill(prev.skills.logique, skillDeltas.logique ?? 0),
                      economie: clampSkill(prev.skills.economie, skillDeltas.economie ?? 0),
                      social: clampSkill(prev.skills.social, skillDeltas.social ?? 0),
                    },
                  };
                  return updated;
                });
                setSyncNotice(`${reason} — +${Math.max(0, Math.round(xp || 0))} XP et compétences mises à jour (0 AC gelés).`);
              }}
              onOpenArcadeLeaderboard={() => setArcadeLeaderboard({ open: true })}
              userId={firebaseUser?.uid || null}
              emailVerified={Boolean(firebaseUser?.emailVerified)}
            />
          ) : (
            <ExploreServicesHub
              life={life}
              currentStage={currentStage}
              activeService={plusService}
              onBackToOverview={() => setPlusService('overview')}
              onSelectAction={executeServiceAction}
              renderActiveService={renderPlusServiceContent}
              founderUnlimited={founderUnlimited}
              canAccessAdminDashboard={serverEntitlements.canAccessAdminDashboard}
            />
          )}
          </div>
          </SafeLazyBoundary>
          </SectionErrorBoundary>
        </main>
      </div>
      </div>

      {/* Fixed 5-Tab Bottom Navigation on Mobile */}
      <SafeLazyBoundary
        compact
        label="Chargement de la navigation mobile..."
        fallback={
          <div
            aria-hidden="true"
            className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-[#111927] border-t border-[#E2E6EC] dark:border-[#1F2A3C] pb-safe pl-safe pr-safe no-print"
          >
            <div className="grid grid-cols-6 min-h-16">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={`nav-skel-${index}`} className="flex flex-col items-center justify-center gap-2">
                  <div className="w-5 h-5 rounded-md bg-slate-200 dark:bg-slate-800" />
                  <div className="w-8 h-2 rounded bg-slate-100 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          </div>
        }
      >
        <MobileNavigation
          activeTab={primaryTab}
          onSelectTab={handleSelectPrimaryTab}
          challengesBadgeCount={challengesBadgeCount}
          forceVisible={life.interfaceProfile?.current?.navigationLayout === 'bottom'}
        />
      </SafeLazyBoundary>

      {/* Global Search Modal (Ctrl/Cmd+K or TopHeader icon) */}
      {isGlobalSearchOpen && (
        <SafeLazyBoundary
          label="Ouverture de la recherche..."
          onDismiss={() => setIsGlobalSearchOpen(false)}
        >
          <GlobalSearch
            isOpen={isGlobalSearchOpen}
            onClose={() => setIsGlobalSearchOpen(false)}
            life={life}
            currentStage={currentStage}
            founderUnlimited={founderUnlimited}
            onOpenCourseSession={(stageId, course, sessionIdx) => {
              handleOpenCourseSafely(
                stageId,
                course,
                sessionIdx !== undefined ? 'cours' : 'plan',
                sessionIdx
              );
            }}
            onExecuteServiceAction={executeServiceAction}
            members={isCloudSynced ? presenceMembers : []}
            currentUid={firebaseUser?.uid}
            onOpenMembers={(initialSearch = '') => {
              const acc = checkServiceAccess({ kind: 'modal', modal: 'members' }, life, currentStage, {
                founderUnlimited,
              });
              if (!acc.allowed) {
                setSyncNotice(
                  acc.reason ||
                    `Fonctionnalité verrouillée pour votre classe actuelle. Débloquée au ${acc.requiredStageTitle}.`
                );
                return;
              }
              setMembersModal({ open: true, initialSearch });
            }}
            canAccessAdminDashboard={serverEntitlements.canAccessAdminDashboard}
          />
        </SafeLazyBoundary>
      )}

      {/* Academic Notifications Drawer */}
      {isNotificationsOpen && (
        <SafeLazyBoundary
          label="Ouverture des notifications..."
          onDismiss={() => setIsNotificationsOpen(false)}
        >
          <NotificationCenter
            isOpen={isNotificationsOpen}
            onClose={() => setIsNotificationsOpen(false)}
            notifications={notifications}
            uid={firebaseUser?.uid || null}
            onRequestIdToken={requestFreshIdToken}
            isMinorProtected={Boolean(life.isMinorProtected)}
            onMarkRead={handleMarkNotifRead}
            onMarkAllRead={handleMarkAllNotifRead}
            onDismiss={handleDismissNotif}
            onRefreshInbox={handleRefreshNotifInbox}
          />
        </SafeLazyBoundary>
      )}

      {/* Profile, CV, LinkedIn, Referrals & Printable AEHS Certificates Modal */}
      {isProfileOpen && (
        <SafeLazyBoundary
          label="Chargement du profil..."
          onDismiss={() => setIsProfileOpen(false)}
        >
          <ProfileModal
            isOpen={isProfileOpen}
            onClose={() => setIsProfileOpen(false)}
            ownerUid={firebaseUser.uid}
            life={life}
            totalHoursCompleted={totalHoursCompleted}
            isGoogleLinked={isCloudSynced}
            userEmail={firebaseUser?.email}
            onSignOut={handleSignOut}
            onGoogleLogin={() => handleGoogleSignIn('register')}
            onOpenSocialMedia={() => {
              setIsProfileOpen(false);
              handleSelectPrimaryTab('social');
            }}
            onUpdateProfile={handleUpdateProfile}
            onToggleLeaderboardOptIn={handleToggleLeaderboardOptIn}
            onUpdateStudyCadence={handleUpdateStudyCadence}
            onRequestIdToken={requestFreshIdToken}
          />
        </SafeLazyBoundary>
      )}

      {/* Read-only AEHS Social Media Hub (optional modal fallback) */}
      {isSocialMediaOpen && (
        <SafeLazyBoundary
          label="Chargement de Social Media AEHS..."
          onDismiss={() => setIsSocialMediaOpen(false)}
        >
          <SocialMediaHub
            mode="modal"
            isOpen={isSocialMediaOpen}
            onClose={() => setIsSocialMediaOpen(false)}
            life={life}
            currentStageTitle={currentStage.title}
            onOpenChallenges={() => {
              setIsSocialMediaOpen(false);
              handleSelectPrimaryTab('defis');
            }}
          />
        </SafeLazyBoundary>
      )}

      {/* Weekly Cumulative Brain Reassessment Modal */}
      {isWeeklyQuizOpen && (
        <SafeLazyBoundary
          label="Chargement du bilan hebdomadaire..."
          onDismiss={() => setIsWeeklyQuizOpen(false)}
        >
          <WeeklyBrainQuizModal
            isOpen={isWeeklyQuizOpen}
            onClose={() => setIsWeeklyQuizOpen(false)}
            unlockedStageIds={life.unlockedStageIds}
            currentStage={currentStage}
            lastWeeklyQuizAt={life.lastWeeklyQuizAt || Date.now()}
            weeklyQuizzesCompleted={life.weeklyQuizzesCompleted || 0}
            weeklyQuizHistory={life.weeklyQuizHistory || []}
            learnerName={life.learnerName}
            onCompleteWeeklyQuiz={handleCompleteWeeklyQuiz}
          />
        </SafeLazyBoundary>
      )}

      {/* Spaced Repetition & Cross-Class Recall Modal (auto-mandatory on J+1 / J+3 / J+7 / J+30) */}
      {isMemoryOpen && (
        <SafeLazyBoundary
          label="Chargement des révisions SM-2..."
          onDismiss={() => setIsMemoryOpen(false)}
        >
          <SpacedRepetitionModal
            isOpen={isMemoryOpen}
            onClose={() => {
              setIsMemoryOpen(false);
            }}
            unlockedStageIds={life.unlockedStageIds}
            currentStageId={currentStage.id}
            completedSessionIds={life.completedSessionIds}
            currentVirtualDay={life.virtualDay}
            todayDateKey={life.lastRealDateKey || new Date().toISOString().slice(0, 10)}
            memoryReviews={life.memoryReviews || []}
            isMandatory={isMandatoryChallengeActive}
            mandatoryState={
              life.mandatoryChallengeState || {
                active: isMandatoryChallengeActive,
                cycleLabel: activeMandatoryCycleLabel,
                failureCount: 0,
                attemptSeed: 0,
                failedCourseIds: [],
                failedCourseNames: [],
                failedStageIds: [],
                revisionConfirmed: false,
                consequencesLog: [],
                triggeredDay: life.virtualDay,
              }
            }
            onMandatoryRevisionClick={handleMandatoryRevisionClick}
            onMandatoryFail={handleMandatoryFail}
            onMandatoryPass={handleMandatoryPass}
            onRecordReviewResult={handleRecordMemoryReviews}
          />
        </SafeLazyBoundary>
      )}

      {/* Eloquence, Parliamentary Debate & Crisis Press Modal */}
      {isEloquenceOpen && (
        <SafeLazyBoundary
          label="Chargement de l’arène d’éloquence..."
          onDismiss={() => setIsEloquenceOpen(false)}
        >
          <EloquenceArenaModal
            isOpen={isEloquenceOpen}
            onClose={() => setIsEloquenceOpen(false)}
            learnerName={life.learnerName}
            learnerAge={life.age}
            stageTitle={currentStage.title}
            passedModes={life.eloquencePassedModes || []}
            onPassMode={handlePassEloquenceMode}
          />
        </SafeLazyBoundary>
      )}

      {/* Real-Time Cohort Progress, Live Milestones & Attestation Verification Modal */}
      {honorsModal.open && (
        <SafeLazyBoundary
          label="Chargement du tableau d’honneur..."
          onDismiss={() => setHonorsModal((prev) => ({ ...prev, open: false }))}
        >
          <HonorsAndVerifyModal
            isOpen={honorsModal.open}
            onClose={() => setHonorsModal((prev) => ({ ...prev, open: false }))}
            initialTab={honorsModal.tab}
            initialCertCode={honorsModal.certCode}
            initialPortfolioUsername={honorsModal.portfolioUsername}
            isAuthenticated={isCloudSynced}
            currentUid={firebaseUser?.uid || 'guest'}
            leaderboardOptIn={Boolean(life.leaderboardOptIn)}
            isMinorProtected={Boolean(life.isMinorProtected)}
            isFounderIllustrative={founderUnlimited}
            aehsCoins={resolvePolicyCoinBalance(life.aehsCoins, {
              isFounderIllustrative: founderUnlimited,
            })}
            reputationIndices={life.reputationIndices}
            life={life}
            currentStageTitle={currentStage.title}
            totalHours={totalHoursCompleted}
            attestedStages={ACADEMIC_STAGES.filter(
              (st) =>
                st.courses.some((c) => life.completedCourseIds.includes(c.id)) ||
                life.passedJuryStageIds.includes(st.id) ||
                (st.order < currentStage.order && life.unlockedStageIds.includes(st.id))
            ).map((st) => st.title)}
            onToggleLeaderboardOptIn={handleToggleLeaderboardOptIn}
            onPortfolioOptInChange={handlePortfolioOptInChange}
          />
        </SafeLazyBoundary>
      )}

      {/* Director AI, Parent/Tutor Analytics, Telemetry & Claims Modal */}
      {isDirectorModalOpen && (
        <SafeLazyBoundary
          label="Chargement du tableau tuteur..."
          onDismiss={() => setIsDirectorModalOpen(false)}
        >
          <DirectorAndAnalyticsModal
            isOpen={isDirectorModalOpen}
            onClose={() => setIsDirectorModalOpen(false)}
            life={life}
            uid={firebaseUser?.uid || 'guest'}
            initialTab={directorInitialTab}
            onApplyDirectorUpdate={handleApplyDirectorUpdate}
            onOpenInitialDiagnostic={() => setIsInitialDiagnosticOpen(true)}
            onRequestIdToken={requestFreshIdToken}
          />
        </SafeLazyBoundary>
      )}

      {/* Community Members & Real-Time Online Presence Modal */}
      {membersModal.open && (
        <SafeLazyBoundary
          label="Chargement de l’annuaire..."
          onDismiss={() => setMembersModal((prev) => ({ ...prev, open: false }))}
        >
          <MembersDirectoryModal
            isOpen={membersModal.open}
            onClose={() => setMembersModal((prev) => ({ ...prev, open: false }))}
            members={presenceMembers}
            isAuthenticated={isCloudSynced}
            currentUid={firebaseUser?.uid}
            initialSearch={membersModal.initialSearch}
            onOpenPublicPortfolio={(username) =>
              setHonorsModal({
                open: true,
                tab: 'portfolio',
                certCode: '',
                portfolioUsername: username,
              })
            }
            onSignInGoogle={() => handleGoogleSignIn('login')}
          />
        </SafeLazyBoundary>
      )}

      {/* Accessibility & Inclusion Drawer */}
      {isAccessibilityOpen && (
        <SafeLazyBoundary
          label="Ouverture des réglages d’accessibilité..."
          onDismiss={() => setIsAccessibilityOpen(false)}
        >
          <AccessibilityDrawer
            isOpen={isAccessibilityOpen}
            onClose={() => setIsAccessibilityOpen(false)}
            prefs={life.accessibilityPrefs || defaultAccessibilityPrefs()}
            theme={theme}
            reducedMotion={Boolean(life.interfaceProfile?.current?.reducedMotion)}
            currentStage={currentStage}
            onUpdatePrefs={handleUpdateAccessibility}
            onToggleReducedMotion={handleToggleReducedMotion}
            onToggleTheme={handleToggleTheme}
            onManualSyncOffline={performOfflineSync}
          />
        </SafeLazyBoundary>
      )}

      {/* Adaptive IQ & Merit Stage Promotion Exam Modal */}
      {nextStage && isExamOpen && (
        <SafeLazyBoundary
          label="Chargement de l’examen de passage..."
          onDismiss={() => setIsExamOpen(false)}
        >
          <StageTransitionExam
            isOpen={isExamOpen}
            onClose={() => setIsExamOpen(false)}
            currentStage={currentStage}
            nextStage={nextStage}
            learnerName={life.learnerName}
            learnerAge={life.age}
            isJuryPassed={juryMet}
            isNextStageAlreadyUnlocked={life.unlockedStageIds.includes(nextStage.id)}
            onOpenJury={() =>
              setLiveJuryConfig({
                id: currentStage.id,
                category: currentStage.category,
                stageTitle: currentStage.title,
                juryTitle:
                  currentStage.juryTitle || `Soutenance Officielle — ${currentStage.title}`,
                topicPrompt: currentStage.juryTopicPrompt || currentStage.description,
              })
            }
            onPassExam={handlePromoteToNextStage}
            onAbandonExam={(stageId, reason) => {
              void handleRecordStagePenalty(stageId, 'exam_fail', 10, 10, reason);
              const res = applyXpPenalty(life, 'timed_exam_abandon', reason, 20);
              if (res.event) {
                setLife(res.nextLife);
                void safeCloudUpdate({
                  xpPoints: res.nextLife.xpPoints,
                  xpPenaltyLog: res.nextLife.xpPenaltyLog,
                  journal: res.nextLife.journal,
                });
                setSyncNotice(`Abandon d’épreuve : −20 XP.`);
              }
            }}
            onRushedPattern={(stageId, reason) => {
              const res = applyXpPenalty(life, 'rushed_guess_pattern', reason, 15);
              if (res.event) {
                setLife(res.nextLife);
                void safeCloudUpdate({
                  xpPoints: res.nextLife.xpPoints,
                  xpPenaltyLog: res.nextLife.xpPenaltyLog,
                  journal: res.nextLife.journal,
                });
                setSyncNotice(`Validation précipitée : −15 XP.`);
              }
            }}
            onExamPenalty={(stageId, scorePct, reason) => {
              void handleRecordStagePenalty(
                stageId,
                'exam_fail',
                Math.max(5, Math.round((80 - scorePct) / 2)),
                10,
                reason
              );
              const xpPen = computeExamFailurePenalty(scorePct);
              if (xpPen) {
                setLife((prev) => {
                  if (!prev) return prev;
                  const res = applyXpPenalty(
                    prev,
                    xpPen.code,
                    `${reason} (${scorePct}%)`,
                    xpPen.amountXp
                  );
                  if (res.event) {
                    void safeCloudUpdate({
                      xpPoints: res.nextLife.xpPoints,
                      xpPenaltyLog: res.nextLife.xpPenaltyLog,
                      journal: res.nextLife.journal,
                    });
                    setSyncNotice(`Épreuve non validée (${scorePct}%) : −${res.event.amountXp} XP.`);
                  }
                  return res.nextLife;
                });
              }
            }}
          />
        </SafeLazyBoundary>
      )}

      {/* Arcade Leaderboard Modal (Arène QPUC) */}
      {arcadeLeaderboard.open && (
        <SafeLazyBoundary
          compact
          label="Chargement des classements…"
          onDismiss={() => setArcadeLeaderboard({ open: false })}
        >
          <ArcadeLeaderboardModal
            isOpen={arcadeLeaderboard.open}
            isMinorProtected={Boolean(life.isMinorProtected)}
            currentUserId={firebaseUser?.uid || null}
            onClose={() => setArcadeLeaderboard({ open: false })}
          />
        </SafeLazyBoundary>
      )}

      {/* Live Spoken AI Jury Modal (mandatory for ALL stages + read-only archive after pass) */}
      {liveJuryConfig && (
        <SafeLazyBoundary
          label="Chargement du jury oral..."
          onDismiss={() => setLiveJuryConfig(null)}
        >
          <LiveJuryModal
            isOpen={Boolean(liveJuryConfig)}
            onClose={() => setLiveJuryConfig(null)}
            stageId={liveJuryConfig.id}
            stageCategory={liveJuryConfig.category}
            stageTitle={liveJuryConfig.stageTitle}
            juryTitle={liveJuryConfig.juryTitle}
            topicPrompt={liveJuryConfig.topicPrompt}
            courseHighlights={
              (ACADEMIC_STAGES.find((s) => s.id === liveJuryConfig.id)?.courses || [])
                .map((c) => c.name)
                .slice(0, 6)
            }
            learnerName={life.learnerName}
            learnerAge={life.age}
            isAlreadyPassed={life.passedJuryStageIds.includes(liveJuryConfig.id)}
            existingRecord={
              life.progressionRecords?.juryRecordsByStage?.[liveJuryConfig.id] || null
            }
            previousAttemptsCount={
              life.progressionRecords?.juryAttemptsByStage?.[liveJuryConfig.id] || 0
            }
            onPassJury={handlePassJury}
            onSaveJuryRecord={(record) => {
              void handleSaveJuryRecord(record);
            }}
            onPenalty={(stageId, type, pointsPenalty, energyPenalty, reason) => {
              void handleRecordStagePenalty(stageId, type, pointsPenalty, energyPenalty, reason);
            }}
          />
        </SafeLazyBoundary>
      )}

      {/* Curriculum Compliance & Retroactive Upgrade Audit Modal */}
      {isAuditModalOpen && (
        <SafeLazyBoundary
          label="Chargement de l’audit..."
          onDismiss={() => setIsAuditModalOpen(false)}
        >
          <CurriculumAuditModal
            isOpen={isAuditModalOpen}
            onClose={() => setIsAuditModalOpen(false)}
            stages={ACADEMIC_STAGES}
            unlockedStageIds={life.unlockedStageIds}
            completedSessionIds={life.completedSessionIds}
            currentStageId={life.currentStageId}
            learnerName={life.learnerName}
            onOpenSession={handleOpenAuditSession}
            founderUnlimited={founderUnlimited}
          />
        </SafeLazyBoundary>
      )}

      {/* Initial / Promotion Entry Diagnostic IQ Modal (mandatory on promotion) */}
      {isInitialDiagnosticOpen && (() => {
        const isEntryPromotion =
          life.progressionRecords?.pendingEntryDiagnosticStageId === currentStage.id;
        const isDiagMandatory = !life.initialDiagnosticDone || isEntryPromotion;
        const allowDismiss = !isDiagMandatory
          ? () => setIsInitialDiagnosticOpen(false)
          : undefined;
        return (
          <SafeLazyBoundary
            label="Chargement du diagnostic adaptatif..."
            onDismiss={allowDismiss}
          >
            <InitialDiagnosticModal
              isOpen={isInitialDiagnosticOpen}
              learnerName={life.learnerName}
              learnerAge={life.age}
              learnerUid={firebaseUser?.uid}
              attemptCount={(life.progressionRecords?.completedEntryDiagnosticStageIds || []).length}
              virtualDay={life.virtualDay}
              previousScore={life.initialDiagnosticScore}
              learningTrack={life.learningTrack}
              completedSessionsCount={life.completedSessionIds.length}
              currentStage={currentStage}
              mode={isEntryPromotion ? 'entry_promotion' : 'initial'}
              isMandatory={isDiagMandatory}
              onComplete={handleCompleteInitialDiagnostic}
              onSkip={allowDismiss}
            />
          </SafeLazyBoundary>
        );
      })()}

      {/* Server-Gated Economic, Compliance & Fraud Admin Dashboard */}
      {serverEntitlements.canAccessAdminDashboard && isAdminDashboardOpen && (
        <SafeLazyBoundary
          label="Chargement du tableau économique..."
          onDismiss={() => setIsAdminDashboardOpen(false)}
        >
          <AdminEconomyDashboard
            isOpen={isAdminDashboardOpen}
            onClose={() => setIsAdminDashboardOpen(false)}
            entitlements={serverEntitlements}
            onRequestIdToken={requestFreshIdToken}
          />
        </SafeLazyBoundary>
      )}

      {/* Multimodal Gemini Vision Modal for notebooks, math calculations & SYSCOHADA balance sheets */}
      {isVisionModalOpen && (
        <SafeLazyBoundary
          label="Chargement du scanner..."
          onDismiss={() => setIsVisionModalOpen(false)}
        >
          <AiVisionUploadModal
            onClose={() => setIsVisionModalOpen(false)}
            learnerName={life.learnerName}
            stageTitle={currentStage.title}
          />
        </SafeLazyBoundary>
      )}

      {/* Synchronized Coworking Pomodoro Study Rooms, Peer Learning & Wiki */}
      {isCoworkingModalOpen && (
        <SafeLazyBoundary
          label="Chargement du salon coworking..."
          onDismiss={() => setIsCoworkingModalOpen(false)}
        >
          <VirtualStudyCoworkingModal
            life={life}
            onClose={() => setIsCoworkingModalOpen(false)}
            onRewardCoins={(amount, reason) => void handleRewardCoins(amount, reason)}
          />
        </SafeLazyBoundary>
      )}

      {/* 5-Step Interactive Guided Tour Modal */}
      {isGuidedTourOpen && (
        <SafeLazyBoundary
          label="Chargement de la visite guidée..."
          onDismiss={() => {
            setIsGuidedTourOpen(false);
            try {
              localStorage.setItem(GUIDED_TOUR_DONE_KEY, '1');
            } catch {}
          }}
        >
          <InteractiveTourModal
            isOpen={isGuidedTourOpen}
            learnerName={life.learnerName}
            onClose={() => {
              setIsGuidedTourOpen(false);
              try {
                localStorage.setItem(GUIDED_TOUR_DONE_KEY, '1');
              } catch {}
            }}
            onNavigateAction={(action) => {
              setIsGuidedTourOpen(false);
              try {
                localStorage.setItem(GUIDED_TOUR_DONE_KEY, '1');
              } catch {}
              executeServiceAction(action);
            }}
          />
        </SafeLazyBoundary>
      )}

      {/* About, Public Changelog & In-App Feedback Modal */}
      {aboutModal.open && (
        <SafeLazyBoundary
          label="Chargement..."
          onDismiss={() => setAboutModal((prev) => ({ ...prev, open: false }))}
        >
          <AboutAndFeedbackModal
            isOpen={aboutModal.open}
            initialTab={aboutModal.tab}
            currentStageId={currentStage.id}
            onClose={() => setAboutModal((prev) => ({ ...prev, open: false }))}
          />
        </SafeLazyBoundary>
      )}
    </div>
    </SpatialModeProvider>
  );
}

