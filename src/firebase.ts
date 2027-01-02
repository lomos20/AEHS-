import { initializeApp } from 'firebase/app';
import {
  AEHS_INITIAL_COINS,
  resolvePolicyCoinBalance,
} from './config/aehsEconomy';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  reload,
  updateProfile as updateFirebaseProfile,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  VirtualLifeState,
  LifeJournalEntry,
  CareerTrack,
  ThemePreference,
  EnterpriseSimState,
  MemoryReviewItem,
  WeeklyQuizResultItem,
  PublicCertificateRecord,
  LeaderboardEntry,
  LiveMilestoneRecord,
  LearningTrack,
  ReputationIndices,
  ProgressionRecordsMeta,
  CognitiveProfile,
  AccessibilityPrefs,
  NotebookNote,
  CurriculumEnrichment,
  MasteryStatus,
  UserPresenceRecord,
  EnterpriseRankingRecord,
  RepublicRoleRecord,
  CurriculumProposalRecord,
  SupportClaimRecord,
  PublicPortfolioRecord,
} from './types/virtualLife';
import {
  clampInt,
  sanitizeName,
  sanitizeUsername,
  computeAgeFromBirthDate,
  computeEnterprisePerformanceScore,
  buildSafePublicPortfolioData,
  generateUsernameSuggestions,
  stripUndefinedDeep,
} from './utils/safetyGuards';
export { sanitizeUsername, computeAgeFromBirthDate, generateUsernameSuggestions, stripUndefinedDeep };

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Eager module-level testConnection() removed to save 1 Firestore read per app load
// and prevent dangling gRPC streams during automated tests.

export function isRunningInIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export function parseGoogleAuthError(err: unknown): {
  code: string;
  message: string;
  isPopupBlocked: boolean;
  isInIframe: boolean;
} {
  const code = (err as { code?: string })?.code || '';
  const inIframe = isRunningInIframe();
  const isPopupBlocked = code === 'auth/popup-blocked';
  let message =
    'La connexion Google n’a pas pu aboutir. Veuillez autoriser la fenêtre Google ou utiliser la connexion par e-mail / identifiant et mot de passe.';

  if (code === 'auth/popup-blocked') {
    message = inIframe
      ? 'La fenêtre pop-up Google a été bloquée par l’aperçu intégré. Utilisez la connexion par e-mail / identifiant et mot de passe, ou ouvrez en plein écran.'
      : 'La fenêtre pop-up Google a été bloquée par votre navigateur. Autorisez les fenêtres pop-up ou utilisez votre e-mail / identifiant et mot de passe.';
  } else if (code === 'auth/popup-closed-by-user') {
    message =
      'La fenêtre Google a été fermée avant la validation. Réessayez ou utilisez votre e-mail / identifiant et mot de passe.';
  } else if (code === 'auth/cancelled-popup-request') {
    message = 'Une tentative de connexion est déjà en cours. Veuillez patienter une seconde et réessayer.';
  } else if (code === 'auth/unauthorized-domain') {
    message =
      'Le domaine de cette application n’est pas autorisé dans Firebase Auth. Dans Firebase Console, ouvrez Authentication > Settings > Authorized domains et ajoutez le domaine affiché. Pour l’APK avec pages embarquées, ajoutez localhost.';
  } else if (code === 'auth/network-request-failed') {
    message = 'Connexion réseau instable ou blocage des cookies tiers. Vérifiez votre connexion internet.';
  }

  return { code, message, isPopupBlocked, isInIframe: inIframe };
}

export function isEmailProviderDisabledError(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  return code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation';
}

export function parseEmailPasswordAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/email-already-in-use') {
    return 'Cette adresse e-mail est déjà associée à un compte. Passez sur « Connexion » ou utilisez « Oublié ? » pour réinitialiser le mot de passe.';
  }
  if (code === 'auth/invalid-email' || code === 'auth/missing-email') {
    return 'Adresse e-mail invalide. Vérifiez son orthographe (ex : nom@domaine.com).';
  }
  if (code === 'auth/missing-password') {
    return 'Veuillez saisir votre mot de passe.';
  }
  if (code === 'auth/weak-password') {
    return 'Mot de passe trop court (minimum 6 caractères, idéalement 8+ avec chiffres).';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/invalid-login-credentials' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'E-mail/identifiant ou mot de passe incorrect. Vérifiez vos informations ou utilisez « Oublié ? ».';
  }
  if (code === 'auth/user-disabled') {
    return 'Ce compte a été désactivé. Contactez le support AEHS pour plus d’informations.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Trop de tentatives récentes. Patientez quelques minutes avant de réessayer.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Ce domaine n’est pas encore autorisé dans Firebase Auth (Authentication → Settings → Authorized domains).';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'La connexion par E-mail / Mot de passe n’est pas encore activée sur ce projet (Firebase Console → Authentication → Sign-in method → E-mail/Mot de passe). En attendant, continuez avec Google ci-dessous.';
  }
  if (code === 'auth/admin-restricted-operation') {
    return 'L’inscription par E-mail / Mot de passe est temporairement restreinte. Utilisez Google ci-dessous ou réessayez plus tard.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Connexion réseau instable. Vérifiez votre accès Internet et réessayez.';
  }
  if (code === 'auth/internal-error') {
    return 'Une erreur temporaire du service d’authentification s’est produite. Réessayez ou utilisez Google.';
  }
  if (!code && err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  return 'Impossible de finaliser l’authentification pour le moment. Réessayez.';
}

export async function signUpWithEmailPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  const cleanEmail = email.trim().toLowerCase();
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  if (displayName && displayName.trim()) {
    try {
      await updateFirebaseProfile(cred.user, { displayName: displayName.trim().slice(0, 80) });
    } catch {}
  }
  try {
    await sendEmailVerification(cred.user);
  } catch {}
  return cred.user;
}

export async function resendVerificationEmail(targetUser?: User | null): Promise<boolean> {
  const user = targetUser ?? auth.currentUser;
  if (!user || user.emailVerified) return false;
  await sendEmailVerification(user);
  return true;
}

export async function refreshCurrentUserVerification(): Promise<User | null> {
  const user = auth.currentUser;
  if (!user) return null;
  await reload(user);
  try {
    await user.getIdToken(true);
  } catch {}
  return auth.currentUser;
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<User> {
  const cleanEmail = email.trim().toLowerCase();
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  return cred.user;
}

export async function requestPasswordResetEmail(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  await sendPasswordResetEmail(auth, cleanEmail);
}

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithGoogleRedirect(): Promise<void> {
  await signInWithRedirect(auth, googleProvider);
}

export async function consumeGoogleRedirectResult(): Promise<User | null> {
  const result = await getRedirectResult(auth);
  return result?.user ?? null;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

// Pure sanitization helpers imported from ./utils/safetyGuards

export function sanitizePhotoUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 40000) return '';
  if (/^https:\/\/.+/.test(trimmed)) return trimmed;
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return trimmed;
  return '';
}

export function sanitizeLinkedinUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim().slice(0, 240);
  if (!trimmed) return '';
  if (/^https:\/\/(www\.)?linkedin\.com\/.+/.test(trimmed)) return trimmed;
  return '';
}

function sanitizeTheme(theme: unknown): ThemePreference {
  return theme === 'dark' ? 'dark' : 'light';
}

function sanitizeCareerTrack(track: unknown): CareerTrack {
  if (track === 'salarie' || track === 'entrepreneur' || track === 'homme_etat') {
    return track;
  }
  return '';
}

// sanitizeUsername and computeAgeFromBirthDate re-exported from ./utils/safetyGuards

export function defaultAccessibilityPrefs(): AccessibilityPrefs {
  return {
    dyslexiaMode: false,
    colorblindMode: false,
    lowDataMode: false,
    falcMode: false,
    fontScale: 'normal',
    preferredLanguage: 'fr',
  };
}

export function defaultCognitiveProfile(): CognitiveProfile {
  return {
    memoire: 50,
    logique: 50,
    communication: 50,
    leadership: 45,
    creativite: 50,
    capaciteFinanciere: 40,
    capaciteEntrepreneuriale: 45,
    lastSummary: 'Profil cognitif initialisé — complétez des exercices et le diagnostic pour l’affiner.',
  };
}

export function defaultReputationIndices(): ReputationIndices {
  return {
    academique: 50,
    entrepreneurial: 40,
    leadership: 40,
    ethique: 80,
  };
}

export function createDefaultEnterprise(learnerName = 'Apprenant'): EnterpriseSimState {
  const shortName = learnerName.split(' ')[0] || 'Élite';
  return {
    companyName: `${shortName} Venture & Conseil SARL`,
    sector: 'Commerce, Audit & Transformation',
    month: 1,
    cashCdf: 12000000,
    equityCdf: 15000000,
    debtCdf: 3000000,
    monthlyRevenueCdf: 4500000,
    monthlyCostCdf: 3400000,
    employeesCount: 4,
    taxComplianceScore: 90,
    reputationScore: 72,
    lastEventSummary:
      'Société initialisée avec un fonds de roulement sain. Prenez votre première décision mensuelle.',
  };
}

export function sanitizeEnterprise(raw: unknown, fallbackName = 'Apprenant'): EnterpriseSimState {
  const base = createDefaultEnterprise(fallbackName);
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  return {
    companyName:
      typeof r.companyName === 'string' && r.companyName.trim()
        ? r.companyName.trim().slice(0, 80)
        : base.companyName,
    sector:
      typeof r.sector === 'string' && r.sector.trim()
        ? r.sector.trim().slice(0, 60)
        : base.sector,
    month: clampInt(Number(r.month ?? base.month), 1, 600),
    cashCdf: clampInt(Number(r.cashCdf ?? base.cashCdf), -100000000000, 100000000000),
    equityCdf: clampInt(Number(r.equityCdf ?? base.equityCdf), -100000000000, 100000000000),
    debtCdf: clampInt(Number(r.debtCdf ?? base.debtCdf), 0, 100000000000),
    monthlyRevenueCdf: clampInt(
      Number(r.monthlyRevenueCdf ?? base.monthlyRevenueCdf),
      0,
      100000000000
    ),
    monthlyCostCdf: clampInt(Number(r.monthlyCostCdf ?? base.monthlyCostCdf), 0, 100000000000),
    employeesCount: clampInt(Number(r.employeesCount ?? base.employeesCount), 1, 5000),
    taxComplianceScore: clampInt(Number(r.taxComplianceScore ?? base.taxComplianceScore), 0, 100),
    reputationScore: clampInt(Number(r.reputationScore ?? base.reputationScore), 0, 100),
    lastEventSummary:
      typeof r.lastEventSummary === 'string'
        ? r.lastEventSummary.trim().slice(0, 300)
        : base.lastEventSummary,
  };
}

function sanitizePortfolioEnterprise(raw: unknown, fallbackName = 'Apprenant'): EnterpriseSimState {
  const core = sanitizeEnterprise(raw, fallbackName);
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const templateId =
    typeof r.templateId === 'string' && r.templateId.trim()
      ? r.templateId.trim().slice(0, 40)
      : 'commerce_distrib';
  const employeeRole =
    typeof r.employeeRole === 'string' && r.employeeRole.trim()
      ? r.employeeRole.trim().slice(0, 60)
      : 'Comptable Clients & Fournisseurs';
  return {
    ...core,
    templateId,
    employeeRole,
  };
}

export function sanitizeCompletedTutorialSteps(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 60))
    .slice(0, 100);
}

export function sanitizeIdList(raw: unknown, maxLen = 60, maxItems = 100): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim().slice(0, maxLen))
    )
  ).slice(0, maxItems);
}

export function sanitizeActiveEnterpriseId(raw: unknown): string {
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim().slice(0, 60);
  }
  return 'commerce_distrib';
}

export function sanitizeEnterprisePortfolio(
  raw: unknown,
  fallbackActiveId: string,
  fallbackEnterprise: EnterpriseSimState,
  learnerName = 'Apprenant'
): Record<string, EnterpriseSimState> {
  const result: Record<string, EnterpriseSimState> = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const entries = Object.entries(raw as Record<string, unknown>).slice(0, 12);
    for (const [key, val] of entries) {
      const cleanKey = key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
      if (cleanKey) {
        result[cleanKey] = sanitizePortfolioEnterprise(val, learnerName);
      }
    }
  }
  if (!result[fallbackActiveId]) {
    result[fallbackActiveId] = sanitizePortfolioEnterprise(
      { ...fallbackEnterprise, templateId: fallbackEnterprise.templateId || 'commerce_distrib' },
      learnerName
    );
  }
  return result;
}

function sanitizeMemoryReviews(raw: unknown): MemoryReviewItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 80)
    .filter(
      (item): item is MemoryReviewItem =>
        Boolean(item && typeof item === 'object' && typeof (item as MemoryReviewItem).id === 'string')
    );
}

function sanitizeWeeklyHistory(raw: unknown): WeeklyQuizResultItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 30)
    .filter(
      (item): item is WeeklyQuizResultItem =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as WeeklyQuizResultItem).id === 'string' &&
            typeof (item as WeeklyQuizResultItem).scorePct === 'number'
        )
    )
    .map((item) => ({
      id: item.id.slice(0, 60),
      completedAt: clampInt(item.completedAt, 0, 9999999999999),
      stageTitle: String(item.stageTitle || '').slice(0, 120),
      scorePct: clampInt(item.scorePct, 0, 100),
      questionsCount: clampInt(item.questionsCount, 1, 40),
    }));
}

export const AEHS_SCRATCH_VERSION = 'scratch_2026_v3';

function withReadTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`timeout:${label}`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export async function loadCloudLife(uid: string): Promise<VirtualLifeState | null> {
  const profilePath = `users/${uid}`;
  try {
    let snap;
    try {
      snap = await withReadTimeout(getDocFromServer(doc(db, 'users', uid)), 6000, 'server_profile');
    } catch (serverErr) {
      const msg = serverErr instanceof Error ? serverErr.message : String(serverErr);
      if (
        msg.includes('offline') ||
        msg.includes('unavailable') ||
        msg.includes('network') ||
        msg.includes('timeout:')
      ) {
        snap = await withReadTimeout(getDoc(doc(db, 'users', uid)), 4000, 'cached_profile');
      } else {
        throw serverErr;
      }
    }
    if (!snap.exists()) return null;
    const data = snap.data();

    if (data.scratchVersion !== AEHS_SCRATCH_VERSION) {
      try {
        await deleteDoc(doc(db, 'users', uid));
        await deleteDoc(doc(db, 'leaderboard', uid)).catch(() => {});
        const oldUsername = typeof data.username === 'string' ? sanitizeUsername(data.username) : '';
        if (oldUsername) {
          await deleteDoc(doc(db, 'usernames', oldUsername)).catch(() => {});
          await deleteDoc(doc(db, 'publicPortfolios', oldUsername)).catch(() => {});
        }
        await deleteDoc(doc(db, 'enterpriseRankings', uid)).catch(() => {});
        if (data.enterprisePortfolio && typeof data.enterprisePortfolio === 'object') {
          for (const entKey of Object.keys(data.enterprisePortfolio).slice(0, 12)) {
            await deleteDoc(doc(db, 'enterpriseRankings', `${uid}_${entKey}`)).catch(() => {});
          }
        }
      } catch (delErr) {
        console.warn('Purge old account warning:', delErr);
      }
      return null;
    }

    const needsBackfill =
      data.bio === undefined ||
      data.photoUrl === undefined ||
      data.headline === undefined ||
      data.location === undefined ||
      data.linkedinUrl === undefined ||
      data.themePreference === undefined ||
      data.chosenOption === undefined ||
      data.careerTrack === undefined ||
      data.completedPracticeIds === undefined ||
      data.passedJuryStageIds === undefined ||
      data.memoryReviews === undefined ||
      data.enterprise === undefined ||
      data.leaderboardOptIn === undefined ||
      data.eloquencePassedModes === undefined ||
      data.lastWeeklyQuizAt === undefined ||
      data.weeklyQuizzesCompleted === undefined ||
      data.weeklyQuizHistory === undefined ||
      data.completedTutorialStepIds === undefined ||
      data.activeEnterpriseId === undefined ||
      data.enterprisePortfolio === undefined ||
      data.completedPrepTrainingIds === undefined ||
      data.wealthMilestonesCompleted === undefined;

    const cleanEnterprise = sanitizeEnterprise(data.enterprise, data.learnerName || 'Apprenant');
    const cleanActiveEntId = sanitizeActiveEnterpriseId(data.activeEnterpriseId);
    const cleanPortfolio = sanitizeEnterprisePortfolio(
      data.enterprisePortfolio,
      cleanActiveEntId,
      cleanEnterprise,
      data.learnerName || 'Apprenant'
    );
    const cleanTutorialSteps = sanitizeCompletedTutorialSteps(data.completedTutorialStepIds);
    const cleanPrepTrainingIds = sanitizeIdList(data.completedPrepTrainingIds, 60, 100);
    const cleanWealthMilestones = sanitizeIdList(data.wealthMilestonesCompleted, 60, 100);
    const cleanMemory = sanitizeMemoryReviews(data.memoryReviews);
    const cleanEloquence = Array.isArray(data.eloquencePassedModes)
      ? data.eloquencePassedModes.slice(0, 10)
      : [];
    const cleanOptIn = typeof data.leaderboardOptIn === 'boolean' ? data.leaderboardOptIn : true;
    const cleanHeadline = typeof data.headline === 'string' ? data.headline.slice(0, 120) : '';
    const cleanLocation = typeof data.location === 'string' ? data.location.slice(0, 80) : '';
    const cleanLinkedin = sanitizeLinkedinUrl(data.linkedinUrl);
    const cleanTheme = sanitizeTheme(data.themePreference);
    const cleanLastWeekly =
      typeof data.lastWeeklyQuizAt === 'number'
        ? clampInt(data.lastWeeklyQuizAt, 0, 9999999999999)
        : Date.now();
    const cleanWeeklyCount =
      typeof data.weeklyQuizzesCompleted === 'number'
        ? clampInt(data.weeklyQuizzesCompleted, 0, 1000)
        : 0;
    const cleanWeeklyHistory = sanitizeWeeklyHistory(data.weeklyQuizHistory);

    const cleanRealAge =
      typeof data.realAgeYears === 'number'
        ? clampInt(data.realAgeYears, 2, 100)
        : typeof data.birthDate === 'string'
        ? computeAgeFromBirthDate(data.birthDate) ?? (data.age ?? 18)
        : data.age ?? 18;
    const cleanIsMinor =
      typeof data.isMinorProtected === 'boolean'
        ? data.isMinorProtected
        : cleanRealAge <= 12;
    const cleanUsername = cleanIsMinor ? '' : sanitizeUsername(data.username);
    const cleanLearningTrack: LearningTrack =
      data.learningTrack === 'renforce' || data.learningTrack === 'accelere'
        ? data.learningTrack
        : 'standard';

    if (needsBackfill) {
      void updateDoc(
        doc(db, 'users', uid),
        stripUndefinedDeep({
          bio: typeof data.bio === 'string' ? data.bio.slice(0, 400) : '',
          photoUrl: sanitizePhotoUrl(data.photoUrl),
          headline: cleanHeadline,
          location: cleanLocation,
          linkedinUrl: cleanLinkedin,
          themePreference: cleanTheme,
          chosenOption: typeof data.chosenOption === 'string' ? data.chosenOption.slice(0, 80) : '',
          careerTrack: sanitizeCareerTrack(data.careerTrack),
          completedPracticeIds: Array.isArray(data.completedPracticeIds)
            ? data.completedPracticeIds.slice(0, 400)
            : [],
          passedJuryStageIds: Array.isArray(data.passedJuryStageIds)
            ? data.passedJuryStageIds.slice(0, 20)
            : [],
          completedTutorialStepIds: cleanTutorialSteps,
          completedPrepTrainingIds: cleanPrepTrainingIds,
          wealthMilestonesCompleted: cleanWealthMilestones,
          memoryReviews: cleanMemory,
          enterprise: cleanEnterprise,
          activeEnterpriseId: cleanActiveEntId,
          enterprisePortfolio: cleanPortfolio,
          leaderboardOptIn: cleanIsMinor ? false : cleanOptIn,
          eloquencePassedModes: cleanEloquence,
          lastWeeklyQuizAt: cleanLastWeekly,
          weeklyQuizzesCompleted: cleanWeeklyCount,
          weeklyQuizHistory: cleanWeeklyHistory,
          updatedAt: serverTimestamp(),
        })
      ).catch((bfErr) => {
        console.warn('Backfill profile warning (non-blocking):', bfErr);
      });
    }

    const journalPath = `users/${uid}/journal`;
    let journal: LifeJournalEntry[] = [];
    try {
      const q = query(
        collection(db, journalPath),
        where('uid', '==', uid),
        limit(50)
      );
      const journalSnap = await withReadTimeout(getDocs(q), 4000, 'journal');
      const withMs = journalSnap.docs.map((d) => {
        const jd = d.data();
        const ts = jd.createdAt as Timestamp | undefined;
        const ms = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0;
        return {
          ms,
          entry: {
            id: d.id,
            age: typeof jd.age === 'number' ? jd.age : 3,
            day: typeof jd.day === 'number' ? jd.day : 1,
            stageTitle: typeof jd.stageTitle === 'string' ? jd.stageTitle : '',
            text: typeof jd.text === 'string' ? jd.text : '',
          } satisfies LifeJournalEntry,
        };
      });
      withMs.sort((a, b) => (b.ms !== a.ms ? b.ms - a.ms : b.entry.day - a.entry.day));
      journal = withMs.map((item) => item.entry);
    } catch (jErr) {
      console.warn('Journal load warning (non-blocking):', jErr);
    }

    return {
      learnerName: data.learnerName || 'Jeune Apprenant',
      username: cleanUsername,
      birthDate: typeof data.birthDate === 'string' ? data.birthDate.slice(0, 16) : '',
      realAgeYears: cleanRealAge,
      registrationAgeYears:
        typeof data.registrationAgeYears === 'number'
          ? clampInt(data.registrationAgeYears, 2, 100)
          : cleanRealAge,
      isMinorProtected: cleanIsMinor,
      bio: typeof data.bio === 'string' ? data.bio : '',
      photoUrl: sanitizePhotoUrl(data.photoUrl),
      coverPhotoUrl: sanitizePhotoUrl(data.coverPhotoUrl),
      coverTheme:
        typeof data.coverTheme === 'string' && data.coverTheme.trim()
          ? data.coverTheme.slice(0, 32)
          : 'cobalt',
      school: typeof data.school === 'string' ? data.school.slice(0, 100) : '',
      headline: cleanHeadline,
      location: cleanLocation,
      linkedinUrl: cleanLinkedin,
      themePreference: cleanTheme,
      startingAge: data.startingAge === 3 ? 3 : 2,
      age: data.age ?? 2,
      schoolYear: data.schoolYear ?? 1,
      virtualDay: data.virtualDay ?? 1,
      dailyEnergy: data.dailyEnergy ?? 100,
      timeZone: typeof data.timeZone === 'string' ? data.timeZone.slice(0, 64) : undefined,
      lastRealDateKey:
        typeof data.lastRealDateKey === 'string' ? data.lastRealDateKey.slice(0, 16) : undefined,
      currentStageId: data.currentStageId || 'stage_m1',
      chosenOption: typeof data.chosenOption === 'string' ? data.chosenOption : '',
      careerTrack: sanitizeCareerTrack(data.careerTrack),
      learningTrack: cleanLearningTrack,
      initialDiagnosticDone: Boolean(data.initialDiagnosticDone),
      initialDiagnosticScore:
        typeof data.initialDiagnosticScore === 'number'
          ? clampInt(data.initialDiagnosticScore, 0, 100)
          : undefined,
      portfolioOptIn: cleanIsMinor ? false : Boolean(data.portfolioOptIn),
      xpPoints:
        typeof data.xpPoints === 'number'
          ? clampInt(data.xpPoints, 0, 1000000)
          : 0,
      activeAppSeconds:
        typeof data.activeAppSeconds === 'number'
          ? clampInt(data.activeAppSeconds, 0, 100000000)
          : 0,
      xpPenaltyLog: Array.isArray(data.xpPenaltyLog) ? data.xpPenaltyLog.slice(0, 50) : [],
      lastXpPenaltyDayKey:
        typeof data.lastXpPenaltyDayKey === 'string'
          ? data.lastXpPenaltyDayKey.slice(0, 16)
          : undefined,
      studyCadence:
        data.studyCadence && typeof data.studyCadence === 'object'
          ? data.studyCadence
          : undefined,
      justifiedPause:
        data.justifiedPause && typeof data.justifiedPause === 'object'
          ? data.justifiedPause
          : undefined,
      progressionRecords:
        data.progressionRecords && typeof data.progressionRecords === 'object'
          ? (data.progressionRecords as ProgressionRecordsMeta)
          : undefined,
      focusStats:
        data.focusStats && typeof data.focusStats === 'object'
          ? data.focusStats
          : undefined,
      mandatoryChallengeState:
        data.mandatoryChallengeState && typeof data.mandatoryChallengeState === 'object'
          ? data.mandatoryChallengeState
          : undefined,
      activeDateKeys: Array.isArray(data.activeDateKeys) ? data.activeDateKeys.slice(-90) : [],
      weeklyQuestStats:
        data.weeklyQuestStats && typeof data.weeklyQuestStats === 'object'
          ? data.weeklyQuestStats
          : undefined,
      stageIntuitionResults:
        data.stageIntuitionResults && typeof data.stageIntuitionResults === 'object'
          ? data.stageIntuitionResults
          : undefined,
      aehsCoins: resolvePolicyCoinBalance(typeof data.aehsCoins === 'number' ? data.aehsCoins : AEHS_INITIAL_COINS),
      reputationIndices:
        data.reputationIndices && typeof data.reputationIndices === 'object'
          ? {
              academique: clampInt(Number(data.reputationIndices.academique ?? 50), 0, 100),
              entrepreneurial: clampInt(Number(data.reputationIndices.entrepreneurial ?? 40), 0, 100),
              leadership: clampInt(Number(data.reputationIndices.leadership ?? 40), 0, 100),
              ethique: clampInt(Number(data.reputationIndices.ethique ?? 80), 0, 100),
            }
          : defaultReputationIndices(),
      cognitiveProfile:
        data.cognitiveProfile && typeof data.cognitiveProfile === 'object'
          ? {
              ...defaultCognitiveProfile(),
              ...data.cognitiveProfile,
            }
          : defaultCognitiveProfile(),
      masteryByCourse:
        data.masteryByCourse && typeof data.masteryByCourse === 'object'
          ? (data.masteryByCourse as Record<string, MasteryStatus>)
          : {},
      accessibilityPrefs:
        data.accessibilityPrefs && typeof data.accessibilityPrefs === 'object'
          ? { ...defaultAccessibilityPrefs(), ...data.accessibilityPrefs }
          : defaultAccessibilityPrefs(),
      notebookNotes: Array.isArray(data.notebookNotes)
        ? (data.notebookNotes as NotebookNote[]).slice(0, 60)
        : [],
      curriculumEnrichments: Array.isArray(data.curriculumEnrichments)
        ? (data.curriculumEnrichments as CurriculumEnrichment[]).slice(0, 40)
        : [],
      unlockedStageIds: Array.isArray(data.unlockedStageIds) ? data.unlockedStageIds : ['stage_m1'],
      completedSessionIds: Array.isArray(data.completedSessionIds) ? data.completedSessionIds : [],
      completedCourseIds: Array.isArray(data.completedCourseIds) ? data.completedCourseIds : [],
      completedPracticeIds: Array.isArray(data.completedPracticeIds) ? data.completedPracticeIds : [],
      completedWorkshopIds: Array.isArray(data.completedWorkshopIds) ? data.completedWorkshopIds : [],
      passedJuryStageIds: Array.isArray(data.passedJuryStageIds) ? data.passedJuryStageIds : [],
      completedTutorialStepIds: cleanTutorialSteps,
      completedPrepTrainingIds: cleanPrepTrainingIds,
      wealthMilestonesCompleted: cleanWealthMilestones,
      skills: {
        langage: data.skills?.langage ?? 5,
        logique: data.skills?.logique ?? 5,
        economie: data.skills?.economie ?? 2,
        social: data.skills?.social ?? 5,
      },
      memoryReviews: cleanMemory,
      enterprise: cleanPortfolio[cleanActiveEntId] || cleanEnterprise,
      activeEnterpriseId: cleanActiveEntId,
      enterprisePortfolio: cleanPortfolio,
      leaderboardOptIn: cleanIsMinor ? false : cleanOptIn,
      eloquencePassedModes: cleanEloquence,
      lastWeeklyQuizAt: cleanLastWeekly,
      weeklyQuizzesCompleted: cleanWeeklyCount,
      weeklyQuizHistory: cleanWeeklyHistory,
      journal,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }
}

export async function createCloudLife(
  uid: string,
  life: VirtualLifeState
): Promise<'created' | 'already_exists'> {
  const profilePath = `users/${uid}`;
  try {
    let existingSnap;
    try {
      existingSnap = await withReadTimeout(getDocFromServer(doc(db, 'users', uid)), 5000, 'create_check');
    } catch {
      existingSnap = await withReadTimeout(getDoc(doc(db, 'users', uid)), 3500, 'create_check_cache');
    }
    if (existingSnap.exists()) {
      return 'already_exists';
    }

    const isMinor = Boolean(life.isMinorProtected);
    const cleanUsername = isMinor ? '' : sanitizeUsername(life.username);

    await setDoc(
      doc(db, 'users', uid),
      stripUndefinedDeep({
        uid,
        scratchVersion: AEHS_SCRATCH_VERSION,
        learnerName: sanitizeName(life.learnerName),
        username: cleanUsername,
        birthDate: (life.birthDate || '').slice(0, 16),
        realAgeYears: clampInt(life.realAgeYears ?? life.age, 2, 100),
        registrationAgeYears: clampInt(life.registrationAgeYears ?? life.realAgeYears ?? life.age, 2, 100),
        isMinorProtected: isMinor,
        bio: (life.bio || '').trim().slice(0, 400),
        photoUrl: sanitizePhotoUrl(life.photoUrl),
        coverPhotoUrl: sanitizePhotoUrl(life.coverPhotoUrl),
        coverTheme: (life.coverTheme || 'cobalt').slice(0, 32),
        school: (life.school || '').trim().slice(0, 100),
        headline: (life.headline || '').trim().slice(0, 120),
        location: (life.location || '').trim().slice(0, 80),
        linkedinUrl: sanitizeLinkedinUrl(life.linkedinUrl),
        themePreference: sanitizeTheme(life.themePreference),
        startingAge: life.startingAge === 3 ? 3 : 2,
        age: clampInt(life.age, 2, 65),
        schoolYear: clampInt(life.schoolYear, 1, 40),
        virtualDay: clampInt(life.virtualDay, 1, 10000),
        dailyEnergy: clampInt(life.dailyEnergy, 0, 100),
        timeZone: (life.timeZone || '').slice(0, 64),
        lastRealDateKey: (life.lastRealDateKey || '').slice(0, 16),
        currentStageId: life.currentStageId.slice(0, 40),
        chosenOption: (life.chosenOption || '').trim().slice(0, 80),
        careerTrack: sanitizeCareerTrack(life.careerTrack),
        learningTrack: life.learningTrack || 'standard',
        initialDiagnosticDone: Boolean(life.initialDiagnosticDone),
        initialDiagnosticScore: clampInt(life.initialDiagnosticScore ?? 0, 0, 100),
        portfolioOptIn: isMinor ? false : Boolean(life.portfolioOptIn),
        xpPoints: clampInt(life.xpPoints ?? 0, 0, 1000000),
        activeAppSeconds: clampInt(life.activeAppSeconds ?? 0, 0, 100000000),
        ...(life.xpPenaltyLog?.length ? { xpPenaltyLog: life.xpPenaltyLog.slice(0, 50) } : {}),
        ...(life.lastXpPenaltyDayKey ? { lastXpPenaltyDayKey: life.lastXpPenaltyDayKey.slice(0, 16) } : {}),
        ...(life.studyCadence ? { studyCadence: life.studyCadence } : {}),
        ...(life.justifiedPause ? { justifiedPause: life.justifiedPause } : {}),
        ...(life.progressionRecords ? { progressionRecords: life.progressionRecords } : {}),
        aehsCoins: resolvePolicyCoinBalance(life.aehsCoins),
        reputationIndices: life.reputationIndices || defaultReputationIndices(),
        cognitiveProfile: life.cognitiveProfile || defaultCognitiveProfile(),
        masteryByCourse: life.masteryByCourse || {},
        accessibilityPrefs: life.accessibilityPrefs || defaultAccessibilityPrefs(),
        notebookNotes: (life.notebookNotes || []).slice(0, 60),
        curriculumEnrichments: (life.curriculumEnrichments || []).slice(0, 40),
        unlockedStageIds: life.unlockedStageIds.slice(0, 20),
        completedSessionIds: life.completedSessionIds.slice(0, 1000),
        completedCourseIds: life.completedCourseIds.slice(0, 400),
        completedPracticeIds: life.completedPracticeIds.slice(0, 400),
        completedWorkshopIds: life.completedWorkshopIds.slice(0, 40),
        passedJuryStageIds: life.passedJuryStageIds.slice(0, 20),
        completedTutorialStepIds: sanitizeCompletedTutorialSteps(life.completedTutorialStepIds),
        completedPrepTrainingIds: sanitizeIdList(life.completedPrepTrainingIds, 60, 100),
        wealthMilestonesCompleted: sanitizeIdList(life.wealthMilestonesCompleted, 60, 100),
        skills: {
          langage: clampInt(life.skills.langage, 0, 100),
          logique: clampInt(life.skills.logique, 0, 100),
          economie: clampInt(life.skills.economie, 0, 100),
          social: clampInt(life.skills.social, 0, 100),
        },
        memoryReviews: sanitizeMemoryReviews(life.memoryReviews),
        enterprise: sanitizeEnterprise(life.enterprise, life.learnerName),
        activeEnterpriseId: sanitizeActiveEnterpriseId(life.activeEnterpriseId),
        enterprisePortfolio: sanitizeEnterprisePortfolio(
          life.enterprisePortfolio,
          sanitizeActiveEnterpriseId(life.activeEnterpriseId),
          sanitizeEnterprise(life.enterprise, life.learnerName),
          life.learnerName
        ),
        leaderboardOptIn: isMinor ? false : Boolean(life.leaderboardOptIn),
        eloquencePassedModes: (life.eloquencePassedModes || []).slice(0, 10),
        lastWeeklyQuizAt: clampInt(life.lastWeeklyQuizAt || Date.now(), 0, 9999999999999),
        weeklyQuizzesCompleted: clampInt(life.weeklyQuizzesCompleted || 0, 0, 1000),
        weeklyQuizHistory: sanitizeWeeklyHistory(life.weeklyQuizHistory),
        createdAt: serverTimestamp() as Timestamp,
        updatedAt: serverTimestamp() as Timestamp,
      })
    );
    if (life.journal.length > 0) {
      try {
        await addCloudJournalEntry(uid, life.journal[0]);
      } catch (jErr) {
        console.warn('Initial journal entry warning:', jErr);
      }
    }
    return 'created';
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, profilePath);
  }
}

export async function updateCloudLifeFields(
  uid: string,
  fields: Record<string, unknown>
): Promise<void> {
  const profilePath = `users/${uid}`;
  try {
    const cleanFields = stripUndefinedDeep(fields) as Record<string, unknown>;
    await updateDoc(doc(db, 'users', uid), {
      ...cleanFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

export async function addCloudJournalEntry(
  uid: string,
  entry: LifeJournalEntry
): Promise<void> {
  const safeId = entry.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || `j_${Date.now()}`;
  const entryPath = `users/${uid}/journal/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'journal', safeId), {
      uid,
      age: clampInt(entry.age, 2, 45),
      day: clampInt(entry.day, 1, 10000),
      stageTitle: entry.stageTitle.trim().slice(0, 120) || 'Classe',
      text: entry.text.trim().slice(0, 400) || 'Étape validée',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, entryPath);
  }
}



export function buildDeterministicCertCode(uid: string, stageId: string): string {
  const uidPart = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8) || 'AEHS0001';
  const stagePart = stageId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 14) || 'STAGE';
  return `AEHS-${stagePart}-${uidPart}`;
}

export async function publishPublicCertificate(
  cert: PublicCertificateRecord
): Promise<void> {
  const path = `publicCertificates/${cert.certCode}`;
  try {
    await setDoc(doc(db, 'publicCertificates', cert.certCode), {
      certCode: cert.certCode,
      ownerUid: cert.ownerUid,
      holderName: sanitizeName(cert.holderName),
      milestoneTitle: cert.milestoneTitle.trim().slice(0, 140),
      stageTitle: cert.stageTitle.trim().slice(0, 140),
      totalHours: clampInt(cert.totalHours, 0, 10000),
      issuedYear: clampInt(cert.issuedYear, 1, 30),
      issuedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function verifyPublicCertificate(
  certCode: string
): Promise<PublicCertificateRecord | null> {
  const cleanCode = certCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!/^AEHS-[A-Z0-9_-]{6,64}$/.test(cleanCode)) return null;
  const path = `publicCertificates/${cleanCode}`;
  try {
    const snap = await getDoc(doc(db, 'publicCertificates', cleanCode));
    if (!snap.exists()) return null;
    const d = snap.data();
    const rawTs = d.issuedAt as { toDate?: () => Date } | undefined;
    const issuedAtIso =
      rawTs && typeof rawTs.toDate === 'function'
        ? rawTs.toDate().toISOString()
        : undefined;
    return {
      certCode: d.certCode,
      ownerUid: d.ownerUid,
      holderName: d.holderName,
      milestoneTitle: d.milestoneTitle,
      stageTitle: d.stageTitle,
      totalHours: d.totalHours,
      issuedYear: d.issuedYear,
      issuedAtIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncLeaderboardEntry(
  uid: string,
  optIn: boolean,
  entry?: Omit<LeaderboardEntry, 'uid' | 'optIn'>
): Promise<void> {
  const path = `leaderboard/${uid}`;
  try {
    if (!optIn) {
      await deleteDoc(doc(db, 'leaderboard', uid));
      return;
    }
    if (!entry) return;
    await setDoc(doc(db, 'leaderboard', uid), {
      uid,
      optIn: true,
      displayName: sanitizeName(entry.displayName),
      photoUrl: sanitizePhotoUrl(entry.photoUrl),
      currentStageTitle: entry.currentStageTitle.trim().slice(0, 140),
      stageOrder: clampInt(entry.stageOrder, 1, 20),
      totalHours: clampInt(entry.totalHours, 0, 10000),
      juriesPassed: clampInt(entry.juriesPassed, 0, 30),
      weeklyQuizzesPassed: clampInt(entry.weeklyQuizzesPassed, 0, 1000),
      lastMilestone: (entry.lastMilestone || '').trim().slice(0, 180),
      meritScore: clampInt(entry.meritScore, 0, 100000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchTopLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const q = query(
      collection(db, 'leaderboard'),
      where('optIn', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: data.uid,
        optIn: true,
        displayName: data.displayName || 'Apprenant',
        photoUrl: sanitizePhotoUrl(data.photoUrl),
        currentStageTitle: data.currentStageTitle || '',
        stageOrder: Number(data.stageOrder) || 1,
        totalHours: Number(data.totalHours) || 0,
        juriesPassed: Number(data.juriesPassed) || 0,
        weeklyQuizzesPassed: Number(data.weeklyQuizzesPassed) || 0,
        lastMilestone: typeof data.lastMilestone === 'string' ? data.lastMilestone : '',
        meritScore: Number(data.meritScore) || 0,
      };
    });
    rows.sort((a, b) => b.meritScore - a.meritScore);
    return rows;
  } catch {
    return [];
  }
}

export function subscribeRealCohortLeaderboard(
  onUpdate: (entries: LeaderboardEntry[]) => void
): () => void {
  const q = query(
    collection(db, 'leaderboard'),
    where('optIn', '==', true),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: LeaderboardEntry[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          uid: data.uid,
          optIn: true,
          displayName: data.displayName || 'Apprenant',
          photoUrl: sanitizePhotoUrl(data.photoUrl),
          currentStageTitle: data.currentStageTitle || '',
          stageOrder: Number(data.stageOrder) || 1,
          totalHours: Number(data.totalHours) || 0,
          juriesPassed: Number(data.juriesPassed) || 0,
          weeklyQuizzesPassed: Number(data.weeklyQuizzesPassed) || 0,
          lastMilestone: typeof data.lastMilestone === 'string' ? data.lastMilestone : '',
          meritScore: Number(data.meritScore) || 0,
        };
      });
      rows.sort((a, b) => b.meritScore - a.meritScore);
      onUpdate(rows);
    },
    (err) => {
      console.error('Cohort snapshot error:', err instanceof Error ? err.message : err);
    }
  );
}

export async function publishLiveMilestone(
  uid: string,
  displayName: string,
  stageTitle: string,
  summary: string,
  category: LiveMilestoneRecord['category']
): Promise<void> {
  const id = `ms_${Date.now()}_${uid.slice(0, 6)}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  const path = `liveMilestones/${id}`;
  try {
    await setDoc(doc(db, 'liveMilestones', id), {
      uid,
      displayName: sanitizeName(displayName),
      stageTitle: stageTitle.trim().slice(0, 140) || 'Académie AEHS',
      summary: summary.trim().slice(0, 240) || 'Progression enregistrée.',
      category,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeLiveMilestones(
  onUpdate: (items: LiveMilestoneRecord[]) => void
): () => void {
  const q = query(
    collection(db, 'liveMilestones'),
    orderBy('createdAt', 'desc'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: LiveMilestoneRecord[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: d.id,
          uid: data.uid,
          displayName: data.displayName || 'Apprenant',
          stageTitle: data.stageTitle || '',
          summary: data.summary || '',
          category: data.category || 'study',
          createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        };
      });
      onUpdate(items);
    },
    (err) => {
      console.error('Live milestones snapshot error:', err instanceof Error ? err.message : err);
    }
  );
}

// --- Unique Username Directory (Non-Minor Protected Only) ---
export async function reserveUniqueUsername(
  uid: string,
  rawUsername: string,
  displayName: string,
  stageTitle: string,
  isMinor: boolean
): Promise<{ ok: boolean; username: string; reason?: string }> {
  const clean = sanitizeUsername(rawUsername);
  if (isMinor) {
    return { ok: false, username: '', reason: 'Les comptes Mode Enfant (2–12 ans) ne publient pas de nom d’utilisateur.' };
  }
  if (!/^[a-z0-9_]{3,30}$/.test(clean)) {
    return { ok: false, username: clean, reason: 'Le nom d’utilisateur doit contenir 3 à 30 caractères (a-z, 0-9, _).' };
  }
  const ref = doc(db, 'usernames', clean);
  try {
    const snap = await getDoc(ref);
    if (snap.exists() && snap.data().uid !== uid) {
      return { ok: false, username: clean, reason: `Le nom @${clean} est déjà utilisé par un autre membre.` };
    }
    if (!snap.exists()) {
      await setDoc(ref, {
        username: clean,
        uid,
        displayName: sanitizeName(displayName),
        stageTitle: stageTitle.trim().slice(0, 140) || 'Académie AEHS',
        isMinor: false,
        createdAt: serverTimestamp(),
      });
    }
    return { ok: true, username: clean };
  } catch (error) {
    console.warn('Username reservation warning:', error);
    return { ok: true, username: clean };
  }
}

export async function checkUsernameAvailability(
  rawUsername: string,
  currentUid?: string
): Promise<{ available: boolean; clean: string; reason?: string }> {
  const clean = sanitizeUsername(rawUsername);
  if (!clean || clean.length < 3) {
    return { available: false, clean, reason: 'Au moins 3 caractères requis (a-z, 0-9, _).' };
  }
  if (!/^[a-z0-9_]{3,30}$/.test(clean)) {
    return { available: false, clean, reason: 'Seuls lettres minuscules, chiffres et _ autorisés (3 à 30 caractères).' };
  }
  try {
    const ref = doc(db, 'usernames', clean);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      if (currentUid && data?.uid === currentUid) {
        return { available: true, clean };
      }
      return { available: false, clean, reason: `Le nom @${clean} est déjà réservé.` };
    }
    return { available: true, clean };
  } catch {
    return { available: true, clean };
  }
}

export async function searchRegisteredUsernames(
  searchTerm: string
): Promise<Array<{ username: string; uid: string; displayName: string; stageTitle: string }>> {
  const clean = sanitizeUsername(searchTerm);
  try {
    const q = query(
      collection(db, 'usernames'),
      where('isMinor', '==', false),
      limit(40)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => {
      const data = d.data();
      return {
        username: String(data.username || d.id),
        uid: String(data.uid || ''),
        displayName: String(data.displayName || ''),
        stageTitle: String(data.stageTitle || ''),
      };
    });
    if (!clean) return list;
    return list.filter(
      (item) =>
        item.username.includes(clean) ||
        item.displayName.toLowerCase().includes(clean)
    );
  } catch {
    return [];
  }
}

// --- Real-Time User Presence, Active Users & Disconnection Duration ---
export async function upsertUserPresence(params: {
  uid: string;
  learnerName: string;
  username?: string;
  isMinor: boolean;
  isOnline: boolean;
  stageTitle: string;
  sessionStartedAtMs: number;
}): Promise<void> {
  const path = `presence/${params.uid}`;
  const now = Date.now();
  try {
    await setDoc(doc(db, 'presence', params.uid), {
      uid: params.uid,
      displayLabel: params.isMinor ? 'Apprenant Mode Enfant' : sanitizeName(params.learnerName),
      username: params.isMinor ? '' : sanitizeUsername(params.username || ''),
      isMinor: params.isMinor,
      isOnline: params.isOnline,
      stageTitle: params.stageTitle.trim().slice(0, 140) || 'Académie AEHS',
      lastSeenAtMs: now,
      disconnectedAtMs: params.isOnline ? 0 : now,
      sessionStartedAtMs: clampInt(params.sessionStartedAtMs, 0, now + 60000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Presence sync warning:', path, err instanceof Error ? err.message : err);
  }
}

export async function fetchAllUserPresence(): Promise<UserPresenceRecord[]> {
  try {
    const q = query(collection(db, 'presence'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          displayLabel: String(data.displayLabel || 'Apprenant'),
          username: String(data.username || ''),
          isMinor: Boolean(data.isMinor),
          isOnline: Boolean(data.isOnline),
          stageTitle: String(data.stageTitle || ''),
          lastSeenAtMs: Number(data.lastSeenAtMs) || 0,
          disconnectedAtMs: Number(data.disconnectedAtMs) || 0,
          sessionStartedAtMs: Number(data.sessionStartedAtMs) || 0,
        };
      })
      .sort((a, b) => b.lastSeenAtMs - a.lastSeenAtMs);
  } catch {
    return [];
  }
}

export function subscribeUserPresence(
  onUpdate: (records: UserPresenceRecord[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(collection(db, 'presence'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const rows: UserPresenceRecord[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid || d.id),
            displayLabel: String(data.displayLabel || 'Apprenant'),
            username: String(data.username || ''),
            isMinor: Boolean(data.isMinor),
            isOnline: Boolean(data.isOnline),
            stageTitle: String(data.stageTitle || ''),
            lastSeenAtMs: Number(data.lastSeenAtMs) || 0,
            disconnectedAtMs: Number(data.disconnectedAtMs) || 0,
            sessionStartedAtMs: Number(data.sessionStartedAtMs) || 0,
          };
        })
        .sort((a, b) => b.lastSeenAtMs - a.lastSeenAtMs);
      onUpdate(rows);
    },
    (err) => {
      console.error('Presence snapshot error:', err instanceof Error ? err.message : err);
      onError?.(err);
    }
  );
}

// --- Enterprise Performance Rankings (Highest to Lowest) ---
export async function syncEnterpriseRanking(
  rankingId: string,
  ownerUid: string,
  ownerName: string,
  ent: EnterpriseSimState
): Promise<void> {
  const safeId = rankingId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const rawScore = computeEnterprisePerformanceScore(ent);
  try {
    await setDoc(doc(db, 'enterpriseRankings', safeId), {
      id: safeId,
      ownerUid,
      ownerName: sanitizeName(ownerName),
      companyName: ent.companyName.trim().slice(0, 80) || 'Entreprise AEHS',
      sector: ent.sector.trim().slice(0, 60) || 'Multisectoriel',
      performanceScore: rawScore,
      cashCdf: clampInt(ent.cashCdf, -100000000000, 100000000000),
      equityCdf: clampInt(ent.equityCdf, -100000000000, 100000000000),
      monthlyRevenueCdf: clampInt(ent.monthlyRevenueCdf, 0, 100000000000),
      employeesCount: clampInt(ent.employeesCount, 1, 5000),
      taxComplianceScore: clampInt(ent.taxComplianceScore, 0, 100),
      reputationScore: clampInt(ent.reputationScore, 0, 100),
      isBankrupt: Boolean(ent.isBankrupt),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Enterprise ranking sync warning:', err instanceof Error ? err.message : err);
  }
}

export async function fetchEnterpriseRankings(): Promise<EnterpriseRankingRecord[]> {
  try {
    const q = query(collection(db, 'enterpriseRankings'), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.updatedAt as Timestamp | undefined;
        return {
          id: String(data.id || d.id),
          ownerUid: String(data.ownerUid || ''),
          ownerName: String(data.ownerName || ''),
          companyName: String(data.companyName || ''),
          sector: String(data.sector || ''),
          performanceScore: Number(data.performanceScore) || 0,
          cashCdf: Number(data.cashCdf) || 0,
          equityCdf: Number(data.equityCdf) || 0,
          monthlyRevenueCdf: Number(data.monthlyRevenueCdf) || 0,
          employeesCount: Number(data.employeesCount) || 1,
          taxComplianceScore: Number(data.taxComplianceScore) || 0,
          reputationScore: Number(data.reputationScore) || 0,
          isBankrupt: Boolean(data.isBankrupt),
          updatedAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        };
      })
      .sort((a, b) => b.performanceScore - a.performanceScore);
  } catch {
    return [];
  }
}

// --- Virtual Republic AEHS Roles & Real User Recommendations ---
export async function fetchRepublicRoles(): Promise<RepublicRoleRecord[]> {
  try {
    const q = query(collection(db, 'republicRoles'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.updatedAt as Timestamp | undefined;
      return {
        roleId: String(data.roleId || d.id),
        roleTitle: String(data.roleTitle || ''),
        holderType: data.holderType === 'user' ? 'user' : 'ai',
        holderUid: String(data.holderUid || ''),
        holderUsername: String(data.holderUsername || ''),
        holderName: String(data.holderName || ''),
        recommendedByUsername: String(data.recommendedByUsername || ''),
        competenceScore: Number(data.competenceScore) || 80,
        lastPolicySummary: String(data.lastPolicySummary || ''),
        updatedAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
      };
    });
  } catch {
    return [];
  }
}

export async function saveRepublicRole(role: RepublicRoleRecord): Promise<void> {
  const safeId = role.roleId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  try {
    await setDoc(doc(db, 'republicRoles', safeId), {
      roleId: safeId,
      roleTitle: role.roleTitle.trim().slice(0, 100),
      holderType: role.holderType,
      holderUid: role.holderUid.slice(0, 128),
      holderUsername: sanitizeUsername(role.holderUsername),
      holderName: sanitizeName(role.holderName),
      recommendedByUsername: sanitizeUsername(role.recommendedByUsername),
      competenceScore: clampInt(role.competenceScore, 0, 100),
      lastPolicySummary: role.lastPolicySummary.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `republicRoles/${safeId}`);
  }
}

// --- Community Curriculum Enrichment Proposals & AI Support Claims ---
export async function saveCurriculumProposal(
  proposal: Omit<CurriculumProposalRecord, 'createdAtMs'>
): Promise<void> {
  const safeId = proposal.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  try {
    await setDoc(doc(db, 'curriculumProposals', safeId), {
      id: safeId,
      authorUid: proposal.authorUid,
      authorName: sanitizeName(proposal.authorName),
      title: proposal.title.trim().slice(0, 140),
      targetStageId: proposal.targetStageId.slice(0, 40),
      targetCourseId: proposal.targetCourseId.slice(0, 60),
      summary: proposal.summary.trim().slice(0, 800),
      bloomLevel: proposal.bloomLevel.trim().slice(0, 60),
      beforeAfterReason: proposal.beforeAfterReason.trim().slice(0, 500),
      status: proposal.status,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `curriculumProposals/${safeId}`);
  }
}

export async function fetchCurriculumProposals(): Promise<CurriculumProposalRecord[]> {
  try {
    const q = query(collection(db, 'curriculumProposals'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt as Timestamp | undefined;
      return {
        id: String(data.id || d.id),
        authorUid: String(data.authorUid || ''),
        authorName: String(data.authorName || ''),
        title: String(data.title || ''),
        targetStageId: String(data.targetStageId || ''),
        targetCourseId: String(data.targetCourseId || ''),
        summary: String(data.summary || ''),
        bloomLevel: String(data.bloomLevel || ''),
        beforeAfterReason: String(data.beforeAfterReason || ''),
        status: (data.status as CurriculumProposalRecord['status']) || 'Valide',
        createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
      };
    });
  } catch {
    return [];
  }
}

export async function saveSupportClaim(
  claim: Omit<SupportClaimRecord, 'createdAtMs'>
): Promise<void> {
  const safeId = claim.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  try {
    await setDoc(doc(db, 'supportClaims', safeId), {
      id: safeId,
      uid: claim.uid,
      authorName: sanitizeName(claim.authorName),
      category: claim.category,
      subject: claim.subject.trim().slice(0, 140),
      description: claim.description.trim().slice(0, 1000),
      aiResolution: claim.aiResolution.trim().slice(0, 1000),
      status: claim.status,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `supportClaims/${safeId}`);
  }
}

export async function fetchUserSupportClaims(uid: string): Promise<SupportClaimRecord[]> {
  try {
    const q = query(collection(db, 'supportClaims'), where('uid', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt as Timestamp | undefined;
      return {
        id: String(data.id || d.id),
        uid: String(data.uid || uid),
        authorName: String(data.authorName || ''),
        category: (data.category as SupportClaimRecord['category']) || 'suggestion',
        subject: String(data.subject || ''),
        description: String(data.description || ''),
        aiResolution: String(data.aiResolution || ''),
        status: (data.status as SupportClaimRecord['status']) || 'Resolu par IA',
        createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
      };
    });
  } catch {
    return [];
  }
}

export function buildPublicPortfolioPayload(params: {
  uid: string;
  life: VirtualLifeState;
  currentStageTitle: string;
  totalHours: number;
  tierLabel: string;
  attestedStages: string[];
}): { ok: boolean; reason?: string; cleanUsername: string; payload?: Omit<PublicPortfolioRecord, 'updatedAtMs'> } {
  return buildSafePublicPortfolioData(params);
}

export async function syncPublicPortfolio(params: {
  uid: string;
  life: VirtualLifeState;
  currentStageTitle: string;
  totalHours: number;
  tierLabel: string;
  attestedStages: string[];
  publish: boolean;
}): Promise<{ ok: boolean; username: string; reason?: string }> {
  if (params.life.isMinorProtected || (params.life.realAgeYears ?? params.life.age) <= 12) {
    return {
      ok: false,
      username: '',
      reason: 'Protection Mode Enfant (2–12 ans) : la publication de portfolio public est interdite.',
    };
  }
  const cleanUsername = sanitizeUsername(params.life.username || params.life.learnerName);
  if (!/^[a-z0-9_]{3,30}$/.test(cleanUsername)) {
    return {
      ok: false,
      username: cleanUsername,
      reason: 'Définissez d’abord un nom d’utilisateur (@identifiant) dans votre Profil.',
    };
  }
  const path = `publicPortfolios/${cleanUsername}`;
  try {
    if (!params.publish) {
      await deleteDoc(doc(db, 'publicPortfolios', cleanUsername));
      return { ok: true, username: cleanUsername };
    }
    const built = buildPublicPortfolioPayload(params);
    if (!built.ok || !built.payload) {
      return { ok: false, username: cleanUsername, reason: built.reason };
    }
    await setDoc(doc(db, 'publicPortfolios', cleanUsername), {
      ...built.payload,
      updatedAt: serverTimestamp(),
    });
    return { ok: true, username: cleanUsername };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicPortfolio(
  rawUsername: string
): Promise<PublicPortfolioRecord | null> {
  const clean = sanitizeUsername(rawUsername);
  if (!/^[a-z0-9_]{3,30}$/.test(clean)) return null;
  const path = `publicPortfolios/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'publicPortfolios', clean));
    if (!snap.exists()) return null;
    const d = snap.data();
    if (d.isMinor === true || d.optIn !== true) return null;
    const ts = d.updatedAt as Timestamp | undefined;
    return {
      username: String(d.username || clean),
      ownerUid: String(d.ownerUid || ''),
      displayName: String(d.displayName || ''),
      headline: String(d.headline || ''),
      location: String(d.location || ''),
      currentStageTitle: String(d.currentStageTitle || ''),
      totalHours: Number(d.totalHours) || 0,
      aehsCoins: Number(d.aehsCoins) || 0,
      tierLabel: String(d.tierLabel || ''),
      reputationIndices:
        d.reputationIndices && typeof d.reputationIndices === 'object'
          ? {
              academique: Number(d.reputationIndices.academique) || 50,
              entrepreneurial: Number(d.reputationIndices.entrepreneurial) || 40,
              leadership: Number(d.reputationIndices.leadership) || 40,
              ethique: Number(d.reputationIndices.ethique) || 80,
            }
          : defaultReputationIndices(),
      enterpriseCount: Number(d.enterpriseCount) || 1,
      attestedStages: Array.isArray(d.attestedStages) ? d.attestedStages.slice(0, 20) : [],
      isMinor: false,
      optIn: true,
      updatedAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}


