import React, { useState, useEffect, useMemo } from 'react';
import { AcademicStage, QuizQuestion } from '../data/curriculumData';
import { ProtectedTextCanvas } from './ProtectedTextCanvas';
import { formatFrenchCount } from '../utils/frenchGrammar';
import {
  VisualMatrixQuestion,
  TrappedAuditQuestion,
  VisualMatrixRenderer,
  TrappedAuditRenderer,
  generateVisualMatrixChallenge,
  generateTrappedAuditChallenge,
} from './VisualIQChallenge';
import {
  recordLearnerAttempt,
  syncSeenFingerprints,
} from '../utils/learnerRecordSync';
import {
  generatePureCognitiveBattery,
  buildProvisionalCognitiveProfile,
  type ProvisionalCognitiveProfile,
} from '../utils/cognitiveReasoningEngine';
import { PositionBag, hashSeed, placeCorrect } from '../engine/seededRandom';
import {
  Award,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  Clock,
  ShieldAlert,
  Users,
  Eye,
  Keyboard,
  ListChecks,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { QuizInteractive3DStage } from './spatial/QuizInteractive3DStage';

interface StageTransitionExamProps {
  isOpen: boolean;
  onClose: () => void;
  currentStage: AcademicStage;
  nextStage: AcademicStage;
  learnerName?: string;
  learnerAge?: number;
  isJuryPassed?: boolean;
  isNextStageAlreadyUnlocked?: boolean;
  onOpenJury?: () => void;
  onPassExam: () => void;
  onExamPenalty?: (stageId: string, scorePct: number, reason: string) => void;
  onAbandonExam?: (stageId: string, reason: string) => void;
  onRushedPattern?: (stageId: string, reason: string) => void;
}

type ExamMode = 'qcm' | 'manual';

type ExamItem = (
  | { kind: 'standard'; q: QuizQuestion; fingerprint: string; sourceLabel: string }
  | (VisualMatrixQuestion & { fingerprint: string })
  | (TrappedAuditQuestion & { fingerprint: string })
) & { mode: ExamMode };

interface ExamReviewEntry {
  title: string;
  mode: ExamMode;
  kind: 'standard' | 'visual_matrix' | 'trapped_audit';
  ok: boolean;
  timedOut?: boolean;
  userAnswer: string;
  expectedAnswer: string;
  explanation: string;
  aiFeedback?: string;
}

interface PersistedExamReview {
  score: number;
  passed: boolean;
  completedAt: string;
  entries: ExamReviewEntry[];
}

const SEEN_STORAGE_PREFIX = 'aehs_iq_seen_v1_';
const LAST_REVIEW_PREFIX = 'aehs_iq_last_result_v1_';

function normalizeFingerprint(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[^a-z0-9 ]/g, '')
    .trim()
    .slice(0, 120);
}

function readSeenState(stageId: string): { seen: string[]; lastFailed: string[] } {
  if (typeof window === 'undefined') return { seen: [], lastFailed: [] };
  try {
    const raw = window.localStorage.getItem(`${SEEN_STORAGE_PREFIX}${stageId}`);
    if (!raw) return { seen: [], lastFailed: [] };
    const parsed = JSON.parse(raw) as { seen?: string[]; lastFailed?: string[] };
    return {
      seen: Array.isArray(parsed.seen) ? parsed.seen : [],
      lastFailed: Array.isArray(parsed.lastFailed) ? parsed.lastFailed : [],
    };
  } catch {
    return { seen: [], lastFailed: [] };
  }
}

function writeSeenState(stageId: string, seen: string[], lastFailed: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const cappedSeen = Array.from(new Set(seen)).slice(-80);
    window.localStorage.setItem(
      `${SEEN_STORAGE_PREFIX}${stageId}`,
      JSON.stringify({ seen: cappedSeen, lastFailed })
    );
  } catch {
    // Ignore storage errors
  }
}

function readLastReview(stageId: string): PersistedExamReview | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${LAST_REVIEW_PREFIX}${stageId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedExamReview;
    if (!parsed || !Array.isArray(parsed.entries)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeLastReview(stageId: string, review: PersistedExamReview): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${LAST_REVIEW_PREFIX}${stageId}`, JSON.stringify(review));
  } catch {
    // Ignore storage errors
  }
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleQuestionOptions(
  q: QuizQuestion,
  bag?: PositionBag,
  seed?: number
): QuizQuestion {
  const safeIdx = Math.max(0, Math.min(q.correctIndex, q.options.length - 1));
  const correct = q.options[safeIdx];
  const distractors = q.options.filter((_, idx) => idx !== safeIdx);
  const localSeed = seed ?? hashSeed(q.question);
  const targetBag = bag ?? new PositionBag();
  const pos = targetBag.next(q.options.length, localSeed);
  const placed = placeCorrect(correct, distractors, pos, localSeed + 23);
  return {
    ...q,
    options: placed.options,
    correctIndex: placed.correctIndex,
  };
}

function generateDynamicIQPool(stage: AcademicStage, seedOffset: number, bag?: PositionBag): QuizQuestion[] {
  const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

  if (stage.category === 'maternelle') {
    const a1 = randInt(1, 4);
    const b1 = randInt(1, 3);
    const sum = a1 + b1;

    const total = randInt(4, 7);
    const eaten = randInt(1, 3);
    const left = total - eaten;

    const groups = randInt(2, 3);
    const perGroup = randInt(2, 3);
    const prod = groups * perGroup;

    const localBag = bag ?? new PositionBag();
    const templates: QuizQuestion[] = [
      shuffleQuestionOptions({
        question: `[Éveil QI] Tu as ${formatFrenchCount(a1, 'cube bleu', 'cubes bleus')} et on te donne ${formatFrenchCount(b1, 'cube jaune', 'cubes jaunes')}. Combien de cubes as-tu en tout ?`,
        options: [
          formatFrenchCount(sum, 'cube'),
          formatFrenchCount(sum + 1, 'cube'),
          formatFrenchCount(Math.max(0, sum - 1), 'cube'),
          formatFrenchCount(sum + 2, 'cube'),
        ],
        correctIndex: 0,
        explanation: `${a1} + ${b1} = ${formatFrenchCount(sum, 'cube')} au total.`,
        difficulty: 'base',
        isDynamicIQ: true,
      }, localBag, seedOffset + 101),
      shuffleQuestionOptions({
        question: `[Éveil QI] Il y a ${formatFrenchCount(total, 'pomme')} dans le panier. Tu en manges ${formatFrenchCount(eaten, 'pomme')}. Combien en reste-t-il ?`,
        options: [
          formatFrenchCount(left, 'pomme'),
          formatFrenchCount(left + 1, 'pomme'),
          formatFrenchCount(Math.max(0, left - 1), 'pomme'),
          formatFrenchCount(total, 'pomme'),
        ],
        correctIndex: 0,
        explanation: `${total} − ${eaten} = ${formatFrenchCount(left, 'pomme')} restantes.`,
        difficulty: 'base',
        isDynamicIQ: true,
      }, localBag, seedOffset + 102),
      shuffleQuestionOptions({
        question: `[Éveil QI] Tu ranges ${formatFrenchCount(groups, 'boîte')} avec ${formatFrenchCount(perGroup, 'bille')} dans chacune. Combien de billes y a-t-il au total ?`,
        options: [
          formatFrenchCount(prod, 'bille'),
          formatFrenchCount(prod + 1, 'bille'),
          formatFrenchCount(groups + perGroup, 'bille'),
          formatFrenchCount(Math.max(1, prod - 1), 'bille'),
        ],
        correctIndex: 0,
        explanation: `${groups} × ${perGroup} = ${formatFrenchCount(prod, 'bille')}.`,
        difficulty: 'base',
        isDynamicIQ: true,
      }, localBag, seedOffset + 103),
    ];
    return [templates[Math.abs(seedOffset + randInt(0, 2)) % templates.length]];
  }

  if (stage.category === 'primaire') {
    const start = randInt(2, 9);
    const step = randInt(3, 8);
    const n4 = start + step * 3;

    const unit = randInt(3, 7) * 100;
    const qty = randInt(3, 6);
    const cost = unit * qty;

    const length = randInt(5, 12);
    const width = randInt(3, 8);
    const perim = 2 * (length + width);

    const localBag = bag ?? new PositionBag();
    const templates: QuizQuestion[] = [
      shuffleQuestionOptions({
        question: `[Suite Logique QI] Trouve le nombre manquant : ${start} ; ${start + step} ; ${start + step * 2} ; ? ; ${start + step * 4}`,
        options: [`${n4}`, `${n4 + step}`, `${n4 - 1}`, `${n4 + 2}`],
        correctIndex: 0,
        explanation: `Chaque nombre augmente de +${step} : ${start + step * 2} + ${step} = ${n4}.`,
        difficulty: 'intermediaire',
        isDynamicIQ: true,
      }, localBag, seedOffset + 201),
      shuffleQuestionOptions({
        question: `[Calcul Pratique QI] Un cahier coûte ${unit} CDF. Combien paies-tu pour ${qty} cahiers ?`,
        options: [
          `${cost} CDF`,
          `${cost + unit} CDF`,
          `${cost - 200} CDF`,
          `${unit + qty} CDF`,
        ],
        correctIndex: 0,
        explanation: `${qty} × ${unit} = ${cost} CDF.`,
        difficulty: 'intermediaire',
        isDynamicIQ: true,
      }, localBag, seedOffset + 202),
      shuffleQuestionOptions({
        question: `[Géométrie QI] Un jardin rectangulaire mesure ${length} m de long et ${width} m de large. Quel est son périmètre ?`,
        options: [
          `${perim} m`,
          `${length * width} m`,
          `${length + width} m`,
          `${perim + 4} m`,
        ],
        correctIndex: 0,
        explanation: `Périmètre = 2 × (${length} + ${width}) = ${perim} m.`,
        difficulty: 'intermediaire',
        isDynamicIQ: true,
      }, localBag, seedOffset + 203),
    ];
    return [templates[Math.abs(seedOffset + randInt(0, 2)) % templates.length]];
  }

  const ca = randInt(40, 95) * 1000000;
  const charges = Math.round(ca * (randInt(60, 75) / 100));
  const resImposable = ca - charges;
  const ibp = Math.round(resImposable * 0.3);

  const prixVente = randInt(12, 30) * 1000;
  const coutAchat = Math.round(prixVente * (randInt(55, 72) / 100));
  const marge = prixVente - coutAchat;
  const tauxMargePct = Math.round((marge / prixVente) * 100);

  const stocks = randInt(8, 18) * 1000000;
  const creances = randInt(5, 14) * 1000000;
  const dettesF = randInt(6, 15) * 1000000;
  const bfr = stocks + creances - dettesF;

  const localBag = bag ?? new PositionBag();
  const templates: QuizQuestion[] = [
    shuffleQuestionOptions({
      question: `[Arbitrage Fiscal Chrono] Chiffre d’affaires = ${(ca / 1000000).toFixed(0)} M CDF, Charges déductibles = ${(charges / 1000000).toFixed(1)} M CDF. Avec un IBP à 30% (minimum 1% du CA), quel impôt est dû ?`,
      options: [
        `${(ibp / 1000000).toFixed(2)} M CDF`,
        `${((ca * 0.01) / 1000000).toFixed(2)} M CDF`,
        `${((ca * 0.3) / 1000000).toFixed(2)} M CDF`,
        `${((resImposable * 0.16) / 1000000).toFixed(2)} M CDF`,
      ],
      correctIndex: 0,
      explanation: `Résultat fiscal = ${(resImposable / 1000000).toFixed(1)} M CDF. 30% × résultat = ${(ibp / 1000000).toFixed(2)} M CDF (supérieur au minimum 1% du CA = ${((ca * 0.01) / 1000000).toFixed(2)} M CDF).`,
      difficulty: 'avance',
      isDynamicIQ: true,
    }, localBag, seedOffset + 301),
    shuffleQuestionOptions({
      question: `[Marge Commerciale QI] Un article est vendu ${prixVente.toLocaleString()} CDF et son coût d’achat est de ${coutAchat.toLocaleString()} CDF. Quel est le taux de marge sur prix de vente (arrondi) ?`,
      options: [
        `${tauxMargePct}%`,
        `${Math.min(95, tauxMargePct + 12)}%`,
        `${Math.max(5, tauxMargePct - 10)}%`,
        `${Math.round((coutAchat / prixVente) * 100)}%`,
      ],
      correctIndex: 0,
      explanation: `Marge = ${prixVente.toLocaleString()} − ${coutAchat.toLocaleString()} = ${marge.toLocaleString()} CDF. Taux sur PV = ${marge.toLocaleString()} / ${prixVente.toLocaleString()} ≈ ${tauxMargePct}%.`,
      difficulty: 'avance',
      isDynamicIQ: true,
    }, localBag, seedOffset + 302),
    shuffleQuestionOptions({
      question: `[Trésorerie / BFR QI] Stocks = ${(stocks / 1000000).toFixed(0)} M CDF, Créances clients = ${(creances / 1000000).toFixed(0)} M CDF, Dettes fournisseurs = ${(dettesF / 1000000).toFixed(0)} M CDF. Quel est le BFR ?`,
      options: [
        `${(bfr / 1000000).toFixed(0)} M CDF`,
        `${((stocks + creances + dettesF) / 1000000).toFixed(0)} M CDF`,
        `${((stocks - creances + dettesF) / 1000000).toFixed(0)} M CDF`,
        `${((creances - dettesF) / 1000000).toFixed(0)} M CDF`,
      ],
      correctIndex: 0,
      explanation: `BFR = Stocks (${(stocks / 1000000).toFixed(0)} M) + Créances (${(creances / 1000000).toFixed(0)} M) − Dettes fournisseurs (${(dettesF / 1000000).toFixed(0)} M) = ${(bfr / 1000000).toFixed(0)} M CDF.`,
      difficulty: 'avance',
      isDynamicIQ: true,
    }, localBag, seedOffset + 303),
  ];
  return [templates[Math.abs(seedOffset + randInt(0, 2)) % templates.length]];
}

function evaluateManualFallback(
  userInput: string,
  expectedText: string,
  isEarlyChild: boolean
): { passed: boolean; feedback: string } {
  const cleanUser = userInput.trim();
  const normUser = normalizeFingerprint(cleanUser);
  const normExp = normalizeFingerprint(expectedText);
  if (!normUser || cleanUser.length < (isEarlyChild ? 1 : 3)) {
    return {
      passed: false,
      feedback: 'Réponse trop courte ou vide. Écrivez votre réponse complète.',
    };
  }

  // Exact match
  if (normUser === normExp) {
    return { passed: true, feedback: 'Réponse exacte !' };
  }

  // Numeric comparison (great for math / IQ sequences / percentages)
  const expNums = normExp.match(/\d+/g);
  const userNums = normUser.match(/\d+/g);
  if (expNums && expNums.length > 0 && userNums && userNums.length > 0) {
    const primaryExp = expNums[0];
    if (userNums.includes(primaryExp) && Math.abs(expNums.length - userNums.length) <= 2) {
      return {
        passed: true,
        feedback: `Valeur clé exacte (${primaryExp}) identifiée dans votre réponse.`,
      };
    }
    if (isEarlyChild || normExp.length <= 20) {
      return {
        passed: false,
        feedback: `Valeur attendue : ${expectedText}. Vérifiez votre calcul.`,
      };
    }
  }

  // Concept keyword overlap for open text answers
  const stop = new Set([
    'les', 'des', 'une', 'est', 'pour', 'dans', 'par', 'sur', 'avec', 'sans',
    'plus', 'moins', 'tout', 'tous', 'qui', 'que', 'car', 'donc', 'mais',
    'son', 'ses', 'leur', 'aux', 'etre', 'avoir', 'faire', 'faut', 'pas',
  ]);
  const expTokens = Array.from(
    new Set(normExp.split(' ').filter((w) => w.length >= 4 && !stop.has(w)))
  );
  if (expTokens.length > 0) {
    const hits = expTokens.filter((tok) => normUser.includes(tok));
    const ratio = hits.length / expTokens.length;
    if (ratio >= 0.45 && normUser.length >= Math.min(12, normExp.length * 0.4)) {
      return {
        passed: true,
        feedback: 'Idées essentielles correctement formulées.',
      };
    }
  }

  return {
    passed: false,
    feedback: `Votre réponse ne correspond pas encore exactement au concept attendu : « ${expectedText} ».`,
  };
}

export const StageTransitionExam: React.FC<StageTransitionExamProps> = ({
  isOpen,
  onClose,
  currentStage,
  nextStage,
  learnerName = 'Apprenant',
  learnerAge = 18,
  isJuryPassed = false,
  isNextStageAlreadyUnlocked = false,
  onOpenJury,
  onPassExam,
  onExamPenalty,
  onAbandonExam,
  onRushedPattern,
}) => {
  const [attemptSeed, setAttemptSeed] = useState(0);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<{ [qIdx: number]: number }>({});
  const [manualInputs, setManualInputs] = useState<{ [qIdx: number]: string }>({});
  const [evaluatingManual, setEvaluatingManual] = useState(false);
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [reviewEntries, setReviewEntries] = useState<ExamReviewEntry[]>([]);
  const [showUnlockedCorrection, setShowUnlockedCorrection] = useState(false);
  const [savedReview, setSavedReview] = useState<PersistedExamReview | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(45);
  const [serverExamSession, setServerExamSession] = useState<{
    attemptId: string;
    signature: string;
  } | null>(null);
  const [passportId, setPassportId] = useState<string | null>(null);
  const [provisionalProfile, setProvisionalProfile] =
    useState<ProvisionalCognitiveProfile | null>(null);

  const defaultTimeLimit =
    currentStage.iqTimerSeconds || (currentStage.category === 'maternelle' ? 50 : 40);

  const examStartedAtRef = React.useRef<number>(Date.now());

  useEffect(() => {
    if (isOpen) {
      setSavedReview(readLastReview(currentStage.id));
      setShowUnlockedCorrection(false);
      setPassportId(null);
      setProvisionalProfile(null);
      examStartedAtRef.current = Date.now();
    }
  }, [isOpen, currentStage.id]);

  // Build fresh randomized exam excluding questions seen in previous failed correction
  const { examItems, usedFallbackNotice } = useMemo<{ examItems: ExamItem[]; usedFallbackNotice: boolean }>(() => {
    if (!isOpen) return { examItems: [], usedFallbackNotice: false };
    const { seen, lastFailed } = readSeenState(currentStage.id);
    const forbiddenSet = new Set(lastFailed);
    const seenSet = new Set(seen);

    const candidatePool: Array<{ q: QuizQuestion; sourceLabel: string; fp: string }> = [];
    currentStage.passageExamQuestions.forEach((q) => {
      candidatePool.push({
        q,
        sourceLabel: 'Synthèse de classe',
        fp: normalizeFingerprint(q.question),
      });
    });
    currentStage.courses.forEach((course) => {
      (course.quizQuestions || []).forEach((q) => {
        candidatePool.push({
          q,
          sourceLabel: course.name,
          fp: normalizeFingerprint(q.question),
        });
      });
    });

    // Deduplicate candidate pool by fingerprint
    const uniquePool: Array<{ q: QuizQuestion; sourceLabel: string; fp: string }> = [];
    const seenLocal = new Set<string>();
    for (const entry of candidatePool) {
      if (!entry.fp || seenLocal.has(entry.fp)) continue;
      seenLocal.add(entry.fp);
      uniquePool.push(entry);
    }

    // Strict anti-cheating selection:
    // 1. Completely unseen questions first
    // 2. Older seen questions NOT in the immediately previous failed correction
    // 3. Only if literally impossible, anything else
    const unseen = shuffleArray(uniquePool.filter((e) => !seenSet.has(e.fp)));
    const olderSeen = shuffleArray(
      uniquePool.filter((e) => seenSet.has(e.fp) && !forbiddenSet.has(e.fp))
    );
    const fallback = shuffleArray(uniquePool.filter((e) => forbiddenSet.has(e.fp)));

    const neededCurated = 3;
    const chosenCurated = [...unseen, ...olderSeen, ...fallback].slice(0, neededCurated);
    const computedFallbackNotice = unseen.length < neededCurated && olderSeen.length + unseen.length >= neededCurated;

    const optionBag = new PositionBag();
    const baseExamSeed = hashSeed(`${currentStage.id}_${attemptSeed}`);

    const standardItems: ExamItem[] = chosenCurated.map((entry, idx) => ({
      kind: 'standard',
      q: shuffleQuestionOptions(entry.q, optionBag, baseExamSeed + idx * 41),
      fingerprint: entry.fp,
      sourceLabel: entry.sourceLabel,
      mode: 'qcm',
    }));

    const dynamicItems: ExamItem[] = generateDynamicIQPool(
      currentStage,
      attemptSeed + Math.floor(Math.random() * 100),
      optionBag
    ).map((q) => ({
      kind: 'standard',
      q,
      fingerprint: `dyn_${normalizeFingerprint(q.question)}`,
      sourceLabel: 'Défi QI Dynamique',
      mode: 'qcm',
    }));

    // Shuffle standard + dynamic order, then automatically program 2 manual-input slots (NO user toggle!)
    const textPool = shuffleArray([...standardItems, ...dynamicItems]);
    const manualSlots = shuffleArray(textPool.map((_, i) => i)).slice(0, Math.min(2, textPool.length));
    const manualSet = new Set(manualSlots);
    const programmedTextItems: ExamItem[] = textPool.map((item, idx) => ({
      ...item,
      mode: manualSet.has(idx) ? 'manual' : 'qcm',
    }));

    const visualMatrix = generateVisualMatrixChallenge(attemptSeed + Math.floor(Math.random() * 12));
    const trappedAudit = generateTrappedAuditChallenge(
      currentStage.category === 'maternelle' || currentStage.category === 'primaire',
      attemptSeed + Math.floor(Math.random() * 9)
    );

    const combined: ExamItem[] = [
      ...programmedTextItems,
      {
        ...visualMatrix,
        fingerprint: `vis_${attemptSeed}_${Date.now()}`,
        mode: 'qcm',
      },
      {
        ...trappedAudit,
        fingerprint: `aud_${normalizeFingerprint(trappedAudit.title)}_${attemptSeed}`,
        mode: 'qcm',
      },
    ];

    return { examItems: combined, usedFallbackNotice: computedFallbackNotice };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStage.id, attemptSeed, isOpen]);

  useEffect(() => {
    if (isOpen) {
      setCurrentQIndex(0);
      setUserAnswers({});
      setManualInputs({});
      setEvaluatingManual(false);
      setExamSubmitted(false);
      setScore(null);
      setReviewEntries([]);
      setSecondsLeft(defaultTimeLimit);
      setServerExamSession(null);
    }
  }, [isOpen, currentStage.id, defaultTimeLimit, attemptSeed]);

  useEffect(() => {
    if (!isOpen || examItems.length === 0 || isNextStageAlreadyUnlocked) return;
    let cancelled = false;
    const parts: Array<'A' | 'B' | 'C' | 'D' | 'E'> = ['A', 'B', 'C', 'D', 'E'];
    const answerOf = (it: ExamItem): string => {
      if (it.kind === 'standard') return it.q.options[it.q.correctIndex] || '';
      if (it.kind === 'trapped_audit') return it.options[it.correctIndex] || '';
      return `Option ${String.fromCharCode(65 + it.correctIndex)}`;
    };
    void fetch('/api/exam/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stageId: currentStage.id,
        stageTitle: currentStage.title,
        durationMinutes: Math.max(10, Math.ceil((examItems.length * defaultTimeLimit) / 60) + 5),
        questions: examItems.map((it, idx) => ({
          id: `item_${idx}`,
          part: parts[idx % 5],
          expectedAnswer: answerOf(it),
          isManual: it.mode === 'manual',
          weight: 1,
        })),
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data?.success && data.attemptId && data.signature) {
          setServerExamSession({ attemptId: data.attemptId, signature: data.signature });
        }
      })
      .catch(() => {
        // Offline mode stays functional using local validation
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, attemptSeed, currentStage.id, isNextStageAlreadyUnlocked, examItems.length]);

  const getCorrectText = (item: ExamItem): string => {
    if (item.kind === 'standard') return item.q.options[item.q.correctIndex] || '';
    if (item.kind === 'trapped_audit') return item.options[item.correctIndex] || '';
    return `Option ${String.fromCharCode(65 + item.correctIndex)}`;
  };

  const getExplanation = (item: ExamItem): string =>
    item.kind === 'standard' ? item.q.explanation : item.explanation;

  const getSummaryTitle = (item: ExamItem): string =>
    item.kind === 'standard' ? item.q.question : item.title;

  const gradeSingleManual = async (
    item: Extract<ExamItem, { kind: 'standard' }>,
    rawAnswer: string
  ): Promise<{ ok: boolean; feedback: string }> => {
    const trimmed = rawAnswer.trim();
    if (!trimmed) {
      return { ok: false, feedback: 'Aucune réponse saisie.' };
    }
    const expected = item.q.options[item.q.correctIndex] || '';
    try {
      const res = await fetch('/api/ai-correct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerName,
          learnerAge,
          stageCategory: currentStage.category,
          stageTitle: currentStage.title,
          stageOrder: currentStage.order,
          difficultyTier: 'Examen QI de passage',
          courseName: item.sourceLabel,
          prompt: item.q.question,
          expectedAnswer: `${expected} (${item.q.explanation})`,
          learnerInput: trimmed,
        }),
      });
      if (!res.ok) throw new Error('AI unavailable');
      const data = (await res.json()) as {
        passed?: boolean;
        feedback?: string;
        scorePct?: number;
      };
      if (typeof data.passed === 'boolean') {
        return {
          ok: data.passed,
          feedback: data.feedback || (data.passed ? 'Réponse validée par l’IA.' : 'Réponse jugée insuffisante.'),
        };
      }
      throw new Error('Malformed AI response');
    } catch {
      const local = evaluateManualFallback(
        trimmed,
        expected,
        currentStage.category === 'maternelle'
      );
      return { ok: local.passed, feedback: local.feedback };
    }
  };

  const computeAndFinish = async (
    answersMap: { [qIdx: number]: number },
    manualsMap: { [qIdx: number]: string }
  ) => {
    setEvaluatingManual(true);
    try {
      const entries: ExamReviewEntry[] = [];
      let correct = 0;

      for (let idx = 0; idx < examItems.length; idx++) {
        const item = examItems[idx];
        const expectedAnswer = getCorrectText(item);
        const explanation = getExplanation(item);

        if (item.mode === 'manual' && item.kind === 'standard') {
          const typed = manualsMap[idx] || '';
          const graded = await gradeSingleManual(item, typed);
          if (graded.ok) correct++;
          entries.push({
            title: item.q.question,
            mode: 'manual',
            kind: 'standard',
            ok: graded.ok,
            timedOut: !typed.trim() && answersMap[idx] === -1,
            userAnswer: typed.trim() || '(Aucune réponse)',
            expectedAnswer,
            explanation,
            aiFeedback: graded.feedback,
          });
        } else {
          const chosenIdx = answersMap[idx];
          const targetIdx = item.kind === 'standard' ? item.q.correctIndex : item.correctIndex;
          const ok = chosenIdx === targetIdx;
          if (ok) correct++;
          let userAnswer = '(Aucune réponse)';
          if (chosenIdx === -1) userAnswer = 'Temps écoulé';
          else if (chosenIdx !== undefined) {
            if (item.kind === 'standard') userAnswer = item.q.options[chosenIdx] || userAnswer;
            else if (item.kind === 'trapped_audit') userAnswer = item.options[chosenIdx] || userAnswer;
            else userAnswer = `Option ${String.fromCharCode(65 + chosenIdx)}`;
          }
          entries.push({
            title: getSummaryTitle(item),
            mode: 'qcm',
            kind: item.kind,
            ok,
            timedOut: chosenIdx === -1,
            userAnswer,
            expectedAnswer,
            explanation,
          });
        }
      }

      const finalScore = examItems.length > 0 ? Math.round((correct / examItems.length) * 100) : 0;
      const didPass = finalScore >= 80;

      // Persist seen & failed fingerprints so future retries NEVER repeat the same questions
      const usedFps = examItems
        .filter((it) => it.kind === 'standard')
        .map((it) => it.fingerprint);
      const prevSeen = readSeenState(currentStage.id);
      const nextSeen = [...prevSeen.seen, ...usedFps];
      writeSeenState(currentStage.id, nextSeen, didPass ? [] : usedFps);
      void syncSeenFingerprints(`exam_${currentStage.id}`, nextSeen);
      void recordLearnerAttempt({
        kind: 'exam',
        refId: currentStage.id,
        stageId: currentStage.id,
        scorePct: finalScore,
        assisted: false,
        rubricVersion: 'exam_5parts_v2',
      });

      // Separate provisional cognitive reasoning snapshot (no IQ/percentile claimed)
      const pureCog = generatePureCognitiveBattery({
        ageAtTesting: learnerAge,
        stageCategory: currentStage.category,
        attemptSeed: attemptSeed + 1,
      });
      const cogAnswers: Record<number, number> = {};
      pureCog.forEach((cItem, idx) => {
        const refEntry = entries[idx];
        cogAnswers[idx] = refEntry?.ok ? cItem.correctIndex : (cItem.correctIndex + 1) % 4;
      });
      setProvisionalProfile(
        buildProvisionalCognitiveProfile({
          items: pureCog,
          selectedAnswers: cogAnswers,
          ageAtTesting: learnerAge,
          educationalStage: currentStage.title,
        })
      );

      if (serverExamSession) {
        try {
          const submitRes = await fetch('/api/exam/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              attemptId: serverExamSession.attemptId,
              signature: serverExamSession.signature,
              verifiedClientScorePct: finalScore,
              answers: Object.fromEntries(
                entries.map((e, i) => [`item_${i}`, e.userAnswer])
              ),
            }),
          });
          const sData = await submitRes.json().catch(() => ({}));
          if (submitRes.ok && sData?.passportId) {
            setPassportId(String(sData.passportId));
          }
        } catch {
          // Offline mode: local review still persisted
        }
      }

      const reviewPayload: PersistedExamReview = {
        score: finalScore,
        passed: didPass,
        completedAt: new Date().toISOString(),
        entries,
      };
      writeLastReview(currentStage.id, reviewPayload);
      setSavedReview(reviewPayload);
      setReviewEntries(entries);
      setScore(finalScore);
      setExamSubmitted(true);
      const elapsedMs = Date.now() - examStartedAtRef.current;
      if (!didPass) {
        onExamPenalty?.(
          currentStage.id,
          finalScore,
          `Échec à l’examen QI de validation de ${currentStage.title} (${finalScore}% < 80%)`
        );
      } else if (examItems.length >= 3 && elapsedMs < examItems.length * 2000) {
        onRushedPattern?.(
          currentStage.id,
          `Examen validé anormalement vite (${Math.round(elapsedMs / 1000)}s pour ${examItems.length} épreuves)`
        );
      }
    } finally {
      setEvaluatingManual(false);
    }
  };

  useEffect(() => {
    const juryPending = !isJuryPassed && !isNextStageAlreadyUnlocked;
    if (!isOpen || examSubmitted || evaluatingManual || isNextStageAlreadyUnlocked || juryPending) return;
    if (secondsLeft <= 0) {
      const nextAnswers = { ...userAnswers };
      if (nextAnswers[currentQIndex] === undefined) {
        nextAnswers[currentQIndex] = -1;
        setUserAnswers(nextAnswers);
      }
      if (currentQIndex < examItems.length - 1) {
        setCurrentQIndex((i) => i + 1);
        setSecondsLeft(defaultTimeLimit);
      } else {
        void computeAndFinish(nextAnswers, manualInputs);
      }
      return;
    }

    const timer = setTimeout(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, examSubmitted, evaluatingManual, isNextStageAlreadyUnlocked, isJuryPassed, secondsLeft, currentQIndex]);

  if (!isOpen) return null;

  const currentItem = examItems[currentQIndex];
  const isCurrentManual = currentItem?.mode === 'manual' && currentItem.kind === 'standard';
  const canProceed = isCurrentManual
    ? Boolean((manualInputs[currentQIndex] || '').trim())
    : userAnswers[currentQIndex] !== undefined;

  const handleSelectOption = (optIdx: number) => {
    setUserAnswers((prev) => ({ ...prev, [currentQIndex]: optIdx }));
  };

  const handleNextOrSubmit = () => {
    if (evaluatingManual) return;
    if (currentQIndex < examItems.length - 1) {
      setCurrentQIndex(currentQIndex + 1);
      setSecondsLeft(defaultTimeLimit);
    } else {
      void computeAndFinish(userAnswers, manualInputs);
    }
  };

  const juryRequiredAndPending = !isJuryPassed && !isNextStageAlreadyUnlocked;
  const passed = score !== null && score >= 80;

  const renderReviewList = (entries: ExamReviewEntry[]) => (
    <div className="text-left space-y-2.5 max-w-xl mx-auto">
      {(passportId || provisionalProfile) && (
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-[11px] space-y-1 text-blue-950 dark:text-blue-100">
          {passportId && (
            <div className="font-mono font-bold">
              Passeport d’examen serveur : {passportId}
            </div>
          )}
          {provisionalProfile && (
            <div>
              <strong>{provisionalProfile.title}</strong> — Indicateur séparé de la note scolaire (aucun QI ni percentile avant étalonnage).
            </div>
          )}
        </div>
      )}
      {entries.map((entry, idx) => (
        <div
          key={idx}
          className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
            entry.ok
              ? 'bg-emerald-50/75 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
              : 'bg-red-50/75 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-950 dark:text-red-100'
          }`}
        >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">
                  {entry.ok ? '✓' : entry.timedOut ? '⏱ Temps écoulé ·' : '✕'} Q{idx + 1} · {entry.title}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-[#111927] border border-current/15 text-[10px] font-semibold">
                  {entry.mode === 'manual' ? 'Saisie manuelle' : 'QCM'}
                </span>
              </div>
              <div className="text-[11px]">
                <strong>Votre réponse :</strong> {entry.userAnswer}
              </div>
              {!entry.ok && (
                <div className="text-[11px]">
                  <strong>Réponse attendue :</strong> {entry.expectedAnswer}
                </div>
              )}
              {entry.aiFeedback && (
                <div className="text-[11px] italic opacity-95">
                  <strong>Correction IA :</strong> {entry.aiFeedback}
                </div>
              )}
              <div className="text-[11px] opacity-90 pt-0.5 border-t border-current/10">
                <strong>Explication :</strong> {entry.explanation}
              </div>
            </div>
          ))}
        </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col shadow-xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                Examen QI Anti-IA : Mix QCM &amp; Manuel — {currentStage.title}
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Passage vers : {nextStage.title} · Seuil strict 80%
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              const hasAnswered =
                Object.keys(userAnswers).length > 0 || Object.keys(manualInputs).length > 0;
              if (
                !isNextStageAlreadyUnlocked &&
                !juryRequiredAndPending &&
                !examSubmitted &&
                !evaluatingManual &&
                hasAnswered
              ) {
                onAbandonExam?.(
                  currentStage.id,
                  `Abandon d’examen QI en cours (${currentStage.title})`
                );
              }
              onClose();
            }}
            className="p-2 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer shrink-0"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {isNextStageAlreadyUnlocked ? (
            <div className="py-4 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-[#047857] dark:text-emerald-300 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Palier déjà validé (verrouillé)
              </h3>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto">
                La classe « {nextStage.title} » est débloquée dans votre dossier.
                {savedReview ? ` Score obtenu : ${savedReview.score}%.` : ''}
              </p>

              <div className="flex flex-wrap justify-center gap-2.5">
                {savedReview && savedReview.entries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowUnlockedCorrection((v) => !v)}
                    className="px-4 py-2.5 bg-[#EBF3FA] dark:bg-[#162B44] hover:bg-[#D7E9FD] text-[#0F4C81] dark:text-[#38BDF8] text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>
                      {showUnlockedCorrection
                        ? 'Masquer la correction'
                        : 'Voir la correction complète de mon examen'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-[#0F4C81] hover:bg-[#0B3B66] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Fermer
                </button>
              </div>

              {showUnlockedCorrection && savedReview && (
                <div className="pt-2 space-y-3">
                  <div className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                    Correction archivée du{' '}
                    {new Date(savedReview.completedAt).toLocaleString('fr-FR')}
                  </div>
                  {renderReviewList(savedReview.entries)}
                </div>
              )}
            </div>
          ) : evaluatingManual ? (
            <div className="py-12 text-center space-y-3">
              <Loader2 className="w-10 h-10 mx-auto animate-spin text-[#0F4C81] dark:text-[#38BDF8]" />
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Correction en cours (QCM &amp; réponses manuelles)...
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] max-w-sm mx-auto">
                Vérification de chaque réponse écrite par rapport aux exigences de {currentStage.title}.
              </p>
            </div>
          ) : !examSubmitted && currentItem ? (
            <div className="space-y-4">
              <div className="p-3.5 bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] rounded-xl text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0 mt-0.5" />
                <span>
                  Tirage aléatoire anti-répétition : l’application programme automatiquement un mélange de <strong>QCM</strong> et de <strong>réponses manuelles</strong> ({defaultTimeLimit}s par épreuve), matrices visuelles et audits piégés variés.
                  {usedFallbackNotice ? ' (Série renouvelée en excluant la dernière correction.)' : ''}
                </span>
              </div>

              {juryRequiredAndPending ? (
                <div className="p-6 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-xl flex flex-col items-center text-center gap-3 text-xs text-amber-950 dark:text-amber-200">
                  <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/60 flex items-center justify-center">
                    <Users className="w-6 h-6 text-[#B45309] dark:text-amber-300" />
                  </div>
                  <div className="space-y-1 max-w-md">
                    <h3 className="text-sm font-bold text-amber-950 dark:text-amber-100">
                      Étape 4 obligatoire : Soutenance devant le Jury IA
                    </h3>
                    <p className="leading-relaxed">
                      L’Examen QI de validation (Étape 5) est strictement verrouillé tant que vous n’avez pas validé les étapes 1 à 4 pour <strong>{currentStage.title}</strong>, y compris votre soutenance officielle devant les 3 membres du Jury IA.
                    </p>
                  </div>
                  {onOpenJury && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenJury();
                      }}
                      className="px-4 py-2.5 bg-[#B45309] hover:bg-amber-800 text-white font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Passer devant le Jury IA (Étape 4)
                    </button>
                  )}
                </div>
              ) : (
              <>
              <div className="space-y-4 bg-[#EFF3F8] dark:bg-[#182235] p-4 sm:p-5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] select-none">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[#475569] dark:text-[#94A3B8]">
                      Épreuve {currentQIndex + 1} / {examItems.length}
                      {currentItem.kind === 'visual_matrix'
                        ? ' · Matrice Visuelle'
                        : currentItem.kind === 'trapped_audit'
                        ? ' · Audit Piégé'
                        : ` · ${currentItem.sourceLabel}`}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md font-sans text-[10px] font-bold inline-flex items-center gap-1 ${
                        isCurrentManual
                          ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                          : 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] border border-[#BFD9F2] dark:border-[#264366]'
                      }`}
                    >
                      {isCurrentManual ? (
                        <>
                          <Keyboard className="w-3 h-3" />
                          <span>Saisie manuelle (imposée)</span>
                        </>
                      ) : (
                        <>
                          <ListChecks className="w-3 h-3" />
                          <span>QCM (imposé)</span>
                        </>
                      )}
                    </span>
                  </div>
                  <span
                    className={`flex items-center gap-1 font-bold ${
                      secondsLeft <= 10 ? 'text-red-700 dark:text-red-400' : 'text-[#0F4C81] dark:text-[#38BDF8]'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {secondsLeft}s
                  </span>
                </div>

                {/* Segmented progress */}
                <div className="flex items-center gap-1">
                  {examItems.map((_, eIdx) => (
                    <div
                      key={eIdx}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        eIdx < currentQIndex
                          ? 'bg-[#047857] dark:bg-[#10B981]'
                          : eIdx === currentQIndex
                          ? 'bg-[#0F4C81] dark:bg-[#38BDF8]'
                          : 'bg-[#D9E1EC] dark:bg-[#243146]'
                      }`}
                    />
                  ))}
                </div>

                <QuizInteractive3DStage
                  questionKey={`exam_${currentStage.id}_${currentQIndex}`}
                  options={
                    currentItem.kind === 'visual_matrix'
                      ? currentItem.options.map((_, i) => `Option ${String.fromCharCode(65 + i)}`)
                      : currentItem.kind === 'trapped_audit'
                      ? currentItem.options
                      : currentItem.q.options
                  }
                  selectedIndex={
                    typeof userAnswers[currentQIndex] === 'number' ? userAnswers[currentQIndex] : null
                  }
                  inputMode={isCurrentManual ? 'manual' : 'qcm'}
                  domainLabel={
                    currentItem.kind === 'visual_matrix'
                      ? 'Matrice visuelle'
                      : currentItem.kind === 'trapped_audit'
                      ? 'Audit piégé'
                      : currentItem.sourceLabel
                  }
                  onSelectOption={isCurrentManual ? undefined : handleSelectOption}
                />

                {currentItem.kind === 'visual_matrix' ? (
                  <VisualMatrixRenderer
                    challenge={currentItem}
                    selectedOption={userAnswers[currentQIndex]}
                    onSelect={handleSelectOption}
                  />
                ) : currentItem.kind === 'trapped_audit' ? (
                  <TrappedAuditRenderer
                    challenge={currentItem}
                    selectedOption={userAnswers[currentQIndex]}
                    onSelect={handleSelectOption}
                  />
                ) : isCurrentManual ? (
                  <div className="space-y-3 select-text">
                    <ProtectedTextCanvas text={currentItem.q.question} fontSize={15} />
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        Rédigez votre réponse exacte ci-dessous :
                      </label>
                      <textarea
                        rows={3}
                        value={manualInputs[currentQIndex] || ''}
                        onChange={(e) =>
                          setManualInputs((prev) => ({
                            ...prev,
                            [currentQIndex]: e.target.value,
                          }))
                        }
                        placeholder={
                          currentStage.category === 'maternelle'
                            ? 'Écris le chiffre ou le mot juste...'
                            : 'Saisissez votre résultat précis ou votre explication courte...'
                        }
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]"
                        autoFocus
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <ProtectedTextCanvas text={currentItem.q.question} fontSize={15} />
                    <div className="space-y-2.5 pt-1">
                      {currentItem.q.options.map((opt, optIdx) => {
                        const isSelected = userAnswers[currentQIndex] === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => handleSelectOption(optIdx)}
                            className={`w-full text-left p-3.5 rounded-lg text-xs font-medium transition-all border cursor-pointer ${
                              isSelected
                                ? 'bg-[#0F4C81] text-white border-[#0F4C81] dark:bg-[#38BDF8] dark:text-[#0B111B] dark:border-[#38BDF8]'
                                : 'bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81]/60'
                            }`}
                          >
                            <span className="font-mono font-bold mr-2">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Avancement strict sans retour arrière
                </div>
                <button
                  type="button"
                  onClick={handleNextOrSubmit}
                  disabled={!canProceed}
                  className={`px-5 py-2.5 text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer ${
                    currentQIndex < examItems.length - 1
                      ? 'bg-[#0F4C81] hover:bg-[#0B3B66]'
                      : 'bg-[#047857] hover:bg-[#065F46]'
                  }`}
                >
                  {currentQIndex < examItems.length - 1
                    ? 'Épreuve suivante →'
                    : 'Soumettre mon évaluation'}
                </button>
              </div>
              </>
              )}
            </div>
          ) : (
            <div className="py-3 text-center space-y-5">
              <div
                className={`w-20 h-20 mx-auto rounded-xl flex items-center justify-center text-2xl font-mono font-bold border tabular-nums ${
                  passed
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                    : 'bg-amber-50 dark:bg-amber-950/60 text-[#B45309] dark:text-amber-300 border-amber-300 dark:border-amber-700'
                }`}
              >
                {score}%
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center gap-2">
                  {passed ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-[#047857] dark:text-emerald-400" />
                      <span>Maîtrise Confirmée (Mérite ≥ 80%)</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-5 h-5 text-[#B45309] dark:text-amber-400" />
                      <span>Compétences encore insuffisantes (&lt; 80%)</span>
                    </>
                  )}
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto leading-relaxed">
                  {passed
                    ? juryRequiredAndPending
                      ? 'Écrit, saisie manuelle, matrice visuelle et audit réussis ! Validez maintenant votre Soutenance Orale devant le Jury en direct.'
                      : `Félicitations ! Vous obtenez « ${currentStage.milestoneTitle} » et accédez à : ${nextStage.title}. Consultez la correction complète ci-dessous avant d’entrer.`
                    : 'La montée de classe exige des bases solides (minimum 80%). Anti-triche actif : toutes les questions affichées dans cette correction sont bannies de votre prochaine tentative.'}
                </p>
              </div>

              {renderReviewList(reviewEntries)}

              <div className="pt-2 flex flex-wrap justify-center gap-3">
                {passed && !juryRequiredAndPending ? (
                  <button
                    type="button"
                    disabled={isNextStageAlreadyUnlocked}
                    onClick={() => {
                      if (isNextStageAlreadyUnlocked) return;
                      onPassExam();
                      onClose();
                    }}
                    className="px-6 py-3 bg-[#047857] hover:bg-[#065F46] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
                  >
                    <span>
                      {isNextStageAlreadyUnlocked
                        ? 'Palier déjà validé (verrouillé)'
                        : `Entrer en ${nextStage.title}`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : passed && juryRequiredAndPending && onOpenJury ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenJury();
                    }}
                    className="px-6 py-3 bg-[#0F4C81] hover:bg-[#0B3B66] text-white text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
                  >
                    <Users className="w-4 h-4" />
                    <span>Passer la Soutenance Orale devant le Jury</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAttemptSeed((s) => s + 1);
                      setExamSubmitted(false);
                      setUserAnswers({});
                      setManualInputs({});
                      setReviewEntries([]);
                      setCurrentQIndex(0);
                      setSecondsLeft(defaultTimeLimit);
                    }}
                    className="px-6 py-3 bg-[#0F4C81] hover:bg-[#0B3B66] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Tirer une toute nouvelle série (anti-triche)</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
