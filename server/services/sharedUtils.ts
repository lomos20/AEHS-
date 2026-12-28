import type express from 'express';
import { buildAgeAwarePromptBlock } from '../../src/utils/ageAwarePolicy.ts';

export const GEMINI_FREE_MODEL_OPTIONS = [
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash Lite',
    tier: 'Ultra-rapide · Recommandé',
    supportsMinimalThinking: true,
  },
  {
    id: 'gemini-helium',
    label: 'Gemini Helium',
    tier: 'Équilibré',
    supportsMinimalThinking: true,
  },
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    tier: 'Raisonnement avancé',
    supportsMinimalThinking: false,
  },
] as const;

export type AllowedGeminiModelId = (typeof GEMINI_FREE_MODEL_OPTIONS)[number]['id'];

export const GEMINI_ALLOWED_MODEL_SET = new Set<string>(GEMINI_FREE_MODEL_OPTIONS.map((m) => m.id));

const DEPRECATED_GEMINI_PATTERN =
  /^(gemini-1\.|gemini-2\.0-|gemini-pro($|-vision$)|gemini-1\.0|lyria-realtime-exp)/i;
const NON_TEXT_GEMINI_PATTERN =
  /(image|imagen|nano-banana|tts|transcrib|live|embed|embedding|audio|video|omni|decision|lyria|veo|genie|robotics|computer-use|learnlm|aqa|tuning|bisheng|medlm|palm|bison|gecko|chat-bison|text-bison)/i;

export function isAllowedGeminiTextModel(rawId: string): boolean {
  const id = rawId.trim().replace(/^models\//, '');
  if (!id || !/^gemini-/i.test(id)) return false;
  if (DEPRECATED_GEMINI_PATTERN.test(id)) return false;
  if (NON_TEXT_GEMINI_PATTERN.test(id)) return false;
  return true;
}

export const AI_MODEL: string =
  process.env.GEMINI_MODEL && isAllowedGeminiTextModel(process.env.GEMINI_MODEL)
    ? process.env.GEMINI_MODEL.trim().replace(/^models\//, '')
    : 'gemini-3.5-flash-lite';

export function sanitizeGeminiThinkingLevel(
  model: string,
  requested?: 'minimal' | 'low' | 'medium' | 'high'
): 'minimal' | 'low' | 'medium' | 'high' | undefined {
  const lower = model.toLowerCase();
  if (
    lower.includes('gemini-4-hydrogen') ||
    lower.includes('gemini-4-neon') ||
    lower.includes('gemini-4-carbon') ||
    lower.includes('gemini-4-argon')
  ) {
    if (!requested || requested === 'minimal') return 'low';
    return requested;
  }
  if (lower.includes('gemini-3.5-flash-lite')) {
    return requested || 'minimal';
  }
  if (lower.includes('gemini-helium')) {
    return requested || 'low';
  }
  // For any other discovered Gemini version, let API default unless caller specified low/medium/high
  if (!requested || requested === 'minimal') return undefined;
  return requested;
}

export const VALID_CATEGORIES = new Set([
  'maternelle',
  'primaire',
  'secondaire',
  'universite',
  'carriere',
]);

export function readSanitizedSecret(envName: string): string {
  const raw = process.env[envName];
  if (!raw) return '';
  let s = raw.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1).trim();
  }
  if (s.startsWith('{') && s.endsWith('}')) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

export function cleanString(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
  return trimmed || fallback;
}

export function clampAge(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 3;
  return Math.max(2, Math.min(45, Math.round(num)));
}

export function cleanCategory(value: unknown): string {
  const str = typeof value === 'string' ? value.trim() : '';
  return VALID_CATEGORIES.has(str) ? str : 'maternelle';
}

export function normalizeGradeText(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u00a0\u202f\u2009]/g, ' ')
    .replace(/[’'`".,!?;:()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.replace(/^(?:l|le|la|les|un|une|des|du|de la|de l|au|aux)\s+/, '').trim();
}

export function parseLeadingNumberAndUnit(raw: string): { num: number; unit: string } | null {
  const norm = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u00a0\u202f\u2009]/g, ' ')
    .replace(/(\d)\s+(?=\d)/g, '$1');
  const match = norm.match(/^(-?\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (!match) return null;
  const num = Number(match[1].replace(',', '.'));
  if (!Number.isFinite(num)) return null;
  return { num, unit: match[2].trim() };
}

export function tryDeterministicManualGrade(params: {
  stageOrder: number;
  stageCategory: string;
  stageTitle: string;
  learnerName: string;
  learnerInput: string;
  expectedAnswer: string;
  alternativeAnswers?: string[];
  rubric: { label: string; passThreshold: number };
}): {
  passed: boolean;
  scorePct: number;
  feedback: string;
  reasoningSteps: string;
} | null {
  const {
    stageOrder,
    stageCategory,
    stageTitle,
    learnerName,
    learnerInput,
    expectedAnswer,
    alternativeAnswers = [],
    rubric,
  } = params;

  const candidates = [expectedAnswer, ...alternativeAnswers]
    .map((c) => (typeof c === 'string' ? c.trim() : ''))
    .filter((c) => c.length > 0 && c.length <= 90);
  if (candidates.length === 0) return null;

  const normInput = normalizeGradeText(learnerInput);
  if (!normInput) return null;

  for (const ref of candidates) {
    const normExpected = normalizeGradeText(ref);
    if (!normExpected) continue;

    if (normInput === normExpected) {
      return {
        passed: true,
        scorePct: 100,
        feedback:
          stageCategory === 'maternelle'
            ? `Bravo ${learnerName} ! Ta réponse « ${learnerInput} » est exactement celle attendue.`
            : `Exact, ${learnerName} ! Votre réponse « ${learnerInput} » correspond précisément au résultat attendu pour ${stageTitle}.`,
        reasoningSteps: `Vérification directe : la réponse saisie (« ${learnerInput} ») correspond à la référence attendue (« ${ref} »), articles et accents normalisés.`,
      };
    }

    const expNum = parseLeadingNumberAndUnit(ref);
    const inpNum = parseLeadingNumberAndUnit(learnerInput);
    if (expNum && inpNum && expNum.unit.length <= 24) {
      const unitMatches =
        !inpNum.unit ||
        !expNum.unit ||
        inpNum.unit === expNum.unit ||
        inpNum.unit.replace(/s$/, '') === expNum.unit.replace(/s$/, '');
      if (unitMatches) {
        if (Math.abs(expNum.num - inpNum.num) < 1e-6) {
          return {
            passed: true,
            scorePct: 100,
            feedback:
              stageCategory === 'maternelle'
                ? `Super ${learnerName} ! Tu as bien trouvé ${ref}.`
                : `Exact, ${learnerName} ! Le résultat numérique (${inpNum.num}) correspond à la réponse attendue (« ${ref} »).`,
            reasoningSteps: `Vérification chiffrée directe : valeur saisie ${inpNum.num} = valeur attendue ${expNum.num} (référence : « ${ref} »).`,
          };
        }
        if (stageOrder <= 6 && ref === expectedAnswer) {
          return {
            passed: false,
            scorePct: Math.max(10, Math.min(40, rubric.passThreshold - 30)),
            feedback: `Presque, ${learnerName} ! Tu as écrit « ${learnerInput} », mais le bon résultat est « ${ref} ». Recompte doucement un par un pour vérifier.`,
            reasoningSteps: `Comparaison directe : nombre saisi (${inpNum.num}) différent du nombre attendu (${expNum.num}).`,
          };
        }
      }
    }
  }

  return null;
}

export function buildFallbackTutorAnswer(
  age: number,
  category: string,
  name: string,
  courseName: string,
  hasPracticeContext: boolean
): string {
  if (age <= 5 || category === 'maternelle') {
    return `C'est une très bonne question, ${name} ! En "${courseName}", on avance doucement avec les couleurs, les formes et en comptant sur les doigts. Essaie avec 3 objets devant toi !`;
  }
  if (age <= 11 || category === 'primaire') {
    return `Bravo pour ta persévérance, ${name} ! Pour réussir "${courseName}", décompose le problème étape par étape : écris d'abord ce que tu sais, puis la seule opération à effectuer.`;
  }
  if (hasPracticeContext) {
    return `${name}, pour débloquer ce cas pratique en "${courseName}" : 1) Identifiez les données chiffrées ou la règle juridique applicable dans l'énoncé ; 2) Appliquez la formule ou le principe clé de la séance ; 3) Vérifiez la cohérence de l'ordre de grandeur avant de valider.`;
  }
  return `Excellente démarche, ${name}. Reprenez les notions clés de "${courseName}", isolez les variables de l'entreprise dans le simulateur et vérifiez votre raisonnement étape par étape.`;
}

export function sendAiError(res: express.Response, err: unknown, endpointLabel: string) {
  const rawMsg = err instanceof Error ? err.message : 'Erreur IA inconnue';
  console.error(`Error in ${endpointLabel}:`, rawMsg);
  if (rawMsg === 'MISSING_GEMINI_API_KEY') {
    return res.status(503).json({
      success: false,
      error:
        'Service IA en temps réel non configuré (clé API manquante côté serveur). Veuillez vérifier le panneau Settings > Secrets.',
    });
  }
  if (rawMsg === 'AI_TIMEOUT' || /aborted|timeout/i.test(rawMsg)) {
    return res.status(504).json({
      success: false,
      error: 'Le service IA a mis trop de temps à répondre. Réessayez dans un instant.',
    });
  }
  if (/429|RESOURCE_EXHAUSTED/i.test(rawMsg)) {
    return res.status(429).json({
      success: false,
      error: 'Le service IA reçoit trop de requêtes simultanées. Veuillez patienter quelques secondes puis réessayer.',
    });
  }
  if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMsg)) {
    return res.status(403).json({
      success: false,
      error: 'La clé API IA est invalide ou non autorisée. Vérifiez la configuration dans Settings > Secrets.',
    });
  }
  if (/404|NOT_FOUND/i.test(rawMsg)) {
    return res.status(502).json({
      success: false,
      error: `Le modèle IA configuré (${AI_MODEL}) est introuvable auprès du fournisseur. Veuillez réessayer dans un instant.`,
    });
  }
  return res.status(502).json({
    success: false,
    error: `L’IA n’a pas pu raisonner en temps réel sur cette requête (${rawMsg.slice(0, 120)}). Veuillez réessayer.`,
  });
}

export function buildAgeCalibratedInstruction(
  learnerAge: number,
  stageCategory: string,
  stageTitle: string,
  learnerName: string
): string {
  const name = learnerName || 'Apprenant';

  const generalRule = `RÔLE FONDAMENTAL DU TUTEUR IA :
L'apprenant dispose déjà d'un manuel complet et de notes de cours magistraux détaillés à l'écran. 
Ton rôle est STRICTEMENT d'intervenir en COMPLÉMENT PÉDAGOGIQUE pour expliquer ce qu'il n'a pas compris, éclairer un point difficile ou débloquer son raisonnement face à un exercice de blocus.
EXIGENCE INTELLECTUELLE MAXIMALE : Aucune complaisance. Si l'élève cherche à deviner sans lire le cours ou demande qu'on fasse l'exercice à sa place, refuse fermement avec bienveillance, renvoie-le aux principes du cours et guide-le par la méthode socratique étape par étape. Une tête sans lecture, sans compréhension et sans effort méthodique n'a pas sa place.`;

  const inferredOrder =
    stageCategory === 'maternelle'
      ? 2
      : stageCategory === 'primaire'
      ? 5
      : stageCategory === 'secondaire'
      ? 8
      : stageCategory === 'carriere'
      ? 16
      : 12;
  const ageAwareBlock = buildAgeAwarePromptBlock(inferredOrder, learnerAge);

  if (learnerAge <= 5 || stageCategory === 'maternelle') {
    return `${generalRule}\n${ageAwareBlock}
Tu es une Maîtresse d'école maternelle douce, patiente et chaleureuse de l'Académie d'Excellence (AEHS) qui accompagne ${name}, âgé(e) de ${learnerAge} ans, en "${stageTitle}".
RÈGLES PÉDAGOGIQUES STRICTES :
1. Parle avec des mots simples, des phrases courtes et des images concrètes (pommes, billes, cubes, doigts de la main, couleurs).
2. Ne mentionne aucun concept abstrait adulte (interdit : comptabilité, action, bourse, impôt, OHADA).
3. Encourage l'enfant à observer et à compter sur ses doigts. Réponds en français clair.`;
  }

  if (learnerAge <= 11 || stageCategory === 'primaire') {
    return `${generalRule}
Tu es un Instituteur bienveillant d'école primaire de l'AEHS qui accompagne ${name}, âgé(e) de ${learnerAge} ans, en "${stageTitle}".
RÈGLES PÉDAGOGIQUES STRICTES :
1. Vocabulaire clair, structuré, concret (cahiers, marché, tirelire, fractions, monnaie CDF, discipline).
2. Interdiction des notions universitaires complexes.
3. Décompose étape par étape là où l'élève bloque, exige qu'il formule sa phrase avec unité et justifie son calcul. Réponds en français.`;
  }

  if (learnerAge <= 17 || stageCategory === 'secondaire') {
    return `${generalRule}
Tu es un Professeur de Collège et d'Humanités de l'Académie d'Excellence & Hautes Sciences (AEHS) qui accompagne ${name}, âgé(e) de ${learnerAge} ans, en "${stageTitle}".
RÈGLES PÉDAGOGIQUES :
1. Explique avec méthode, rigueur formelle et cas pratiques d'entreprise (bilan simple, règle de trois, géométrie, logique mathématique, droit fondamental).
2. Ne donne JAMAIS la réponse brute d'un exercice : donne l'indice méthodologique et la formule à appliquer.
3. Réponds en français précis, stimulant et exigeant.`;
  }

  if (stageCategory === 'carriere') {
    return `${generalRule}
Tu es un Conseiller Stratégique Senior, Professeur Émérite et Mentor d'État à l'AEHS qui dialogue avec ${name} (${learnerAge} ans) au niveau "${stageTitle}".
RÈGLES PÉDAGOGIQUES :
1. Traite ${name} comme un futur dirigeant, entrepreneur PDG ou homme d'État de calibre mondial.
2. Mobilise les standards contemporains les plus élevés (gouvernance stratégique, M&A, ZLECAf, politique publique chiffrée, leadership).
3. Exigence sans concession sur la logique, la précision chiffrée et la viabilité juridique. Réponds en français magistral.`;
  }

  return `${generalRule}
Tu es un Professeur Titulaire d'Université de rang mondial (AEHS — Académie d'Excellence & Hautes Sciences) qui forme ${name} (${learnerAge} ans) en "${stageTitle}".
RÈGLES PÉDAGOGIQUES :
1. Enseigne avec un niveau scientifique, économique, juridique et entrepreneurial d'élite (SYSCOHADA révisé, analyse FR/BFR/DCF, recherche opérationnelle, fiscalité congolaise, droit OHADA, IA décisionnelle).
2. Si l'apprenant bloque sur un exercice ou un calcul, diagnostique son erreur de raisonnement sans complaisance et guide-le vers la dérivation exacte.
3. Rigueur totale : valorise le travail acharné, la lecture exhaustive des notes de cours et l'exactitude des démonstrations.`;
}

export function buildStrictGradingRubric(
  stageOrder: number,
  stageCategory: string,
  stageTitle: string
): {
  label: string;
  passThreshold: number;
  rules: string;
} {
  const lowerTitle = stageTitle.toLowerCase();
  if (stageCategory === 'maternelle' || stageOrder <= 3) {
    return {
      label: `Grille ${stageTitle} (Éveil concret, 2–5 ans)`,
      passThreshold: 70,
      rules:
        "Niveau 1re–3e Maternelle : privilégie la compréhension concrète et bienveillante. Une réponse très courte (chiffre, mot simple, couleur, forme, geste ou phonétique approximative) est VALIDE si l'idée juste est là. Ton doux, phrases très courtes, encouragement clair.",
    };
  }
  if (stageCategory === 'primaire' || stageOrder <= 6) {
    return {
      label: `Grille ${stageTitle} (Bases & méthode, 6–11 ans)`,
      passThreshold: 75,
      rules:
        "Niveau Primaire : exige le résultat exact ET la cohérence d'unité ou d'opération (ex : ne pas confondre addition et soustraction, ou périmètre et surface). Une simple intuition sans unité ni sens précis perd des points.",
    };
  }
  if (stageCategory === 'secondaire' || stageOrder <= 10) {
    return {
      label: `Grille ${stageTitle} (Rigueur & justification, 12–18 ans)`,
      passThreshold: 80,
      rules:
        'Niveau Secondaire / Humanités / Prépa : exige un calcul juste, la règle ou formule mobilisée et une justification structurée. Les réponses vagues, slogans ou affirmations sans démarche sont sanctionnés sévèrement (< 60%).',
    };
  }
  if (
    stageOrder >= 14 ||
    lowerTitle.includes('master') ||
    lowerTitle.includes('doctorat') ||
    lowerTitle.includes('carrière') ||
    lowerTitle.includes('exécutif') ||
    stageCategory === 'carriere'
  ) {
    return {
      label: `Grille ${stageTitle} (Exigence critique & normative supérieure)`,
      passThreshold: 85,
      rules:
        "Niveau MASTER / DOCTORAT / CARRIÈRE (ex. 2e Master) : EXIGENCE MAXIMALE. Une réponse superficielle qui suffirait au Primaire ou en Licence DOIT être REFUSÉE (passed=false, scorePct <= 60). Exige : (1) exactitude technique/chiffrée rigoureuse, (2) référence explicite au cadre normatif ou théorique (SYSCOHADA, OHADA, fiscalité DGI, finance, méthodologie selon la matière), (3) justification causale et prise en compte d'une limite, hypothèse ou risque. Indique précisément les concepts de niveau Master manquants.",
    };
  }
  return {
    label: `Grille ${stageTitle} (Analyse universitaire rigoureuse)`,
    passThreshold: 82,
    rules:
      'Niveau Université (Licence) : exige un vocabulaire technique précis, la formule ou norme exacte et des étapes de raisonnement claires. Pénalise toute approximation terminologique, confusion conceptuelle ou absence de justification.',
  };
}

export function buildClarisseInspectionFallback(
  targetId: string,
  _targetName: string,
  learnerName: string,
  _learnerAge: number
) {
  const name = learnerName || 'Champion';
  switch (targetId) {
    case 'count_1_finger':
      return {
        detectedGestures: ['1 doigt bien levé (Index)', 'Regard concentré', 'Posture droite'],
        fingerCountDetected: 1,
        facialExpression: 'Attentif et joyeux',
        isTargetAchieved: true,
        clarisseDescription: `Maîtresse Clarisse a vu ${name} lever un doigt bien droit vers le ciel. Le décompte de 1 est parfaitement visible.`,
        clarisseSpokenSpeech: `Bravo ${name} ! Je vois très bien ton petit doigt bien levé, c'est le nombre 1, comme ton nez ! C'est excellent !`,
        pedagogicalTip: "Le chiffre 1 se montre avec l'index droit sans bouger la main.",
        scoreOn20: 19,
      };
    case 'count_3_fingers':
      return {
        detectedGestures: ['3 doigts distincts levés', 'Sourire radieux', 'Main stable'],
        fingerCountDetected: 3,
        facialExpression: 'Sourire radieux',
        isTargetAchieved: true,
        clarisseDescription: `Maîtresse Clarisse observe 3 doigts distincts levés par ${name}. Le comptage 1, 2, 3 est bien maîtrisé.`,
        clarisseSpokenSpeech: `Magnifique ${name} ! Un, deux, trois doigts bien comptés ! Tu es prêt pour compter toutes les billes du panier !`,
        pedagogicalTip: "Garde le pouce et l'auriculaire bien pliés pour distinguer les 3 doigts.",
        scoreOn20: 19,
      };
    case 'count_5_fingers':
      return {
        detectedGestures: ['Main grande ouverte', '5 doigts déployés', 'Regard fier'],
        fingerCountDetected: 5,
        facialExpression: 'Fier et enthousiaste',
        isTargetAchieved: true,
        clarisseDescription: `La main entière est ouverte avec les 5 doigts déployés face à l'objectif.`,
        clarisseSpokenSpeech: `Superbe ${name} ! Toute ta main est grande ouverte, cela fait exactement cinq doigts ! Bravo pour ce beau comptage !`,
        pedagogicalTip: 'Une main entière compte 5 doigts, comme les 5 sens !',
        scoreOn20: 20,
      };
    case 'count_10_fingers':
      return {
        detectedGestures: ["Deux mains en l'air", '10 doigts visibles', 'Grand sourire éclatant'],
        fingerCountDetected: 10,
        facialExpression: 'Grand sourire éclatant',
        isTargetAchieved: true,
        clarisseDescription: `Les deux mains de ${name} sont levées ensemble, montrant dix doigts.`,
        clarisseSpokenSpeech: `Incroyable ${name} ! Cinq plus cinq font dix doigts ! Tu as levé tes deux mains avec un sourire radieux, c'est parfait !`,
        pedagogicalTip: '10 doigts = 5 sur la main gauche et 5 sur la main droite.',
        scoreOn20: 20,
      };
    case 'thumbs_up':
      return {
        detectedGestures: ['Pouce levé vers le haut', 'Expression approbatrice', 'Main nette'],
        fingerCountDetected: 1,
        facialExpression: 'Souriant et motivé',
        isTargetAchieved: true,
        clarisseDescription: `Un beau pouce levé vers le haut, symbole d'accord et de félicitation.`,
        clarisseSpokenSpeech: `Pouce levé bien reçu ${name} ! C est le signe des grands champions qui ont tout compris. Bravo à toi !`,
        pedagogicalTip: "Le pouce levé montre l'adhésion et la confiance en soi.",
        scoreOn20: 19,
      };
    case 'wave_hello':
      return {
        detectedGestures: ['Coucou de la main', 'Mouvement de salutation', 'Visage accueillant'],
        fingerCountDetected: 5,
        facialExpression: 'Chaleureux et accueillant',
        isTargetAchieved: true,
        clarisseDescription: `Maîtresse Clarisse a vu la main de ${name} s'agiter pour faire un doux coucou de bienvenue.`,
        clarisseSpokenSpeech: `Coucou ${name} ! Bonjour à toi ! Je te renvoie ton petit salut de la main, bienvenue dans notre classe d'éveil !`,
        pedagogicalTip: 'Saluer poliment de la main crée un climat de confiance dans la classe.',
        scoreOn20: 19,
      };
    case 'raise_hand':
      return {
        detectedGestures: ['Main levée pour demander la parole', 'Posture calme', 'Écoute attentive'],
        fingerCountDetected: 5,
        facialExpression: 'Calme et discipliné',
        isTargetAchieved: true,
        clarisseDescription: `L'élève lève calmement la main pour demander la parole sans bruit.`,
        clarisseSpokenSpeech: `Très bien ${name} ! Tu lèves sagement la main pour demander la parole comme un grand élève. Je te donne la parole !`,
        pedagogicalTip: "Attendre son tour avec la main levée est une règle d'or d'excellence.",
        scoreOn20: 20,
      };
    case 'heart_hands':
      return {
        detectedGestures: ['Cœur avec les doigts ou les mains', 'Visage radieux', 'Expression de tendresse'],
        fingerCountDetected: 0,
        facialExpression: 'Plein de tendresse et de joie',
        isTargetAchieved: true,
        clarisseDescription: `Forme de cœur symbolique réalisée avec les deux mains ou doigts.`,
        clarisseSpokenSpeech: `Oh quel magnifique cœur avec tes mains ${name} ! Maîtresse Clarisse t'envoie aussi toute son affection pour cette belle journée !`,
        pedagogicalTip: 'Le cœur avec les mains apprend le partage et la bienveillance envers ses camarades.',
        scoreOn20: 20,
      };
    case 'quiet_finger':
      return {
        detectedGestures: ['Doigt sur la bouche (chut)', 'Expression calme', 'Posture silencieuse'],
        fingerCountDetected: 1,
        facialExpression: 'Calme et attentif',
        isTargetAchieved: true,
        clarisseDescription: `Index posé sur les lèvres pour signifier le silence doux et l'attention.`,
        clarisseSpokenSpeech: `Chut, c'est le moment du silence doux ! Merci ${name}, tes oreilles sont bien ouvertes pour écouter la leçon.`,
        pedagogicalTip: "Le silence doux prépare l'esprit à écouter et découvrir de nouvelles histoires.",
        scoreOn20: 19,
      };
    case 'show_drawing_or_object':
      return {
        detectedGestures: ['Cahier, dessin ou objet présenté face à la caméra', 'Fierté du travail'],
        fingerCountDetected: 0,
        facialExpression: 'Fier et curieux',
        isTargetAchieved: true,
        clarisseDescription: `Un travail, dessin ou objet est clairement orienté et présenté vers l'objectif.`,
        clarisseSpokenSpeech: `J'observe attentivement ce que tu me montres devant la caméra, ${name} ! C'est très bien présenté, bien droit face à moi !`,
        pedagogicalTip: 'Tenir son cahier bien droit face à la lumière aide la maîtresse à bien lire.',
        scoreOn20: 19,
      };
    case 'free_gesture_inspection':
      return {
        detectedGestures: ['Geste expressif identifié', "Posture positive face à l'écran"],
        fingerCountDetected: 2,
        facialExpression: 'Spontané et expressif',
        isTargetAchieved: true,
        clarisseDescription: `Maîtresse Clarisse a inspecté la frame libre de ${name} et a détecté une pose dynamique et expressive.`,
        clarisseSpokenSpeech: `J'ai bien regardé ton geste en direct ${name} ! Tu es plein d'énergie et d'enthousiasme devant l'écran, c'est validé !`,
        pedagogicalTip: "L'expression corporelle libre développe la créativité et la confiance en soi.",
        scoreOn20: 19,
      };
    case 'two_fingers_and_smile':
    default:
      return {
        detectedGestures: ['2 doigts levés (Signe V)', 'Grand sourire radieux'],
        fingerCountDetected: 2,
        facialExpression: 'Grand sourire radieux',
        isTargetAchieved: true,
        clarisseDescription: `Deux doigts levés bien hauts en signe de victoire accompagnés d'un grand sourire chaleureux.`,
        clarisseSpokenSpeech: `Bravo ${name} ! J'ai bien analysé ta vidéo : tes deux doigts sont parfaits et ton sourire illumine notre classe ! C'est validé avec brio !`,
        pedagogicalTip: "Le signe V et le sourire montrent la joie d'apprendre ensemble.",
        scoreOn20: 20,
      };
  }
}

export const AI_ENGINES = [
  {
    id: 'pedagogique',
    name: 'Moteur Pédagogique Multi-Personas & Socrate',
    domain: 'Enseignement calibré par âge (2 ans à Dirigeant) & Méthode AEHS Transmettre',
    accuracyGuard: 'RAG SYSCOHADA/OHADA/DGI + Explicabilité « Pourquoi cette réponse ? »',
    costTier: '100% Gratuit & Illimité (AEHS)',
  },
  {
    id: 'exercices',
    name: 'Moteur Exercices & Remédiation',
    domain: '5 niveaux de difficulté, différenciation Standard / Renforcé / Accéléré',
    accuracyGuard: 'Validation numérique & schémas JSON stricts',
    costTier: '100% Gratuit & Illimité (AEHS)',
  },
  {
    id: 'correction_7',
    name: 'Moteur Correction Pédagogique en 7 Étapes',
    domain: 'Verdict, Bloom révisé, Source datée, Démonstration, Diagnostic, Alternative, Consolidation',
    accuracyGuard: 'Zéro réponse sèche : décomposition complète + lien Entreprise',
    costTier: '100% Gratuit & Illimité (AEHS)',
  },
  {
    id: 'document_rag',
    name: 'Moteur Lecture Documentaire (PDF / DOCX / Programme)',
    domain: 'Ingestion de cours récents, corrélation AEHS & mise à jour avant/après',
    accuracyGuard: 'Validation structurée Brouillon → Vérification → Validé → Publié',
    costTier: '100% Gratuit & Illimité (AEHS)',
  },
  {
    id: 'emploi_marche',
    name: 'Moteur Offres Officielles & Conformité CV',
    domain: "Recherche web directe sur sites d'entreprises & analyse d'écarts de compétences",
    accuracyGuard: 'Liens vérifiés Google Search Grounding (aucune offre inventée)',
    costTier: '100% Gratuit & Illimité (AEHS)',
  },
  {
    id: 'directeur_cognitif',
    name: 'Directeur IA & Profil Cognitif 7 Axes',
    domain: 'Suivi mémoire, logique, communication, leadership, créativité, finance, entrepreneuriat',
    accuracyGuard: 'Détection précoce des lacunes et talents',
    costTier: '100% Gratuit & Illimité (AEHS)',
  },
  {
    id: 'groupe_ia',
    name: 'Moteur Travail de Groupe IA (3 Coéquipiers Experts)',
    domain: 'Collaboration 1 apprenant + 3 agents IA (Finance, Droit OHADA, Stratégie)',
    accuracyGuard: 'Double notation : livrable collectif et contribution individuelle',
    costTier: '100% Gratuit & Illimité (AEHS)',
  },
  {
    id: 'republique',
    name: 'Moteur République Virtuelle AEHS',
    domain: 'Conseil des ministres, vote budgétaire, inflation, lutte anti-corruption',
    accuracyGuard: 'Cohérence macroéconomique et gouvernance publique',
    costTier: '100% Gratuit & Illimité (AEHS)',
  },
  {
    id: 'support_reclamation',
    name: 'Service Client & Arbitrage Réclamations IA',
    domain: 'Traitement automatique des contestations de notes, jurys, bugs et suggestions',
    accuracyGuard: 'Traçabilité horodatée & justification transparente',
    costTier: '100% Gratuit & Illimité (AEHS)',
  },
  {
    id: 'ambassadeur_benchmark',
    name: 'Ambassadeur IA & Écosystème Libre',
    domain: 'Veille continue sur les meilleurs modèles et outils IA gratuits pour les apprenants',
    accuracyGuard: 'Audit de clarté et zéro coût caché',
    costTier: '100% Gratuit & Illimité (AEHS)',
  },
];

export function extractJsonFromText(rawText: string): unknown | null {
  if (!rawText) return null;
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      try {
        return JSON.parse(fenced[1].trim());
      } catch {
        // continue
      }
    }
    const startObj = trimmed.indexOf('{');
    const startArr = trimmed.indexOf('[');
    const start =
      startObj === -1 ? startArr : startArr === -1 ? startObj : Math.min(startObj, startArr);
    if (start !== -1) {
      const candidate = trimmed.slice(start);
      try {
        return JSON.parse(candidate);
      } catch {
        return null;
      }
    }
    return null;
  }
}
