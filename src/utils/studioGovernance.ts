export type StudioSubTab =
  | 'ai_quotas'
  | 'books_to_skills'
  | 'orchestration'
  | 'code_review_rules'
  | 'perf_pages'
  | 'integrity_evidence';

export interface BookSkillGlossaryItem {
  term: string;
  definition: string;
}

export interface BookSkillQuizItem {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface BookSkillChapter {
  index: number;
  title: string;
  excerpt: string;
  wordCount: number;
}

export type BookSkillStatus = 'brouillon' | 'valide' | 'archive';

export interface BookSkillRecord {
  id: string;
  title: string;
  author: string;
  sourceName: string;
  chapterCount: number;
  charCount: number;
  summary: string;
  keyConcepts: string[];
  glossary: BookSkillGlossaryItem[];
  chapters: BookSkillChapter[];
  quiz: BookSkillQuizItem[];
  rulesVersion: string;
  modeUsed: 'local' | 'ai_enriched';
  securityFlagged: boolean;
  securityPatterns: string[];
  status: BookSkillStatus;
  createdBy: string;
  updatedAtIso: string;
}

export type AnalysisReportKind = 'performance' | 'pages' | 'code_review' | 'rules';
export type FindingSeverity = 'nominal' | 'warning' | 'critical';

export interface AnalysisFinding {
  severity: FindingSeverity;
  target: string;
  detail: string;
  recommendation: string;
  metric?: string;
}

export interface AnalysisReportRecord {
  id: string;
  kind: AnalysisReportKind;
  author: string;
  createdAtIso: string;
  summary: string;
  findings: AnalysisFinding[];
}

export type AgentOrchestrationTaskType =
  | 'course_audit'
  | 'ohada_check'
  | 'quiz_design'
  | 'summary_check';

export interface AgentRuleCheckResult {
  ruleId: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface AgentExecutionStep {
  agentRole: 'Analyseur' | 'Vérificateur de règles' | 'Rédacteur' | 'Auditeur';
  durationMs: number;
  sourceCited: string;
  providerOrCache: string;
  passed: boolean;
  summary: string;
  ruleChecks?: AgentRuleCheckResult[];
}

export interface AgentTraceRecord {
  id: string;
  taskType: AgentOrchestrationTaskType;
  taskTitle: string;
  rulesChecked: string[];
  steps: AgentExecutionStep[];
  finalOutput: string;
  createdAtIso: string;
  author: string;
  modeUsed: 'local' | 'ai_enriched';
}

export interface WorkingRuleItem {
  id: string;
  category: 'Architecture' | 'Sécurité & RBAC' | 'Quotas & Données' | 'Performance' | 'Qualité Pédagogique';
  title: string;
  rule: string;
  verification: string;
}

export const AEHS_STUDIO_RULES_VERSION = 'aehs-rules-2027.1';

export const AEHS_WORKING_RULES: WorkingRuleItem[] = [
  {
    id: 'R-ARCH-01',
    category: 'Architecture',
    title: 'Chargement différé sécurisé',
    rule: 'Tout module lourd, hub ou modale secondaire doit être chargé via lazyWithRetry et encapsulé dans SafeLazyBoundary avec bouton de sortie.',
    verification: 'Vérifier l’absence de React.Suspense nu sans limite d’erreur ni reprise sur lenteur.',
  },
  {
    id: 'R-ARCH-02',
    category: 'Architecture',
    title: 'Isolation stricte des scènes 3D',
    rule: 'La scène WebGL Three.js reste exclusivement réservée au plateau Demi-finale et Finale de Questions pour un Champion.',
    verification: 'Contrôler qu’aucun autre quiz, examen ou diagnostic n’importe QuizInteractive3DStage.',
  },
  {
    id: 'R-SEC-01',
    category: 'Sécurité & RBAC',
    title: 'Clés et appels IA côté serveur uniquement',
    rule: 'Aucun appel direct au SDK @google/genai depuis le navigateur et aucune clé privée dans le code client.',
    verification: 'Toutes les routes IA passent par /api/* avec vérification du jeton Firebase et nettoyage de sortie.',
  },
  {
    id: 'R-SEC-02',
    category: 'Sécurité & RBAC',
    title: 'Isolation anti-injection des documents',
    rule: 'Tout texte importé (livre, docx, note externe) est inspecté et isolé en tant que donnée non fiable avant toute analyse IA.',
    verification: 'Exécuter inspectAndIsolateUntrustedDocument avant chaque soumission serveur.',
  },
  {
    id: 'R-SEC-03',
    category: 'Sécurité & RBAC',
    title: 'Accès Studio réservé Admin & Créateurs',
    rule: 'Les outils de suivi des quotas, conversion de livres et revues sont strictement réservés aux administrateurs et créateurs vérifiés.',
    verification: 'Double garde : vérification serveur (403) et règles Firestore dédiées.',
  },
  {
    id: 'R-DATA-01',
    category: 'Quotas & Données',
    title: 'Requêtes Firestore bornées et cache prioritaire',
    rule: 'Chaque requête Firestore de liste doit porter un limit() explicite (≤ 25 sur le Studio, ≤ 100 ailleurs). Pas d’onSnapshot permanent sur les listes communautaires.',
    verification: 'Utiliser getDocs ponctuel au chargement et réserver onSnapshot aux vues actives ouvertes.',
  },
  {
    id: 'R-DATA-02',
    category: 'Quotas & Données',
    title: 'Pas de texte intégral géant ni base64 en base',
    rule: 'Les textes bruts des livres restent en stockage local sur l’appareil ; Firestore ne reçoit que les résumés compacts, chapitres courts et métadonnées.',
    verification: 'Validation stricte maxLength dans les règles Firestore et dans la couche client.',
  },
  {
    id: 'R-PERF-01',
    category: 'Performance',
    title: 'Préchargement PWA léger (< 1 Mo)',
    rule: 'Workbox ne précharge que la coquille de l’application (index, manifeste, icônes). Les bundles JS/CSS et images sont mis en cache à la demande.',
    verification: 'Contrôler le résultat de build PWA : taille précachée cible ≤ 1 Mo.',
  },
  {
    id: 'R-PERF-02',
    category: 'Performance',
    title: 'Protection des quotas IA par cache et plafond',
    rule: 'Toute requête identique non personnelle passe par le cache sémantique ; chaque utilisateur est soumis à un plafond journalier traçable.',
    verification: 'Consulter régulièrement le tableau de bord Quotas IA par utilisateur.',
  },
  {
    id: 'R-PED-01',
    category: 'Qualité Pédagogique',
    title: 'Validation déterministe et équilibre des QCM',
    rule: 'Les calculs comptables/mathématiques ne sont jamais délégués uniquement à un LLM ; les QCM respectent une répartition équilibrée des bonnes réponses.',
    verification: 'Exécuter npm run content:validate et npm run test avant publication.',
  },
];

export interface AppPageInventoryItem {
  id: string;
  label: string;
  category: 'Entrée' | 'Navigation' | 'Hub Académique' | 'Modale / Outil' | 'Administration';
  loadingMode: 'Lazy' | 'Core';
  expectedChunkBudgetKb: number;
  chunkMatchHint: string;
}

export const AEHS_PAGE_INVENTORY: AppPageInventoryItem[] = [
  { id: 'landing', label: 'Page d’accueil (Landing)', category: 'Entrée', loadingMode: 'Lazy', expectedChunkBudgetKb: 100, chunkMatchHint: 'LandingPage' },
  { id: 'onboarding', label: 'Inscription & Profilage', category: 'Entrée', loadingMode: 'Lazy', expectedChunkBudgetKb: 60, chunkMatchHint: 'OnboardingScreen' },
  { id: 'home', label: 'Tableau de bord (Accueil)', category: 'Navigation', loadingMode: 'Lazy', expectedChunkBudgetKb: 140, chunkMatchHint: 'HomeDashboard' },
  { id: 'header', label: 'Barre supérieure', category: 'Navigation', loadingMode: 'Lazy', expectedChunkBudgetKb: 50, chunkMatchHint: 'TopHeader' },
  { id: 'sidebar', label: 'Navigation latérale', category: 'Navigation', loadingMode: 'Lazy', expectedChunkBudgetKb: 40, chunkMatchHint: 'DesktopSidebar' },
  { id: 'study_hub', label: 'Hub Études & Parcours', category: 'Hub Académique', loadingMode: 'Lazy', expectedChunkBudgetKb: 160, chunkMatchHint: 'StudyHubView' },
  { id: 'classroom', label: 'Salle de classe interactive', category: 'Hub Académique', loadingMode: 'Lazy', expectedChunkBudgetKb: 300, chunkMatchHint: 'ClassroomStudio' },
  { id: 'library', label: 'Bibliothèque & Recherche', category: 'Hub Académique', loadingMode: 'Lazy', expectedChunkBudgetKb: 120, chunkMatchHint: 'LibraryAndDocsHub' },
  { id: 'labs', label: 'Laboratoires & Groupes', category: 'Hub Académique', loadingMode: 'Lazy', expectedChunkBudgetKb: 120, chunkMatchHint: 'LabsAndGroupHub' },
  { id: 'challenges', label: 'Défis & Compétitions', category: 'Hub Académique', loadingMode: 'Lazy', expectedChunkBudgetKb: 250, chunkMatchHint: 'ChallengesHub' },
  { id: 'pro_tools', label: 'Outils Pro & Formation', category: 'Hub Académique', loadingMode: 'Lazy', expectedChunkBudgetKb: 180, chunkMatchHint: 'ProfessionalToolsHub' },
  { id: 'training_center', label: 'Centre de Formation A→Z', category: 'Hub Académique', loadingMode: 'Lazy', expectedChunkBudgetKb: 220, chunkMatchHint: 'TrainingCenterHub' },
  { id: 'business_academy', label: 'Business Academy', category: 'Hub Académique', loadingMode: 'Lazy', expectedChunkBudgetKb: 120, chunkMatchHint: 'BusinessAcademyHub' },
  { id: 'enterprise_sim', label: 'Simulateur d’Entreprise', category: 'Hub Académique', loadingMode: 'Lazy', expectedChunkBudgetKb: 190, chunkMatchHint: 'EnterpriseSimulator' },
  { id: 'passport', label: 'Passeport Intégré', category: 'Hub Académique', loadingMode: 'Lazy', expectedChunkBudgetKb: 170, chunkMatchHint: 'IntegratedLearningPassportHub' },
  { id: 'career', label: 'Carrières & Emplois', category: 'Hub Académique', loadingMode: 'Lazy', expectedChunkBudgetKb: 90, chunkMatchHint: 'CareerAndJobsHub' },
  { id: 'diagnostic', label: 'Diagnostic initial', category: 'Modale / Outil', loadingMode: 'Lazy', expectedChunkBudgetKb: 60, chunkMatchHint: 'InitialDiagnosticModal' },
  { id: 'qpuc', label: 'Questions pour un Champion', category: 'Modale / Outil', loadingMode: 'Lazy', expectedChunkBudgetKb: 80, chunkMatchHint: 'QuestionsPourUnChampionModal' },
  { id: 'qpuc_3d', label: 'Plateau 3D QPUC (Demi/Finale)', category: 'Modale / Outil', loadingMode: 'Lazy', expectedChunkBudgetKb: 650, chunkMatchHint: 'QuizInteractive3DStage' },
  { id: 'weekly_quiz', label: 'Quiz hebdomadaire', category: 'Modale / Outil', loadingMode: 'Lazy', expectedChunkBudgetKb: 80, chunkMatchHint: 'WeeklyBrainQuizModal' },
  { id: 'live_jury', label: 'Jury oral en direct', category: 'Modale / Outil', loadingMode: 'Lazy', expectedChunkBudgetKb: 70, chunkMatchHint: 'LiveJuryModal' },
  { id: 'eloquence', label: 'Arène d’Éloquence', category: 'Modale / Outil', loadingMode: 'Lazy', expectedChunkBudgetKb: 60, chunkMatchHint: 'EloquenceArenaModal' },
  { id: 'members', label: 'Annuaire des membres', category: 'Modale / Outil', loadingMode: 'Lazy', expectedChunkBudgetKb: 40, chunkMatchHint: 'MembersDirectoryModal' },
  { id: 'profile', label: 'Profil apprenant', category: 'Modale / Outil', loadingMode: 'Lazy', expectedChunkBudgetKb: 90, chunkMatchHint: 'ProfileModal' },
  { id: 'admin_portal', label: 'Portail d’Administration', category: 'Administration', loadingMode: 'Lazy', expectedChunkBudgetKb: 250, chunkMatchHint: 'AdminCentralPortal' },
  { id: 'admin_studio', label: 'Studio Gouvernance & Perf', category: 'Administration', loadingMode: 'Lazy', expectedChunkBudgetKb: 100, chunkMatchHint: 'AdminStudioPanel' },
];

const STOP_WORDS = new Set([
  'le', 'la', 'les', 'de', 'du', 'des', 'un', 'une', 'et', 'ou', 'en', 'dans', 'pour', 'par', 'sur',
  'avec', 'sans', 'plus', 'moins', 'est', 'sont', 'etre', 'être', 'avoir', 'faire', 'comme', 'qui',
  'que', 'quoi', 'dont', 'mais', 'donc', 'car', 'ni', 'pas', 'ne', 'se', 'ce', 'cet', 'cette', 'ces',
  'son', 'sa', 'ses', 'leur', 'leurs', 'nous', 'vous', 'ils', 'elles', 'elle', 'lui', 'aux', 'au',
  'tout', 'tous', 'toute', 'toutes', 'très', 'tres', 'aussi', 'bien', 'entre', 'vers', 'sous', 'chez',
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'are', 'was', 'were', 'have', 'has', 'not',
  'but', 'can', 'will', 'into', 'about', 'more', 'other', 'such', 'only', 'their', 'which', 'when',
]);

function simpleHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Splits a raw book or document text into chapters, key concepts, glossary definitions,
 * summary, and deterministic QCM questions — completely local (0 AI API calls).
 */
export function parseBookToSkillLocal(params: {
  id?: string;
  title: string;
  author?: string;
  sourceName?: string;
  rawText: string;
  createdBy?: string;
}): BookSkillRecord {
  const cleanText = String(params.rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, ' ')
    .trim();

  const lines = cleanText.split('\n');
  const chapterBuckets: Array<{ title: string; body: string[] }> = [];
  let current: { title: string; body: string[] } = { title: 'Introduction', body: [] };

  const headingRegex = /^(?:#{1,3}\s+(.+)|chapitre\s+\d+[^\n]{0,80}|section\s+\d+[^\n]{0,80}|\d+[.)]\s+[A-ZÉÈÊÀÂÎÔÛÇ][^\n]{3,70})$/i;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (current.body.length > 0 && current.body[current.body.length - 1] !== '') {
        current.body.push('');
      }
      continue;
    }
    if (headingRegex.test(line) && current.body.join(' ').trim().length > 80) {
      chapterBuckets.push(current);
      current = { title: line.replace(/^#{1,3}\s+/, '').slice(0, 90), body: [] };
    } else if (headingRegex.test(line) && current.body.length === 0) {
      current.title = line.replace(/^#{1,3}\s+/, '').slice(0, 90);
    } else {
      current.body.push(line);
    }
  }
  if (current.body.join(' ').trim().length > 0 || chapterBuckets.length === 0) {
    chapterBuckets.push(current);
  }

  // Merge if too many tiny chunks, cap at 12 chapters stored in compact metadata
  const chapters: BookSkillChapter[] = chapterBuckets.slice(0, 12).map((b, idx) => {
    const joined = b.body.join(' ').replace(/\s+/g, ' ').trim();
    const words = joined ? joined.split(/\s+/).length : 0;
    return {
      index: idx + 1,
      title: b.title.slice(0, 90) || `Chapitre ${idx + 1}`,
      excerpt: joined.slice(0, 280),
      wordCount: words,
    };
  });

  // Extract glossary definitions ("Terme : définition" or "X désigne/signifie/est ...")
  const glossary: BookSkillGlossaryItem[] = [];
  const seenTerms = new Set<string>();
  const sentences = cleanText
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s.length <= 280);

  for (const s of sentences) {
    if (glossary.length >= 12) break;
    const colonMatch = s.match(/^([A-ZÉÈÊÀÂÎÔÛÇ][A-Za-zÀ-ÖØ-öø-ÿ0-9\s'-]{2,40})\s*:\s*(.{15,180})$/);
    const verbMatch = !colonMatch
      ? s.match(/^(?:Le |La |L'|Les )?([A-ZÉÈÊÀÂÎÔÛÇa-zà-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ0-9'-]{3,35})\s+(?:est|désigne|signifie|correspond à|permet de)\s+(.{15,180})$/i)
      : null;
    const m = colonMatch || verbMatch;
    if (m) {
      const term = m[1].trim().slice(0, 48);
      const norm = term.toLowerCase();
      if (!seenTerms.has(norm) && !STOP_WORDS.has(norm)) {
        seenTerms.add(norm);
        glossary.push({
          term,
          definition: m[2].trim().slice(0, 200),
        });
      }
    }
  }

  // Extract frequent domain concepts
  const freq = new Map<string, number>();
  const words = cleanText
    .toLowerCase()
    .replace(/[^a-zà-öø-ÿ0-9\s'-]/gi, ' ')
    .split(/\s+/);
  for (const w of words) {
    const token = w.replace(/^['-]+|['-]+$/g, '');
    if (token.length < 4 || STOP_WORDS.has(token) || /^\d+$/.test(token)) continue;
    freq.set(token, (freq.get(token) || 0) + 1);
  }
  const keyConcepts = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([word]) => word.charAt(0).toUpperCase() + word.slice(1));

  // Build deterministic summary from leading informative sentences
  const summaryParts = sentences.slice(0, 3);
  const summary =
    summaryParts.length > 0
      ? summaryParts.join(' ').slice(0, 800)
      : cleanText.slice(0, 500) || 'Contenu vide — veuillez ajouter un texte structuré.';

  // Generate balanced deterministic QCM questions from glossary items
  const quiz: BookSkillQuizItem[] = [];
  const defPool = glossary.map((g) => g.definition);
  for (let i = 0; i < Math.min(6, glossary.length); i++) {
    const target = glossary[i];
    const distractors = defPool.filter((_, idx) => idx !== i).slice(0, 3);
    while (distractors.length < 3) {
      distractors.push(
        `Notion secondaire distincte de ${target.term} (distracteur ${distractors.length + 1})`
      );
    }
    const rawOptions = [target.definition, ...distractors].map((d) => d.slice(0, 130));
    // Deterministic balanced rotation so correct answer spreads across A/B/C/D
    const shift = (i + simpleHash(target.term)) % 4;
    const rotated = rawOptions.map((_, idx) => rawOptions[(idx - shift + 4) % 4]);
    quiz.push({
      id: `q_local_${i + 1}`,
      prompt: `Selon la fiche « ${params.title.slice(0, 50)} », à quoi correspond « ${target.term} » ?`,
      options: rotated,
      correctIndex: shift,
      explanation: `${target.term} : ${target.definition}`,
    });
  }

  return {
    id: params.id || `skill_${Date.now()}_${simpleHash(params.title + cleanText.slice(0, 64)).toString(36).slice(0, 6)}`,
    title: params.title.trim().slice(0, 120) || 'Skill sans titre',
    author: (params.author || 'Auteur non précisé').trim().slice(0, 80),
    sourceName: (params.sourceName || 'texte_colle.txt').trim().slice(0, 100),
    chapterCount: Math.max(1, chapters.length),
    charCount: cleanText.length,
    summary,
    keyConcepts,
    glossary,
    chapters,
    quiz,
    rulesVersion: AEHS_STUDIO_RULES_VERSION,
    modeUsed: 'local',
    securityFlagged: false,
    securityPatterns: [],
    status: 'brouillon',
    createdBy: (params.createdBy || 'admin').slice(0, 80),
    updatedAtIso: new Date().toISOString(),
  };
}

/**
 * Instant local search across converted book skills — ZERO AI API calls!
 */
export function searchBookSkillsLocal(
  skills: BookSkillRecord[],
  queryText: string
): Array<{ skill: BookSkillRecord; matches: string[]; score: number }> {
  const q = queryText.trim().toLowerCase();
  if (!q) {
    return skills.map((skill) => ({ skill, matches: [], score: 0 }));
  }
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length === 0) {
    return skills.map((skill) => ({ skill, matches: [], score: 0 }));
  }

  return skills
    .map((skill) => {
      let score = 0;
      const matches: string[] = [];
      const hayTitle = skill.title.toLowerCase();
      const haySummary = skill.summary.toLowerCase();

      for (const tok of tokens) {
        if (hayTitle.includes(tok)) {
          score += 5;
          matches.push(`Titre : ${skill.title}`);
        }
        if (haySummary.includes(tok)) score += 2;
        for (const c of skill.keyConcepts) {
          if (c.toLowerCase().includes(tok)) {
            score += 3;
            if (!matches.includes(`Concept : ${c}`)) matches.push(`Concept : ${c}`);
          }
        }
        for (const g of skill.glossary) {
          if (g.term.toLowerCase().includes(tok) || g.definition.toLowerCase().includes(tok)) {
            score += 4;
            const snippet = `${g.term} — ${g.definition.slice(0, 90)}`;
            if (!matches.includes(snippet)) matches.push(snippet);
          }
        }
        for (const ch of skill.chapters) {
          if (ch.title.toLowerCase().includes(tok) || ch.excerpt.toLowerCase().includes(tok)) {
            score += 2;
            const snippet = `Ch. ${ch.index} : ${ch.title}`;
            if (!matches.includes(snippet)) matches.push(snippet);
          }
        }
      }
      return { skill, matches: matches.slice(0, 4), score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
}

// --- Bounded localStorage Persistence Helpers ---
const SKILLS_KEY = 'aehs_studio_book_skills_v1';
const REPORTS_KEY = 'aehs_studio_analysis_reports_v1';
const TRACES_KEY = 'aehs_studio_agent_traces_v1';
const FULLTEXT_PREFIX = 'aehs_studio_skill_raw_';

export const STUDIO_LOCAL_LIMITS = {
  maxSkills: 20,
  maxReports: 25,
  maxTraces: 25,
  maxRawTextChars: 120_000,
};

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadLocalBookSkills(): BookSkillRecord[] {
  const rows = safeReadJson<BookSkillRecord[]>(SKILLS_KEY, []);
  return Array.isArray(rows) ? rows.slice(0, STUDIO_LOCAL_LIMITS.maxSkills) : [];
}

export function saveLocalBookSkills(skills: BookSkillRecord[]): boolean {
  return safeWriteJson(SKILLS_KEY, skills.slice(0, STUDIO_LOCAL_LIMITS.maxSkills));
}

export function saveLocalBookSkillRawText(skillId: string, rawText: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(
      `${FULLTEXT_PREFIX}${skillId.slice(0, 80)}`,
      rawText.slice(0, STUDIO_LOCAL_LIMITS.maxRawTextChars)
    );
    return true;
  } catch {
    return false;
  }
}

export function loadLocalAnalysisReports(): AnalysisReportRecord[] {
  const rows = safeReadJson<AnalysisReportRecord[]>(REPORTS_KEY, []);
  return Array.isArray(rows) ? rows.slice(0, STUDIO_LOCAL_LIMITS.maxReports) : [];
}

export function saveLocalAnalysisReports(reports: AnalysisReportRecord[]): boolean {
  return safeWriteJson(REPORTS_KEY, reports.slice(0, STUDIO_LOCAL_LIMITS.maxReports));
}

export function loadLocalAgentTraces(): AgentTraceRecord[] {
  const rows = safeReadJson<AgentTraceRecord[]>(TRACES_KEY, []);
  return Array.isArray(rows) ? rows.slice(0, STUDIO_LOCAL_LIMITS.maxTraces) : [];
}

export function saveLocalAgentTraces(traces: AgentTraceRecord[]): boolean {
  return safeWriteJson(TRACES_KEY, traces.slice(0, STUDIO_LOCAL_LIMITS.maxTraces));
}

/**
 * Collects REAL browser performance metrics and chunk timings via Performance API.
 */
export interface LiveBrowserPerfSnapshot {
  collectedAtIso: string;
  navigation: {
    ttfbMs: number;
    domInteractiveMs: number;
    domContentLoadedMs: number;
    loadEventMs: number;
    transferSizeKb: number;
  };
  loadedJsChunks: Array<{ name: string; transferKb: number; durationMs: number }>;
  slowResources: Array<{ name: string; initiatorType: string; durationMs: number; transferKb: number }>;
  memoryUsedMb: number | null;
  pageCount: number;
  totalLoadedJsKb: number;
}

export function collectLiveBrowserPerf(): LiveBrowserPerfSnapshot {
  const fallback: LiveBrowserPerfSnapshot = {
    collectedAtIso: new Date().toISOString(),
    navigation: { ttfbMs: 0, domInteractiveMs: 0, domContentLoadedMs: 0, loadEventMs: 0, transferSizeKb: 0 },
    loadedJsChunks: [],
    slowResources: [],
    memoryUsedMb: null,
    pageCount: AEHS_PAGE_INVENTORY.length,
    totalLoadedJsKb: 0,
  };
  if (typeof window === 'undefined' || !window.performance) return fallback;

  const navEntries = window.performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  const nav = navEntries[0];
  const resEntries = window.performance.getEntriesByType('resource') as PerformanceResourceTiming[];

  const loadedJsChunks = resEntries
    .filter((r) => /\.js(?:\?|$)/i.test(r.name))
    .map((r) => {
      const parts = r.name.split('/');
      const name = (parts[parts.length - 1] || r.name).split('?')[0].slice(0, 80);
      return {
        name,
        transferKb: Math.round(((r.transferSize || r.encodedBodySize || 0) / 1024) * 10) / 10,
        durationMs: Math.round(r.duration || 0),
      };
    })
    .sort((a, b) => b.transferKb - a.transferKb);

  const slowResources = resEntries
    .filter((r) => (r.duration || 0) >= 250)
    .map((r) => {
      const parts = r.name.split('/');
      return {
        name: (parts[parts.length - 1] || r.name).split('?')[0].slice(0, 90),
        initiatorType: r.initiatorType || 'other',
        durationMs: Math.round(r.duration || 0),
        transferKb: Math.round(((r.transferSize || r.encodedBodySize || 0) / 1024) * 10) / 10,
      };
    })
    .sort((a, b) => b.durationMs - a.durationMs)
    .slice(0, 20);

  const perfMem = (window.performance as unknown as { memory?: { usedJSHeapSize?: number } }).memory;
  const memoryUsedMb =
    perfMem && typeof perfMem.usedJSHeapSize === 'number'
      ? Math.round((perfMem.usedJSHeapSize / (1024 * 1024)) * 10) / 10
      : null;

  const totalLoadedJsKb = Math.round(loadedJsChunks.reduce((s, c) => s + c.transferKb, 0) * 10) / 10;

  return {
    collectedAtIso: new Date().toISOString(),
    navigation: {
      ttfbMs: nav ? Math.round(Math.max(0, nav.responseStart - nav.requestStart)) : 0,
      domInteractiveMs: nav ? Math.round(Math.max(0, nav.domInteractive)) : 0,
      domContentLoadedMs: nav ? Math.round(Math.max(0, nav.domContentLoadedEventEnd)) : 0,
      loadEventMs: nav ? Math.round(Math.max(0, nav.loadEventEnd)) : 0,
      transferSizeKb: nav ? Math.round(((nav.transferSize || 0) / 1024) * 10) / 10 : 0,
    },
    loadedJsChunks: loadedJsChunks.slice(0, 40),
    slowResources,
    memoryUsedMb,
    pageCount: AEHS_PAGE_INVENTORY.length,
    totalLoadedJsKb,
  };
}
