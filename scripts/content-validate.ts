import { ACADEMIC_STAGES } from '../src/data/curriculumData';
import { LEVEL_PROFILES, LevelProfileSchema } from '../src/engine/levelProfiles';
import { PositionBag } from '../src/engine/seededRandom';
import { shuffleQuizQuestionWithBag, ItemV2Schema } from '../src/engine/assessmentEngineV2';
import { getDetailedLectureNotes } from '../src/utils/lectureNotesProvider';
import { generateDetailedExerciseSuite } from '../src/utils/exerciseBankGenerator';
import { PARAMETRIC_TEMPLATES, instantiateParametricTemplate } from '../src/engine/parametricTemplates';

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

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : Math.round((inter / union) * 1000) / 1000;
}

function main() {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (ACADEMIC_STAGES.length !== 16) {
    errors.push(`Expected 16 academic stages, found ${ACADEMIC_STAGES.length}`);
  }

  const forbiddenBranding = ['prépa hec', 'hec kinshasa', 'label hec'];
  const stageTrigrams = new Map<string, Set<string>>();
  const stageNoteTrigrams = new Map<string, Set<string>>();

  const sortedStages = [...ACADEMIC_STAGES].sort((a, b) => a.order - b.order);

  for (const stage of sortedStages) {
    const profile = LEVEL_PROFILES[stage.id];
    if (!profile) {
      errors.push(`[${stage.id}] Missing mandatory LevelProfile`);
      continue;
    }

    const parsed = LevelProfileSchema.safeParse(profile);
    if (!parsed.success) {
      errors.push(`[${stage.id}] Invalid LevelProfile schema: ${parsed.error.message}`);
    }

    if (profile.newConceptsMinPct < 70) {
      errors.push(`[${stage.id}] newConceptsMinPct=${profile.newConceptsMinPct} < 70%`);
    }
    if (profile.spiralReviewMaxPct > 30) {
      errors.push(`[${stage.id}] spiralReviewMaxPct=${profile.spiralReviewMaxPct} > 30%`);
    }

    // Check AEHS independence (zero HEC mentions)
    const stageRawLower = JSON.stringify({
      title: stage.title,
      subtitle: stage.subtitle,
      description: stage.description,
      workshop: stage.workshop,
      courses: stage.courses.map((c) => ({ name: c.name, description: c.description })),
      profile,
    }).toLowerCase();
    for (const term of forbiddenBranding) {
      if (stageRawLower.includes(term)) {
        errors.push(`[${stage.id}] Forbidden branding term found: "${term}"`);
      }
    }

    const stems: string[] = [];
    const noteTexts: string[] = [];

    for (const course of stage.courses) {
      for (const session of course.sessions) {
        stems.push(session.checkQuestion);
        if (!session.checkExplanation || session.checkExplanation.trim().length < 10) {
          errors.push(`[${stage.id}/${course.id}/${session.id}] Missing or short checkExplanation`);
        }
        if (session.checkOptions.length < 2) {
          errors.push(`[${stage.id}/${course.id}/${session.id}] Fewer than 2 checkOptions`);
        }
        if (
          session.correctIndex < 0 ||
          session.correctIndex >= session.checkOptions.length
        ) {
          errors.push(`[${stage.id}/${course.id}/${session.id}] Invalid check correctIndex`);
        }
        const { notes } = getDetailedLectureNotes(course, session, stage, 0);
        noteTexts.push(
          `${notes.introduction} ${notes.sections.map((s) => `${s.title} ${s.content}`).join(' ')}`
        );
      }

      course.quizQuestions.forEach((q, idx) => {
        stems.push(q.question);
        if (!q.explanation || q.explanation.trim().length < 8) {
          warnings.push(`[${stage.id}/${course.id}/q${idx}] Short explanation (<8 chars)`);
        }
        if (q.options.length < 2) {
          errors.push(`[${stage.id}/${course.id}/q${idx}] Fewer than 2 quiz options`);
        }
        if (q.correctIndex < 0 || q.correctIndex >= q.options.length) {
          errors.push(`[${stage.id}/${course.id}/q${idx}] Invalid quiz correctIndex`);
        }
      });
    }

    stage.passageExamQuestions.forEach((pq, idx) => {
      stems.push(pq.question);
      if (!pq.explanation || pq.explanation.trim().length < 8) {
        warnings.push(`[${stage.id}/passage/q${idx}] Short passage explanation (<8 chars)`);
      }
      if (pq.correctIndex < 0 || pq.correctIndex >= pq.options.length) {
        errors.push(`[${stage.id}/passage/q${idx}] Invalid passage correctIndex`);
      }
    });

    stageTrigrams.set(stage.id, wordTrigrams(stems.join(' ')));
    stageNoteTrigrams.set(stage.id, wordTrigrams(noteTexts.join(' ')));
  }

  // Adjacent Level Distinctness Score (< 0.35 required)
  for (let i = 0; i < sortedStages.length - 1; i++) {
    const a = sortedStages[i];
    const b = sortedStages[i + 1];
    const stemJ = jaccard(
      stageTrigrams.get(a.id) || new Set(),
      stageTrigrams.get(b.id) || new Set()
    );
    const notesJ = jaccard(
      stageNoteTrigrams.get(a.id) || new Set(),
      stageNoteTrigrams.get(b.id) || new Set()
    );
    if (stemJ >= 0.35) {
      errors.push(
        `Level Distinctness failed on stems: ${a.id} vs ${b.id} Jaccard=${stemJ} (>= 0.35)`
      );
    }
    if (notesJ >= 0.35) {
      errors.push(
        `Level Distinctness failed on lecture notes: ${a.id} vs ${b.id} Jaccard=${notesJ} (>= 0.35)`
      );
    }
  }

  // Verify PositionBag produces balanced distribution across all static 4-option questions (>= 40 items)
  const fourOptionQuestions = sortedStages.flatMap((st) =>
    st.courses.flatMap((c) =>
      c.quizQuestions
        .map((q, idx) => ({ id: `${c.id}_q_${idx}`, q }))
        .filter((x) => x.q.options.length === 4)
    )
  );
  if (fourOptionQuestions.length >= 40) {
    const bag = new PositionBag();
    const counts = [0, 0, 0, 0];
    fourOptionQuestions.forEach((x, idx) => {
      const sh = shuffleQuizQuestionWithBag(x.q, x.id, 'ci_validator', `batch_${idx}`, bag);
      counts[sh.correctIndex]++;
    });
    for (let pos = 0; pos < 4; pos++) {
      const pct = (counts[pos] / fourOptionQuestions.length) * 100;
      if (pct < 17 || pct > 33) {
        errors.push(
          `PositionBag dispersion check failed for pos ${pos}: ${pct.toFixed(1)}% (expected 17%..33%)`
        );
      }
    }
  }

  // Validate parametric templates against ItemV2 Zod schema and ensure distinctness across generated suites for M1/M2/M3 and P1/P2/P3
  let parametricChecked = 0;
  for (const tpl of PARAMETRIC_TEMPLATES) {
    const inst = instantiateParametricTemplate(tpl as never, `ci_check_${tpl.id}`);
    const zodRes = ItemV2Schema.safeParse(inst);
    if (!zodRes.success) {
      errors.push(`Parametric template ${tpl.id} failed Zod validation: ${zodRes.error.message}`);
    }
    parametricChecked++;
  }

  const nonBusinessSimTypes = new Set([
    'general',
    'reading',
    'law_case',
    'math_analysis',
    'survey_stats',
    'bureau_excel',
    'thesis_defense',
  ]);
  const normalizeOpt = (t: string) =>
    t
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u00a0\u202f\u2009]/g, ' ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  const bandSuiteTrigrams = new Map<string, Set<string>>();
  let validatedSuiteCount = 0;
  for (const st of sortedStages) {
    const firstCourse = st.courses[0];
    const firstSession = firstCourse?.sessions[0];
    if (firstCourse && firstSession) {
      const suite = generateDetailedExerciseSuite(firstCourse, firstSession, st, 0, st.courses, []);
      bandSuiteTrigrams.set(
        st.id,
        wordTrigrams(suite.map((e) => `${e.question} ${e.options.join(' ')}`).join(' '))
      );
    }

    for (const c of st.courses) {
      for (const s of c.sessions) {
        for (const seed of [0, 1, 2]) {
          const suite = generateDetailedExerciseSuite(c, s, st, seed, st.courses, []);
          validatedSuiteCount++;
          if (suite.length !== 6) {
            errors.push(`[${st.id}/${c.id}/${s.id}/b${seed}] Expected 6 exercises, got ${suite.length}`);
          }
          let hasTfJust = false;
          for (const ex of suite) {
            if (ex.correctIndex < 0 || ex.correctIndex >= ex.options.length) {
              errors.push(`[${st.id}/${c.id}/${s.id}/${ex.id}] Out-of-bounds correctIndex=${ex.correctIndex}`);
            }
            const seen = new Set<string>();
            for (const o of ex.options) {
              const norm = normalizeOpt(o);
              if (seen.has(norm)) {
                errors.push(`[${st.id}/${c.id}/${s.id}/${ex.id}] Duplicate option "${o}"`);
              }
              seen.add(norm);
            }
            if (ex.itemFormat === 'tf_just') {
              hasTfJust = true;
              const jList = ex.tfJust?.justifications || [];
              const okCount = jList.filter((j) => j.correct).length;
              if (jList.length < 2 || okCount !== 1) {
                errors.push(`[${st.id}/${c.id}/${s.id}/${ex.id}] Invalid tf_just justifications (count=${jList.length}, correct=${okCount})`);
              }
            }
            if (
              st.category !== 'maternelle' &&
              st.category !== 'primaire' &&
              nonBusinessSimTypes.has(c.simType)
            ) {
              const hay = `${ex.question} ${ex.options.join(' ')}`.toLowerCase();
              if (hay.includes('mobile money') || hay.includes('chambres froides') || hay.includes('tva rdc 16')) {
                errors.push(`[${st.id}/${c.id}/${s.id}/${ex.id}] Finance/ops leakage into ${c.simType}`);
              }
            }
          }
          if (!hasTfJust) {
            errors.push(`[${st.id}/${c.id}/${s.id}/b${seed}] Missing tf_just exercise`);
          }
        }
      }
    }
  }
  for (const [idA, idB] of [
    ['stage_m1', 'stage_m2'],
    ['stage_m2', 'stage_m3'],
    ['stage_p1', 'stage_p2'],
    ['stage_p2', 'stage_p3'],
  ]) {
    const j = jaccard(bandSuiteTrigrams.get(idA) || new Set(), bandSuiteTrigrams.get(idB) || new Set());
    if (j >= 0.35) {
      errors.push(`Generated suite distinctness failed: ${idA} vs ${idB} Jaccard=${j} (>= 0.35)`);
    }
  }

  console.log('=== VALIDATION CONTENU AEHS (content:validate) ===');
  console.log(`Paliers validés : ${sortedStages.length}`);
  console.log(`Séries d'exercices vérifiées (seeds 0..2) : ${validatedSuiteCount}`);
  console.log(`Questions 4-options testées au PositionBag : ${fourOptionQuestions.length}`);
  console.log(`Modèles paramétriques validés (Zod) : ${parametricChecked}`);
  console.log(`Avertissements : ${warnings.length}`);
  warnings.slice(0, 10).forEach((w) => console.log(`  WARN: ${w}`));
  console.log(`Erreurs bloquantes : ${errors.length}`);
  errors.forEach((e) => console.error(`  ERR: ${e}`));

  if (errors.length > 0) {
    process.exit(1);
  }
}

main();
