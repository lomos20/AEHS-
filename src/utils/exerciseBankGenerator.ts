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

export function normalizeExerciseOptionsKey(options: string[]): string {
  return [...options]
    .map((o) =>
      o
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
    )
    .sort()
    .join('|');
}

/**
 * Filtre strictement toute répétition textuelle de question ou de jeu d'options
 * identiques au sein d'une même série d'exercices.
 */
export function deduplicateExercises<T extends LessonExercise>(exercises: T[]): T[] {
  const seenQuestions = new Set<string>();
  const seenOptionSets = new Set<string>();
  const unique: T[] = [];

  for (const ex of exercises) {
    const qKey = normalizeExerciseQuestionKey(ex.question);
    const optKey = normalizeExerciseOptionsKey(ex.options || []);
    if (!qKey || seenQuestions.has(qKey) || (optKey && seenOptionSets.has(optKey))) {
      continue;
    }
    seenQuestions.add(qKey);
    if (optKey) seenOptionSets.add(optKey);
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

function rotateOptions(
  options: string[],
  correctIdx: number,
  seedStr: string,
  bag?: PositionBag
): { options: string[]; correctIndex: number } {
  if (options.length < 2) {
    return { options, correctIndex: correctIdx };
  }
  const safeCorrectIdx = Math.max(0, Math.min(options.length - 1, correctIdx));
  const correct = options[safeCorrectIdx];
  const distractors = options.filter((_, idx) => idx !== safeCorrectIdx);
  const seed = hashSeed(seedStr);
  const activeBag = bag || new PositionBag();
  const pos = activeBag.next(options.length, seed);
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
): LessonExercise {
  const correctOpt = q.options[q.correctIndex] || q.options[0];
  return {
    id,
    type: 'concept',
    typeLabel: label,
    difficulty,
    question: q.question,
    contextPrompt: `Ancrage sur "${session.title}" — Cours : ${course.name} (${course.code}).`,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
    corePrinciple: `Dans "${course.name}", retenez cette règle cardinale : ${session.objective}`,
    detailedResolution: `Étape 1 — Identifier la notion visée (${course.keyTopics.slice(0, 2).join(', ') || session.title}).\nÉtape 2 — Appliquer la règle du cours : "${correctOpt}".\nÉtape 3 — Justification : ${q.explanation}`,
    trapBreakdown: `Les autres propositions inversent la relation de cause à effet, confondent deux notions proches (ex. flux vs stock ou brut vs net) ou omettent une condition du cours.`,
    memoryAnchor: `Réflexe ${course.code} : « ${correctOpt.slice(0, 85)}${correctOpt.length > 85 ? '…' : ''} »`,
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
      sector: 'Banque & Microfinance vs Négoce Commercial',
      question: `Vous êtes recruté(e) après vos études dans une banque commerciale plutôt que dans un supermarché de négoce. Quelle différence majeure change immédiatement votre priorité de gestion ?`,
      options: [
        'Dans une banque, l’actif principal est le portefeuille de crédits clients et le risque vital est le défaut de remboursement (NPL) et la liquidité ; dans le négoce, le risque vital est le stock dormant et le BFR fournisseur',
        'Dans une banque, l’objectif prioritaire est d’accélérer la rotation physique des stocks en Classe 3 afin de réduire l’impôt sur le chiffre d’affaires',
        'Un supermarché est soumis aux mêmes ratios prudentiels de solvabilité Bâle II/III que les banques de dépôt auprès de la Banque Centrale',
        'Dans une banque commerciale, les dépôts à vue des clients sont comptabilisés en capitaux propres permanents et non au passif exigible',
      ],
      explanation:
        'Un diplômé prêt à travailler dans n’importe quelle entreprise adapte immédiatement ses indicateurs au modèle économique de son employeur.',
      principle:
        'Chaque secteur possède son propre moteur de cash et son risque mortel spécifique (Stock/BFR en négoce, Risque de crédit/Liquidité en banque, Coûts fixes en industrie).',
      resolution:
        '1) Identifier l’actif cœur du secteur : Marchandises (Classe 3) pour le négoce vs Prêts & Trésorerie pour la banque.\n2) Identifier la menace principale : Invendus/ruptures en commerce vs Créances impayées/retraits massifs en banque.\n3) Adapter son tableau de bord dès le 1er jour en poste.',
      traps:
        'Attention à la confusion bilan bancaire vs bilan commercial : les dépôts clients sont une dette exigible de la banque (passif) et seule la banque subit les ratios prudentiels BCC.',
      anchor: 'Négoce = Stock & BFR | Banque = Risque Crédit & Liquidité BCC.',
    },
    {
      sector: 'Industrie Agro-Alimentaire vs Cabinet de Conseil',
      question: `Face à une baisse soudaine de 25 % de la demande pendant deux mois, pourquoi une usine industrielle souffre-t-elle généralement plus vite d’une perte nette qu’un petit cabinet de conseil ?`,
      options: [
        'Parce que l’usine supporte de lourdes charges fixes (machines, énergie, maintenance, loyers d’atelier) qui continuent de courir même lorsque la production baisse',
        'Parce que le cabinet de conseil amortit ses honoraires sur 10 ans en immobilisations incorporelles déductibles de l’IBP',
        'Parce que l’usine ne peut comptabiliser aucune dotation aux amortissements lorsque son taux d’utilisation tombe sous 80 %',
        'Parce que la marge sur coût variable d’un cabinet de conseil est fiscalement exonérée de toute charge patronale CNSS',
      ],
      explanation:
        'Plus le poids des charges fixes est élevé (levier opérationnel fort), plus le seuil de rentabilité est haut et plus une baisse des ventes frappe durement le résultat.',
      principle:
        'Structure de coûts = Charges Fixes + Charges Variables. L’industrie a des coûts fixes élevés (CAPEX), les services ont surtout des coûts de personnel ajustables.',
      resolution:
        '1) Rappeler la formule du résultat : Résultat = (Marge sur Coût Variable) - Charges Fixes.\n2) Constater que dans l’usine, les amortissements et contrats fixes restent constants.\n3) Conclure que la marge diminue vite sous le point mort : il faut sécuriser des contrats volumes.',
      traps:
        'Ne confondez pas fiscalité (amortissement, CNSS) et levier opérationnel : c’est la rigidité des charges fixes industrielles face au recul du volume qui crée la perte rapide.',
      anchor: 'Gros coûts fixes (Usine) = Sensibilité maximale aux baisses de volume.',
    },
    {
      sector: 'Tech / SaaS vs Secteur Public & ONG',
      question: `Dans vos futures candidatures, vous pourriez rejoindre soit une entreprise Tech par abonnements (SaaS), soit une Agence Publique / ONG financée par bailleurs. Quel critère prouve la performance dans chacun des deux cas ?`,
      options: [
        'En Tech SaaS : ratio LTV/CAC ≥ 3 et faible taux de résiliation (churn) ; en Secteur Public/ONG : conformité stricte des marchés publics, zéro dépense inéligible et impact social mesurable',
        'En Tech SaaS : uniquement le volume de factures émises sans suivi du taux de résiliation (churn) ; en ONG : le rendement distribué aux actionnaires privés',
        'En Tech SaaS : capitalisation intégrale des salaires commerciaux en frais d’établissement ; en ONG : recherche d’un résultat net maximal sans audit des bailleurs',
        'Dans les deux cas, l’EBITDA suffit à démontrer la pérennité sans vérifier ni la rétention client ni l’éligibilité des justificatifs de dépenses',
      ],
      explanation:
        'Savoir basculer entre rentabilité récurrente (Tech) et redevabilité budgétaire/impact (Public/ONG) rend votre profil opérationnel dans toute organisation.',
      principle:
        'La notion de performance s’adapte à la mission : création de valeur récurrente pour les actionnaires dans le privé, efficience et conformité des fonds publics pour l’intérêt général.',
      resolution:
        '1) En Tech, chaque client acquis coûte un CAC et doit rester fidèle pour rembourser cet investissement (LTV ≥ 3×CAC).\n2) En ONG/Public, l’absence de profit marchand impose la traçabilité des appels d’offres et la preuve d’impact terrain.\n3) Les compétences comptables et analytiques servent dans les deux mondes !',
      traps:
        'Le piège consiste à croire que l’EBITDA ou la simple facturation suffit : sans rétention (churn maîtrisé) en SaaS ou sans éligibilité budgétaire en ONG, la structure échoue.',
      anchor: 'Tech = LTV/CAC & Rétention | Public/ONG = Conformité ARMP & Impact vérifié.',
    },
    {
      sector: 'Mines, Énergie & BTP vs Commerce de Détail',
      question: `Vous gérez la trésorerie d’une société de BTP / Énergie qui exécute un grand chantier sur 12 mois. Quelle clause financière est indispensable à la signature du contrat pour éviter la panne de cash ?`,
      options: [
        'Négocier une avance de démarrage (ex. 20 % à 30 %) et des paiements par décomptes mensuels d’avancement',
        'Accepter un règlement unique de 100 % à 180 jours après réception définitive en espérant compenser par la marge nette théorique',
        'Comptabiliser l’intégralité du prix du marché en chiffre d’affaires dès la signature avant tout engagement de travaux (cut-off ignoré)',
        'Financer l’achat des matériaux lourds exclusivement par des crédits fournisseurs à 7 jours sans avance de trésorerie client',
      ],
      explanation:
        'Dans le BTP et l’énergie, les décaissements (ciment, câbles, main-d’œuvre) sont massifs dès le mois 1 : sans avance ni décomptes mensuels, le BFR asphyxie l’entreprise.',
      principle:
        'Financement du cycle long : les entrées de cash doivent être synchronisées avec l’avancement réel des dépenses du chantier.',
      resolution:
        '1) Identifier le décalage temporel : un chantier dure 12 mois, les salaires tombent tous les 30 jours.\n2) L’avance de démarrage finance l’installation et les premiers achats.\n3) Les décomptes mensuels maintiennent la trésorerie nette positive tout au long du projet.',
      traps:
        'Une marge nette théorique élevée ne paie pas les salaires si les encaissements n’arrivent qu’après 180 jours ; et comptabiliser un produit non exécuté viole le principe de séparation des exercices.',
      anchor: 'Cycle long BTP/Énergie = Avance de démarrage + Décomptes mensuels obligatoires.',
    },
    {
      sector: 'Import-Export & Douane RDC',
      question: `Une PME congolaise importe des équipements payés en USD pour les revendre en CDF sur le marché local (${course.name}). Quel risque majeur menace directement sa marge nette si elle ne s’y prépare pas ?`,
      options: [
        'Le risque de change USD/CDF entre la commande fournisseur et l’encaissement client, aggravé par les frais douaniers (DGDA) sous-estimés',
        'L’exonération automatique de toute TVA à l’importation dès que la facture est libellée en dollars américains',
        'L’interdiction légale d’ajuster son prix de vente en fonction du coût de revient complet dédouané',
        'La possibilité de compenser les droits de douane directement par les dividendes distribués aux associés',
      ],
      explanation:
        'Lorsque les achats sont en devise forte (USD) et les ventes en monnaie locale (CDF), une dépréciation du change et les droits/frais de port peuvent annuler toute la marge.',
      principle:
        'Calculer systématiquement le prix de revient rendu magasin (PRU) incluant fret, assurance, droits DGDA et marge de couverture de change.',
      resolution:
        '1) Convertir au taux effectif de remplacement.\n2) Ajouter frais de transit, douane et transport local.\n3) Fixer la marge et prévoir une indexation ou couverture devise.',
      traps:
        'Fixer son prix local en appliquant un simple % au prix d’achat départ usine fait disparaître le bénéfice à la douane.',
      anchor: 'Import en USD + Vente en CDF = Risque de change + Coût rendu dédouané.',
    },
    {
      sector: 'Distribution & Grande Consommation',
      question: `Un distributeur double son chiffre d’affaires en 6 mois en accordant 90 jours de crédit à tous ses clients, alors que ses fournisseurs exigent un paiement comptant. Que va-t-il se passer ?`,
      options: [
        'Une crise de trésorerie par explosion du BFR (effet ciseau), même si le compte de résultat affiche un bénéfice croissant',
        'Une hausse immédiate et proportionnelle de la trésorerie disponible en banque grâce au volume des factures',
        'Une disparition automatique de toute charge fixe dès que la croissance dépasse 50 %',
        'Une exonération temporaire d’IBP accordée pour forte croissance du chiffre d’affaires',
      ],
      explanation:
        'Croître vite sans financement du BFR provoque la faillite par manque de liquidités : les sorties cash arrivent bien avant les encaissements clients.',
      principle:
        'La croissance consomme du cash lorsqu’elle augmente les stocks et les créances clients plus vite que les dettes fournisseurs.',
      resolution:
        '1) Mesurer la variation du BFR liée au doublement des ventes.\n2) Réduire les délais clients (acomptes, relance) ou négocier des délais fournisseurs.\n3) Sécuriser une ligne de financement court terme avant d’accélérer.',
      traps:
        'Confondre croissance des ventes et enrichissement en cash est l’erreur n°1 des dirigeants de PME.',
      anchor: 'Croissance rapide + Crédit client long = Explosion du BFR.',
    },
    {
      sector: 'Santé & Pharmacies vs Télécoms',
      question: `En audit opérationnel (${course.name}), quelle priorité distingue le contrôle interne d’une centrale pharmaceutique de celui d’un opérateur télécom ?`,
      options: [
        'En pharmacie : traçabilité des lots, dates de péremption et chaîne du froid ; en télécom : fiabilité du billing (facturation temps réel) et détection de la fraude réseau',
        'En pharmacie : maximiser le churn client mensuel ; en télécom : stocker des cartes SIM périssables au réfrigérateur',
        'Les deux secteurs n’utilisent aucune séparation des tâches entre achats, stock et encaissement',
        'En pharmacie comme en télécom, un inventaire physique annuel est légalement interdit par l’OHADA',
      ],
      explanation:
        'Le contrôle interne efficace cible d’abord les risques physiques et financiers propres à l’activité de chaque secteur.',
      principle:
        'Aligner les contrôles clés sur les sources réelles de perte : péremption/vol en pharma, fuite de revenus/fraude en télécom.',
      resolution:
        '1) Cartographier le flux opérationnel critique.\n2) Définir un point de contrôle mesurable par risque majeur.\n3) Documenter chaque écart avec action corrective.',
      traps:
        'Appliquer une checklist générique identique à tous les métiers laisse passer les risques mortels du secteur.',
      anchor: 'Pharma = Lots & Péremption | Télécom = Billing & Fraude.',
    },
    {
      sector: 'Agriculture & Agribusiness',
      question: `Une coopérative agricole encaisse 80 % de ses recettes pendant deux mois de récolte, mais supporte des dépenses toute l’année. Quel outil de pilotage (${course.name}) est indispensable ?`,
      options: [
        'Un budget de trésorerie mensuel glissant intégrant la saisonnalité et une réserve dédiée aux périodes creuses',
        'Un simple résultat annuel global divisé par 12 sans tenir compte des dates d’encaissement',
        'Le réinvestissement immédiat de 100 % du cash de récolte dans des actifs immobilisés non liquides',
        'La suppression de la comptabilité analytique par culture pour gagner du temps administratif',
      ],
      explanation:
        'Dans une activité saisonnière, un résultat annuel positif peut cacher 6 mois de déficit de trésorerie insupportable sans lissage mensuel.',
      principle:
        'Piloter au mois (voire à la semaine) dès que les flux de trésorerie sont concentrés sur une saison courte.',
      resolution:
        '1) Aligner les décaissements prévus mois par mois sur l’année.\n2) Identifier le pic de besoin de trésorerie avant récolte.\n3) Constituer un matelas de sécurité ou une ligne de campagne bancaire.',
      traps:
        'Diviser le chiffre d’affaires annuel par 12 masque totalement les trous de trésorerie saisonniers.',
      anchor: 'Saisonnalité = Budget de trésorerie mensuel obligatoire.',
    },
  ];

  const picked = scenarios[seededNumber(seedStr, 0, scenarios.length - 1, 1)];
  const rotated = rotateOptions(picked.options, 0, seedStr + '_rot');

  return {
    id: `${session.id}_multicompany_${seedStr}`,
    type: 'analyse',
    typeLabel: `Cas Multi-Entreprises (${picked.sector})`,
    difficulty: 'Excellence & Blocus',
    question: `[${course.code}] ${picked.question}`,
    contextPrompt: `Application terrain — Lien avec « ${course.name} » (${session.title}).`,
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
          { sing: 'balle rouge', plur: 'balles rouges', alt1: ['balle bleue', 'balles bleues'], alt2: ['balle verte', 'balles vertes'] },
          { sing: 'pomme rouge', plur: 'pommes rouges', alt1: ['banane jaune', 'bananes jaunes'], alt2: ['orange ronde', 'oranges rondes'] },
          { sing: 'cube bleu', plur: 'cubes bleus', alt1: ['cube jaune', 'cubes jaunes'], alt2: ['cube rouge', 'cubes rouges'] },
          { sing: 'étoile jaune', plur: 'étoiles jaunes', alt1: ['lune bleue', 'lunes bleues'], alt2: ['nuage gris', 'nuages gris'] },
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
          question: `Écoute Maîtresse Clarisse : touche le panier qui montre exactement ${formatFrenchCount(count, chosen.sing, chosen.plur)} (1re Maternelle).`,
          contextPrompt: 'Pointe chaque objet un par un avec ton doigt : 1, 2, 3.',
          options: rotated.options,
          correctIndex: rotated.correctIndex,
          explanation: `Dans ce panier, on voit bien ${formatFrenchCount(count, chosen.sing, chosen.plur)}.`,
          corePrinciple: 'Reconnaître une petite quantité de 1 à 3 objets et sa couleur.',
          detailedResolution: `Je pose le doigt sur chaque objet et je dis : ${Array.from({ length: count }, (_, i) => i + 1).join(', ')}.`,
          trapBreakdown: 'Regarde bien la couleur et le nombre exact demandés.',
          memoryAnchor: `1 geste = 1 objet (1 à 3 en Petite Section).`,
        };
      }
      const sensoryPrompts = [
        {
          q: `Observation sensorielle (Petite Section) : montre l’objet le PLUS GRAND à ranger dans le grand panier.`,
          opts: ['Le gros ballon jaune', 'Le tout petit bouton bleu', 'La minuscule perle verte'],
          exp: 'Le gros ballon occupe beaucoup plus de place que le petit bouton ou la perle.',
          prin: 'Comparer deux tailles simples : petit contre grand.',
        },
        {
          q: `Petit jeu des formes (1re Maternelle) : quel objet ressemble le plus à un ROND ?`,
          opts: ['Une assiette ronde', 'Un cahier fermé', 'Une porte de maison'],
          exp: 'L’assiette est ronde et n’a aucun coin pointu.',
          prin: 'Reconnaître la forme ronde autour de soi.',
        },
        {
          q: `Jeu des contraires (Petite Section) : quel objet est le PLUS LÉGER à soulever ?`,
          opts: ['Une petite plume douce', 'Un gros sac de riz', 'Une grande chaise en bois'],
          exp: 'Une plume se soulève sans effort : elle est très légère.',
          prin: 'Distinguer léger et lourd avec ses mains.',
        },
        {
          q: `Jeu de politesse et tri (1re Maternelle) : quand tu entres en classe le matin, que dis-tu à la maîtresse ?`,
          opts: ['Bonjour Maîtresse', 'Je pars tout de suite', 'Ferme la porte'],
          exp: 'On commence toujours la journée en disant calmement « Bonjour ».',
          prin: 'Saluer poliment aide à bien vivre ensemble.',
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
        contextPrompt: 'Observe tranquillement chaque proposition avant de toucher.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: sp.exp,
        corePrinciple: sp.prin,
        detailedResolution: sp.exp,
        trapBreakdown: 'Écoute bien le mot clé de la consigne avant de choisir.',
        memoryAnchor: sp.prin,
      };
    }

    if (sid === 'stage_m2' || stage.order === 2) {
      if (variantIndex === 0) {
        const a = seededNumber(seedStr + 'm2a', 3, 5, 1);
        const b = seededNumber(seedStr + 'm2b', 2, 4, 1);
        const total = a + b;
        const rawOpts = [
          formatFrenchCount(total, 'jeton'),
          formatFrenchCount(total - 1, 'jeton'),
          formatFrenchCount(total + 1, 'jeton'),
          formatFrenchCount(Math.max(1, total - 2), 'jeton'),
        ];
        const rotated = rotateOptions(rawOpts, 0, seedStr + 'm2v0');
        return {
          id: `${session.id}_num_${seedStr}`,
          type: 'calcul',
          typeLabel: indexLabel,
          difficulty: 'Approfondi',
          question: `En Moyenne Section, aligne ${formatFrenchCount(a, 'jeton')} sur la première rangée et ${formatFrenchCount(b, 'jeton')} sur la seconde. Combien en comptes-tu jusqu’à 10 ?`,
          contextPrompt: 'Compte sur tes deux mains de 1 à 10 sans sauter de nombre.',
          options: rotated.options,
          correctIndex: rotated.correctIndex,
          explanation: `${a} + ${b} = ${formatFrenchCount(total, 'jeton')}.`,
          corePrinciple: 'Associer une collection jusqu’à 10 à son nombre exact.',
          detailedResolution: `Je compte la première main (${a}) puis je continue un par un (${b} de plus) jusqu’à ${total}.`,
          trapBreakdown: 'Ne recompte pas deux fois le même jeton.',
          memoryAnchor: `Deux mains = compter jusqu’à 10.`,
        };
      }
      const patterns = [
        { seq: 'Rond Rouge, Carré Bleu, Rond Rouge, Carré Bleu, Rond Rouge', next: 'Carré Bleu', wrongs: ['Rond Jaune', 'Triangle Vert', 'Rond Rouge'] },
        { seq: 'Banane, Mangue, Banane, Mangue, Banane', next: 'Mangue', wrongs: ['Banane', 'Orange', 'Papaye'] },
      ];
      const pat = patterns[seededNumber(seedStr + 'm2pat', 0, patterns.length - 1, 1)];
      const rotated = rotateOptions([pat.next, ...pat.wrongs], 0, seedStr + 'm2v1');
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `Suite logique AB-AB (2e Maternelle) : ${pat.seq}, ... Quel élément complète la suite ?`,
        contextPrompt: 'Observe le rythme qui alterne 1 puis 2, et trouve le suivant.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `La règle alterne deux éléments à tour de rôle : après le premier revient toujours « ${pat.next} ».`,
        corePrinciple: 'Repérer la règle régulière d’une suite alternée.',
        detailedResolution: 'Je lis la suite à voix haute en tapant le rythme 1-2-1-2.',
        trapBreakdown: 'Ne répète pas deux fois le même motif de suite.',
        memoryAnchor: 'Rythme AB-AB : toujours alterner.',
      };
    }

    // stage_m3 (Grande Section)
    if (variantIndex === 0) {
      const start = seededNumber(seedStr + 'm3s', 11, 15, 1);
      const add = seededNumber(seedStr + 'm3a', 2, 5, 1);
      const total = start + add;
      const rawOpts = [
        formatFrenchCount(total, 'bille'),
        formatFrenchCount(total - 2, 'bille'),
        formatFrenchCount(total + 1, 'bille'),
        formatFrenchCount(start - add, 'bille'),
      ];
      const rotated = rotateOptions(rawOpts, 0, seedStr + 'm3v0');
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `Grande Section (1 à 20) : tu as déjà 1 paquet de 10 et ${formatFrenchCount(start - 10, 'bille isolée', 'billes isolées')} (${start} billes), puis tu ajoutes ${formatFrenchCount(add, 'bille')}. Combien en as-tu ?`,
        contextPrompt: 'Surcompte à partir du grand nombre : avance de ' + add + ' pas.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `En partant de ${start} et en avançant de ${add}, on arrive à ${formatFrenchCount(total, 'bille')}.`,
        corePrinciple: 'Additionner par surcomptage entre 10 et 20.',
        detailedResolution: `Je garde ${start} en tête et j’ajoute ${add} un à un -> ${total}.`,
        trapBreakdown: `Soustraire au lieu d’ajouter donne ${start - add}, ce qui est impossible quand on ajoute.`,
        memoryAnchor: `${start} + ${add} = ${total}`,
      };
    }
    const sylItems = [
      { mot: 'BA-NA-NE', syllabes: '3 syllabes (frappes)', wrongs: ['6 syllabes', '2 syllabes', '1 syllabe'] },
      { mot: 'TO-MA-TE', syllabes: '3 syllabes (frappes)', wrongs: ['5 syllabes', '2 syllabes', '4 syllabes'] },
      { mot: 'PA-PA', syllabes: '2 syllabes (frappes)', wrongs: ['4 syllabes', '1 syllabe', '3 syllabes'] },
    ];
    const pickedSyl = sylItems[seededNumber(seedStr + 'm3syl', 0, sylItems.length - 1, 1)];
    const rotated = rotateOptions([pickedSyl.syllabes, ...pickedSyl.wrongs], 0, seedStr + 'm3v1');
    return {
      id: `${session.id}_num_${seedStr}`,
      type: 'calcul',
      typeLabel: indexLabel,
      difficulty: 'Excellence & Blocus',
      question: `Pré-lecture (3e Maternelle) : frappe dans tes mains sur le mot « ${pickedSyl.mot} ». Combien de syllabes entends-tu ?`,
      contextPrompt: 'Tape une fois dans les mains à chaque son coupé (syllabe), pas à chaque lettre.',
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `En découpant « ${pickedSyl.mot} » oralement, on frappe exactement ${pickedSyl.syllabes}.`,
      corePrinciple: 'Segmenter un mot oral en syllabes pour préparer le décodage au Primaire.',
      detailedResolution: `Prononce lentement : ${pickedSyl.mot} en comptant chaque frappe sur tes doigts.`,
      trapBreakdown: 'Attention à ne pas compter toutes les lettres de l’alphabet au lieu des syllabes.',
      memoryAnchor: '1 frappe de main = 1 syllabe entendue.',
    };
  }

  if (stage.category === 'primaire') {
    if (stage.id === 'stage_p1' || stage.order === 4) {
      const a = seededNumber(seedStr + 'p1a', 12, 45, 3);
      const b = seededNumber(seedStr + 'p1b', 11, 32, 2);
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
          question: `Calcul posé P1-P2 : dans une boîte il y a ${a} craies blanches et ${b} craies de couleur. Combien de craies cela fait-il au total (< 100) ?`,
          contextPrompt: 'Additionne les unités entre elles, puis les dizaines.',
          options: rotated.options,
          correctIndex: rotated.correctIndex,
          explanation: `${a} + ${b} = ${sum} craies.`,
          corePrinciple: 'Aligner unités sous unités et dizaines sous dizaines.',
          detailedResolution: `Unités : ${(a % 10)} + ${(b % 10)} ; Dizaines : ${Math.floor(a / 10)} + ${Math.floor(b / 10)} -> ${sum}.`,
          trapBreakdown: 'Oublier la dizaine ou faire une soustraction donne un résultat trop petit.',
          memoryAnchor: 'Addition = Dizaines + Dizaines, Unités + Unités.',
        };
      }
      const totalCdf = seededNumber(seedStr + 'p1cdf', 2, 5, 1) * 1000;
      const spent = seededNumber(seedStr + 'p1sp', 500, 1500, 500);
      const left = totalCdf - spent;
      const rotated = rotateOptions(
        [`${left.toLocaleString('fr-FR')} CDF`, `${(left + 500).toLocaleString('fr-FR')} CDF`, `${(totalCdf + spent).toLocaleString('fr-FR')} CDF`, `${Math.max(500, left - 500).toLocaleString('fr-FR')} CDF`],
        0,
        seedStr + 'p1v1'
      );
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `Tu as ${totalCdf.toLocaleString('fr-FR')} CDF pour acheter un cahier à ${spent.toLocaleString('fr-FR')} CDF. Quelle monnaie te rend la librairie ?`,
        contextPrompt: 'Soustrais le prix du cahier de ton billet.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `${totalCdf.toLocaleString('fr-FR')} − ${spent.toLocaleString('fr-FR')} = ${left.toLocaleString('fr-FR')} CDF.`,
        corePrinciple: 'Rendre la monnaie = Billet donné − Prix payé.',
        detailedResolution: `${totalCdf} − ${spent} = ${left} CDF.`,
        trapBreakdown: 'Additionner les deux montants au lieu de soustraire est impossible lors d’un paiement.',
        memoryAnchor: 'Prix payé + Monnaie rendue = Billet.',
      };
    }

    if (stage.id === 'stage_p2' || stage.order === 5) {
      if (variantIndex === 0) {
        const bought = seededNumber(seedStr + 'p2b', 6, 9, 1);
        const sold = seededNumber(seedStr + 'p2s', 4, bought - 1, 1);
        const costU = seededNumber(seedStr + 'p2cu', 8, 12, 2) * 1000;
        const sellU = costU + seededNumber(seedStr + 'p2mg', 2, 4, 1) * 1000;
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
          question: `Marché RDC (P3-P4) : un commerçant achète ${bought} sacs de maïs à ${costU.toLocaleString('fr-FR')} CDF/sac, puis vend ${sold} sacs à ${sellU.toLocaleString('fr-FR')} CDF/sac. Quel est son bénéfice sur les ${sold} sacs vendus ?`,
          contextPrompt: 'Compare uniquement les sacs vendus à leur propre prix d’achat (les invendus restent en stock).',
          options: rotated.options,
          correctIndex: rotated.correctIndex,
          explanation: `Bénéfice par sac = ${sellU.toLocaleString('fr-FR')} − ${costU.toLocaleString('fr-FR')} = ${(sellU - costU).toLocaleString('fr-FR')} CDF. Sur ${sold} sacs vendus : ${sold} × ${(sellU - costU).toLocaleString('fr-FR')} = ${marginOnSold.toLocaleString('fr-FR')} CDF.`,
          corePrinciple: 'On calcule la marge sur les quantités effectivement vendues, sans confondre stock restant et perte.',
          detailedResolution: `1) Marge unitaire = ${(sellU - costU).toLocaleString('fr-FR')} CDF.\n2) Marge sur ${sold} sacs vendus = ${marginOnSold.toLocaleString('fr-FR')} CDF.`,
          trapBreakdown: `${fullRev.toLocaleString('fr-FR')} CDF est la recette totale (chiffre d’affaires), pas le bénéfice !`,
          memoryAnchor: 'Bénéfice sur ventes = Quantité vendue × (PV − PA).',
        };
      }
      const totalItems = seededNumber(seedStr + 'p2tot', 24, 48, 8);
      const fracDenom = 4;
      const fracVal = totalItems / fracDenom;
      const rotated = rotateOptions(
        [
          `${fracVal} km`,
          `${fracVal * 2} km`,
          `${totalItems - fracDenom} km`,
          `${fracVal + 4} km`,
        ],
        0,
        seedStr + 'p2v1'
      );
      return {
        id: `${session.id}_num_${seedStr}`,
        type: 'calcul',
        typeLabel: indexLabel,
        difficulty: 'Approfondi',
        question: `Transport Matadi–Kinshasa (Fractions P3-P4) : un trajet de ${totalItems} km est parcouru au 1/4 avant la pause. Quelle distance cela représente-t-il ?`,
        contextPrompt: 'Prendre le quart (1/4), c’est diviser le total par 4.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `${totalItems} ÷ 4 = ${fracVal} km.`,
        corePrinciple: 'La fraction 1/n divise la grandeur totale en n parts égales.',
        detailedResolution: `Diviser ${totalItems} par 4 donne ${fracVal} km.`,
        trapBreakdown: 'Ne soustrais pas 4 du total : 1/4 signifie partager en 4 parts égales.',
        memoryAnchor: '1/4 = diviser par 4.',
      };
    }

    // stage_p3 (P5-P6 / TENAFEP)
    if (variantIndex === 0) {
      const baseAmount = seededNumber(seedStr + 'ba', 20000, 80000, 10000);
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
        question: `Prépa TENAFEP (P5-P6) : un uniforme complet coûte ${baseAmount.toLocaleString('fr-FR')} CDF avant remise de ${pct} %. Quel prix net paie-t-on à la caisse ?`,
        contextPrompt: 'Calcule d’abord la remise en CDF, puis retranche-la du prix initial.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `Remise = (${baseAmount.toLocaleString('fr-FR')} × ${pct}) ÷ 100 = ${disc.toLocaleString('fr-FR')} CDF. Net = ${net.toLocaleString('fr-FR')} CDF.`,
        corePrinciple: 'Une remise en pourcentage réduit le prix initial proportionnellement.',
        detailedResolution: `1) ${pct} % de ${baseAmount.toLocaleString('fr-FR')} = ${disc.toLocaleString('fr-FR')} CDF.\n2) ${baseAmount.toLocaleString('fr-FR')} − ${disc.toLocaleString('fr-FR')} = ${net.toLocaleString('fr-FR')} CDF.`,
        trapBreakdown: `${disc.toLocaleString('fr-FR')} CDF est seulement la réduction, pas le net à payer.`,
        memoryAnchor: 'Prix Net = Prix Initial × (1 − Remise%).',
      };
    }
    const usd = seededNumber(seedStr + 'p3usd', 20, 60, 10);
    const rate = 2800;
    const cdfEq = usd * rate;
    const rotated = rotateOptions(
      [
        `${cdfEq.toLocaleString('fr-FR')} CDF`,
        `${(usd * 280).toLocaleString('fr-FR')} CDF`,
        `${(cdfEq + 10000).toLocaleString('fr-FR')} CDF`,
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
      question: `Proportionnalité CDF/USD (P5-P6) : si 1 USD s’échange à ${rate.toLocaleString('fr-FR')} CDF (taux indicatif), combien reçoit-on pour ${usd} USD ?`,
      contextPrompt: 'Multiplie le montant en USD par le taux pour 1 USD.',
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `${usd} × ${rate.toLocaleString('fr-FR')} = ${cdfEq.toLocaleString('fr-FR')} CDF.`,
      corePrinciple: 'Convertir des devises applique la règle de proportionnalité directe.',
      detailedResolution: `1 USD -> ${rate} CDF, donc ${usd} USD -> ${usd} × ${rate} = ${cdfEq.toLocaleString('fr-FR')} CDF.`,
      trapBreakdown: 'Diviser le taux par la somme en dollars inverse la proportion.',
      memoryAnchor: 'Montant CDF = Montant USD × Taux (CDF pour 1 USD).',
    };
  }

  // Secondary / University / Career numerical & domain-specific problems
  if (sim === 'accounting' || sim === 'tax') {
    if (variantIndex === 0) {
      const frng = seededNumber(seedStr + 'frng', 14, 30, 2) * 1000000;
      const stocks = seededNumber(seedStr + 'stk', 6, 14, 2) * 1000000;
      const creances = seededNumber(seedStr + 'cre', 8, 18, 2) * 1000000;
      const dettesF = seededNumber(seedStr + 'df', 5, 13, 2) * 1000000;
      const bfr = stocks + creances - dettesF;
      const tn = frng - bfr;
      const wrongAdd = frng + bfr;
      const wrongReverse = bfr - frng;
      const rawOpts = [
        `${tn.toLocaleString('fr-FR')} CDF (avec BFR = ${bfr.toLocaleString('fr-FR')} CDF)`,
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
        question: `Une société présente un FRNG de ${frng.toLocaleString('fr-FR')} CDF, des Stocks de ${stocks.toLocaleString('fr-FR')} CDF, des Créances clients de ${creances.toLocaleString('fr-FR')} CDF et des Dettes fournisseurs de ${dettesF.toLocaleString('fr-FR')} CDF. Quelle est sa Trésorerie Nette (TN) ?`,
        contextPrompt: 'Calculez d’abord le BFR (Stocks + Créances - Dettes fournisseurs), puis appliquez TN = FRNG - BFR.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `BFR = ${stocks.toLocaleString('fr-FR')} + ${creances.toLocaleString('fr-FR')} - ${dettesF.toLocaleString('fr-FR')} = ${bfr.toLocaleString('fr-FR')} CDF. Puis TN = ${frng.toLocaleString('fr-FR')} - ${bfr.toLocaleString('fr-FR')} = ${tn.toLocaleString('fr-FR')} CDF.`,
        corePrinciple: 'L’équation fondamentale de l’équilibre financier est : Trésorerie Nette = FRNG - BFR.',
        detailedResolution: `Étape 1 — Calculer le BFR : Stocks (${(stocks / 1e6).toFixed(0)} M) + Créances (${(creances / 1e6).toFixed(0)} M) - Dettes Fournisseurs (${(dettesF / 1e6).toFixed(0)} M) = ${(bfr / 1e6).toFixed(0)} M CDF.\nÉtape 2 — Déduire la Trésorerie Nette : FRNG (${(frng / 1e6).toFixed(0)} M) - BFR (${(bfr / 1e6).toFixed(0)} M) = ${tn.toLocaleString('fr-FR')} CDF.\nÉtape 3 — Lecture : ${tn >= 0 ? 'Trésorerie positive : le FRNG couvre entièrement le BFR.' : 'Trésorerie négative : l’entreprise dépend d’un découvert bancaire !'}`,
        trapBreakdown: `${wrongAdd.toLocaleString('fr-FR')} CDF vient de l’erreur classique d’additionner FRNG + BFR ; ${wrongReverse.toLocaleString('fr-FR')} inverse BFR - FRNG.`,
        memoryAnchor: 'BFR = (Stocks + Clients) - Fournisseurs ; puis TN = FRNG - BFR.',
      };
    }

    // Variant 1: TVA nette à reverser (TVA collectée - TVA déductible)
    const ventesHt = seededNumber(seedStr + 'vht', 20, 60, 5) * 1000000;
    const achatsHt = seededNumber(seedStr + 'aht', 8, 18, 2) * 1000000;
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
      question: `Au cours du mois, un commerçant assujetti réalise ${ventesHt.toLocaleString('fr-FR')} CDF HT de ventes et ${achatsHt.toLocaleString('fr-FR')} CDF HT d’achats déductibles (taux de TVA RDC = 16 %). Quel montant de TVA nette doit-il reverser à la DGI ?`,
      contextPrompt: 'TVA nette à payer = TVA collectée (sur ventes) − TVA déductible (sur achats).',
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `TVA collectée = ${tvaCollectee.toLocaleString('fr-FR')} CDF ; TVA déductible = ${tvaDeductible.toLocaleString('fr-FR')} CDF ; TVA nette due = ${tvaNette.toLocaleString('fr-FR')} CDF.`,
      corePrinciple: 'L’entreprise ne supporte pas la TVA : elle reverse à l’État la différence entre la TVA facturée aux clients et la TVA payée sur ses achats.',
      detailedResolution: `1) TVA collectée (compte 443) : ${ventesHt.toLocaleString('fr-FR')} × 16 % = ${tvaCollectee.toLocaleString('fr-FR')} CDF.\n2) TVA récupérable (compte 445) : ${achatsHt.toLocaleString('fr-FR')} × 16 % = ${tvaDeductible.toLocaleString('fr-FR')} CDF.\n3) Solde dû (4441) : ${tvaCollectee.toLocaleString('fr-FR')} − ${tvaDeductible.toLocaleString('fr-FR')} = ${tvaNette.toLocaleString('fr-FR')} CDF.`,
      trapBreakdown: 'Additionner les deux TVA ou reverser 100 % de la TVA collectée sans déduire celle des achats est une erreur coûteuse.',
      memoryAnchor: 'TVA due = TVA collectée (443) − TVA déductible (445).',
    };
  }

  if (sim === 'finance' || sim === 'math_fin' || sim === 'entrepreneurship') {
    if (variantIndex === 0) {
      const i0 = seededNumber(seedStr + 'i0', 10, 24, 2) * 1000000;
      const cf1 = seededNumber(seedStr + 'cf1', 6, 14, 1) * 1000000;
      const cf2 = seededNumber(seedStr + 'cf2', 7, 15, 1) * 1000000;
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
        question: `Un projet demande un investissement initial I0 = ${i0.toLocaleString('fr-FR')} CDF et génère ${cf1.toLocaleString('fr-FR')} CDF en An 1 puis ${cf2.toLocaleString('fr-FR')} CDF en An 2. Au taux d’actualisation de ${k} %, quelle est sa Valeur Actuelle Nette (VAN) approchée au franc près ?`,
        contextPrompt: 'Actualisez chaque flux futur : CF1 / 1,10 + CF2 / 1,21 - I0.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `VA(An 1) ≈ ${pv1.toLocaleString('fr-FR')} + VA(An 2) ≈ ${pv2.toLocaleString('fr-FR')} = ${(pv1 + pv2).toLocaleString('fr-FR')} CDF. En retranchant I0 (${i0.toLocaleString('fr-FR')}), VAN ≈ ${van.toLocaleString('fr-FR')} CDF.`,
        corePrinciple: 'On ne compare jamais directement des francs futurs à un investissement d’aujourd’hui sans les actualiser par (1 + k)^t.',
        detailedResolution: `Étape 1 — Actualiser An 1 : ${cf1.toLocaleString('fr-FR')} ÷ 1,10 = ${pv1.toLocaleString('fr-FR')} CDF.\nÉtape 2 — Actualiser An 2 : ${cf2.toLocaleString('fr-FR')} ÷ (1,10)² = ${cf2.toLocaleString('fr-FR')} ÷ 1,21 = ${pv2.toLocaleString('fr-FR')} CDF.\nÉtape 3 — Somme actualisée - I0 : ${(pv1 + pv2).toLocaleString('fr-FR')} - ${i0.toLocaleString('fr-FR')} = ${van.toLocaleString('fr-FR')} CDF.`,
        trapBreakdown: `${unDiscounted.toLocaleString('fr-FR')} CDF oublie totalement d’actualiser les flux futurs ; ${(pv1 + pv2).toLocaleString('fr-FR')} CDF oublie de soustraire I0 !`,
        memoryAnchor: 'VAN = Σ [CFt / (1 + k)^t] − I0. Jamais d’addition brute sans (1+k)^t !',
      };
    }

    // Variant 1: Intérêts composés sur 2 ans
    const capital = seededNumber(seedStr + 'cap', 10, 30, 5) * 1000000;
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
      question: `Une trésorerie excédentaire de ${capital.toLocaleString('fr-FR')} CDF est placée à intérêts composés au taux annuel de ${rate} % pendant 2 ans. Quelle est la valeur acquise à l’échéance ?`,
      contextPrompt: 'Formule de capitalisation : Cn = C0 × (1 + r)^n.',
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `Valeur acquise = ${capital.toLocaleString('fr-FR')} × (1 + ${(rate / 100).toFixed(2)})² = ${vf.toLocaleString('fr-FR')} CDF.`,
      corePrinciple: 'En intérêts composés, les intérêts de l’année 1 produisent eux-mêmes des intérêts pendant l’année 2.',
      detailedResolution: `1) Fin An 1 : ${capital.toLocaleString('fr-FR')} × (1 + ${rate}%) = ${oneYear.toLocaleString('fr-FR')} CDF.\n2) Fin An 2 : ${oneYear.toLocaleString('fr-FR')} × (1 + ${rate}%) = ${vf.toLocaleString('fr-FR')} CDF.`,
      trapBreakdown: `${simpleInt.toLocaleString('fr-FR')} CDF applique des intérêts simples (2 × ${rate}%), oubliant l’intérêt sur l’intérêt.`,
      memoryAnchor: 'Capitalisation composée : Cn = C0 × (1 + i)^n.',
    };
  }

  if (sim === 'production_ro' || sim === 'project_gantt' || sim === 'marketing') {
    if (variantIndex === 0) {
      const fixed = seededNumber(seedStr + 'cf', 4, 12, 2) * 1000000;
      const pu = seededNumber(seedStr + 'pu', 20, 50, 5) * 1000;
      const cvu = Math.round(pu * 0.6);
      const mcv = pu - cvu;
      const srQty = Math.round(fixed / mcv);
      const srVal = srQty * pu;
      const rawOpts = [
        `${formatFrenchCount(srQty, 'unité')} (soit ${srVal.toLocaleString('fr-FR')} CDF de CA)`,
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
        question: `Une unité supporte ${fixed.toLocaleString('fr-FR')} CDF de charges fixes par mois. Chaque unité vendue à ${pu.toLocaleString('fr-FR')} CDF coûte ${cvu.toLocaleString('fr-FR')} CDF en coût variable. Quel est le seuil de rentabilité en quantité ?`,
        contextPrompt: 'Calculez d’abord la Marge sur Coût Variable Unitaire (PV - CVU), puis divisez les Charges Fixes par cette marge.',
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `MCV unitaire = ${pu.toLocaleString('fr-FR')} - ${cvu.toLocaleString('fr-FR')} = ${mcv.toLocaleString('fr-FR')} CDF. Seuil = ${fixed.toLocaleString('fr-FR')} ÷ ${mcv.toLocaleString('fr-FR')} = ${formatFrenchCount(srQty, 'unité')}.`,
        corePrinciple: 'Le Seuil de Rentabilité divise les Charges Fixes par la Marge sur Coût Variable (et jamais par le prix de vente total !).',
        detailedResolution: `Étape 1 — Trouver la contribution unitaire aux coûts fixes : MCVu = ${pu.toLocaleString('fr-FR')} - ${cvu.toLocaleString('fr-FR')} = ${mcv.toLocaleString('fr-FR')} CDF.\nÉtape 2 — Diviser les charges fixes : ${fixed.toLocaleString('fr-FR')} ÷ ${mcv.toLocaleString('fr-FR')} = ${formatFrenchCount(srQty, 'unité')}.\nÉtape 3 — Vérifier en CA : ${srQty} × ${pu.toLocaleString('fr-FR')} = ${srVal.toLocaleString('fr-FR')} CDF.`,
        trapBreakdown: `Diviser par le prix de vente (${pu.toLocaleString('fr-FR')}) oublie que chaque vente consomme d’abord ${cvu.toLocaleString('fr-FR')} CDF de coût variable !`,
        memoryAnchor: 'Point mort (Q) = Charges Fixes ÷ (Prix Vente - Coût Variable).',
      };
    }

    // Variant 1: Coût de revient unitaire complet
    const fixed = seededNumber(seedStr + 'cf2', 3, 9, 1) * 1000000;
    const qty = seededNumber(seedStr + 'q2', 500, 2000, 500);
    const cvu = seededNumber(seedStr + 'cv2', 8, 16, 2) * 1000;
    const fullUnitCost = Math.round(fixed / qty) + cvu;
    const rawOpts = [
      `${fullUnitCost.toLocaleString('fr-FR')} CDF / unité`,
      `${cvu.toLocaleString('fr-FR')} CDF / unité`,
      `${Math.round(fixed / qty).toLocaleString('fr-FR')} CDF / unité`,
      `${(fullUnitCost + 2000).toLocaleString('fr-FR')} CDF / unité`,
    ];
    const rotated = rotateOptions(rawOpts, 0, seedStr + 'ro_v1');
    return {
      id: `${session.id}_num_${seedStr}`,
      type: 'calcul',
      typeLabel: indexLabel,
      difficulty: 'Excellence & Blocus',
      question: `Un atelier produit ${formatFrenchCount(qty, 'pièce')} avec ${fixed.toLocaleString('fr-FR')} CDF de charges fixes totales et ${cvu.toLocaleString('fr-FR')} CDF de coût variable par pièce. Quel est le coût de revient unitaire complet ?`,
      contextPrompt: 'Coût complet unitaire = (Charges Fixes ÷ Quantité) + Coût Variable Unitaire.',
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `Charge fixe unitaire = ${Math.round(fixed / qty).toLocaleString('fr-FR')} CDF ; plus ${cvu.toLocaleString('fr-FR')} CDF de coût variable = ${fullUnitCost.toLocaleString('fr-FR')} CDF.`,
      corePrinciple: 'Le prix de vente minimal rentable sur la durée doit couvrir les coûts variables ET la quote-part des charges fixes.',
      detailedResolution: `1) Quote-part fixe : ${fixed.toLocaleString('fr-FR')} ÷ ${qty} = ${Math.round(fixed / qty).toLocaleString('fr-FR')} CDF.\n2) Additionner le coût variable : ${Math.round(fixed / qty).toLocaleString('fr-FR')} + ${cvu.toLocaleString('fr-FR')} = ${fullUnitCost.toLocaleString('fr-FR')} CDF.`,
      trapBreakdown: 'Fixer un prix juste au-dessus du coût variable sans absorber les coûts fixes conduit à des pertes.',
      memoryAnchor: 'Coût Complet Unitaire = (CF / Q) + CVU.',
    };
  }

  // General Secondary/University quantitative case
  if (variantIndex === 0) {
    const ca = seededNumber(seedStr + 'ca', 60, 140, 10) * 1000000;
    const charges = Math.round(ca * (seededNumber(seedStr + 'ratio', 60, 80, 5) / 100));
    const ebit = ca - charges;
    const ibp = Math.max(Math.round(ca * 0.01), Math.round(ebit * 0.3));
    const net = ebit - ibp;
    const rawOpts = [
      `${net.toLocaleString('fr-FR')} CDF (après IBP de ${ibp.toLocaleString('fr-FR')} CDF)`,
      `${ebit.toLocaleString('fr-FR')} CDF`,
      `${ibp.toLocaleString('fr-FR')} CDF`,
      `${(ca - charges + ibp).toLocaleString('fr-FR')} CDF`,
    ];
    const rotated = rotateOptions(rawOpts, 0, seedStr + 'gen');
    return {
      id: `${session.id}_num_${seedStr}`,
      type: 'calcul',
      typeLabel: indexLabel,
      difficulty: 'Approfondi',
      question: `Une entreprise (secteur ${course.name}) réalise un chiffre d’affaires de ${ca.toLocaleString('fr-FR')} CDF pour ${charges.toLocaleString('fr-FR')} CDF de charges déductibles totales. En appliquant l’IBP de 30 % (min. 1 % du CA), quel est son Résultat Net après impôt ?`,
      contextPrompt: 'Calculez d’abord le résultat avant impôt (CA - Charges), puis calculez l’IBP à déduire.',
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `Résultat avant impôt = ${ca.toLocaleString('fr-FR')} - ${charges.toLocaleString('fr-FR')} = ${ebit.toLocaleString('fr-FR')} CDF. IBP (30 %) = ${ibp.toLocaleString('fr-FR')} CDF. Résultat Net = ${net.toLocaleString('fr-FR')} CDF.`,
      corePrinciple: 'Le bénéfice distribuable aux associés ou réinvesti s’entend toujours APRÈS déduction de l’Impôt sur les Bénéfices et Profits (IBP).',
      detailedResolution: `Étape 1 — Résultat avant impôt (RAI) = ${ca.toLocaleString('fr-FR')} - ${charges.toLocaleString('fr-FR')} = ${ebit.toLocaleString('fr-FR')} CDF.\nÉtape 2 — Impôt IBP = Max(30 % × ${ebit.toLocaleString('fr-FR')} ; 1 % × ${ca.toLocaleString('fr-FR')}) = ${ibp.toLocaleString('fr-FR')} CDF.\nÉtape 3 — Résultat Net = ${ebit.toLocaleString('fr-FR')} - ${ibp.toLocaleString('fr-FR')} = ${net.toLocaleString('fr-FR')} CDF.`,
      trapBreakdown: `${ebit.toLocaleString('fr-FR')} CDF est le résultat AVANT impôt ; ${ibp.toLocaleString('fr-FR')} CDF est la part due à la DGI ; additionner l’impôt est une faute grave.`,
      memoryAnchor: 'CA - Charges = Résultat Avant Impôt → − IBP (30% ou min 1% CA) = Résultat Net.',
    };
  }

  // Variant 1 general: Taux de croissance et variation relative
  const caAn1 = seededNumber(seedStr + 'ca1', 40, 100, 10) * 1000000;
  const pctCroissance = seededNumber(seedStr + 'gr', 15, 35, 5);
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
    question: `Dans un dossier de « ${course.name} », l’activité passe d’un volume initial de ${(caAn1 / 1e6).toFixed(0)} M CDF en Année 1 à ${(caAn2 / 1e6).toFixed(1)} M CDF en Année 2. Quel est le taux de croissance exact ?`,
    contextPrompt: 'Taux de variation = (Valeur d’arrivée − Valeur de départ) ÷ Valeur de départ × 100.',
    options: rotated.options,
    correctIndex: rotated.correctIndex,
    explanation: `((${(caAn2 / 1e6).toFixed(1)} − ${(caAn1 / 1e6).toFixed(0)}) ÷ ${(caAn1 / 1e6).toFixed(0)}) × 100 = +${pctCroissance} %.`,
    corePrinciple: 'Une variation en pourcentage se rapporte toujours à la valeur de départ (Année 1), jamais à la valeur d’arrivée.',
    detailedResolution: `1) Écart absolu : ${((caAn2 - caAn1) / 1e6).toFixed(1)} M CDF.\n2) Division par la base initiale (${(caAn1 / 1e6).toFixed(0)} M) : +${pctCroissance} %.`,
    trapBreakdown: 'Diviser par la valeur d’arrivée (Année 2) sous-estime systématiquement la croissance réelle.',
    memoryAnchor: 'Croissance = (V2 − V1) ÷ V1 × 100.',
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
          q: `Pour réussir « ${session.title} », quel geste aide à ne pas se tromper de couleur ?`,
          opts: ['Regarder calmement chaque objet avant de le ranger', 'Mélanger tout les yeux fermés', 'Aller très vite sans regarder'],
          exp: 'En regardant chaque objet tranquillement, on reconnaît bien sa couleur.',
          prin: 'Regarder d’abord, ranger ensuite.',
          trap: 'Aller trop vite fait confondre les paniers.',
        },
        {
          q: `Quand on compte 1, 2, 3 objets (« ${session.title} »), que faut-il éviter ?`,
          opts: ['Compter deux fois le même objet avec son doigt', 'Toucher doucement chaque objet une seule fois', 'Dire les nombres dans l’ordre'],
          exp: 'Chaque objet ne se compte qu’une seule fois.',
          prin: '1 doigt = 1 objet.',
          trap: 'Si on touche deux fois le même jouet, le nombre devient faux.',
        },
        {
          q: `Pendant l’activité « ${session.title} », comment bien écouter la consigne ?`,
          opts: ['Rester calme et regarder la personne qui parle', 'Parler très fort en même temps', 'Courir loin du tapis de jeu'],
          exp: 'Le calme aide à bien entendre ce qu’il faut faire.',
          prin: 'Écouter avec calme pour bien réussir.',
          trap: 'Quand tout le monde crie, on rate la consigne.',
        },
      ],
      stage_m2: [
        {
          q: `Dans une suite logique (« ${session.title} »), quel piège rend le rythme faux ?`,
          opts: ['Répéter deux fois le même motif au lieu d’alterner', 'Suivre le rythme 1-2-1-2', 'Vérifier l’image précédente', 'Lire la ligne à voix haute'],
          exp: 'Une suite alternée change régulièrement à chaque case.',
          prin: 'Alterner sans casser la règle.',
          trap: 'Mettre deux motifs identiques à la suite brise la règle.',
        },
        {
          q: `En comptant jusqu’à 10 (« ${session.title} »), quelle erreur arrive le plus souvent ?`,
          opts: ['Sauter un nombre entre 5 et 10', 'Compter sur ses dix doigts ouverts', 'Avancer objet par objet', 'Vérifier à la fin'],
          exp: 'Il faut dire chaque nombre dans l’ordre sans en oublier.',
          prin: 'Pas de nombre sauté entre 1 et 10.',
          trap: 'Aller trop vite fait sauter le 7 ou le 8.',
        },
        {
          q: `Pour trouver l’intrus (« ${session.title} »), que ne faut-il pas faire ?`,
          opts: ['Choisir un objet au hasard sans comparer la famille', 'Observer la forme et la couleur de tous les objets', 'Mettre de côté celui qui ne va pas avec les autres', 'Expliquer pourquoi il est différent'],
          exp: 'L’intrus se repère en comparant tous les objets du groupe.',
          prin: 'Observer le groupe avant de montrer l’intrus.',
          trap: 'Répondre sans regarder tous les objets trompe souvent.',
        },
      ],
      stage_m3: [
        {
          q: `Sur les syllabes d’un mot (« ${session.title} »), quel piège faut-il éviter ?`,
          opts: ['Compter les lettres écrites au lieu des syllabes frappées', 'Frapper dans ses mains pour chaque son coupé', 'Prononcer le mot lentement', 'Vérifier sur ses doigts'],
          exp: 'On compte les morceaux sonores (syllabes), pas toutes les lettres.',
          prin: '1 frappe = 1 syllabe orale.',
          trap: 'Confondre lettre et syllabe donne un nombre trop grand.',
        },
        {
          q: `Entre 10 et 20 (« ${session.title} »), quelle erreur guette souvent les grands ?`,
          opts: ['Oublier le paquet de 10 déjà compté', 'S’appuyer sur la dizaine puis ajouter les unités', 'Avancer pas à pas sur la frise numérique', 'Vérifier son total'],
          exp: 'Après 10, on garde toujours le groupe de 10 en tête.',
          prin: '10 + reste = nombre entre 11 et 20.',
          trap: 'Recommencer à zéro fait perdre du temps et crée des erreurs.',
        },
      ],
    };
    const list = pools[stage.id] || pools.stage_m3;
    const p = list[seededNumber(seedStr + 'mpick', 0, list.length - 1, 1)];
    const rotated = rotateOptions(p.opts, 0, seedStr + 'mp');
    return {
      id: `${session.id}_pit_${seedStr}`,
      type: 'piege',
      typeLabel: `Piège à éviter (${profile.band})`,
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
          q: `En calcul posé (« ${session.title} »), quelle erreur fausse aussitôt la réponse ?`,
          opts: ['Décaler les unités sous les dizaines', 'Aligner les unités à droite', 'Commencer le calcul par les unités', 'Vérifier la retenue'],
          exp: 'Les unités doivent toujours être placées sous les unités.',
          prin: 'Unités sous unités, dizaines sous dizaines.',
        },
        {
          q: `Lors d’un achat avec un billet (« ${session.title} »), quel piège faut-il déjouer ?`,
          opts: ['Additionner le prix et le billet au lieu de soustraire', 'Retrancher le prix du billet donné', 'Vérifier que prix + monnaie = billet', 'Écrire l’unité CDF'],
          exp: 'Quand on paie, la monnaie rendue est toujours plus petite que le billet.',
          prin: 'Monnaie = Billet donné − Prix payé.',
        },
        {
          q: `En écriture et lecture (« ${session.title} »), quelle règle est souvent oubliée ?`,
          opts: ['Mettre une majuscule au début et un point à la fin', 'Écrire les mots collés sans espace', 'Lire sans tenir compte des points', 'Changer les lettres dans le désordre'],
          exp: 'Une phrase complète commence toujours par une majuscule et finit par un point.',
          prin: 'Majuscule + sens clair + point final.',
        },
      ],
      stage_p2: [
        {
          q: `Sur un problème de marché (« ${session.title} »), quelle confusion est la plus fréquente ?`,
          opts: ['Confondre la recette totale avec le bénéfice net', 'Calculer d’abord le gain par unité vendue', 'Tenir compte uniquement des articles vendus', 'Indiquer l’unité CDF'],
          exp: 'Il faut déduire le prix d’achat des articles vendus pour trouver le vrai bénéfice.',
          prin: 'Bénéfice = Recette des ventes − Coût d’achat des articles vendus.',
        },
        {
          q: `En géométrie (« ${session.title} »), quelle erreur revient souvent sur le périmètre ?`,
          opts: ['Calculer Longueur × largeur (surface) au lieu du tour complet', 'Additionner les quatre côtés du rectangle', 'Vérifier l’unité (m ou cm)', 'Doubler la somme Longueur + largeur'],
          exp: 'Le périmètre mesure le contour total, pas l’aire intérieure.',
          prin: 'Périmètre = tour complet ; Aire = surface intérieure.',
        },
        {
          q: `Sur les fractions simples (« ${session.title} »), que faut-il vérifier en premier ?`,
          opts: ['Que toutes les parts sont strictement égales', 'Que le dénominateur est toujours plus petit que 2', 'Que les parts ont des tailles très différentes', 'Qu’on additionne les dénominateurs entre eux'],
          exp: 'Une fraction n’a de sens que lorsque le tout est partagé en parts égales.',
          prin: 'Parts égales obligatoires pour toute fraction.',
        },
      ],
      stage_p3: [
        {
          q: `Dans un problème de remise TENAFEP (« ${session.title} »), quel est le piège classique ?`,
          opts: ['Donner le montant de la remise au lieu du prix net à payer', 'Soustraire la remise du prix initial', 'Relire exactement la question finale', 'Vérifier que le prix net est inférieur au prix de départ'],
          exp: 'Une remise n’est pas le prix final : il faut toujours la retrancher du prix initial.',
          prin: 'Prix net = Prix initial − Remise.',
        },
        {
          q: `En conversion de devises CDF/USD (« ${session.title} »), quelle faute inverse le résultat ?`,
          opts: ['Diviser le taux par la somme au lieu de multiplier', 'Poser la règle de proportionnalité directe', 'Contrôler l’ordre de grandeur mentalement', 'Préciser l’unité finale (CDF ou USD)'],
          exp: 'Si 1 USD vaut T CDF, alors N USD valent N × T CDF.',
          prin: '1 USD → T CDF donc N USD → N × T CDF.',
        },
        {
          q: `En vitesse-distance (« ${session.title} »), quelle erreur piège les élèves pressés ?`,
          opts: ['Additionner la vitesse et la durée au lieu de les multiplier', 'Multiplier vitesse (km/h) par temps (h)', 'Vérifier que les unités de temps correspondent', 'Estimer la distance obtenue'],
          exp: 'La distance parcourue à vitesse constante vaut toujours Vitesse × Temps.',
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
      contextPrompt: `Cours : ${course.name} — Méthode vérifiée.`,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: p.exp,
      corePrinciple: p.prin,
      detailedResolution: p.exp,
      trapBreakdown: p.exp,
      memoryAnchor: p.prin,
    };
  }

  // Secondary / University / Career — rich domain-keyed pool
  const trapsPool: Array<{ keys: string[]; q: string; ok: string; wrong: string[]; exp: string; prin: string; res: string; trap: string; anc: string }> = [
    {
      keys: ['accounting', 'tax'],
      q: `Un gérant constate un bénéfice comptable de 25 M CDF, mais sa banque bloque ses paiements faute de liquidités. Quelle est l’explication exacte ?`,
      ok: 'Les ventes facturées à crédit (411) augmentent le bénéfice avant encaissement alors que les décaissements fournisseurs/stocks ont vidé la trésorerie (521)',
      wrong: [
        'Les dotations aux amortissements représentent une sortie immédiate de cash sur le compte bancaire',
        'L’allongement des délais fournisseurs (401) réduit automatiquement la trésorerie disponible',
        'Le résultat net doit toujours égaler mathématiquement le solde bancaire à la clôture',
      ],
      exp: 'Comptabilité d’engagement ≠ Trésorerie : facturer à crédit augmente le résultat sans faire entrer de cash immédiatement.',
      prin: 'Ne jamais confondre Profit (Compte de Résultat) et Cash disponible (Trésorerie).',
      res: '1) Les ventes créditent 701 et débitent 411.\n2) Si le BFR gonfle, la trésorerie nette devient négative.\n3) Relancer les clients et ajuster les stocks.',
      trap: 'Croire que Résultat Net = Solde bancaire ou que l’amortissement sort du cash.',
      anc: 'Facturé ≠ Encaissé.',
    },
    {
      keys: ['accounting', 'tax'],
      q: `Une entreprise achète une machine de production à 30 M CDF utilisable 5 ans. Pourquoi est-ce une erreur grave de la passer en totalité en charge (classe 6) dès l’année 1 ?`,
      ok: 'Cela viole la séparation des exercices et la règle d’immobilisation (classe 2) : il faut l’amortir progressivement sur sa durée d’utilité',
      wrong: [
        'Parce qu’une machine industrielle doit obligatoirement être enregistrée en capitaux propres (classe 1)',
        'Parce qu’un bien acheté comptant échappe à toute écriture comptable en partie double',
        'Parce que la TVA récupérable impose d’enregistrer les immobilisations en produits financiers',
      ],
      exp: 'Un bien durable s’inscrit à l’actif immobilisé (classe 2) et sa perte de valeur est étalée par amortissement annuel.',
      prin: 'Investissement durable (classe 2) ≠ charge immédiate (classe 6).',
      res: '1) Entrée à l’actif immobilisé pour sa valeur HT.\n2) Dotation annuelle aux amortissements (681) sur 5 ans.\n3) Image fidèle du résultat et du patrimoine.',
      trap: 'Passer un CAPEX en charge déforme totalement la rentabilité de l’exercice.',
      anc: 'Bien > 1 an = Classe 2 + Amortissement.',
    },
    {
      keys: ['tax'],
      q: `Une société enregistre un chiffre d’affaires de 100 M CDF mais une perte fiscale sur l’exercice. Doit-elle obligatoirement payer zéro franc d’IBP en RDC ?`,
      ok: 'Non : un impôt minimum (1 % du chiffre d’affaires, soit 1 M CDF ici) s’applique même en cas de déficit ou faible bénéfice selon la règle DGI',
      wrong: [
        'Oui : l’IBP est systématiquement égal à zéro dès que le résultat comptable est inférieur à 5 % du CA',
        'Non : elle doit verser 30 % de son chiffre d’affaires brut indépendamment de ses charges',
        'Oui : la TVA collectée remplace intégralement l’impôt minimum forfaitaire sur les sociétés',
      ],
      exp: 'En fiscalité congolaise, il faut comparer 30 % du bénéfice fiscal et le minimum de 1 % du CA (hors régimes spéciaux).',
      prin: 'Toujours vérifier la clause de minimum fiscal avant d’estimer un impôt nul.',
      res: '1) Calculer 30 % du bénéfice fiscal.\n2) Calculer 1 % du CA.\n3) Retenir le montant le plus élevé.',
      trap: 'Oublier l’impôt minimum expose à un redressement et des pénalités de retard.',
      anc: 'IBP dû = MAX(30 % bénéfice ; 1 % CA).',
    },
    {
      keys: ['finance', 'math_fin', 'entrepreneurship'],
      q: `Pourquoi la règle du seul « Délai de Récupération (Payback) » est-elle insuffisante comparée à la VAN pour choisir un projet ?`,
      ok: 'Le Payback simple ignore l’actualisation des flux et ignore tous les cash-flows générés après la date de récupération',
      wrong: [
        'Le Payback actualise systématiquement tous les flux au WACC ce qui pénalise les projets courts',
        'La VAN ignore totalement l’investissement initial (I0) à la date T0',
        'Un Payback inférieur à 3 ans garantit automatiquement une VAN positive',
      ],
      exp: 'Deux projets peuvent rembourser en 2 ans mais créer des richesses très différentes sur 10 ans : seule la VAN mesure la création de valeur nette.',
      prin: 'La VAN intègre le temps (taux d’actualisation) ET la totalité de la durée de vie du projet.',
      res: '1) Payback = liquidité rapide uniquement.\n2) VAN = somme des flux actualisés − I0.\n3) Arbitrer sur la création de valeur globale.',
      trap: 'Préférer un payback rapide qui détruit de la valeur après l’an 3.',
      anc: 'Payback = vitesse | VAN = richesse créée.',
    },
    {
      keys: ['finance', 'math_fin'],
      q: `Sur un placement de 90 jours, pourquoi comparer une offre calculée sur 360 jours et une autre sur 365 jours sans vérification fausse-t-il la décision ?`,
      ok: 'À taux facial identique, diviser par 360 donne un intérêt légèrement supérieur à une division par 365 (écart ≈ 1,39 %)',
      wrong: [
        'Parce qu’un taux annuel divisé par 360 réduit toujours le montant des intérêts perçus',
        'Parce que les banques centrales interdisent formellement toute convention de 365 jours',
        'Parce que le nombre exact de jours disparaît du calcul dès que la durée dépasse 60 jours',
      ],
      exp: 'Un dénominateur plus petit (360) augmente le quotient : il faut toujours comparer sur une base homogène (TAEG / taux effectif).',
      prin: 'Vérifier explicitement la convention de base (360 vs 365) dans tout contrat financier.',
      res: '1) Calculer sur base 360.\n2) Recalculer sur base 365.\n3) Comparer le taux effectif annuel.',
      trap: 'Accepter un taux facial apparemment attractif sans vérifier la base de calcul.',
      anc: 'Base 360 ≠ Base 365.',
    },
    {
      keys: ['marketing', 'production_ro', 'project_gantt'],
      q: `Un responsable commercial lance une promotion de -20 % sur un produit dont la marge sur coût variable n’est que de 25 %. Quel piège risque de frapper le résultat ?`,
      ok: 'La marge unitaire s’effondre de 25 % à environ 6 % : il faudrait multiplier les ventes par près de 4 juste pour conserver la même marge totale',
      wrong: [
        'Une baisse de prix de 20 % nécessite seulement +20 % de volume pour préserver la marge globale',
        'Les charges fixes diminuent automatiquement au même rythme que la remise commerciale',
        'La TVA collectée absorbe intégralement l’effet de la remise sur le bénéfice net',
      ],
      exp: 'Baisser son prix réduit directement la marge unitaire en proportion beaucoup plus forte que le pourcentage de remise.',
      prin: 'Toujours simuler le volume additionnel requis avant d’accorder une remise commerciale.',
      res: '1) Nouvelle MCVu = Nouveau PV − CVu.\n2) Ratio de volume = Ancienne MCVu / Nouvelle MCVu.\n3) Vérifier si la capacité et la demande permettent ce bond.',
      trap: 'Croire qu’une remise de 20 % se compense avec +20 % de ventes.',
      anc: 'Remise % ≠ Volume compensatoire %.',
    },
    {
      keys: ['general', 'law', 'ethics', 'project_gantt', 'production_ro', 'entrepreneurship'],
      q: `Lors d’un audit de dossier (${course.name}), quelle démarche protège le mieux l’organisation contre une erreur de jugement ou de conformité ?`,
      ok: 'Croiser les pièces justificatives indépendantes, vérifier la règle applicable et tracer chaque hypothèse chiffrée avant décision',
      wrong: [
        'Valider sur simple déclaration orale dès que la personne occupe un poste hiérarchique élevé',
        'Copier intégralement le rapport de l’année précédente sans réévaluer les nouvelles contraintes',
        'Supprimer les écarts jugés « mineurs » sans documentation pour accélérer la clôture',
      ],
      exp: 'La rigueur repose sur la preuve vérifiable, le croisement des sources et la traçabilité écrite.',
      prin: 'Pas de conclusion sans preuve vérifiée et documentée.',
      res: '1) Collecter la donnée source.\n2) Vérifier la cohérence face à la norme.\n3) Documenter l’écart et la recommandation.',
      trap: 'Le biais de confirmation et la routine poussent à valider sans vérifier.',
      anc: 'Preuve > Intuition.',
    },
    {
      keys: ['general', 'accounting', 'finance', 'marketing', 'entrepreneurship'],
      q: `Pour interpréter l’évolution d’un indicateur entre Année 1 (100) et Année 2 (125), quelle erreur de lecture fausse un rapport de direction ?`,
      ok: 'Diviser l’écart (+25) par la valeur d’arrivée (125 → +20 %) au lieu de la valeur de départ (100 → +25 %)',
      wrong: [
        'Diviser l’écart (+25) par la valeur initiale (100) pour obtenir +25 %',
        'Préciser systématiquement la période et l’unité de comparaison',
        'Mentionner l’effet de base lorsque la valeur de départ est très faible',
      ],
      exp: 'Un taux de variation se rapporte toujours à la valeur de départ (t − 1).',
      prin: 'Variation (%) = (V2 − V1) ÷ V1 × 100.',
      res: '1) Écart absolu = V2 − V1.\n2) Diviser par V1 (jamais V2).\n3) Multiplier par 100.',
      trap: 'Une hausse de 25 % suivie d’une baisse de 25 % ne ramène jamais au point de départ.',
      anc: 'Toujours diviser par V1.',
    },
  ];

  const matching = trapsPool.filter((t) => t.keys.includes(course.simType));
  const pool = matching.length >= 2 ? matching : trapsPool;
  const picked = pool[seededNumber(seedStr + 'tpick', 0, pool.length - 1, 1)];
  const opts = [picked.ok, ...picked.wrong];
  const rotated = rotateOptions(opts, 0, seedStr + 'dompit');

  return {
    id: `${session.id}_pit_${seedStr}`,
    type: 'piege',
    typeLabel: `Piège critique (${stage.id === 'stage_s1' ? 'CO' : stage.id === 'stage_u1' ? 'L1' : profile.band})`,
    difficulty: 'Excellence & Blocus',
    question: `[${course.code}] ${picked.q}`,
    contextPrompt: `Analyse critique liée à « ${course.name} » — ${session.title}.`,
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

  // Choice scenario (directly reusable as a unique course-specific Ex. 6!)
  if (sc.options && sc.options.length >= 3) {
    const safeIdx = Math.max(0, Math.min(sc.options.length - 1, sc.expectedOptionIndex ?? 0));
    const correctText = sc.options[safeIdx];
    const rotated = rotateOptions(sc.options, safeIdx, seedStr + 'sc_ch');
    return {
      id: `${session.id}_scenario_${course.id}_${seedStr}`,
      type: 'analyse',
      typeLabel: `Cas Pratique · ${sc.roleTitle || course.code}`,
      difficulty: 'Excellence & Blocus',
      question: sc.taskPrompt,
      contextPrompt: sc.companyContext
        ? `${sc.companyContext} (${course.name})`
        : `Mise en situation : ${course.name} (${stage.years}).`,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: sc.stepByStepHint || `Réponse retenue : « ${correctText} ».`,
      corePrinciple: sc.stepByStepHint || session.objective,
      detailedResolution: `1) Contexte : ${sc.companyContext || session.title}\n2) Indice méthodologique : ${sc.stepByStepHint}\n3) Décision exacte : ${correctText}`,
      trapBreakdown: 'Vérifiez chaque condition chiffrée ou normative avant de retenir une option.',
      memoryAnchor: `${sc.roleTitle || course.code} : ${correctText.slice(0, 75)}${correctText.length > 75 ? '…' : ''}`,
    };
  }

  // Numeric scenario converted into a plausible MCQ + manual-compatible expected answer
  if (typeof sc.expectedNumber === 'number' && Number.isFinite(sc.expectedNumber) && sc.expectedNumber !== 0) {
    const target = sc.expectedNumber;
    const unit = sc.unit ? ` ${sc.unit}` : '';
    const fmt = (n: number) => {
      const rounded = Number.isInteger(target) ? Math.round(n) : Math.round(n * 100) / 100;
      return `${rounded.toLocaleString('fr-FR')}${unit}`;
    };
    const candSet = new Set<string>([fmt(target)]);
    const multipliers = [0.8, 1.2, 0.5, 1.5, 1.1, 0.9];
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
        typeLabel: `Défi Métier · ${sc.roleTitle || course.code}`,
        difficulty: 'Excellence & Blocus',
        question: sc.taskPrompt,
        contextPrompt: sc.companyContext
          ? `${sc.companyContext} — ${sc.inputLabel}`
          : `Application chiffrée : ${course.name}.`,
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: `${sc.stepByStepHint ? `${sc.stepByStepHint} ` : ''}Résultat exact : ${fmt(target)}.`,
        corePrinciple: sc.stepByStepHint || session.objective,
        detailedResolution: `1) Données : ${sc.companyContext || session.concreteExample}\n2) Méthode : ${sc.stepByStepHint}\n3) Résultat : ${fmt(target)}.`,
        trapBreakdown: 'Contrôlez l’ordre de grandeur et l’unité finale demandée.',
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
  seedStr: string
): LessonExercise | null {
  const peerSessions = (course.sessions || []).filter(
    (s) => s.id !== session.id && s.checkQuestion && s.checkOptions?.length >= 3
  );
  if (peerSessions.length === 0) return null;
  const pickIdx = seededNumber(seedStr + 'peer', 0, peerSessions.length - 1, 1);
  const peer = peerSessions[pickIdx];
  const safeIdx = Math.max(0, Math.min(peer.checkOptions.length - 1, peer.correctIndex ?? 0));
  const rotated = rotateOptions(peer.checkOptions, safeIdx, seedStr + 'peer_rot');

  return {
    id: `${session.id}_peer_${peer.id}_${seedStr}`,
    type: 'concept',
    typeLabel: stage.category === 'maternelle' ? 'Rappel de la Leçon' : 'Lien avec une Autre Séance du Cours',
    difficulty: 'Approfondi',
    question: peer.checkQuestion,
    contextPrompt: `Révision croisée — ${course.name} (${peer.title}).`,
    options: rotated.options,
    correctIndex: rotated.correctIndex,
    explanation: peer.checkExplanation,
    corePrinciple: `Objectif lié : ${peer.objective}`,
    detailedResolution: `Séance associée : ${peer.title}\n${peer.checkExplanation}`,
    trapBreakdown: 'Ne confondez pas les objectifs et règles de deux séances différentes du même cours.',
    memoryAnchor: `${peer.title} : ${(peer.checkOptions[safeIdx] || '').slice(0, 70)}`,
  };
}

function buildTopicApplicationExercise(
  course: Course,
  session: LessonSession,
  stage: AcademicStage,
  seedStr: string,
  topicOffset = 0,
  stageCourses?: Course[]
): LessonExercise {
  const topics = course.keyTopics.length > 0 ? course.keyTopics : [session.title];
  const idx = (seededNumber(seedStr + 'tp', 0, topics.length - 1, 1) + topicOffset) % topics.length;
  const mainTopic = topics[idx];
  const profile = getLevelProfile(stage.id);

  // Collect REAL distractor objectives / examples from sibling sessions or stage courses
  const siblingObjectives: string[] = [];
  for (const s of course.sessions || []) {
    if (s.id !== session.id && s.objective?.trim() && s.objective.trim() !== session.objective?.trim()) {
      siblingObjectives.push(s.objective.trim());
    }
  }
  if (stageCourses && stageCourses.length > 0) {
    for (const c of stageCourses) {
      if (c.id === course.id) continue;
      for (const s of c.sessions || []) {
        if (s.objective?.trim() && s.objective.trim() !== session.objective?.trim()) {
          siblingObjectives.push(s.objective.trim());
        }
        if (siblingObjectives.length >= 12) break;
      }
      if (siblingObjectives.length >= 12) break;
    }
  }
  const uniqueSiblings = Array.from(new Set(siblingObjectives));
  const pickedDistractors: string[] = [];
  if (uniqueSiblings.length >= 3) {
    const start = seededNumber(seedStr + 'sib', 0, uniqueSiblings.length - 1, 1);
    for (let i = 0; i < uniqueSiblings.length && pickedDistractors.length < 3; i++) {
      pickedDistractors.push(uniqueSiblings[(start + i) % uniqueSiblings.length]);
    }
  }

  const clip = (txt: string, max = 95) => (txt.length > max ? `${txt.slice(0, max)}…` : txt);

  if (pickedDistractors.length >= 2) {
    const templates =
      stage.category === 'maternelle'
        ? [
            `Dans « ${session.title} », qu’allons-nous réussir ensemble ?`,
            `Quelle petite mission correspond au cours « ${course.name} » (${mainTopic}) ?`,
          ]
        : stage.category === 'primaire'
        ? [
            `Quel objectif correspond exactement à la séance « ${session.title} » ?`,
            `À la fin de « ${session.title} » (${mainTopic}), que dois-tu savoir faire ?`,
          ]
        : [
            `[${course.code}] Quelle compétence vise précisément « ${session.title} » (${mainTopic}) ?`,
            `Dans « ${course.name} », quel résultat attendu distingue « ${session.title} » des autres séances ?`,
          ];
    const q = templates[seededNumber(seedStr + 'tpl', 0, templates.length - 1, 1)];
    const rawOpts = [clip(session.objective), ...pickedDistractors.slice(0, stage.category === 'maternelle' ? 2 : 3).map((d) => clip(d))];
    const rotated = rotateOptions(rawOpts, 0, seedStr + 'tap_sib');
    return {
      id: `${session.id}_obj_${seedStr}`,
      type: 'analyse',
      typeLabel:
        stage.category === 'maternelle'
          ? `Mission du jour (${mainTopic})`
          : `Synthèse (${profile.band}) : ${mainTopic}`,
      difficulty: 'Approfondi',
      question: q,
      contextPrompt: `Repère concret : ${clip(session.concreteExample, 110)}`,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `L’objectif exact de « ${session.title} » est : ${session.objective}`,
      corePrinciple: session.objective,
      detailedResolution: `Séance : ${session.title}\nObjectif : ${session.objective}\nExemple : ${session.concreteExample}`,
      trapBreakdown: 'Les autres affirmations décrivent des objectifs issus d’autres leçons de la classe.',
      memoryAnchor: `${mainTopic} → ${clip(session.objective, 70)}`,
    };
  }

  // Secondary fallback using course checkQuestion phrasing (rarely reached since stages have multiple courses)
  const fallbackWrong =
    stage.category === 'maternelle'
      ? ['Mélanger sans regarder les couleurs', 'Oublier la consigne avant de commencer']
      : [
          'Appliquer une règle étrangère au chapitre sans vérifier les données',
          'Ignorer la condition principale posée dans l’énoncé',
          'Répondre sans relier la conclusion à l’exemple concret',
        ];
  const rawOpts = [clip(session.concreteExample, 90), ...fallbackWrong];
  const rotated = rotateOptions(rawOpts, 0, seedStr + 'tap_fb');
  return {
    id: `${session.id}_topic_${seedStr}`,
    type: 'analyse',
    typeLabel: `Application : ${mainTopic}`,
    difficulty: 'Approfondi',
    question: `Quel exemple concret illustre directement « ${mainTopic} » dans « ${session.title} » ?`,
    contextPrompt: `Objectif : ${session.objective}`,
    options: rotated.options,
    correctIndex: rotated.correctIndex,
    explanation: `L’exemple vu dans la leçon est : ${session.concreteExample}.`,
    corePrinciple: session.objective,
    detailedResolution: `Objectif : ${session.objective}\nExemple concret : ${session.concreteExample}`,
    trapBreakdown: 'Un exemple pertinent relie directement la notion étudiée à la réalité.',
    memoryAnchor: `${mainTopic} : ${clip(session.concreteExample, 65)}`,
  };
}

/**
 * Generates an expanded 6-exercise core suite (or fresh variations with batchSeed > 0)
 * guaranteeing zero repeated question text or option sets within the suite.
 */
export function generateDetailedExerciseSuite(
  course: Course,
  session: LessonSession,
  stage: AcademicStage,
  batchSeed = 0,
  stageCourses?: Course[]
): LessonExercise[] {
  const candidates: LessonExercise[] = [];
  const seedBase = `${course.id}_${session.id}_b${batchSeed}`;
  const quizPool = course.quizQuestions || [];
  let usedQuizIdx = -1;

  // 1. Session core concept check (or quiz question on extra batches)
  if (batchSeed === 0) {
    const correctOpt = session.checkOptions[session.correctIndex] || session.checkOptions[0];
    candidates.push({
      id: `${session.id}_ex1_b0`,
      type: 'concept',
      typeLabel: 'Concept Clé de la Séance',
      difficulty: 'Fondamental',
      question: session.checkQuestion,
      contextPrompt: `Vérification immédiate de "${session.title}".`,
      options: session.checkOptions,
      correctIndex: session.correctIndex,
      explanation: session.checkExplanation,
      corePrinciple: `À retenir : ${session.objective}`,
      detailedResolution: `1) Rappel : "${session.lessonBody.slice(0, 170)}${session.lessonBody.length > 170 ? '…' : ''}"\n2) Réponse exacte : "${correctOpt}".\n3) Justification : ${session.checkExplanation}`,
      trapBreakdown: `Comparez soigneusement chaque proposition avec les conditions posées dans « ${session.title} ».`,
      memoryAnchor: `Réflexe : "${correctOpt.slice(0, 85)}${correctOpt.length > 85 ? '…' : ''}"`,
    });
  } else if (quizPool.length > 0) {
    usedQuizIdx = (batchSeed - 1) % quizPool.length;
    candidates.push(
      buildFromQuizQuestion(
        quizPool[usedQuizIdx],
        `${session.id}_ex1_b${batchSeed}`,
        `Consolidation Conceptuelle (Série ${batchSeed + 1})`,
        'Fondamental',
        course,
        session
      )
    );
  } else {
    candidates.push(buildTopicApplicationExercise(course, session, stage, `${seedBase}_t1`, 0, stageCourses));
  }

  // 2. Quantitative / Procedural application (Variant 0)
  candidates.push(
    buildNumericSimExercise(
      course,
      session,
      stage,
      `${seedBase}_num1`,
      stage.category === 'maternelle'
        ? 'Petit Défi Chiffré'
        : 'Application Chiffrée & Calcul',
      0
    )
  );

  // 3. Distinct course quiz question (never reusing usedQuizIdx!)
  if (quizPool.length > 0) {
    let qIdx = (batchSeed + (session.id.endsWith('2') ? 1 : 0)) % quizPool.length;
    if (qIdx === usedQuizIdx && quizPool.length > 1) {
      qIdx = (qIdx + 1) % quizPool.length;
    }
    if (qIdx !== usedQuizIdx) {
      candidates.push(
        buildFromQuizQuestion(
          quizPool[qIdx],
          `${session.id}_ex3_b${batchSeed}`,
          'Maîtrise Approfondie du Cours',
          'Approfondi',
          course,
          session
        )
      );
    } else {
      const peer = buildPeerSessionExercise(course, session, stage, `${seedBase}_peer3`);
      candidates.push(
        peer || buildTopicApplicationExercise(course, session, stage, `${seedBase}_t2`, 1, stageCourses)
      );
    }
  } else {
    const peer = buildPeerSessionExercise(course, session, stage, `${seedBase}_peer3`);
    candidates.push(
      peer || buildTopicApplicationExercise(course, session, stage, `${seedBase}_t2`, 1, stageCourses)
    );
  }

  // 4. Domain pitfall & error analysis (varied pool!)
  candidates.push(buildDomainPitfallExercise(course, session, stage, `${seedBase}_pit`));

  // 5. Distinct numerical/sensory variant (Variant 1)
  candidates.push(
    buildNumericSimExercise(
      course,
      session,
      stage,
      `${seedBase}_num2_variant`,
      stage.category === 'maternelle'
        ? 'Défi d’Observation & Logique'
        : 'Entraînement Complémentaire',
      1
    )
  );

  // 6. Course-specific Practice Scenario OR Peer-Session Synthesis OR Multi-Company case (NEVER boilerplate!)
  const realPractice = buildFromPracticeScenario(course, session, stage, `${seedBase}_ex6`);
  if (realPractice) {
    candidates.push(realPractice);
  }
  const peerEx = buildPeerSessionExercise(course, session, stage, `${seedBase}_ex6_peer`);
  if (peerEx) {
    candidates.push(peerEx);
  }
  if (stage.category !== 'maternelle' && stage.category !== 'primaire') {
    candidates.push(buildMultiCompanyScenarioExercise(course, session, `${seedBase}_mc`));
  }

  // Extra fallback pool with real sibling-session distractors
  candidates.push(buildTopicApplicationExercise(course, session, stage, `${seedBase}_extra1`, 2, stageCourses));
  if (stage.category !== 'maternelle' && stage.category !== 'primaire') {
    candidates.push(buildMultiCompanyScenarioExercise(course, session, `${seedBase}_mc_alt1`));
    candidates.push(buildMultiCompanyScenarioExercise(course, session, `${seedBase}_mc_alt2`));
  }
  candidates.push(buildDomainPitfallExercise(course, session, stage, `${seedBase}_pit_alt`));

  const suite = deduplicateExercises(candidates).slice(0, 6);
  const suiteBag = new PositionBag();
  return suite.map((ex, idx) => {
    if (!ex.options || ex.options.length < 2) return ex;
    const rotated = rotateOptions(ex.options, ex.correctIndex, `${seedBase}_ex_${idx}`, suiteBag);
    return {
      ...ex,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
    };
  });
}
