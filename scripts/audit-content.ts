import fs from 'node:fs';
import path from 'node:path';
import { ACADEMIC_STAGES } from '../src/data/curriculumData';
import { WEALTH_MASTERY_TRACK } from '../src/data/wealthMasteryTrack';
import { generateDetailedExerciseSuite } from '../src/utils/exerciseBankGenerator';
import { generateVariableExercises } from '../src/utils/variableExercises';
import { getDetailedLectureNotes } from '../src/utils/lectureNotesProvider';

interface BankStats {
  bankName: string;
  totalQuestions: number;
  positionCounts: Record<number, number>;
  positionPct: Record<string, number>;
  optionCountDistribution: Record<number, number>;
  multiSelectCount: number;
  missingExplanationCount: number;
  longestIsCorrectCount: number;
  longestIsCorrectPct: number;
  absurdOrAllOfAboveCount: number;
}

interface StageStats {
  stageId: string;
  order: number;
  title: string;
  category: string;
  coursesCount: number;
  sessionsCount: number;
  staticQuestionsCount: number;
  distinctExerciseTypes: string[];
  avgStemWords: number;
  vocabularySize: number;
  longestOptionBiasPct: number;
}

interface PairSimilarity {
  stageA: string;
  stageB: string;
  adjacent: boolean;
  stemJaccard: number;
  lectureNotesJaccard: number;
  generatedExerciseJaccard: number;
  exactDuplicateStems: number;
  flaggedOver035: boolean;
}

function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

function wordTrigrams(text: string): Set<string> {
  const words = normalizeWords(text);
  const trigrams = new Set<string>();
  if (words.length < 3) {
    if (words.length > 0) trigrams.add(words.join(' '));
    return trigrams;
  }
  for (let i = 0; i <= words.length - 3; i++) {
    trigrams.add(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
  }
  return trigrams;
}

function jaccard(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 && setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : Math.round((intersection / union) * 1000) / 1000;
}

function createEmptyBank(bankName: string): BankStats {
  return {
    bankName,
    totalQuestions: 0,
    positionCounts: {},
    positionPct: {},
    optionCountDistribution: {},
    multiSelectCount: 0,
    missingExplanationCount: 0,
    longestIsCorrectCount: 0,
    longestIsCorrectPct: 0,
    absurdOrAllOfAboveCount: 0,
  };
}

function recordMcq(
  bank: BankStats,
  options: string[],
  correctIndex: number,
  explanation?: string
) {
  bank.totalQuestions++;
  bank.positionCounts[correctIndex] = (bank.positionCounts[correctIndex] || 0) + 1;
  bank.optionCountDistribution[options.length] =
    (bank.optionCountDistribution[options.length] || 0) + 1;
  if (!explanation || explanation.trim().length < 12) {
    bank.missingExplanationCount++;
  }
  if (options.length > 1 && correctIndex >= 0 && correctIndex < options.length) {
    const lengths = options.map((o) => o.trim().length);
    const maxLen = Math.max(...lengths);
    const correctLen = lengths[correctIndex];
    const otherMax = Math.max(...lengths.filter((_, idx) => idx !== correctIndex));
    if (correctLen === maxLen && correctLen > otherMax) {
      bank.longestIsCorrectCount++;
    }
    const lowerOpts = options.map((o) => o.toLowerCase());
    if (
      lowerOpts.some(
        (o) =>
          o.includes('toutes les réponses') ||
          o.includes('aucune de ces réponses') ||
          o.includes('ne rien faire') ||
          o.includes('parce que oui')
      )
    ) {
      bank.absurdOrAllOfAboveCount++;
    }
  }
}

function finalizeBank(bank: BankStats): BankStats {
  for (const [pos, count] of Object.entries(bank.positionCounts)) {
    bank.positionPct[pos] =
      bank.totalQuestions > 0 ? Math.round((count / bank.totalQuestions) * 1000) / 10 : 0;
  }
  bank.longestIsCorrectPct =
    bank.totalQuestions > 0
      ? Math.round((bank.longestIsCorrectCount / bank.totalQuestions) * 1000) / 10
      : 0;
  return bank;
}

function analyzeServerPrompts(): Array<{
  line: number;
  endpointOrContext: string;
  usesLevelProfile: boolean;
  promptSnippet: string;
}> {
  const serverPath = path.resolve(process.cwd(), 'server.ts');
  if (!fs.existsSync(serverPath)) return [];
  const lines = fs.readFileSync(serverPath, 'utf-8').split('\n');
  const findings: Array<{
    line: number;
    endpointOrContext: string;
    usesLevelProfile: boolean;
    promptSnippet: string;
  }> = [];

  let currentRoute = 'top-level';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const routeMatch = line.match(/app\.(post|get)\(['"`]([^'"`]+)['"`]/);
    if (routeMatch) {
      currentRoute = `${routeMatch[1].toUpperCase()} ${routeMatch[2]}`;
    }
    if (
      line.includes('ai.models.generateContent') ||
      line.includes('ai.interactions.create')
    ) {
      const windowText = lines.slice(Math.max(0, i - 25), Math.min(lines.length, i + 10)).join(' ');
      const usesLevelProfile =
        windowText.includes('LevelProfile') ||
        windowText.includes('maxWordsPerInstruction') ||
        windowText.includes('allowedItemTypes') ||
        windowText.includes('lexicon');
      const snippet = lines
        .slice(Math.max(0, i - 8), i + 1)
        .join(' ')
        .replace(/\s+/g, ' ')
        .slice(0, 180);
      findings.push({
        line: i + 1,
        endpointOrContext: currentRoute,
        usesLevelProfile,
        promptSnippet: snippet,
      });
    }
  }
  return findings;
}

function main() {
  const sessionChecksBank = createEmptyBank('session_checks');
  const courseQuizzesBank = createEmptyBank('course_quizzes');
  const passageExamsBank = createEmptyBank('passage_exams');
  const drillGeneratorBank = createEmptyBank('exercise_bank_generator');
  const wealthDrillsBank = createEmptyBank('wealth_mastery_drills');
  const variableGenBank = createEmptyBank('variable_exercises');

  const stageStats: StageStats[] = [];
  const stageStemSets = new Map<string, Set<string>>();
  const stageTrigrams = new Map<string, Set<string>>();
  const stageLectureTrigrams = new Map<string, Set<string>>();
  const stageGenExerciseTrigrams = new Map<string, Set<string>>();

  for (const stage of ACADEMIC_STAGES) {
    const stageBank = createEmptyBank(stage.id);
    const stems: string[] = [];
    const lectureTexts: string[] = [];
    const genExTexts: string[] = [];
    const vocab = new Set<string>();
    const exerciseTypes = new Set<string>();
    let sessionsCount = 0;

    for (const course of stage.courses) {
      if (course.practiceScenario) {
        exerciseTypes.add(`practice_${course.practiceScenario.inputType}`);
        stems.push(course.practiceScenario.taskPrompt);
      }
      for (const session of course.sessions) {
        sessionsCount++;
        exerciseTypes.add('session_check_qcm');
        stems.push(session.checkQuestion);
        recordMcq(
          sessionChecksBank,
          session.checkOptions,
          session.correctIndex,
          session.checkExplanation
        );
        recordMcq(
          stageBank,
          session.checkOptions,
          session.correctIndex,
          session.checkExplanation
        );
        for (const w of normalizeWords(
          `${session.title} ${session.objective} ${session.lessonBody} ${session.checkQuestion}`
        )) {
          vocab.add(w);
        }

        const { notes } = getDetailedLectureNotes(course, session, stage, 0);
        lectureTexts.push(
          `${notes.introduction} ${notes.sections.map((s) => `${s.title} ${s.content}`).join(' ')}`
        );

        const drills = generateDetailedExerciseSuite(course, session, stage, 0);
        for (const d of drills) {
          exerciseTypes.add(`drill_${d.type}`);
          genExTexts.push(`${d.question} ${d.options.join(' ')}`);
          recordMcq(drillGeneratorBank, d.options, d.correctIndex, d.explanation);
        }
      }

      for (const q of course.quizQuestions) {
        exerciseTypes.add('course_quiz_qcm');
        stems.push(q.question);
        recordMcq(courseQuizzesBank, q.options, q.correctIndex, q.explanation);
        recordMcq(stageBank, q.options, q.correctIndex, q.explanation);
      }
    }

    for (const pq of stage.passageExamQuestions) {
      exerciseTypes.add('passage_exam_qcm');
      stems.push(pq.question);
      recordMcq(passageExamsBank, pq.options, pq.correctIndex, pq.explanation);
      recordMcq(stageBank, pq.options, pq.correctIndex, pq.explanation);
    }

    // Sample variable exercises for this stage
    const sampleCourse = stage.courses[0];
    const sampleSession = sampleCourse?.sessions[0];
    if (sampleCourse && sampleSession) {
      const vxs = generateVariableExercises({
        course: sampleCourse,
        session: sampleSession,
        stage,
        seed: 42,
        count: 4,
      });
      for (const vx of vxs) {
        exerciseTypes.add(`variable_${vx.type}`);
        genExTexts.push(`${vx.question} ${vx.options.join(' ')}`);
        recordMcq(variableGenBank, vx.options, vx.correctIndex, vx.explanation);
      }
    }

    finalizeBank(stageBank);

    const stemSet = new Set(stems.map((s) => s.trim().toLowerCase()));
    stageStemSets.set(stage.id, stemSet);

    const combinedStemText = stems.join(' ');
    const trigramSet = wordTrigrams(combinedStemText);
    stageTrigrams.set(stage.id, trigramSet);

    stageLectureTrigrams.set(stage.id, wordTrigrams(lectureTexts.join(' ')));
    stageGenExerciseTrigrams.set(stage.id, wordTrigrams(genExTexts.join(' ')));

    const totalStemWords = stems.reduce((acc, s) => acc + normalizeWords(s).length, 0);

    stageStats.push({
      stageId: stage.id,
      order: stage.order,
      title: stage.title,
      category: stage.category,
      coursesCount: stage.courses.length,
      sessionsCount,
      staticQuestionsCount: stageBank.totalQuestions,
      distinctExerciseTypes: Array.from(exerciseTypes).sort(),
      avgStemWords: stems.length > 0 ? Math.round((totalStemWords / stems.length) * 10) / 10 : 0,
      vocabularySize: vocab.size,
      longestOptionBiasPct: stageBank.longestIsCorrectPct,
    });
  }

  // Wealth Mastery Track drills
  for (const mod of WEALTH_MASTERY_TRACK) {
    for (const d of mod.prepTraining.drills) {
      recordMcq(wealthDrillsBank, d.options, d.correctIndex, d.explanation);
    }
  }

  // Adjacent and high-overlap stage comparisons
  const sortedStages = [...ACADEMIC_STAGES].sort((a, b) => a.order - b.order);
  const similarities: PairSimilarity[] = [];
  for (let i = 0; i < sortedStages.length; i++) {
    for (let j = i + 1; j < sortedStages.length; j++) {
      const a = sortedStages[i];
      const b = sortedStages[j];
      const adjacent = j === i + 1;
      const stemJaccard = jaccard(
        stageTrigrams.get(a.id) || new Set(),
        stageTrigrams.get(b.id) || new Set()
      );
      const lectureNotesJaccard = jaccard(
        stageLectureTrigrams.get(a.id) || new Set(),
        stageLectureTrigrams.get(b.id) || new Set()
      );
      const generatedExerciseJaccard = jaccard(
        stageGenExerciseTrigrams.get(a.id) || new Set(),
        stageGenExerciseTrigrams.get(b.id) || new Set()
      );

      const stemsA = stageStemSets.get(a.id) || new Set();
      const stemsB = stageStemSets.get(b.id) || new Set();
      let exactDuplicateStems = 0;
      for (const s of stemsA) {
        if (stemsB.has(s)) exactDuplicateStems++;
      }

      const flaggedOver035 =
        stemJaccard > 0.35 || lectureNotesJaccard > 0.35 || generatedExerciseJaccard > 0.35;

      if (adjacent || flaggedOver035 || exactDuplicateStems > 0) {
        similarities.push({
          stageA: a.id,
          stageB: b.id,
          adjacent,
          stemJaccard,
          lectureNotesJaccard,
          generatedExerciseJaccard,
          exactDuplicateStems,
          flaggedOver035,
        });
      }
    }
  }

  const aiPrompts = analyzeServerPrompts();

  const report = {
    generatedAt: new Date().toISOString(),
    summary: {
      totalStages: ACADEMIC_STAGES.length,
      totalStaticMcqs:
        sessionChecksBank.totalQuestions +
        courseQuizzesBank.totalQuestions +
        passageExamsBank.totalQuestions,
      flaggedStagePairsOver035: similarities.filter((s) => s.flaggedOver035).length,
      adjacentPairsFlagged: similarities.filter((s) => s.adjacent && s.flaggedOver035).length,
      aiCallsTotal: aiPrompts.length,
      aiCallsWithLevelProfile: aiPrompts.filter((p) => p.usesLevelProfile).length,
    },
    banks: [
      finalizeBank(sessionChecksBank),
      finalizeBank(courseQuizzesBank),
      finalizeBank(passageExamsBank),
      finalizeBank(drillGeneratorBank),
      finalizeBank(wealthDrillsBank),
      finalizeBank(variableGenBank),
    ],
    stages: stageStats,
    similarities,
    aiPrompts,
  };

  const outPath = path.resolve(process.cwd(), 'audit-report.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf-8');

  console.log('=== AUDIT CONTENU AEHS (PHASE 0) ===');
  console.log(`Paliers audités : ${report.summary.totalStages}`);
  console.log(`Total QCM statiques (checks + quiz + passage) : ${report.summary.totalStaticMcqs}`);
  for (const b of report.banks) {
    const posStr = Object.entries(b.positionPct)
      .map(([k, v]) => `pos${k}:${v}%`)
      .join(', ');
    console.log(
      `[Banque ${b.bankName}] n=${b.totalQuestions} | ${posStr} | multi=${b.multiSelectCount} | longestCorrect=${b.longestIsCorrectPct}% | missingExpl=${b.missingExplanationCount}`
    );
  }
  console.log(
    `Paires de paliers flaggées (Jaccard > 0.35 sur énoncés, notes de cours ou générateur) : ${report.summary.flaggedStagePairsOver035} (dont ${report.summary.adjacentPairsFlagged} adjacentes)`
  );
  for (const s of similarities.filter((x) => x.adjacent || x.flaggedOver035).slice(0, 12)) {
    console.log(
      `  - ${s.stageA} vs ${s.stageB} (adj=${s.adjacent}): stemJ=${s.stemJaccard}, notesJ=${s.lectureNotesJaccard}, genExJ=${s.generatedExerciseJaccard}, exactDup=${s.exactDuplicateStems}`
    );
  }
  console.log(
    `Appels IA server.ts : ${report.summary.aiCallsTotal} détectés, dont ${report.summary.aiCallsWithLevelProfile} avec LevelProfile`
  );
  console.log(`Rapport complet écrit dans : ${outPath}`);
}

main();
