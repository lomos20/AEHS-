import {
  AcademicStage,
  Course,
  LessonExercise,
  LessonSession,
  QuizQuestion,
} from '../data/curriculumTypes';
import { formatFrenchCount } from './frenchGrammar';
import { hashSeed, PositionBag, placeCorrect } from '../engine/seededRandom';
import { getLevelProfile } from '../engine/levelProfiles';

export function normalizeExerciseQuestionKey(question: string): string {
  return question
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function normalizeOptionText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u00a0\u202f\u2009]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function normalizeExerciseOptionsKey(options: string[]): string {
  return [...options]
    .map((o) => normalizeOptionText(o))
    .sort()
    .join('|');
}

/**
 * Deduplicates normalized option texts while strictly preserving the correct answer.
 * Returns null if correctIndex is invalid or fewer than 2 unique options remain.
 */
export function dedupeOptionsPreserveCorrect(
  options: string[],
  correctIdx: number
): { options: string[]; correctIndex: number } | null {
  if (!Array.isArray(options) || options.length < 2) return null;
  if (!Number.isInteger(correctIdx) || correctIdx < 0 || correctIdx >= options.length) return null;

  const correctRaw = options[correctIdx];
  const correctKey = normalizeOptionText(correctRaw);
  if (!correctKey) return null;

  const seen = new Set<string>([correctKey]);
  const deduped: string[] = [];
  let newCorrectIndex = -1;

  for (let i = 0; i < options.length; i++) {
    const raw = options[i];
    const key = normalizeOptionText(raw);
    if (!key) continue;
    if (i === correctIdx) {
      newCorrectIndex = deduped.length;
      deduped.push(raw);
      continue;
    }
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(raw);
  }

  if (deduped.length < 2 || newCorrectIndex < 0) return null;
  return { options: deduped, correctIndex: newCorrectIndex };
}

const BUSINESS_SIM_TYPES = new Set([
  'accounting',
  'finance',
  'tax',
  'math_fin',
  'entrepreneurship',
  'budget',
]);

/**
 * Filtre toute répétition textuelle de question au sein d'une même série,
 * en incluant le format (`single` vs `tf_just`) pour préserver les questions
 * Vrai/Faux qui partagent les options ["Vrai", "Faux"].
 */
export function deduplicateExercises<T extends LessonExercise>(exercises: T[]): T[] {
  const seenKeys = new Set<string>();
  const unique: T[] = [];

  for (const ex of exercises) {
    const qKey = normalizeExerciseQuestionKey(ex.question);
    const fmt = ex.itemFormat || 'single';
    const fullKey = `${fmt}::${qKey}`;
    if (!qKey || seenKeys.has(fullKey)) {
      continue;
    }
    seenKeys.add(fullKey);
    unique.push(ex);
  }
  return unique;
}

function seededNumber(seedStr: string, min: number, max: number, step = 1): number {
  if (max <= min) return min;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const normalized = ((hash >>> 0) % 10000) / 10000;
  const stepsCount = Math.max(0, Math.floor((max - min) / step));
  return Math.min(max, min + Math.floor(normalized * (stepsCount + 1)) * step);
}

/**
 * Builder-level helper: validates bounds and deduplicates options WITHOUT rotating.
 * Actual option rotation happens ONCE at the end of generateDetailedExerciseSuite.
 */
function rotateOptions(
  options: string[],
  correctIdx: number,
  _seedStr: string,
  _bag?: PositionBag
): { options: string[]; correctIndex: number } {
  const cleaned = dedupeOptionsPreserveCorrect(options, correctIdx);
  if (!cleaned) {
    return {
      options,
      correctIndex: Math.max(0, Math.min(options.length - 1, correctIdx)),
    };
  }
  return cleaned;
}

/**
 * Single final deterministic rotation using PositionBag (called once per suite).
 */
function applyFinalRotation(
  options: string[],
  correctIdx: number,
  seedStr: string,
  bag: PositionBag
): { options: string[]; correctIndex: number } | null {
  const cleaned = dedupeOptionsPreserveCorrect(options, correctIdx);
  if (!cleaned) return null;
  const correct = cleaned.options[cleaned.correctIndex];
  const distractors = cleaned.options.filter((_, idx) => idx !== cleaned.correctIndex);
  const seed = hashSeed(seedStr);
  const pos = bag.next(cleaned.options.length, seed);
  const placed = placeCorrect(correct, distractors, pos, seed + 17);
  return {
    options: placed.options,
    correctIndex: placed.correctIndex,
  };
}

function buildFromQuizQuestion(
  q: QuizQuestion,
  id: string,
  label: string,
  difficulty: LessonExercise['difficulty'],
  course: Course,
  session: LessonSession
): LessonExercise | null {
  const cleaned = dedupeOptionsPreserveCorrect(q.options, q.correctIndex);
  if (!cleaned) {
    console.warn(`[exerciseBankGenerator] Ignored invalid quizQuestion "${id}" in course "${course.id}".`);
    return null;
  }
  const correctOpt = cleaned.options[cleaned.correctIndex];
  return {
    id,
    type: 'concept',
    typeLabel: label,
    difficulty,
    question: q.question,
    contextPrompt: `Atelier Maïeutique « ${session.title} » — Unité ${course.code} (${course.name}).`,
    options: cleaned.options,
    correctIndex: cleaned.correctIndex,
    explanation: q.explanation,
    corePrinciple: `Règle directrice dans « ${course.name} » : ${session.objective}`,
    detailedResolution: `1) Hypothèse visée : ${course.keyTopics.slice(0, 2).join(', ') || session.title}.\n2) Déduction exacte : « ${correctOpt} ».\n3) Preuve : ${q.explanation}`,
    trapBreakdown: `Les distracteurs confondent un flux et un stock, inversent une relation causale ou négligent une borne d’application du cours.`,
    memoryAnchor: `Synthèse ${course.code} : « ${correctOpt.slice(0, 82)}${correctOpt.length > 82 ? '…' : ''} »`,
  };
}

function buildMultiCompanyScenarioExercise(
  course: Course,
  session: LessonSession,
  seedStr: string
): LessonExercise {
  const scenarios: Array<{
    sector: string;
    question: string;
    options: string[];
    explanation: string;
    principle: string;
    resolution: string;
    traps: string;
    anchor: string;
  }> = [
    {
      sector: 'Mobile Money & Fintech vs Entrepôt Frigorifique',
      question: `Vous comparez une plateforme de paiement mobile (Mobile Money) et un entrepôt frigorifique alimentaire. Quel indicateur pilote la survie opérationnelle de chacun ?`,
      options: [
        'Pour la fintech mobile : réconciliation temps réel des comptes de cantonnement (float), disponibilité du réseau et lutte anti-blanchiment ; pour l’entrepôt : coût énergétique du froid continu et taux de perte par avarie',
        'Pour la fintech mobile : durée d’amortissement des chambres froides ; pour l’entrepôt : commissions sur transferts internationaux',
        'Dans les deux cas, les stocks physiques de denrées périssables représentent plus de 70 % du bilan d’exploitation',
        'Aucune des deux activités n’a besoin de procédure de sauvegarde ni de continuité d’alimentation électrique',
      ],
      explanation:
        'Chaque modèle économique possède son goulet d’étranglement vital : l’équilibre du float et la conformité en paiement mobile, la continuité thermique en logistique du froid.',
      principle:
        'Adapter immédiatement son tableau de bord aux contraintes physiques, réglementaires et de liquidité du métier exercé.',
      resolution:
        '1) En Mobile Money, chaque unité électronique doit correspondre à un franc ou dollar réel bloqué sur compte de cantonnement.\n2) En chaîne du froid, une coupure électrique détruit la marchandise en quelques heures.\n3) Définir un indicateur d’alerte quotidien spécifique.',
      traps:
        'Transposer des ratios de négoce sec sur une fintech ou un entrepôt réfrigéré masque les risques critiques de rupture.',
      anchor: 'Fintech = Cantonnement & Réseau | Froid = Énergie & Zéro avarie.',
    },
    {
      sector: 'Transport Fluvial Congo vs Compagnie d’Assurance IARD',
      question: `Comment distingue-t-on le cycle financier d’un armateur fluvial sur le fleuve Congo de celui d’un assureur dommages (IARD) ?`,
      options: [
        'L’assureur encaisse les primes avant de régler d’éventuels sinistres (cycle inversé générant des provisions techniques à placer) ; l’armateur décaisse carburant, équipage et maintenance avant d’encaisser le fret livré',
        'L’armateur encaisse ses recettes douze mois avant l’achat des barges sans aucune immobilisation lourde',
        'L’assureur n’a aucune obligation légale de constituer des provisions pour sinistres à payer',
        'Les deux secteurs appliquent exactement les mêmes coefficients de rotation des stocks de marchandises',
      ],
      explanation:
        'L’assurance opère avec un cycle d’exploitation inversé (primes d’avance → placement réglementé → indemnisation), à l’opposé d’un transporteur capitalistique.',
      principle:
        'Le sens du décalage entre encaissements et décaissements dicte la gestion de trésorerie du secteur.',
      resolution:
        '1) Vérifier quand le client paie par rapport à la dépense engagée.\n2) En assurance : protéger les provisions techniques contre l’inflation et l’illiquidité.\n3) En transport : sécuriser le fret aller-retour et le carburant.',
      traps:
        'Prendre les primes encaissées par un assureur pour du profit net libre provoque l’insolvabilité au premier gros sinistre.',
      anchor: 'Assurance = Cycle inversé & Provisions | Fluvial = CAPEX & Carburant.',
    },
    {
      sector: 'Centrale Solaire Décentralisée vs Cabinet d’Audit & Conseil',
      question: `Lors d’un arbitrage budgétaire dans le cadre de « ${course.name} », pourquoi la centrale solaire exige-t-elle un financement à long terme (5 à 10 ans) contrairement au cabinet de conseil ?`,
      options: [
        'Parce que 85 % du coût du solaire est engagé dès le jour 1 en équipements durables (panneaux, onduleurs, batteries) remboursés sur des années de facturation d’électricité, alors que le cabinet ajuste ses honoraires à sa masse salariale',
        'Parce que la centrale solaire ne vend jamais d’énergie avant la dixième année d’exploitation',
        'Parce que le cabinet d’audit doit immobiliser les salaires de ses consultants en Classe 2 sur quinze ans',
        'Parce que les équipements solaires sont fiscalement assimilés à des créances clients circulantes',
      ],
      explanation:
        'Un projet d’infrastructure (CAPEX intensif) ne peut pas être financé par de la dette à 90 jours : la maturité de la dette doit épouser la durée d’amortissement économique de l’actif.',
      principle:
        'Règle d’or de financement : les emplois longs (immobilisations) se financent par des ressources stables à long terme.',
      resolution:
        '1) Mesurer le poids de l’investissement initial (I0) par rapport aux charges courantes.\n2) Aligner la durée des emprunts sur la génération des flux futurs.\n3) Éviter le financement court terme d’actifs longs.',
      traps:
        'Financer des panneaux solaires ou des machines par découvert bancaire à 6 mois mène à l’étranglement de trésorerie.',
      anchor: 'Actif long = Ressource longue (FRNG positif).',
    },
    {
      sector: 'Exportation Café/Cacao Kivu vs Chaîne de Supermarchés',
      question: `Une coopérative exportatrice de cacao encaisse en USD mais règle ses planteurs au comptant en période de traite. Quel dispositif sécurise sa continuité dans « ${course.name} » ?`,
      options: [
        'Une ligne de crédit de campagne adossée aux contrats d’exportation confirmés et une couverture du risque de change USD/CDF entre l’achat bord champ et le règlement du port',
        'L’attente passive de 6 mois avant de payer les planteurs locaux pour supprimer tout besoin de trésorerie',
        'La transformation de l’intégralité des créances exports en dépenses de publicité locale',
        'La suppression de la pesée et du contrôle qualité au moment de la collecte villageoise',
      ],
      explanation:
        'La collecte agricole nécessite du cash immédiat à la récolte ; le crédit de campagne documenté et la gestion devise évitent de manquer la saison ou de vendre à perte.',
      principle:
        'Synchroniser crédit de campagne, contrôle qualité des lots et parité de change dans les filières d’export.',
      resolution:
        '1) Évaluer le pic de cash nécessaire durant la récolte.\n2) Adosser le financement sur des connaissements / lettres de crédit.\n3) Verrouiller la marge en devise.',
      traps:
        'Négliger le taux d’humidité ou le change entre l’achat rural et le port d’embarquement efface toute la marge export.',
      anchor: 'Export agricole = Financement de campagne + Qualité lot + Change.',
    },
    {
      sector: 'Unité Pharmaceutique Locale vs Régie Publique d’Eau',
      question: `En gouvernance et contrôle interne (« ${course.name} »), quelle exigence prime respectivement dans une usine pharmaceutique et une régie d’eau potable ?`,
      options: [
        'En pharmacie : intégrité des lots, quarantaine qualité et traçabilité péremption ; en régie d’eau : réduction des pertes réseau (eau non facturée) et recouvrement régulier des abonnés',
        'En pharmacie : ignorer la date de péremption pour accélérer la rotation ; en régie : supprimer les compteurs d’eau',
        'Dans les deux organisations, aucun audit qualité ni séparation entre ordonnateur et payeur n’est nécessaire',
        'La régie d’eau fixe librement des dividendes trimestriels avant d’entretenir les stations de pompage',
      ],
      explanation:
        'La santé publique exige une traçabilité sans faille des lots médicaux, tandis que le service public en réseau vit de la maîtrise technique des pertes et du taux de recouvrement.',
      principle:
        'Chaque contrôle interne protège le risque physique ou financier le plus destructeur du secteur.',
      resolution:
        '1) En industrie santé : bloquer informatiquement tout lot non libéré par le contrôle qualité.\n2) En réseau d’eau : comparer volume produit et volume facturé par secteur.\n3) Corriger les fuites et fraudes.',
      traps:
        'Mesurer uniquement le chiffre d’affaires comptable sans suivre le rendement technique du réseau masque l’érosion des marges.',
      anchor: 'Pharma = Zéro défaut lot | Réseau eau = Rendement & Recouvrement.',
    },
    {
      sector: 'Société Minière Industrielle vs Agence d’Ingénierie Digitale',
      question: `Comment comparer efficacement la création de valeur entre une société minière à fort cycle d’investissement et une société d’ingénierie logicielle (« ${course.name} ») ?`,
      options: [
        'Pour la mine : coût de production par tonne, durée de vie des réserves et conformité environnementale ; pour le logiciel : marge brute récurrente, fidélisation clients et protection de la propriété intellectuelle',
        'Pour la mine : taux de clics publicitaires ; pour le logiciel : tonnage extrait par excavatrice',
        'Pour les deux entreprises, l’écart entre actif immobilisé et capitaux propres doit être nul dès le premier mois',
        'Le Code Minier régit de manière identique la facturation des licences logicielles et l’extraction de minerais',
      ],
      explanation:
        'Les moteurs économiques divergent totalement : épuisement d’une ressource naturelle + redevances sectorielles d’un côté, actif immatériel reproductible à coût marginal quasi nul de l’autre.',
      principle:
        'Relier l’analyse financière aux caractéristiques réelles des actifs créateurs de revenus.',
      resolution:
        '1) Identifier l’actif générateur de cash (gisement vs code propriétaire/clients).\n2) Évaluer les coûts de renouvellement (CAPEX minier vs R&D).\n3) Appliquer les règles fiscales sectorielles dédiées.',
      traps:
        'Utiliser un multiple de chiffre d’affaires logiciel sur une activité extractive ignore les réserves et les coûts de réhabilitation de site.',
      anchor: 'Mine = Tonnage, CAPEX & Réserves | Digital = Récurrence & PI.',
    },
    {
      sector: 'Microfinance Participative vs Promotion Immobilière',
      question: `Vous auditez une institution de microfinance et un promoteur immobilier (« ${course.name} »). Quelle alerte précoce devez-vous déclencher sans délai ?`,
      options: [
        'En microfinance : montée du Portefeuille à Risque à 30 jours (PAR30 > 5 %) ; en immobilier : retards de chantier avec appels de fonds insuffisants pour couvrir les sous-traitants',
        'En microfinance : remboursement anticipé des clients avant l’échéance ; en immobilier : pré-commercialisation à 90 % avant travaux',
        'Dans les deux cas, une trésorerie excédentaire supérieure aux dettes à court terme constitue le risque principal',
        'Le retard de livraison immobilière augmente mécaniquement la rentabilité nette sans impact sur les pénalités',
      ],
      explanation:
        'Le PAR30 détecte la dégradation du portefeuille avant la faillite d’une IMF ; les retards et sous-financements chantier paralysent un promoteur.',
      principle:
        'Mettre en place des indicateurs avancés (alerte précoce) plutôt que de constater les pertes à la clôture annuelle.',
      resolution:
        '1) Suivre hebdomadairement le PAR30 et les recouvrements en IMF.\n2) Suivre le chemin critique (Gantt) et la trésorerie dédiée de chaque immeuble.\n3) Réagir dès le premier glissement.',
      traps:
        'Masquer les impayés par des rééchelonnements fictifs détruit la fiabilité de l’information financière.',
      anchor: 'IMF = PAR30 strict | Immobilier = Jalons chantier & Cash dédié.',
    },
    {
      sector: 'E-commerce Régional vs Cabinet Médical Privé',
      question: `Dans « ${course.name} », quel levier améliore durablement la rentabilité d’un site e-commerce par rapport à une clinique privée ?`,
      options: [
        'En e-commerce : abaisser le coût de livraison/retour et augmenter le réachat par client ; en clinique : optimiser le taux d’occupation des plateaux techniques et la qualité clinique certifiée',
        'En e-commerce : multiplier les retours gratuits sur des produits déficitaires sans suivi de marge nette ; en clinique : supprimer le dossier patient',
        'Dans les deux cas, réduire la qualité du service améliore toujours la fidélité sur cinq ans',
        'La clinique n’a aucun coût fixe d’équipement médical ou de garde soignante',
      ],
      explanation:
        'L’e-commerce se joue sur la logistique du dernier kilomètre et la valeur vie client ; la clinique dépend du taux d’utilisation d’équipements médicaux coûteux et de la confiance patients.',
      principle:
        'La rentabilité durable combine efficacité des coûts unitaires, taux d’usage des capacités et confiance client.',
      resolution:
        '1) Calculer la marge après frais de livraison et retours en e-commerce.\n2) Mesurer l’occupation des salles et blocs en santé.\n3) Investir dans la qualité pour fidéliser.',
      traps:
        'Acheter du trafic publicitaire pour vendre des commandes non rentables accélère les pertes.',
      anchor: 'E-commerce = Marge post-livraison | Clinique = Taux d’usage & Qualité.',
    },
  ];

  const picked = scenarios[seededNumber(seedStr, 0, scenarios.length - 1, 1)];
  const rotated = rotateOptions(picked.options, 0, seedStr + '_rot');

  return {
    id: `${session.id}_multicompany_${seedStr}`,
    type: 'analyse',
    typeLabel: `Atelier Sectoriel Comparé (${picked.sector})`,
    difficulty: 'Excellence & Blocus',
    question: `[${course.code}] ${picked.question}`,
    contextPrompt: `Transposition professionnelle — « ${course.name} » (${session.title}).`,
    options: rotated.options,
    correctIndex: rotated.correctIndex,
    explanation: picked.explanation,
    corePrinciple: picked.principle,
    detailedResolution: picked.resolution,
    trapBreakdown: picked.traps,
    memoryAnchor: picked.anchor,
  };
}

function buildNumericSimExercise(
  course: Course,
  session: LessonSession,
  stage: AcademicStage,
  seedStr: string,
  indexLabel: string,
  variantIndex: 0 | 1 = 0
): LessonExercise {
  const sim = course.simType;

  if (stage.category === 'maternelle') {
    const sid = stage.id;
    if (sid === 'stage_m1' || stage.order === 1) {
      if (variantIndex === 0) {
        const m1Items = [
          { sing: 'cube vert', plur: 'cubes verts', alt1: ['cube bleu', 'cubes bleus'], alt2: ['cube rouge', 'cubes rouges'] },
          { sing: 'mangue jaune', plur: 'mangues jaunes', alt1: ['tomate rouge', 'tomates rouges'], alt2: ['citron vert', 'citrons verts'] },
          { sing: 'fleur bleue', plur: 'fleurs bleues', alt1: ['fleur jaune', 'fleurs jaunes'], alt2: ['fleur rouge', 'fleurs rouges'] },
          { sing: 'cerise rouge', plur: 'cerises rouges', alt1: ['poire verte', 'poires vertes'], alt2: ['prune bleue', 'prunes bleues'] },
        ];
        const chosen = m1Items[seededNumber(seedStr + 'm1_it', 0, m1Items.length - 1, 1)];
        const count = seededNumber(seedStr + 'm1_cnt', 1, 3, 1);
        const rawOpts = [
          `${formatFrenchCount(count, chosen.sing, chosen.plur)}`,
          `${formatFrenchCount(count === 3 ? 1 : count + 1, chosen.alt1[0], chosen.alt1[1])}`,
          `${formatFrenchCount(count === 1 ? 2 : 1, chosen.alt2[0], chosen.alt2[1])}`,
        ];
        const rotated = rotateOptions(rawOpts, 0, seedStr + 'm1v0');
        return {
          id: `${session.id}_num_${seedStr}`,
          type: 'calcul',
          typeLabel: indexLabel,
          difficulty: 'Fondamental',
          question: `Atelier Éveil (Petite Section) : touche la caisse qui renferme exactement ${formatFrenchCount(count, chosen.sing, chosen.plur)}.`,
          contextPrompt: 'Pose ton index sur chaque trésor : un, deux, trois.',
          options: rotated.options,
          correctIndex: rotated.correctIndex,
          explanation: `Bravo ! Cette caisse montre exactement ${formatFrenchCount(count, chosen.sing, chosen.plur)}.`,
          corePrinciple: 'Dénombrer doucement de 1 à 3 objets selon leur couleur.',
          detailedResolution: `Pointe du doigt : ${Array.from({ length: count }, (_, i) => i + 1).join(', ')}.`,
          trapBreakdown: 'Vérifie à la fois la teinte et le bon nombre.',
          memoryAnchor: 'Un doigt posé = un trésor compté (1 à 3).',
        };
      }
      const sensoryPrompts = [
        {
          q: `Atelier Tactile (Petite Section) : montre l’objet le PLUS PETIT qui tient dans ta main fermée.`,
          opts: ['La minuscule graine lisse', 'L’énorme tambour de classe', 'La grande table en bois'],
          exp: 'La petite graine se glisse dans une main fermée, pas le tambour ni la table.',
          prin: 'Comparer petit et grand par observation.',
        },
        {
          q: `Découverte des formes (Petite Section) : quel objet quotidien a quatre côtés bien droits comme un CARRÉ ?`,
          opts: ['Un mouchoir plié en quatre côtés égaux', 'Une roue de vélo qui tourne', 'Une orange bien ronde'],
          exp: 'Le mouchoir plié montre quatre coins et quatre bords droits.',
          prin: 'Reconnaître un carré face à un rond.',
        },
        {
          q: `Atelier Douceur & Poids (Petite Section) : quel objet est le PLUS LOURD sur le tapis ?`,
          opts: ['La grosse pierre grise', 'Le léger ruban de soie', 'La petite feuille sèche'],
          exp: 'La pierre demande deux mains pour être soulevée.',
          prin: 'Sentir la différence entre lourd et léger.',
        },
        {
          q: `Vivre ensemble (Petite Section) : quand un camarade te tend un crayon, que dis-tu avec le sourire ?`,
          opts: ['Merci beaucoup', 'Donne-moi vite', 'Je jette le crayon'],
          exp: 'Dire merci montre notre respect quand on reçoit quelque chose.',
          prin: 'Les mots doux rendent la classe joyeuse.',
        },
      ];
      const sp = sensoryPrompts[seededNumber(seedStr + 'm1_sp', 0, sensoryPrompts.length - 1, 1)];
      const rotated = rotateOptions(sp.opts, 0, seedStr + 'm1v1');
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Fondamental',
        question: sp.q,
        contextPrompt: 'Regarde bien les trois images ou phrases avant de choisir.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: sp.exp,
        corePrinciple: sp.prin,
        detailedResolution: sp.exp,
        trapBreakdown: 'Prends deux secondes pour écouter le mot important.',
        memoryAnchor: sp.prin,
      };
    }

    if (sid === 'stage_m2' || stage.order === 2) {
      if (variantIndex === 0) {
        const a = seededNumber(seedStr + 'm2a', 3, 5, 1);
        const b = seededNumber(seedStr + 'm2b', 2, 5, 1);
        const total = Math.min(10, a + b);
        const usedNums = new Set<number>([total]);
        const distractorNums: number[] = [];
        for (const cand of [total + 1, total - 1, total - 2, total - 3, total + 2]) {
          if (cand >= 1 && cand <= 10 && !usedNums.has(cand) && distractorNums.length < 3) {
            usedNums.add(cand);
            distractorNums.push(cand);
          }
        }
        const rawOpts = [
          formatFrenchCount(total, 'perle'),
          ...distractorNums.map((n) => formatFrenchCount(n, 'perle')),
        ];
        const rotated = rotateOptions(rawOpts, 0, seedStr + 'm2v0');
        return {
          id: `${session.id}_num_${seedStr}`,
          type: 'calcul',
          typeLabel: indexLabel,
          difficulty: 'Approfondi',
          question: `Atelier Moyenne Section : enfile ${formatFrenchCount(a, 'perle')} puis ajoute ${formatFrenchCount(total - a, 'perle')} sur le fil. Combien de perles as-tu jusqu’à 10 ?`,
          contextPrompt: 'Utilise tes dix doigts pour vérifier le total.',
          options: rotated.options,
          correctIndex: rotated.correctIndex,
          explanation: `${a} perles + ${total - a} perles = ${formatFrenchCount(total, 'perle')}.`,
          corePrinciple: 'Dénombrer et réunir deux petits groupes jusqu’à 10.',
          detailedResolution: `Je pars de ${a} et j’avance jusqu’à ${total}.`,
          trapBreakdown: 'Ne compte pas deux fois la même perle sur le fil.',
          memoryAnchor: 'Mes deux mains réunies font 10.',
        };
      }
      const patterns = [
        { seq: 'Triangle Jaune, Cercle Vert, Triangle Jaune, Cercle Vert, Triangle Jaune', next: 'Cercle Vert', wrongs: ['Triangle Jaune', 'Carré Noir', 'Étoile Bleue'] },
        { seq: 'Tambour, Flûte, Tambour, Flûte, Tambour', next: 'Flûte', wrongs: ['Tambour', 'Cloche', 'Guitare'] },
      ];
      const pat = patterns[seededNumber(seedStr + 'm2pat', 0, patterns.length - 1, 1)];
      const rotated = rotateOptions([pat.next, ...pat.wrongs], 0, seedStr + 'm2v1');
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `Rythme Logique (Moyenne Section) : continue la cadence ${pat.seq}, ... Quel motif suit ?`,
        contextPrompt: 'Dis la suite comme une chanson 1-2-1-2.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `L’alternance régulière place toujours « ${pat.next} » juste après le premier motif.`,
        corePrinciple: 'Repérer la période qui se répète sans changer.',
        detailedResolution: '1er motif puis 2e motif, et on recommence.',
        trapBreakdown: 'Évite de doubler le même motif deux fois d’affilée.',
        memoryAnchor: 'Cadence alternée A-B-A-B.',
      };
    }

    // stage_m3
    if (variantIndex === 0) {
      const start = seededNumber(seedStr + 'm3s', 12, 16, 1);
      const add = seededNumber(seedStr + 'm3a', 2, 4, 1);
      const total = start + add;
      const rawOpts = [
        formatFrenchCount(total, 'graine'),
        formatFrenchCount(total - 2, 'graine'),
        formatFrenchCount(total + 1, 'graine'),
        formatFrenchCount(start - add, 'graine'),
      ];
      const rotated = rotateOptions(rawOpts, 0, seedStr + 'm3v0');
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `Atelier Grande Section (jusqu’à 20) : tu possèdes un sac de 10 graines et ${formatFrenchCount(start - 10, 'graine à côté', 'graines à côté')} (${start} graines). On t’en donne encore ${formatFrenchCount(add, 'graine')}. Combien en as-tu ?`,
        contextPrompt: `Garde ${start} en mémoire et avance de ${add} sauts.`,
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `En avançant de ${add} pas depuis ${start}, tu arrives à ${formatFrenchCount(total, 'graine')}.`,
        corePrinciple: 'Surcompter au-delà de la dizaine entre 11 et 20.',
        detailedResolution: `${start} + ${add} = ${total}.`,
        trapBreakdown: `Retirer au lieu d’ajouter donnerait ${start - add}, ce qui contredit l’ajout.`,
        memoryAnchor: `${start} + ${add} = ${total}`,
      };
    }
    const sylItems = [
      { mot: 'PA-PA-YE', syllabes: '3 syllabes tapées', wrongs: ['6 syllabes', '2 syllabes', '1 syllabe'] },
      { mot: 'MA-NGA', syllabes: '2 syllabes tapées', wrongs: ['5 syllabes', '1 syllabe', '4 syllabes'] },
      { mot: 'CA-MA-RADE', syllabes: '3 syllabes tapées', wrongs: ['8 syllabes', '2 syllabes', '5 syllabes'] },
    ];
    const pickedSyl = sylItems[seededNumber(seedStr + 'm3syl', 0, sylItems.length - 1, 1)];
    const rotated = rotateOptions([pickedSyl.syllabes, ...pickedSyl.wrongs], 0, seedStr + 'm3v1');
    return {
      id: `${session.id}_num_${seedStr}`,
      type: 'calcul',
      typeLabel: indexLabel,
      difficulty: 'Excellence & Blocus',
      question: `Éveil aux Sons (Grande Section) : frappe doucement tes mains sur « ${pickedSyl.mot} ». Combien de syllabes comptes-tu ?`,
      contextPrompt: 'Une tape correspond à une syllabe orale, jamais à une lettre.',
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `Le mot « ${pickedSyl.mot} » se découpe exactement en ${pickedSyl.syllabes}.`,
      corePrinciple: 'Segmenter les mots en syllabes pour préparer le CP.',
      detailedResolution: `Scande lentement ${pickedSyl.mot} sur tes doigts.`,
      trapBreakdown: 'Ne compte pas toutes les lettres du mot écrit.',
      memoryAnchor: '1 frappe = 1 syllabe entendue.',
    };
  }

  if (stage.category === 'primaire') {
    if (stage.id === 'stage_p1' || stage.order === 4) {
      const a = seededNumber(seedStr + 'p1a', 14, 47, 3);
      const b = seededNumber(seedStr + 'p1b', 12, 34, 2);
      if (variantIndex === 0) {
        const sum = a + b;
        const rotated = rotateOptions(
          [`${sum}`, `${sum - 10}`, `${sum + 10}`, `${Math.abs(a - b)}`],
          0,
          seedStr + 'p1v0'
        );
        return {
          id: `${session.id}_num_${seedStr}`,
          type: 'calcul',
          typeLabel: indexLabel,
          difficulty: 'Fondamental',
          question: `Atelier Calcul CP : l’armoire contient ${a} ardoises propres et ${b} ardoises neuves. Quel est le nombre total d’ardoises (< 100) ?`,
          contextPrompt: 'Additionne les unités d’abord, puis ajoute la retenue aux dizaines.',
          options: rotated.options,
          correctIndex: rotated.correctIndex,
          explanation: `${a} + ${b} = ${sum} ardoises au total.`,
          corePrinciple: 'Poser unités sous unités et dizaines sous dizaines.',
          detailedResolution: `Unités : ${a % 10} + ${b % 10} ; Dizaines : ${Math.floor(a / 10)} + ${Math.floor(b / 10)} → ${sum}.`,
          trapBreakdown: 'Oublier la dizaine de retenue fausse de 10.',
          memoryAnchor: 'Unités puis Dizaines avec retenue.',
        };
      }
      const totalCdf = seededNumber(seedStr + 'p1cdf', 3, 6, 1) * 1000;
      const spent = seededNumber(seedStr + 'p1sp', 500, 2000, 500);
      const left = totalCdf - spent;
      const rotated = rotateOptions(
        [
          `${left.toLocaleString('fr-FR')} CDF`,
          `${(left + 500).toLocaleString('fr-FR')} CDF`,
          `${(totalCdf + spent).toLocaleString('fr-FR')} CDF`,
          `${Math.max(500, left - 500).toLocaleString('fr-FR')} CDF`,
        ],
        0,
        seedStr + 'p1v1'
      );
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `À la papeterie du quartier, tu paies un crayon à ${spent.toLocaleString('fr-FR')} CDF avec un billet de ${totalCdf.toLocaleString('fr-FR')} CDF. Quelle monnaie doit-on te rendre ?`,
        contextPrompt: 'Soustrais le prix du billet remis.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `${totalCdf.toLocaleString('fr-FR')} − ${spent.toLocaleString('fr-FR')} = ${left.toLocaleString('fr-FR')} CDF.`,
        corePrinciple: 'Monnaie rendue = Billet remis − Prix d’achat.',
        detailedResolution: `${totalCdf} − ${spent} = ${left} CDF.`,
        trapBreakdown: 'Additionner billet et prix donne plus que ton billet de départ.',
        memoryAnchor: 'Prix + Monnaie = Billet.',
      };
    }

    if (stage.id === 'stage_p2' || stage.order === 5) {
      if (variantIndex === 0) {
        const bought = seededNumber(seedStr + 'p2b', 7, 11, 1);
        const sold = seededNumber(seedStr + 'p2s', 4, bought - 1, 1);
        const costU = seededNumber(seedStr + 'p2cu', 6, 10, 2) * 1000;
        const sellU = costU + seededNumber(seedStr + 'p2mg', 2, 5, 1) * 1000;
        const marginOnSold = sold * (sellU - costU);
        const fullRev = sold * sellU;
        const cashBalance = fullRev - bought * costU;
        const totalBoughtMargin = bought * (sellU - costU);
        const rotated = rotateOptions(
          [
            `${marginOnSold.toLocaleString('fr-FR')} CDF`,
            `${fullRev.toLocaleString('fr-FR')} CDF`,
            `${Math.abs(cashBalance).toLocaleString('fr-FR')} CDF`,
            `${totalBoughtMargin.toLocaleString('fr-FR')} CDF`,
          ],
          0,
          seedStr + 'p2v0'
        );
        return {
          id: `${session.id}_num_${seedStr}`,
          type: 'calcul',
          typeLabel: indexLabel,
          difficulty: 'Approfondi',
          question: `Atelier Étalage CE2-CM1 : Maman Béatrice achète ${bought} casiers d’eau à ${costU.toLocaleString('fr-FR')} CDF pièce et en vend ${sold} à ${sellU.toLocaleString('fr-FR')} CDF pièce. Quel est son bénéfice sur les ${sold} casiers vendus ?`,
          contextPrompt: 'Calcule le gain sur un casier vendu, puis multiplie par les casiers effectivement vendus.',
          options: rotated.options,
          correctIndex: rotated.correctIndex,
          explanation: `Gain unitaire = ${(sellU - costU).toLocaleString('fr-FR')} CDF. Sur ${sold} casiers vendus : ${sold} × ${(sellU - costU).toLocaleString('fr-FR')} = ${marginOnSold.toLocaleString('fr-FR')} CDF.`,
          corePrinciple: 'Le bénéfice ne porte que sur les marchandises déjà vendues ; le reste forme le stock.',
          detailedResolution: `1) Gain par casier = ${sellU.toLocaleString('fr-FR')} − ${costU.toLocaleString('fr-FR')} = ${(sellU - costU).toLocaleString('fr-FR')} CDF.\n2) Total vendu = ${sold} × ${(sellU - costU).toLocaleString('fr-FR')} = ${marginOnSold.toLocaleString('fr-FR')} CDF.`,
          trapBreakdown: `${fullRev.toLocaleString('fr-FR')} CDF représente toute la caisse encaissée avant d’enlever le prix d’achat.`,
          memoryAnchor: 'Bénéfice = Vendus × (Prix vente − Prix achat).',
        };
      }
      const totalItems = seededNumber(seedStr + 'p2tot', 32, 64, 8);
      const fracVal = totalItems / 4;
      const rotated = rotateOptions(
        [
          `${fracVal} L`,
          `${fracVal * 2} L`,
          `${totalItems - 4} L`,
          `${fracVal + 6} L`,
        ],
        0,
        seedStr + 'p2v1'
      );
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `Atelier Mesures & Fractions (CE2-CM1) : une citerne contient ${totalItems} litres d’eau. On utilise exactement le quart (1/4) pour arroser le potager scolaire. Combien de litres utilise-t-on ?`,
        contextPrompt: 'Un quart (1/4) partage la quantité en 4 parts égales.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `${totalItems} L ÷ 4 = ${fracVal} L.`,
        corePrinciple: 'Calculer la fraction 1/4 revient à diviser par 4.',
        detailedResolution: `${totalItems} ÷ 4 = ${fracVal} litres.`,
        trapBreakdown: 'On ne soustrait pas 4 au volume total ; on partage par 4.',
        memoryAnchor: '1/4 = diviser par 4.',
      };
    }

    // stage_p3 (TENAFEP)
    if (variantIndex === 0) {
      const baseAmount = seededNumber(seedStr + 'ba', 30000, 90000, 10000);
      const pct = seededNumber(seedStr + 'pct', 10, 25, 5);
      const disc = (baseAmount * pct) / 100;
      const net = baseAmount - disc;
      const rotated = rotateOptions(
        [
          `${net.toLocaleString('fr-FR')} CDF`,
          `${disc.toLocaleString('fr-FR')} CDF`,
          `${(baseAmount + disc).toLocaleString('fr-FR')} CDF`,
          `${(baseAmount - pct * 100).toLocaleString('fr-FR')} CDF`,
        ],
        0,
        seedStr + 'p3v0'
      );
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `Défi TENAFEP (CM2-6e) : une trousse géométrique et des manuels valent ${baseAmount.toLocaleString('fr-FR')} CDF avant un rabais de ${pct} %. Quel prix net règle l’élève ?`,
        contextPrompt: 'Trouve la réduction en CDF puis retranche-la du tarif affiché.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `Rabais = ${disc.toLocaleString('fr-FR')} CDF ; Net à régler = ${baseAmount.toLocaleString('fr-FR')} − ${disc.toLocaleString('fr-FR')} = ${net.toLocaleString('fr-FR')} CDF.`,
        corePrinciple: 'Soustraire le rabais calculé pour obtenir le montant net.',
        detailedResolution: `1) ${pct} % de ${baseAmount.toLocaleString('fr-FR')} = ${disc.toLocaleString('fr-FR')} CDF.\n2) Net = ${net.toLocaleString('fr-FR')} CDF.`,
        trapBreakdown: `${disc.toLocaleString('fr-FR')} CDF indique uniquement le rabais accordé.`,
        memoryAnchor: 'Prix Net = Tarif Initial − Rabais.',
      };
    }
    const usd = seededNumber(seedStr + 'p3usd', 15, 55, 10);
    const rate = 2850;
    const cdfEq = usd * rate;
    const rotated = rotateOptions(
      [
        `${cdfEq.toLocaleString('fr-FR')} CDF`,
        `${(usd * 285).toLocaleString('fr-FR')} CDF`,
        `${(cdfEq + 15000).toLocaleString('fr-FR')} CDF`,
        `${Math.round(rate / usd).toLocaleString('fr-FR')} CDF`,
      ],
      0,
      seedStr + 'p3v1'
    );
    return {
      id: `${session.id}_num_${seedStr}`,
      type: 'calcul',
      typeLabel: indexLabel,
      difficulty: 'Excellence & Blocus',
      question: `Conversion Pratique (CM2-6e) : au taux indicatif de ${rate.toLocaleString('fr-FR')} CDF pour 1 USD, quelle somme en CDF correspond à ${usd} USD ?`,
      contextPrompt: 'Multiplie le nombre de dollars par la valeur de 1 USD en CDF.',
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `${usd} × ${rate.toLocaleString('fr-FR')} = ${cdfEq.toLocaleString('fr-FR')} CDF.`,
      corePrinciple: 'Proportionnalité directe sur le taux de change unitaire.',
      detailedResolution: `${usd} USD × ${rate} = ${cdfEq.toLocaleString('fr-FR')} CDF.`,
      trapBreakdown: 'Diviser au lieu de multiplier brise l’ordre de grandeur.',
      memoryAnchor: 'Montant CDF = USD × Taux unitaire.',
    };
  }

  // Secondary / University / Career numerical & domain-specific problems
  if (sim === 'accounting' || sim === 'tax') {
    if (variantIndex === 0) {
      const frng = seededNumber(seedStr + 'frng', 16, 36, 2) * 1000000;
      const stocks = seededNumber(seedStr + 'stk', 5, 15, 2) * 1000000;
      const creances = seededNumber(seedStr + 'cre', 7, 17, 2) * 1000000;
      const dettesF = seededNumber(seedStr + 'df', 4, 12, 2) * 1000000;
      const bfr = stocks + creances - dettesF;
      const tn = frng - bfr;
      const wrongAdd = frng + bfr;
      const wrongReverse = bfr - frng;
      const rawOpts = [
        `${tn.toLocaleString('fr-FR')} CDF (BFR = ${bfr.toLocaleString('fr-FR')} CDF)`,
        `${wrongAdd.toLocaleString('fr-FR')} CDF`,
        `${wrongReverse.toLocaleString('fr-FR')} CDF`,
        `${(stocks + creances).toLocaleString('fr-FR')} CDF`,
      ];
      const rotated = rotateOptions(rawOpts, 0, seedStr + 'acc');
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `[${stage.title} · ${course.code}] Le bilan fonctionnel révèle un FRNG de ${frng.toLocaleString('fr-FR')} CDF, des Stocks de ${stocks.toLocaleString('fr-FR')} CDF, des Clients à recevoir de ${creances.toLocaleString('fr-FR')} CDF et des Fournisseurs à payer de ${dettesF.toLocaleString('fr-FR')} CDF. Calculez la Trésorerie Nette (TN).`,
        contextPrompt: 'Déterminez d’abord le BFR (Stocks + Clients − Fournisseurs), puis appliquez TN = FRNG − BFR.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `BFR = ${bfr.toLocaleString('fr-FR')} CDF ; Trésorerie Nette = ${frng.toLocaleString('fr-FR')} − ${bfr.toLocaleString('fr-FR')} = ${tn.toLocaleString('fr-FR')} CDF.`,
        corePrinciple: 'Équilibre bilantiel SYSCOHADA : la Trésorerie Nette égale l’excédent (ou déficit) du FRNG sur le BFR.',
        detailedResolution: `1) BFR = ${(stocks / 1e6).toFixed(0)} M + ${(creances / 1e6).toFixed(0)} M − ${(dettesF / 1e6).toFixed(0)} M = ${(bfr / 1e6).toFixed(0)} M CDF.\n2) TN = ${(frng / 1e6).toFixed(0)} M − ${(bfr / 1e6).toFixed(0)} M = ${tn.toLocaleString('fr-FR')} CDF.\n3) Diagnostic : ${tn >= 0 ? 'Excédent de liquidité couvert par les ressources stables.' : 'Dépendance au concours bancaire courant.'}`,
        trapBreakdown: `${wrongAdd.toLocaleString('fr-FR')} CDF additionne FRNG et BFR ; ${wrongReverse.toLocaleString('fr-FR')} inverse la soustraction.`,
        memoryAnchor: 'BFR = Stocks + Clients − Fournisseurs ; TN = FRNG − BFR.',
      };
    }

    const ventesHt = seededNumber(seedStr + 'vht', 25, 75, 5) * 1000000;
    const achatsHt = seededNumber(seedStr + 'aht', 10, 22, 2) * 1000000;
    const tvaCollectee = Math.round(ventesHt * 0.16);
    const tvaDeductible = Math.round(achatsHt * 0.16);
    const tvaNette = tvaCollectee - tvaDeductible;
    const rawOpts = [
      `${tvaNette.toLocaleString('fr-FR')} CDF`,
      `${tvaCollectee.toLocaleString('fr-FR')} CDF`,
      `${(tvaCollectee + tvaDeductible).toLocaleString('fr-FR')} CDF`,
      `${tvaDeductible.toLocaleString('fr-FR')} CDF`,
    ];
    const rotated = rotateOptions(rawOpts, 0, seedStr + 'tva_net');
    return {
      id: `${session.id}_num_${seedStr}`,
      type: 'calcul',
      typeLabel: indexLabel,
      difficulty: 'Excellence & Blocus',
      question: `[${stage.title} · DGI 16 %] Une entreprise enregistre ${ventesHt.toLocaleString('fr-FR')} CDF HT de ventes taxables et ${achatsHt.toLocaleString('fr-FR')} CDF HT d’achats ouvrant droit à déduction. Quelle TVA nette reverse-t-elle au Trésor ?`,
      contextPrompt: 'TVA nette à payer = TVA facturée (443) − TVA récupérable (445).',
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `Collectée = ${tvaCollectee.toLocaleString('fr-FR')} CDF ; Récupérable = ${tvaDeductible.toLocaleString('fr-FR')} CDF ; Solde à verser = ${tvaNette.toLocaleString('fr-FR')} CDF.`,
      corePrinciple: 'L’assujetti agit comme collecteur net : il impute la TVA payée en amont avant versement.',
      detailedResolution: `1) Compte 443 : ${ventesHt.toLocaleString('fr-FR')} × 16 % = ${tvaCollectee.toLocaleString('fr-FR')} CDF.\n2) Compte 445 : ${achatsHt.toLocaleString('fr-FR')} × 16 % = ${tvaDeductible.toLocaleString('fr-FR')} CDF.\n3) Compte 4441 : ${tvaNette.toLocaleString('fr-FR')} CDF.`,
      trapBreakdown: 'Cumuler les deux taxes ou oublier de retrancher la TVA sur achats crée un surpaiement fiscal.',
      memoryAnchor: 'TVA à payer = 443 Collectée − 445 Déductible.',
    };
  }

  if (sim === 'finance' || sim === 'math_fin' || sim === 'entrepreneurship') {
    if (variantIndex === 0) {
      const i0 = seededNumber(seedStr + 'i0', 12, 26, 2) * 1000000;
      const cf1 = seededNumber(seedStr + 'cf1', 7, 15, 1) * 1000000;
      const cf2 = seededNumber(seedStr + 'cf2', 8, 16, 1) * 1000000;
      const k = 10;
      const pv1 = Math.round(cf1 / 1.1);
      const pv2 = Math.round(cf2 / 1.21);
      const van = pv1 + pv2 - i0;
      const unDiscounted = cf1 + cf2 - i0;
      const rawOpts = [
        `${van.toLocaleString('fr-FR')} CDF`,
        `${unDiscounted.toLocaleString('fr-FR')} CDF (sans actualisation)`,
        `${(pv1 + pv2).toLocaleString('fr-FR')} CDF`,
        `${(-i0 + cf1).toLocaleString('fr-FR')} CDF`,
      ];
      const rotated = rotateOptions(rawOpts, 0, seedStr + 'fin');
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `[${stage.title} · ${course.code}] Un investissement coûte I0 = ${i0.toLocaleString('fr-FR')} CDF et dégage ${cf1.toLocaleString('fr-FR')} CDF en An 1 puis ${cf2.toLocaleString('fr-FR')} CDF en An 2. À un coût du capital de ${k} %, quelle est sa Valeur Actuelle Nette (VAN) approchée ?`,
        contextPrompt: 'Actualisez chaque flux à la date 0 : CF1/1,10 + CF2/1,21 − I0.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `VA(1) ≈ ${pv1.toLocaleString('fr-FR')} CDF et VA(2) ≈ ${pv2.toLocaleString('fr-FR')} CDF, soit ${(pv1 + pv2).toLocaleString('fr-FR')} CDF − ${i0.toLocaleString('fr-FR')} CDF = ${van.toLocaleString('fr-FR')} CDF.`,
        corePrinciple: 'Un franc futur vaut moins qu’un franc immédiat en raison du coût du capital et du risque.',
        detailedResolution: `1) ${cf1.toLocaleString('fr-FR')} / 1,10 = ${pv1.toLocaleString('fr-FR')} CDF.\n2) ${cf2.toLocaleString('fr-FR')} / 1,21 = ${pv2.toLocaleString('fr-FR')} CDF.\n3) Somme actualisée − I0 = ${van.toLocaleString('fr-FR')} CDF.`,
        trapBreakdown: `${unDiscounted.toLocaleString('fr-FR')} CDF oublie l’actualisation ; ${(pv1 + pv2).toLocaleString('fr-FR')} CDF oublie le décaissement initial I0.`,
        memoryAnchor: 'VAN = Σ CFt/(1+k)^t − I0.',
      };
    }

    const capital = seededNumber(seedStr + 'cap', 12, 32, 4) * 1000000;
    const rate = seededNumber(seedStr + 'rate', 8, 14, 2);
    const vf = Math.round(capital * Math.pow(1 + rate / 100, 2));
    const simpleInt = Math.round(capital * (1 + (2 * rate) / 100));
    const oneYear = Math.round(capital * (1 + rate / 100));
    const rawOpts = [
      `${vf.toLocaleString('fr-FR')} CDF`,
      `${simpleInt.toLocaleString('fr-FR')} CDF (intérêts simples)`,
      `${oneYear.toLocaleString('fr-FR')} CDF`,
      `${(vf - capital).toLocaleString('fr-FR')} CDF`,
    ];
    const rotated = rotateOptions(rawOpts, 0, seedStr + 'fin_comp');
    return {
      id: `${session.id}_num_${seedStr}`,
      type: 'calcul',
      typeLabel: indexLabel,
      difficulty: 'Excellence & Blocus',
      question: `[${stage.title} · Capitalisation] Une réserve de ${capital.toLocaleString('fr-FR')} CDF est placée 2 ans à intérêts composés au taux annuel de ${rate} %. Quelle valeur acquise obtient-on ?`,
      contextPrompt: 'Cn = C0 × (1 + r)^n.',
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `Valeur future = ${capital.toLocaleString('fr-FR')} × (1 + ${(rate / 100).toFixed(2)})² = ${vf.toLocaleString('fr-FR')} CDF.`,
      corePrinciple: 'La capitalisation composée fait fructifier les intérêts acquis dès l’année 2.',
      detailedResolution: `1) Fin An 1 : ${oneYear.toLocaleString('fr-FR')} CDF.\n2) Fin An 2 : ${oneYear.toLocaleString('fr-FR')} × (1 + ${rate}%) = ${vf.toLocaleString('fr-FR')} CDF.`,
      trapBreakdown: `${simpleInt.toLocaleString('fr-FR')} CDF néglige l’effet composé.`,
      memoryAnchor: 'Cn = C0 × (1 + r)^n.',
    };
  }

  if (sim === 'production_ro' || sim === 'project_gantt' || sim === 'marketing') {
    if (variantIndex === 0) {
      const fixed = seededNumber(seedStr + 'cf', 6, 14, 2) * 1000000;
      const pu = seededNumber(seedStr + 'pu', 25, 55, 5) * 1000;
      const cvu = Math.round(pu * 0.6);
      const mcv = pu - cvu;
      const srQty = Math.round(fixed / mcv);
      const srVal = srQty * pu;
      const rawOpts = [
        `${formatFrenchCount(srQty, 'unité')} (${srVal.toLocaleString('fr-FR')} CDF de ventes)`,
        formatFrenchCount(Math.round(fixed / pu), 'unité'),
        formatFrenchCount(Math.round(fixed / cvu), 'unité'),
        formatFrenchCount(srQty * 2, 'unité'),
      ];
      const rotated = rotateOptions(rawOpts, 0, seedStr + 'ro');
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `[${stage.title} · Point Mort] Une ligne de production absorbe ${fixed.toLocaleString('fr-FR')} CDF de frais fixes mensuels. Chaque article vendu ${pu.toLocaleString('fr-FR')} CDF engage ${cvu.toLocaleString('fr-FR')} CDF de coût variable. Combien d’unités faut-il vendre pour atteindre l’équilibre ?`,
        contextPrompt: 'Divisez les charges fixes par la marge unitaire (Prix − Coût variable).',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `Marge unitaire = ${mcv.toLocaleString('fr-FR')} CDF ; Point mort = ${fixed.toLocaleString('fr-FR')} ÷ ${mcv.toLocaleString('fr-FR')} = ${formatFrenchCount(srQty, 'unité')}.`,
        corePrinciple: 'Chaque unité vendue finance les charges fixes uniquement à hauteur de sa Marge sur Coût Variable.',
        detailedResolution: `1) MCVu = ${pu.toLocaleString('fr-FR')} − ${cvu.toLocaleString('fr-FR')} = ${mcv.toLocaleString('fr-FR')} CDF.\n2) Seuil = ${fixed.toLocaleString('fr-FR')} ÷ ${mcv.toLocaleString('fr-FR')} = ${srQty} unités.`,
        trapBreakdown: 'Diviser par le prix de vente oublie la consommation de charges variables.',
        memoryAnchor: 'Seuil (Q) = CF ÷ (PV − CVu).',
      };
    }

    const fixed = seededNumber(seedStr + 'cf2', 4, 10, 1) * 1000000;
    const qty = seededNumber(seedStr + 'q2', 500, 2000, 500);
    const cvu = seededNumber(seedStr + 'cv2', 10, 18, 2) * 1000;
    const fullUnitCost = Math.round(fixed / qty) + cvu;
    const rawOpts = [
      `${fullUnitCost.toLocaleString('fr-FR')} CDF / unité`,
      `${cvu.toLocaleString('fr-FR')} CDF / unité`,
      `${Math.round(fixed / qty).toLocaleString('fr-FR')} CDF / unité`,
      `${(fullUnitCost + 2500).toLocaleString('fr-FR')} CDF / unité`,
    ];
    const rotated = rotateOptions(rawOpts, 0, seedStr + 'ro_v1');
    return {
      id: `${session.id}_num_${seedStr}`,
      type: 'calcul',
      typeLabel: indexLabel,
      difficulty: 'Excellence & Blocus',
      question: `[${stage.title} · Coût Complet] Une série de ${formatFrenchCount(qty, 'lot')} supporte ${fixed.toLocaleString('fr-FR')} CDF de coûts fixes et ${cvu.toLocaleString('fr-FR')} CDF de charge variable unitaire. Quel est le coût complet d’un lot ?`,
      contextPrompt: 'Coût complet unitaire = (Charges Fixes ÷ Volume) + Coût Variable Unitaire.',
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `Quote-part fixe = ${Math.round(fixed / qty).toLocaleString('fr-FR')} CDF + variable ${cvu.toLocaleString('fr-FR')} CDF = ${fullUnitCost.toLocaleString('fr-FR')} CDF.`,
      corePrinciple: 'Un tarif durable doit absorber à la fois coûts variables et frais de structure.',
      detailedResolution: `(${fixed.toLocaleString('fr-FR')} ÷ ${qty}) + ${cvu.toLocaleString('fr-FR')} = ${fullUnitCost.toLocaleString('fr-FR')} CDF.`,
      trapBreakdown: 'Tarifer uniquement sur le coût variable laisse les charges fixes découvertes.',
      memoryAnchor: 'Coût Complet = (CF / Q) + CVu.',
    };
  }

  // Strict subject alignment: only use IBP/revenue growth for macro/budget/hr/business courses
  if (sim === 'macro_policy' || sim === 'budget' || sim === 'hr_payroll') {
    if (variantIndex === 0) {
      const ca = seededNumber(seedStr + 'ca', 70, 150, 10) * 1000000;
      const charges = Math.round(ca * (seededNumber(seedStr + 'ratio', 62, 78, 4) / 100));
      const ebit = ca - charges;
      const ibp = Math.max(Math.round(ca * 0.01), Math.round(ebit * 0.3));
      const net = ebit - ibp;
      const rawOpts = [
        `${net.toLocaleString('fr-FR')} CDF (IBP = ${ibp.toLocaleString('fr-FR')} CDF)`,
        `${ebit.toLocaleString('fr-FR')} CDF`,
        `${ibp.toLocaleString('fr-FR')} CDF`,
        `${(ebit + ibp).toLocaleString('fr-FR')} CDF`,
      ];
      const rotated = rotateOptions(rawOpts, 0, seedStr + 'gen');
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `[${stage.title} · ${course.code}] Dans une étude appliquée à « ${course.name} », les recettes s’élèvent à ${ca.toLocaleString('fr-FR')} CDF contre ${charges.toLocaleString('fr-FR')} CDF de charges admissibles. Avec un IBP de 30 % (plancher 1 % du CA), quel Résultat Net demeure acquis ?`,
        contextPrompt: 'Soustrayez les charges pour trouver le résultat fiscal, déterminez l’IBP puis déduisez-le.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `Résultat avant impôt = ${ebit.toLocaleString('fr-FR')} CDF ; IBP dû = ${ibp.toLocaleString('fr-FR')} CDF ; Net = ${net.toLocaleString('fr-FR')} CDF.`,
        corePrinciple: 'Le bénéfice net disponible s’apprécie systématiquement après impôt sur les sociétés.',
        detailedResolution: `1) RAI = ${ebit.toLocaleString('fr-FR')} CDF.\n2) IBP = Max(30% RAI ; 1% CA) = ${ibp.toLocaleString('fr-FR')} CDF.\n3) Résultat Net = ${net.toLocaleString('fr-FR')} CDF.`,
        trapBreakdown: 'Confondre Résultat Avant Impôt et Résultat Net surestime la capacité de distribution de 30 %.',
        memoryAnchor: 'RAI − MAX(30% RAI ; 1% CA) = Résultat Net.',
      };
    }

    const caAn1 = seededNumber(seedStr + 'ca1', 50, 110, 10) * 1000000;
    const pctCroissance = seededNumber(seedStr + 'gr', 20, 40, 5);
    const caAn2 = Math.round(caAn1 * (1 + pctCroissance / 100));
    const rawOpts = [
      `+${pctCroissance} %`,
      `+${pctCroissance + 10} %`,
      `+${Math.max(5, pctCroissance - 5)} %`,
      `+${Math.round(((caAn2 - caAn1) / caAn2) * 100)} %`,
    ];
    const rotated = rotateOptions(rawOpts, 0, seedStr + 'gen_v1');
    return {
      id: `${session.id}_num_${seedStr}`,
      type: 'calcul',
      typeLabel: indexLabel,
      difficulty: 'Excellence & Blocus',
      question: `[${stage.title} · Croissance] L’indicateur suivi dans « ${course.name} » évolue de ${(caAn1 / 1e6).toFixed(0)} M CDF (Période 1) à ${(caAn2 / 1e6).toFixed(1)} M CDF (Période 2). Quel est le taux de progression relatif exact ?`,
      contextPrompt: 'Variation (%) = (P2 − P1) ÷ P1 × 100.',
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `((${(caAn2 / 1e6).toFixed(1)} − ${(caAn1 / 1e6).toFixed(0)}) ÷ ${(caAn1 / 1e6).toFixed(0)}) × 100 = +${pctCroissance} %.`,
      corePrinciple: 'Tout taux d’évolution prend la période initiale (P1) pour dénominateur.',
      detailedResolution: `Écart = ${((caAn2 - caAn1) / 1e6).toFixed(1)} M ÷ ${(caAn1 / 1e6).toFixed(0)} M = +${pctCroissance} %.`,
      trapBreakdown: 'Diviser par P2 minorerait artificiellement la croissance mesurée.',
      memoryAnchor: 'Taux = (P2 − P1) ÷ P1 × 100.',
    };
  }

  // Non-business subjects: keep 100% aligned with course.keyTopics & session.lessonBody (no TVA/IBP/CDF)
  const topics = course.keyTopics.length > 0 ? course.keyTopics : [session.title];
  const topic = topics[seededNumber(seedStr + 'nb_t', 0, topics.length - 1, 1)];
  const clipText = (t: string, max = 105) => {
    const clean = t.replace(/\s+/g, ' ').trim();
    return clean.length > max ? `${clean.slice(0, max)}…` : clean;
  };
  const supportsNumericGrowth = sim === 'math_analysis' || sim === 'survey_stats' || sim === 'bureau_excel';
  if (variantIndex === 0 && supportsNumericGrowth) {
    const baseVal = seededNumber(seedStr + 'nb_v', 20, 80, 10);
    const pct = seededNumber(seedStr + 'nb_p', 15, 35, 5);
    const nextVal = Math.round(baseVal * (1 + pct / 100));
    const wrongDiff = nextVal - baseVal;
    const rawOpts = [
      `${nextVal} unités (+${pct} %)`,
      `${baseVal + pct} unités`,
      `${wrongDiff} unités`,
      `${Math.round(baseVal * (1 - pct / 100))} unités`,
    ];
    const rotated = rotateOptions(rawOpts, 0, seedStr + 'nb_num');
    return {
      id: `${session.id}_num_${seedStr}`,
      type: 'calcul',
      typeLabel: `${indexLabel} · ${course.code}`,
      difficulty: 'Approfondi',
      question: `[${stage.title} · ${course.code}] Dans un exercice de « ${course.name} » (${topic}), un échantillon passe de ${baseVal} unités à une hausse de ${pct} %. Quelle valeur finale obtient-on ?`,
      contextPrompt: `Variation proportionnelle : Valeur initiale × (1 + ${pct}/100).`,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `${baseVal} × (1 + ${pct}/100) = ${nextVal} unités.`,
      corePrinciple: `Relier un taux relatif (%) à la valeur de départ (${baseVal}) dans « ${topic} ».`,
      detailedResolution: `1) Augmentation = ${baseVal} × ${pct}% = ${wrongDiff}.\n2) Total = ${baseVal} + ${wrongDiff} = ${nextVal}.`,
      trapBreakdown: `Additionner directement ${pct} à ${baseVal} confond pourcentage et valeur absolue.`,
      memoryAnchor: 'Valeur finale = Initiale × (1 + taux).',
    };
  }

  const refExcerpt = clipText(
    variantIndex === 0
      ? (session.lessonBody || session.objective).split(/[.!?]/).map((s) => s.trim()).find((s) => s.length >= 25) || session.objective
      : session.concreteExample || session.objective,
    100
  );
  const rawOpts = [
    refExcerpt,
    `Écarter les données vérifiées de « ${topic} » au profit d’une conjecture`,
    `Traiter « ${session.title} » sans relier les faits à l’objectif du cours`,
    `Généraliser une observation isolée hors des conditions de « ${course.name} »`,
  ];
  const rotated = rotateOptions(rawOpts, 0, seedStr + (variantIndex === 0 ? 'nb_rule' : 'nb_app'));
  return {
    id: `${session.id}_num_${seedStr}`,
    type: 'analyse',
    typeLabel: `${indexLabel} · ${topic}`,
    difficulty: variantIndex === 0 ? 'Approfondi' : 'Excellence & Blocus',
    question:
      variantIndex === 0
        ? `[${course.code}] Dans « ${course.name} » (${session.title}), quelle règle essentielle se rapporte à « ${topic} » ?`
        : `[${course.code}] Dans « ${course.name} » (${session.title}), quelle application concrète illustre correctement « ${topic} » ?`,
    contextPrompt: `Principe visé : ${clipText(session.objective, 115)}`,
    options: rotated.options,
    correctIndex: rotated.correctIndex,
    explanation: `Référence de « ${session.title} » : ${refExcerpt}`,
    corePrinciple: session.objective,
    detailedResolution: `Notions : ${topic}\nÉnoncé exact : ${refExcerpt}`,
    trapBreakdown: `Évitez les réponses qui ignorent les conditions explicites de « ${course.name} ».`,
    memoryAnchor: `${topic} → ${clipText(refExcerpt, 68)}`,
  };
}

function buildDomainPitfallExercise(
  course: Course,
  session: LessonSession,
  stage: AcademicStage,
  seedStr: string
): LessonExercise {
  const profile = getLevelProfile(stage.id);
  if (stage.category === 'maternelle') {
    const pools: Record<string, Array<{ q: string; opts: string[]; exp: string; prin: string; trap: string }>> = {
      stage_m1: [
        {
          q: `Atelier Couleurs (« ${session.title} ») : comment éviter de mélanger deux couleurs différentes ?`,
          opts: ['Observer calmement chaque objet avant de le déposer', 'Tout poser très vite les yeux baissés', 'Mettre tous les jouets dans une seule boîte'],
          exp: 'Prendre une seconde pour regarder évite toute erreur de panier.',
          prin: 'Observer avant de poser.',
          trap: 'La précipitation mélange les couleurs.',
        },
        {
          q: `Pour compter 1, 2, 3 (« ${session.title} »), quel est le piège à éviter ?`,
          opts: ['Toucher deux fois le même objet avec son doigt', 'Pointer chaque objet une seule fois', 'Dire les nombres dans le bon ordre'],
          exp: 'Si on touche deux fois un objet, le compte devient faux.',
          prin: 'Un objet = un seul toucher.',
          trap: 'Recompter le même objet fausse le total.',
        },
      ],
      stage_m2: [
        {
          q: `Dans une cadence alternée (« ${session.title} »), quelle erreur brise la suite ?`,
          opts: ['Placer deux éléments pareils côte à côte au lieu d’alterner', 'Suivre le rythme un-deux-un-deux', 'Vérifier la carte précédente', 'Lire doucement à voix haute'],
          exp: 'Une suite alternée change régulièrement à chaque pas.',
          prin: 'Garder le rythme sans doublon.',
          trap: 'Deux symboles identiques cassent l’alternance.',
        },
        {
          q: `Quand on compte jusqu’à 10 (« ${session.title} »), quel est le piège fréquent ?`,
          opts: ['Sauter un chiffre entre six et neuf', 'S’aider des dix doigts ouverts', 'Compter lentement chaque jeton', 'Relire de 1 à 10'],
          exp: 'Il faut dire chaque nombre à son tour sans saut.',
          prin: 'Aucun chiffre oublié de 1 à 10.',
          trap: 'Aller trop vite fait sauter 7 ou 8.',
        },
      ],
      stage_m3: [
        {
          q: `Pour compter les syllabes d’un mot (« ${session.title} »), quelle erreur faut-il éviter ?`,
          opts: ['Compter les lettres écrites plutôt que les frappes orales', 'Frapper une fois par son coupé', 'Dire le mot posément', 'Vérifier sur ses doigts'],
          exp: 'Les syllabes se comptent à l’oreille en frappant dans ses mains.',
          prin: '1 frappe = 1 syllabe orale.',
          trap: 'Les lettres sont toujours plus nombreuses que les syllabes.',
        },
        {
          q: `Entre 10 et 20 (« ${session.title} »), quelle faute arrive le plus souvent ?`,
          opts: ['Oublier le paquet de 10 de départ', 'Partir de 10 puis ajouter les unités', 'Suivre la bande numérique pas à pas', 'Recompter les unités ajoutées'],
          exp: 'Une dizaine forme déjà un paquet de 10 acquis.',
          prin: '10 + unités = 11 à 20.',
          trap: 'Oublier la dizaine fait retomber sous 10.',
        },
      ],
    };
    const list = pools[stage.id] || pools.stage_m3;
    const p = list[seededNumber(seedStr + 'mpick', 0, list.length - 1, 1)];
    const rotated = rotateOptions(p.opts, 0, seedStr + 'mp');
    return {
      id: `${session.id}_pit_${seedStr}`,
      type: 'piege',
      typeLabel: `Vigilance Douce (${profile.band})`,
      difficulty: 'Excellence & Blocus',
      question: p.q,
      contextPrompt: `Repère de ${stage.teacherTitle.split('·')[0].trim()} — ${course.name}.`,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: p.exp,
      corePrinciple: p.prin,
      detailedResolution: p.exp,
      trapBreakdown: p.trap,
      memoryAnchor: p.prin,
    };
  }

  if (stage.category === 'primaire') {
    const pools: Record<string, Array<{ q: string; opts: string[]; exp: string; prin: string }>> = {
      stage_p1: [
        {
          q: `En addition posée (« ${session.title} »), quelle maladresse fausse aussitôt le total ?`,
          opts: ['Placer les unités sous les dizaines', 'Aligner la colonne des unités à droite', 'Commencer par la colonne de droite', 'Reporter la retenue au-dessus des dizaines'],
          exp: 'L’alignement strict unités sous unités empêche tout décalage.',
          prin: 'Toujours aligner par la droite (unités).',
        },
        {
          q: `À la caisse (« ${session.title} »), quel piège surgit quand on rend la monnaie ?`,
          opts: ['Additionner billet et prix au lieu de soustraire', 'Calculer Billet − Prix', 'Vérifier que Prix + Monnaie = Billet', 'Écrire l’unité CDF'],
          exp: 'La monnaie rendue est forcément inférieure au billet donné.',
          prin: 'Monnaie = Billet donné − Prix.',
        },
      ],
      stage_p2: [
        {
          q: `Sur un étalage de marché (« ${session.title} »), quelle confusion revient le plus souvent ?`,
          opts: ['Appeler bénéfice la somme totale encaissée', 'Retirer le coût d’achat des articles vendus', 'Compter uniquement les articles cédés', 'Contrôler le stock restant'],
          exp: 'La caisse contient aussi le remboursement du coût d’achat ; seule la différence fait le bénéfice.',
          prin: 'Recette ≠ Bénéfice.',
        },
        {
          q: `En mesures géométriques (« ${session.title} »), quelle erreur confond deux grandeurs ?`,
          opts: ['Multiplier longueur × largeur pour trouver un périmètre', 'Additionner les quatre côtés du contour', 'Utiliser deux fois (Longueur + largeur)', 'Préciser le mètre (m) comme unité'],
          exp: 'Longueur × largeur calcule la surface intérieure (aire), jamais le tour (périmètre).',
          prin: 'Périmètre = contour | Aire = surface.',
        },
      ],
      stage_p3: [
        {
          q: `Sur une remise TENAFEP (« ${session.title} »), quel piège attend l’élève pressé ?`,
          opts: ['Répondre avec la réduction seule sans la soustraire du prix initial', 'Calculer la remise puis la retrancher', 'Relire la question finale mot à mot', 'Vérifier que le prix net diminue'],
          exp: 'La réduction est une étape intermédiaire ; la question demande le prix final à payer.',
          prin: 'Prix final = Initial − Réduction.',
        },
        {
          q: `Sur un trajet à vitesse régulière (« ${session.title} »), quelle faute d’opération faut-il éviter ?`,
          opts: ['Additionner km/h et heures au lieu de multiplier', 'Calculer Vitesse × Durée', 'Vérifier que la durée est bien en heures', 'Contrôler la vraisemblance du nombre de km'],
          exp: 'À vitesse régulière, Distance = Vitesse × Temps.',
          prin: 'D = V × T.',
        },
      ],
    };
    const list = pools[stage.id] || pools.stage_p3;
    const p = list[seededNumber(seedStr + 'ppick', 0, list.length - 1, 1)];
    const rotated = rotateOptions(p.opts, 0, seedStr + 'pp');
    return {
      id: `${session.id}_pit_${seedStr}`,
      type: 'piege',
      typeLabel: `Déjouer le Piège (${stage.years})`,
      difficulty: 'Excellence & Blocus',
      question: p.q,
      contextPrompt: `Méthode AEHS — ${course.name}.`,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: p.exp,
      corePrinciple: p.prin,
      detailedResolution: p.exp,
      trapBreakdown: p.exp,
      memoryAnchor: p.prin,
    };
  }

  const trapsPool: Array<{ keys: string[]; q: string; ok: string; wrong: string[]; exp: string; prin: string; res: string; trap: string; anc: string }> = [
    {
      keys: ['accounting', 'tax'],
      q: `Une société affiche un bénéfice net positif, pourtant ses fournisseurs rejettent ses chèques sans provision. Quelle faille explique ce paradoxe ?`,
      ok: 'Les ventes enregistrées à crédit (411) gonflent le résultat comptable alors que les décaissements de stocks et frais ont asséché la banque (521)',
      wrong: [
        'Les dotations aux amortissements représentent des retraits directs sur le compte bancaire',
        'Obtenir un délai fournisseur plus long détruit immédiatement la trésorerie',
        'Le résultat net doit toujours être strictement identique au solde bancaire',
      ],
      exp: 'Résultat (engagement) et Trésorerie (encaissement/décaissement) obéissent à des horloges distinctes via le BFR.',
      prin: 'Distinguer Profit comptable (Compte de résultat) et Liquidité réelle (Banque/Caisse).',
      res: '1) Recenser les créances clients échues (411).\n2) Mesurer la rotation des stocks.\n3) Synchroniser encaissements et échéances.',
      trap: 'Croire que chaque franc de bénéfice est immédiatement disponible en banque.',
      anc: 'Vente facturée ≠ Cash encaissé.',
    },
    {
      keys: ['accounting', 'tax'],
      q: `Un comptable passe un groupe électrogène neuf de 40 M CDF (durée 5 ans) intégralement en charge de réparation (Classe 6). Quel principe OHADA viole-t-il ?`,
      ok: 'La spécialisation des exercices et la distinction immobilisation/charge : cet actif durable relève de la Classe 2 et s’amortit sur 5 ans',
      wrong: [
        'Tout équipement électrique doit figurer au passif en capitaux propres permanents',
        'Un achat payé comptant ne s’inscrit jamais au bilan de l’entreprise',
        'La TVA sur immobilisation oblige à classer le bien en produits exceptionnels',
      ],
      exp: 'Un bien servant plus d’un exercice économique s’inscrit à l’actif immobilisé et se répartit par dotation aux amortissements.',
      prin: 'Actif durable (> 1 an) → Classe 2 + Amortissement annuel.',
      res: '1) Enregistrer en Classe 2 pour sa valeur d’acquisition.\n2) Calculer l’annuité d’amortissement (681).\n3) Préserver la fidélité des états annuels.',
      trap: 'Imputer un investissement pluriannuel sur un seul exercice ruine artificiellement le résultat N.',
      anc: 'CAPEX = Classe 2 + Amortissement.',
    },
    {
      keys: ['tax'],
      q: `Une entreprise réalise 120 M CDF de ventes mais termine en léger déficit fiscal. Est-elle dispensée de tout règlement d’IBP en RDC ?`,
      ok: 'Non : le minimum fiscal forfaitaire (1 % du chiffre d’affaires, soit 1,2 M CDF) s’applique même sans bénéfice imposable (hors régimes d’exonération)',
      wrong: [
        'Oui : tout déficit comptable annule automatiquement l’ensemble des contributions DGI',
        'Non : elle doit payer 30 % de son chiffre d’affaires brut indépendamment des charges',
        'Oui : la TVA facturée aux clients tient lieu d’impôt direct sur les sociétés',
      ],
      exp: 'La loi fiscale prévoit un plancher sur le chiffre d’affaires pour éviter l’érosion complète de l’impôt.',
      prin: 'Comparer systématiquement 30 % du bénéfice imposable et 1 % du chiffre d’affaires.',
      res: '1) Évaluer 30 % × Bénéfice fiscal.\n2) Évaluer 1 % × CA.\n3) Retenir le maximum des deux.',
      trap: 'Budgéter zéro impôt en année creuse expose à des pénalités DGI.',
      anc: 'IBP = MAX(30 % Résultat fiscal ; 1 % CA).',
    },
    {
      keys: ['finance', 'math_fin', 'entrepreneurship'],
      q: `Pourquoi préférer la VAN au seul Délai de Récupération (Payback) lors d’un comité d’investissement ?`,
      ok: 'Le Payback simple ignore la valeur temps de l’argent et tous les flux positifs intervenant après le remboursement du capital',
      wrong: [
        'Le Payback surestime les flux lointains en les capitalisant au WACC',
        'La VAN néglige totalement le coût initial d’investissement I0',
        'Un Payback court assure mathématiquement une création de valeur positive',
      ],
      exp: 'Un projet à retour rapide peut cesser de produire juste après, alors qu’un projet légèrement plus long crée une valeur nette bien supérieure.',
      prin: 'Seule la VAN agrège tous les flux sur l’horizon complet à leur valeur actuelle.',
      res: '1) Actualiser chaque flux au coût du capital.\n2) Soustraire I0.\n3) Compléter par le Payback actualisé pour le risque de liquidité.',
      trap: 'Écarter un projet structurant simplement parce que son Payback dépasse 24 mois.',
      anc: 'Payback = Vitesse | VAN = Valeur créée.',
    },
    {
      keys: ['general', 'law', 'ethics', 'project_gantt', 'production_ro', 'entrepreneurship', 'marketing', 'finance'],
      q: `Dans l’exécution d’une mission critique (« ${course.name} »), quelle règle méthodologique protège contre les biais de jugement et erreurs coûteuses ?`,
      ok: 'Recouper les pièces sources indépendantes, expliciter les hypothèses chiffrées et documenter la traçabilité avant toute validation',
      wrong: [
        'Signer sans contrôle toute note présentée dans l’urgence hiérarchique',
        'Reconduire les chiffres de l’année passée sans tester les nouvelles contraintes',
        'Effacer les anomalies mineures des annexes afin d’accélérer l’envoi',
      ],
      exp: 'Toute décision fiable s’appuie sur des données sourcées, vérifiées contradictoirement et archivées.',
      prin: 'Zéro validation sans preuve documentée et calcul vérifiable.',
      res: '1) Remonter à la pièce justificative primaire.\n2) Vérifier la cohérence normative.\n3) Formaliser la décision par écrit.',
      trap: 'L’urgence et l’habitude sont les principales sources d’erreurs d’audit.',
      anc: 'Pièce vérifiée > Supposition orale.',
    },
  ];

  const matching = trapsPool.filter((t) => t.keys.includes(course.simType));
  if (matching.length === 0) {
    const topics = course.keyTopics.length > 0 ? course.keyTopics : [session.title];
    const mainTopic = topics[seededNumber(seedStr + 'dp_t', 0, topics.length - 1, 1)];
    const rawOpts = [
      `Vérifier les conditions et définitions exactes de « ${mainTopic} » avant de conclure`,
      `Appliquer une règle étrangère sans contrôler l’énoncé de « ${session.title} »`,
      `Conclure uniquement par intuition sans confronter l’exemple de « ${course.name} »`,
      `Ignorer les hypothèses de départ pour gagner du temps`,
    ];
    const validated = rotateOptions(rawOpts, 0, seedStr + 'dompit_aligned');
    return {
      id: `${session.id}_pit_${seedStr}`,
      type: 'piege',
      typeLabel: `Vigilance Méthodologique (${profile.band})`,
      difficulty: 'Excellence & Blocus',
      question: `[${stage.title} · ${course.code}] En abordant « ${mainTopic} » dans « ${session.title} », quel réflexe évite l’erreur la plus fréquente ?`,
      contextPrompt: `Atelier critique « ${course.name} » — ${session.title}.`,
      options: validated.options,
      correctIndex: validated.correctIndex,
      explanation: `Dans « ${course.name} », maîtriser « ${mainTopic} » exige de vérifier d’abord les définitions, hypothèses et conditions avant d’appliquer la règle.`,
      corePrinciple: session.objective,
      detailedResolution: `1) Relire l’objectif : ${session.objective}\n2) Vérifier les données et définitions de « ${mainTopic} ».\n3) Confronter le résultat au cas concret.`,
      trapBreakdown: 'Répondre trop vite sans contrôler les conditions propres au cours mène à des erreurs d’application.',
      memoryAnchor: `${course.code} : vérifier « ${mainTopic} » avant de conclure.`,
    };
  }

  const picked = matching[seededNumber(seedStr + 'tpick', 0, matching.length - 1, 1)];
  const rotated = rotateOptions([picked.ok, ...picked.wrong], 0, seedStr + 'dompit');

  return {
    id: `${session.id}_pit_${seedStr}`,
    type: 'piege',
    typeLabel: `Vigilance Méthodologique (${profile.band})`,
    difficulty: 'Excellence & Blocus',
    question: `[${stage.title} · ${course.code}] ${picked.q}`,
    contextPrompt: `Atelier critique « ${course.name} » — ${session.title}.`,
    options: rotated.options,
    correctIndex: rotated.correctIndex,
    explanation: picked.exp,
    corePrinciple: picked.prin,
    detailedResolution: picked.res,
    trapBreakdown: picked.trap,
    memoryAnchor: picked.anc,
  };
}

function buildFromPracticeScenario(
  course: Course,
  session: LessonSession,
  stage: AcademicStage,
  seedStr: string
): LessonExercise | null {
  const sc = course.practiceScenario;
  if (!sc || !sc.taskPrompt) return null;

  if (sc.options && sc.options.length >= 3) {
    const safeIdx = Math.max(0, Math.min(sc.options.length - 1, sc.expectedOptionIndex ?? 0));
    const correctText = sc.options[safeIdx];
    const rotated = rotateOptions(sc.options, safeIdx, seedStr + 'sc_ch');
    return {
      id: `${session.id}_scenario_${course.id}_${seedStr}`,
      type: 'analyse',
      typeLabel: `Mise en Situation · ${sc.roleTitle || course.code}`,
      difficulty: 'Excellence & Blocus',
      question: sc.taskPrompt,
      contextPrompt: sc.companyContext
        ? `${sc.companyContext} (${course.name})`
        : `Atelier appliqué : ${course.name} (${stage.years}).`,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: sc.stepByStepHint || `Décision validée : « ${correctText} ».`,
      corePrinciple: sc.stepByStepHint || session.objective,
      detailedResolution: `1) Contexte : ${sc.companyContext || session.title}\n2) Indice : ${sc.stepByStepHint}\n3) Choix exact : ${correctText}`,
      trapBreakdown: 'Confrontez chaque option aux contraintes réglementaires et chiffrées de l’énoncé.',
      memoryAnchor: `${sc.roleTitle || course.code} : ${correctText.slice(0, 72)}${correctText.length > 72 ? '…' : ''}`,
    };
  }

  if (typeof sc.expectedNumber === 'number' && Number.isFinite(sc.expectedNumber) && sc.expectedNumber !== 0) {
    const target = sc.expectedNumber;
    const unit = sc.unit ? ` ${sc.unit}` : '';
    const fmt = (n: number) => {
      const rounded = Number.isInteger(target) ? Math.round(n) : Math.round(n * 100) / 100;
      return `${rounded.toLocaleString('fr-FR')}${unit}`;
    };
    const candSet = new Set<string>([fmt(target)]);
    const multipliers = [0.75, 1.25, 0.5, 1.5, 1.1, 0.9];
    const offsets = [target > 100 ? Math.round(target * 0.15) : 2, target > 100 ? -Math.round(target * 0.15) : -1, 1, 3];
    const distractors: string[] = [];
    for (const m of multipliers) {
      const txt = fmt(target * m);
      if (!candSet.has(txt) && distractors.length < 3) {
        candSet.add(txt);
        distractors.push(txt);
      }
    }
    for (const off of offsets) {
      const txt = fmt(target + off);
      if (!candSet.has(txt) && distractors.length < 3) {
        candSet.add(txt);
        distractors.push(txt);
      }
    }
    if (distractors.length >= 2) {
      const rawOpts = [fmt(target), ...distractors.slice(0, 3)];
      const rotated = rotateOptions(rawOpts, 0, seedStr + 'sc_num');
      return {
        id: `${session.id}_scenario_num_${course.id}_${seedStr}`,
        type: 'calcul',
        typeLabel: `Défi Chiffré · ${sc.roleTitle || course.code}`,
        difficulty: 'Excellence & Blocus',
        question: sc.taskPrompt,
        contextPrompt: sc.companyContext
          ? `${sc.companyContext} — ${sc.inputLabel}`
          : `Application : ${course.name}.`,
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `${sc.stepByStepHint ? `${sc.stepByStepHint} ` : ''}Valeur attendue : ${fmt(target)}.`,
        corePrinciple: sc.stepByStepHint || session.objective,
        detailedResolution: `1) Données : ${sc.companyContext || session.concreteExample}\n2) Démarche : ${sc.stepByStepHint}\n3) Résultat : ${fmt(target)}.`,
        trapBreakdown: 'Contrôlez les unités et les étapes intermédiaires.',
        memoryAnchor: `${sc.inputLabel} = ${fmt(target)}`,
      };
    }
  }

  return null;
}

function buildPeerSessionExercise(
  course: Course,
  session: LessonSession,
  stage: AcademicStage,
  seedStr: string,
  completedSessionIds?: string[]
): LessonExercise | null {
  const completedSet =
    completedSessionIds && completedSessionIds.length > 0
      ? new Set(completedSessionIds)
      : null;
  if (!completedSet) return null;

  const peerSessions = (course.sessions || []).filter(
    (s) =>
      s.id !== session.id &&
      completedSet.has(s.id) &&
      s.checkQuestion &&
      Array.isArray(s.checkOptions) &&
      s.checkOptions.length >= 2 &&
      Number.isInteger(s.correctIndex) &&
      s.correctIndex >= 0 &&
      s.correctIndex < s.checkOptions.length
  );
  if (peerSessions.length === 0) return null;

  const pickIdx = seededNumber(seedStr + 'peer', 0, peerSessions.length - 1, 1);
  const peer = peerSessions[pickIdx];
  const cleaned = dedupeOptionsPreserveCorrect(peer.checkOptions, peer.correctIndex);
  if (!cleaned) return null;

  return {
    id: `${session.id}_peer_${peer.id}_${seedStr}`,
    type: 'concept',
    typeLabel: stage.category === 'maternelle' ? 'Souvenir d’Éveil' : 'Pont entre Séances',
    difficulty: 'Approfondi',
    question: peer.checkQuestion,
    contextPrompt: `Réactivation croisée — ${course.name} (${peer.title}).`,
    options: cleaned.options,
    correctIndex: cleaned.correctIndex,
    explanation: peer.checkExplanation,
    corePrinciple: `Compétence liée : ${peer.objective}`,
    detailedResolution: `Séance associée : ${peer.title}\n${peer.checkExplanation}`,
    trapBreakdown: 'Veillez à distinguer la règle exacte de chaque séance du module.',
    memoryAnchor: `${peer.title} : ${cleaned.options[cleaned.correctIndex].slice(0, 70)}`,
  };
}

function buildTopicApplicationExercise(
  course: Course,
  session: LessonSession,
  stage: AcademicStage,
  seedStr: string,
  topicOffset = 0,
  _stageCourses?: Course[]
): LessonExercise {
  const topics = course.keyTopics.length > 0 ? course.keyTopics : [session.title];
  const idx = (seededNumber(seedStr + 'tp', 0, topics.length - 1, 1) + topicOffset) % topics.length;
  const mainTopic = topics[idx];
  const profile = getLevelProfile(stage.id);
  const clip = (txt: string, max = 95) => {
    const clean = (txt || '').replace(/\s+/g, ' ').trim();
    return clean.length > max ? `${clean.slice(0, max)}…` : clean;
  };

  // Use same-course content sentences as distractors (never unrelated subjects or meta-questions)
  const rawSentences = (session.lessonBody || '')
    .split(/[.!?]/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 22);
  const keyFact = rawSentences[topicOffset % Math.max(1, rawSentences.length)] || session.concreteExample || session.objective;

  const sameCourseWrongs =
    stage.category === 'maternelle'
      ? [
          `Faire tout le contraire sans écouter « ${mainTopic} »`,
          `Mélanger les objets sans regarder le modèle`,
        ]
      : [
          `Affirmer que « ${mainTopic} » s’applique sans tenir compte des règles de « ${course.name} »`,
          `Remplacer « ${mainTopic} » par une règle non vérifiée étrangère à la séance`,
          `Omettre l’étape de vérification décrite dans « ${session.title} »`,
        ];

  const isExampleVariant = topicOffset % 2 === 1 && Boolean(session.concreteExample?.trim());
  const correctStatement = isExampleVariant
    ? clip(session.concreteExample, 96)
    : clip(keyFact, 96);

  const qTemplates =
    stage.category === 'maternelle'
      ? [
          `Dans « ${session.title} », qu’est-ce qui est juste pour « ${mainTopic} » ?`,
          `Quel bon exemple montre « ${mainTopic} » dans « ${course.name} » ?`,
        ]
      : isExampleVariant
      ? [
          `Dans « ${course.name} » (${session.title}), quel exemple concret met directement en pratique « ${mainTopic} » ?`,
          `Quelle situation illustre fidèlement le principe de « ${mainTopic} » vu dans « ${session.title} » ?`,
        ]
      : [
          `[${course.code}] À propos de « ${mainTopic} » dans « ${session.title} », quelle affirmation est exacte selon le cours ?`,
          `Dans « ${course.name} », quel énoncé traduit fidèlement la notion « ${mainTopic} » ?`,
        ];
  const q = qTemplates[seededNumber(seedStr + 'tpl', 0, qTemplates.length - 1, 1)];
  const rawOpts = [
    correctStatement,
    ...sameCourseWrongs.slice(0, stage.category === 'maternelle' ? 2 : 3),
  ];
  const validated = rotateOptions(rawOpts, 0, seedStr + 'tap_content');
  return {
    id: `${session.id}_topic_${topicOffset}_${seedStr}`,
    type: 'analyse',
    typeLabel:
      stage.category === 'maternelle'
        ? `Découverte (${mainTopic})`
        : `Application (${profile.band}) : ${mainTopic}`,
    difficulty: 'Approfondi',
    question: q,
    contextPrompt: `Unité ${course.code} — ${course.name} (${session.title}).`,
    options: validated.options,
    correctIndex: validated.correctIndex,
    explanation: isExampleVariant
      ? `L’exemple de référence dans « ${session.title} » est : ${session.concreteExample}.`
      : `Selon le cours « ${course.name} » : ${keyFact}.`,
    corePrinciple: session.objective,
    detailedResolution: `Notion : ${mainTopic}\nÉnoncé exact : ${correctStatement}\nRepère : ${clip(session.checkExplanation || session.objective, 110)}`,
    trapBreakdown: 'Les autres options contredisent le contenu de la séance ou omettent une condition essentielle.',
    memoryAnchor: `${mainTopic} : ${clip(correctStatement, 65)}`,
  };
}

function buildTfJustExercise(
  course: Course,
  session: LessonSession,
  stage: AcademicStage,
  seedStr: string
): LessonExercise {
  const topics = course.keyTopics.length > 0 ? course.keyTopics : [session.title];
  const topic = topics[seededNumber(seedStr + 'tf_t', 0, topics.length - 1, 1)];
  const clip = (txt: string, max = 120) => {
    const clean = (txt || '').replace(/\s+/g, ' ').trim();
    return clean.length > max ? `${clean.slice(0, max)}…` : clean;
  };
  const sentences = (session.lessonBody || '')
    .split(/[.!?]/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 24);
  const baseSentence = sentences[0] || session.objective || session.title;
  const statementIsTrue = seededNumber(seedStr + 'tf_bool', 0, 1, 1) === 0;

  const statement = statementIsTrue
    ? clip(baseSentence, 128)
    : stage.category === 'maternelle'
    ? `Dans « ${session.title} », on peut réussir « ${topic} » sans regarder ni compter doucement.`
    : `Dans « ${course.name} », pour appliquer « ${topic} », il est inutile de respecter les conditions de « ${session.title} ».`;

  const justifications = statementIsTrue
    ? [
        {
          id: `${session.id}_tf_j0_${seedStr}`,
          text:
            stage.category === 'maternelle'
              ? `Oui, c’est exactement ce que nous apprenons dans « ${session.title} ».`
              : `Exact : c’est établi par le cours « ${course.name} » (${clip(session.checkExplanation || session.objective, 90)}).`,
          correct: true,
          feedback: 'Justification conforme au contenu exact du cours.',
        },
        {
          id: `${session.id}_tf_j1_${seedStr}`,
          text:
            stage.category === 'maternelle'
              ? `Non, ce jeu n’appartient pas du tout à notre classe.`
              : `Faux : cette règle contredit directement l’exemple étudié dans « ${session.title} ».`,
          correct: false,
          feedback: 'Relisez la leçon : cette affirmation est bien établie par le cours.',
        },
        {
          id: `${session.id}_tf_j2_${seedStr}`,
          text:
            stage.category === 'maternelle'
              ? `Non, il faut toujours tout mélanger sans réfléchir.`
              : `Faux : cette notion ne s’applique à aucun exemple de « ${course.name} ».`,
          correct: false,
          feedback: 'L’énoncé reprend un principe central de la séance.',
        },
      ]
    : [
        {
          id: `${session.id}_tf_j0_${seedStr}`,
          text:
            stage.category === 'maternelle'
              ? `Non, pour bien réussir « ${topic} », il faut observer calmement et suivre la règle.`
              : `Faux : dans « ${course.name} », il faut toujours vérifier les conditions et la méthode de « ${topic} ».`,
          correct: true,
          feedback: 'Bonne détection de l’erreur et justification rigoureuse.',
        },
        {
          id: `${session.id}_tf_j1_${seedStr}`,
          text:
            stage.category === 'maternelle'
              ? `Oui, on devine toujours la bonne réponse sans regarder.`
              : `Vrai : dans « ${course.name} », les conditions d’application sont toujours facultatives.`,
          correct: false,
          feedback: 'Ignorer les conditions d’un cours provoque des erreurs systématiques.',
        },
        {
          id: `${session.id}_tf_j2_${seedStr}`,
          text:
            stage.category === 'maternelle'
              ? `Oui, il suffit de fermer les yeux pour bien compter.`
              : `Vrai : aucune vérification n’est nécessaire pour valider « ${session.title} ».`,
          correct: false,
          feedback: 'La rigueur exige toujours une vérification méthodique.',
        },
      ];

  return {
    id: `${session.id}_tf_${seedStr}`,
    type: 'piege',
    typeLabel: stage.category === 'maternelle' ? 'Vrai ou Faux ?' : `Vrai / Faux Justifié · ${course.code}`,
    difficulty: 'Fondamental',
    question: `Vrai ou Faux : « ${statement} »`,
    contextPrompt: `Analyse critique — ${course.name} (${session.title}).`,
    options: ['Vrai', 'Faux'],
    correctIndex: statementIsTrue ? 0 : 1,
    itemFormat: 'tf_just',
    tfJust: {
      statementIsTrue,
      justifications,
    },
    explanation: statementIsTrue
      ? `L’affirmation est VRAIE. ${session.checkExplanation || session.objective}`
      : `L’affirmation est FAUSSE. ${session.checkExplanation || session.objective}`,
    corePrinciple: session.objective,
    detailedResolution: `1) Énoncé testé : « ${statement} »\n2) Verdict : ${statementIsTrue ? 'Vrai' : 'Faux'}.\n3) Preuve : ${session.checkExplanation || session.objective}`,
    trapBreakdown: 'Identifiez d’abord si une négation ou omission fausse la règle du cours, puis choisissez la justification correspondante.',
    memoryAnchor: `${topic} → ${statementIsTrue ? 'Vrai' : 'Faux'}`,
  };
}

/**
 * Génère une série complète de 6 exercices dédupliqués et équilibrés (PositionBag)
 * par séance et par vague d'entraînement (batchSeed >= 0).
 */
export function generateDetailedExerciseSuite(
  course: Course,
  session: LessonSession,
  stage: AcademicStage,
  batchSeed = 0,
  stageCourses?: Course[],
  completedSessionIds?: string[]
): LessonExercise[] {
  const candidates: LessonExercise[] = [];
  const seedBase = `${course.id}_${session.id}_b${batchSeed}`;
  const quizPool = course.quizQuestions || [];
  let usedQuizIdx = -1;

  if (batchSeed === 0) {
    const cleanedCheck = dedupeOptionsPreserveCorrect(session.checkOptions, session.correctIndex);
    if (cleanedCheck) {
      const correctOpt = cleanedCheck.options[cleanedCheck.correctIndex];
      candidates.push({
        id: `${session.id}_ex1_b0`,
        type: 'concept',
        typeLabel: 'Validation Maïeutique',
        difficulty: 'Fondamental',
        question: session.checkQuestion,
        contextPrompt: `Contrôle immédiat sur « ${session.title} ».`,
        options: cleanedCheck.options,
        correctIndex: cleanedCheck.correctIndex,
        explanation: session.checkExplanation,
        corePrinciple: `Idée force : ${session.objective}`,
        detailedResolution: `1) Rappel : « ${session.lessonBody.slice(0, 170)}${session.lessonBody.length > 170 ? '…' : ''} »\n2) Réponse exacte : « ${correctOpt} ».\n3) Justification : ${session.checkExplanation}`,
        trapBreakdown: `Confrontez chaque proposition aux conditions posées dans « ${session.title} ».`,
        memoryAnchor: `Réflexe : « ${correctOpt.slice(0, 82)}${correctOpt.length > 82 ? '…' : ''} »`,
      });
    } else {
      console.warn(`[exerciseBankGenerator] Invalid checkOptions/correctIndex in "${stage.id}/${course.id}/${session.id}".`);
    }
  } else if (quizPool.length > 0) {
    usedQuizIdx = (batchSeed - 1) % quizPool.length;
    const built = buildFromQuizQuestion(
      quizPool[usedQuizIdx],
      `${session.id}_ex1_b${batchSeed}`,
      `Approfondissement (Vague ${batchSeed + 1})`,
      'Fondamental',
      course,
      session
    );
    if (built) candidates.push(built);
  } else {
    candidates.push(buildTopicApplicationExercise(course, session, stage, `${seedBase}_t1`, 0, stageCourses));
  }

  candidates.push(
    buildNumericSimExercise(
      course,
      session,
      stage,
      `${seedBase}_num1`,
      stage.category === 'maternelle' ? 'Jeu Chiffré' : 'Calcul & Application Chiffrée',
      0
    )
  );

  // Include at least one complete Vrai/Faux + justification item per suite
  candidates.push(buildTfJustExercise(course, session, stage, `${seedBase}_tf1`));

  if (quizPool.length > 0) {
    let qIdx = (batchSeed + (session.id.endsWith('2') ? 1 : 0)) % quizPool.length;
    if (qIdx === usedQuizIdx && quizPool.length > 1) {
      qIdx = (qIdx + 1) % quizPool.length;
    }
    if (qIdx !== usedQuizIdx) {
      const built = buildFromQuizQuestion(
        quizPool[qIdx],
        `${session.id}_ex3_b${batchSeed}`,
        'Vérification Conceptuelle',
        'Approfondi',
        course,
        session
      );
      if (built) candidates.push(built);
    } else {
      const peer = buildPeerSessionExercise(course, session, stage, `${seedBase}_peer3`, completedSessionIds);
      candidates.push(
        peer || buildTopicApplicationExercise(course, session, stage, `${seedBase}_t2`, 1, stageCourses)
      );
    }
  } else {
    const peer = buildPeerSessionExercise(course, session, stage, `${seedBase}_peer3`, completedSessionIds);
    candidates.push(
      peer || buildTopicApplicationExercise(course, session, stage, `${seedBase}_t2`, 1, stageCourses)
    );
  }

  candidates.push(buildDomainPitfallExercise(course, session, stage, `${seedBase}_pit`));

  candidates.push(
    buildNumericSimExercise(
      course,
      session,
      stage,
      `${seedBase}_num2_variant`,
      stage.category === 'maternelle' ? 'Observation & Logique' : 'Problème Complémentaire',
      1
    )
  );

  const realPractice = buildFromPracticeScenario(course, session, stage, `${seedBase}_ex6`);
  if (realPractice) {
    candidates.push(realPractice);
  }
  const peerEx = buildPeerSessionExercise(course, session, stage, `${seedBase}_ex6_peer`, completedSessionIds);
  if (peerEx) {
    candidates.push(peerEx);
  }

  // Gate multi-company finance/ops scenarios strictly to business/accounting/tax/finance courses
  const isBusinessCourse =
    stage.category !== 'maternelle' &&
    stage.category !== 'primaire' &&
    BUSINESS_SIM_TYPES.has(course.simType);
  if (isBusinessCourse) {
    candidates.push(buildMultiCompanyScenarioExercise(course, session, `${seedBase}_mc`));
  }

  candidates.push(buildTopicApplicationExercise(course, session, stage, `${seedBase}_extra1`, 2, stageCourses));
  candidates.push(buildTopicApplicationExercise(course, session, stage, `${seedBase}_extra2`, 3, stageCourses));
  if (isBusinessCourse) {
    candidates.push(buildMultiCompanyScenarioExercise(course, session, `${seedBase}_mc_alt1`));
    candidates.push(buildMultiCompanyScenarioExercise(course, session, `${seedBase}_mc_alt2`));
  }
  candidates.push(buildDomainPitfallExercise(course, session, stage, `${seedBase}_pit_alt`));

  let deduped = deduplicateExercises(candidates);

  // Backfill deterministically if deduplication left fewer than 6 items
  let backfillStep = 0;
  while (deduped.length < 6 && backfillStep < 6) {
    const extraTopic = buildTopicApplicationExercise(
      course,
      session,
      stage,
      `${seedBase}_bf_${backfillStep}`,
      4 + backfillStep,
      stageCourses
    );
    const extraNum = buildNumericSimExercise(
      course,
      session,
      stage,
      `${seedBase}_bfnum_${backfillStep}`,
      stage.category === 'maternelle' ? 'Jeu Complémentaire' : 'Exercice Complémentaire',
      (backfillStep % 2) as 0 | 1
    );
    deduped = deduplicateExercises([...deduped, extraTopic, extraNum]);
    backfillStep++;
  }

  const suite = deduped.slice(0, 6);
  const suiteBag = new PositionBag();

  const finalized: LessonExercise[] = [];
  for (let idx = 0; idx < suite.length; idx++) {
    const ex = suite[idx];
    if (ex.itemFormat === 'tf_just' && ex.tfJust) {
      // Preserve ["Vrai", "Faux"] button order; rotate justifications once with PositionBag
      const jList = ex.tfJust.justifications;
      const correctIdx = jList.findIndex((j) => j.correct);
      if (jList.length >= 2 && correctIdx >= 0) {
        const correctJ = jList[correctIdx];
        const wrongJs = jList.filter((_, ji) => ji !== correctIdx);
        const jSeed = hashSeed(`${seedBase}_tfj_${idx}`);
        const jPos = suiteBag.next(jList.length, jSeed);
        const placedJ = placeCorrect(correctJ, wrongJs, jPos, jSeed + 13, (j) => j.text);
        finalized.push({
          ...ex,
          options: ['Vrai', 'Faux'],
          correctIndex: ex.tfJust.statementIsTrue ? 0 : 1,
          tfJust: {
            ...ex.tfJust,
            justifications: placedJ.options,
          },
        });
        continue;
      }
    }

    const rotated = applyFinalRotation(ex.options, ex.correctIndex, `${seedBase}_ex_${idx}`, suiteBag);
    if (!rotated) {
      console.warn(`[exerciseBankGenerator] Discarded invalid exercise "${ex.id}" after option validation.`);
      continue;
    }
    finalized.push({
      ...ex,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
    });
  }
  return finalized;
}
