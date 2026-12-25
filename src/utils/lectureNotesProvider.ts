import {
  AcademicStage,
  Course,
  DetailedLectureNotes,
  LessonExercise,
  LessonSession,
} from '../data/curriculumTypes';
import { deduplicateExercises, generateDetailedExerciseSuite } from './exerciseBankGenerator';
import { getLevelProfile, LevelProfile } from '../engine/levelProfiles';

/**
 * Dictionnaire pédagogique couvrant le vocabulaire clé des 16 paliers (maternelle → exécutif).
 * Évite toute définition générique répétitive (« Mot-clé du palier... »).
 */
const LEXICON_DEFINITIONS: Record<string, string> = {
  // Maternelle 1
  rouge: 'Couleur vive que l’on retrouve sur la tomate mûre, la fraise ou le cœur.',
  bleu: 'Couleur claire du ciel par beau temps, de la mer et de certains crayons.',
  jaune: 'Couleur lumineuse du soleil, de la banane mûre et du citron.',
  vert: 'Couleur des feuilles d’arbre, de l’herbe et de la pelouse.',
  rond: 'Forme toute ronde sans coin ni pointe, comme un ballon, une roue ou un bouton.',
  'carré': 'Forme fermée qui a quatre côtés égaux et quatre coins droits, comme un mouchoir plié.',
  grand: 'Qui mesure plus haut ou plus large quand on le compare à un objet plus petit.',
  petit: 'De faible taille par rapport à un autre objet plus grand placé à côté.',
  un: 'Une seule chose toute seule (par exemple un seul ballon ou un seul doigt).',
  deux: 'Une chose puis encore une autre à côté (comme deux yeux ou deux mains).',
  trois: 'Un groupe de trois objets comptés un par un en les pointant du doigt.',
  panier: 'Récipient utilisé pour ranger, transporter ou trier plusieurs objets ensemble.',
  balle: 'Objet rond qui roule et rebondit, idéal pour apprendre à compter et trier.',
  fruit: 'Aliment doux qui pousse sur une plante ou un arbre (pomme, banane, mangue).',
  toucher: 'Utiliser ses doigts pour sentir la forme, la taille ou la texture d’un objet.',
  'écouter': 'Faire silence pour bien entendre les sons, les mots et les consignes.',
  doux: 'Agréable au toucher (comme du coton) ou calme et gentil dans la voix.',
  // Maternelle 2
  quatre: 'Trois objets auxquels on ajoute encore un objet.',
  cinq: 'Le nombre de doigts d’une seule main ouverte.',
  six: 'Une main complète (cinq) plus un doigt de l’autre main.',
  dix: 'Les dix doigts des deux mains réunies.',
  suite: 'Suite ordonnée d’objets qui suit une règle qui se répète (ex. rouge, bleu, rouge, bleu).',
  trier: 'Ranger des objets dans des groupes selon un critère précis (couleur, forme ou taille).',
  pareil: 'Se dit de deux objets qui ont exactement la même couleur, forme ou taille.',
  intrus: 'Objet qui ne suit pas la règle du groupe et qui n’est pas à sa place.',
  gauche: 'Côté opposé à la droite (souvent le côté du cœur sur le corps).',
  droite: 'Côté opposé à la gauche, très utile pour s’orienter dans l’espace.',
  dessus: 'Position d’un objet posé plus haut qu’un autre (ex. le livre est sur la table).',
  dessous: 'Position d’un objet placé plus bas que l’autre (ex. le sac sous la chaise).',
  voyelle: 'Son que l’on peut chanter librement avec la bouche ouverte : a, e, i, o, u, y.',
  tracer: 'Dessiner une ligne, un rond ou une lettre avec soin et sans presser.',
  // Maternelle 3
  syllabe: 'Petit morceau de mot prononcé en une seule tape dans les mains (ex. ba-na-ne = 3).',
  rime: 'Deux mots qui se terminent par le même son à l’oral (ex. chat et rat).',
  frapper: 'Taper doucement dans ses mains pour découper un mot en syllabes.',
  avant: 'Moment ou action qui se passe plus tôt dans le temps.',
  'après': 'Moment ou action qui arrive ensuite, une fois la première étape terminée.',
  ajouter: 'Mettre un ou plusieurs objets en plus : la quantité augmente.',
  enlever: 'Retirer des objets d’un groupe : il en reste moins.',
  reste: 'Quantité qui demeure dans le groupe après avoir enlevé des objets.',
  vingt: 'Deux dizaines complètes (10 + 10).',
  triangle: 'Forme géométrique qui possède trois côtés droits et trois coins.',
  chronologie: 'Ordre réel des événements du début jusqu’à la fin.',
  partager: 'Répartir des objets équitablement entre plusieurs personnes.',
  'échange': 'Donner un objet et recevoir quelque chose d’autre d’accord commun.',
  propre: 'Nettoyé, sans saleté, essentiel pour rester en bonne santé.',
  classer: 'Organiser des objets du plus petit au plus grand ou par famille.',
  // Primaire 1
  phrase: 'Suite de mots qui a un sens, commence par une majuscule et finit par un point.',
  majuscule: 'Grande lettre placée au début d’une phrase ou d’un nom propre.',
  point: 'Signe de ponctuation placé à la fin d’une phrase déclarative.',
  nom: 'Mot qui désigne une personne, un animal, un lieu ou une chose.',
  verbe: 'Mot qui exprime une action ou un état (chanter, être, compter).',
  dizaine: 'Paquet de dix unités réunies ensemble.',
  'unité': 'Un objet isolé compté à droite du nombre (ex. dans 24, le 4 est l’unité).',
  cent: 'Dix paquets de dix (10 dizaines).',
  addition: 'Opération qui réunit plusieurs quantités pour obtenir la somme totale (+).',
  soustraction: 'Opération qui retire une quantité d’une autre pour trouver la différence (−).',
  retenue: 'Dizaine (ou centaine) formée quand on dépasse 9 dans une colonne, reportée à gauche.',
  monnaie: 'Argent rendu à l’acheteur quand il donne un billet plus élevé que le prix réel.',
  'franc congolais': 'Monnaie nationale officielle de la République Démocratique du Congo (CDF).',
  cahier: 'Support de travail où l’on écrit proprement leçons et calculs.',
  famille: 'Ensemble des personnes unies par des liens de parenté et d’entraide.',
  // Primaire 2
  multiplication: 'Addition répétée d’un même nombre (ex. 4 × 3 = 3 + 3 + 3 + 3 = 12).',
  division: 'Opération qui partage équitablement un total en groupes égaux.',
  fraction: 'Partie d’un tout découpé en parts égales (ex. 1/2 = la moitié).',
  province: 'Grande division administrative d’un pays (la RDC en compte 26).',
  'chef-lieu': 'Ville principale où se trouve l’administration d’une province.',
  grammaire: 'Règles qui organisent les mots pour construire des phrases correctes.',
  accord: 'Modification d’un mot (genre/nombre) pour s’harmoniser avec le mot qu’il accompagne.',
  'bénéfice': 'Ce qu’il reste quand on retire tous les coûts des ventes réellement encaissées.',
  'coût': 'Somme totale dépensée pour acheter, produire ou livrer un bien.',
  stock: 'Quantité de marchandises conservée et disponible pour la vente.',
  transport: 'Déplacement des personnes ou des marchandises d’un lieu à un autre.',
  'marché': 'Lieu concret ou numérique où se rencontrent acheteurs et vendeurs.',
  CDF: 'Code international du Franc Congolais.',
  USD: 'Code international du Dollar Américain.',
  'mètre': 'Unité de base pour mesurer une longueur ou une distance (m).',
  kilogramme: 'Unité de base pour mesurer une masse (kg).',
  // Primaire 3
  'décimal': 'Nombre comportant une partie entière et une partie après la virgule.',
  pourcentage: 'Fraction rapportée à 100 (ex. 25 % = 25 sur 100 = 1/4).',
  'proportionnalité': 'Relation où deux grandeurs évoluent exactement dans la même proportion.',
  'règle de trois': 'Méthode permettant de trouver une quatrième valeur à partir de trois valeurs proportionnelles.',
  remise: 'Réduction accordée sur un prix initial avant le paiement final.',
  taux: 'Rapport exprimé souvent en pourcentage (intérêt, remise, évolution).',
  conjugaison: 'Transformation du verbe selon le sujet et le temps de l’action.',
  paragraphe: 'Bloc de phrases regroupées autour d’une seule idée claire.',
  'réinvestissement': 'Fait de replacer une partie des gains dans l’activité pour la faire grandir.',
  'épargne': 'Part du revenu mise de côté pour un besoin futur ou un imprévu.',
  TENAFEP: 'Test National de Fin d’Études Primaires évaluant les acquis fondamentaux en RDC.',
  'république': 'Organisation politique d’un État dirigé par des institutions et des lois.',
  // Secondaire 1
  'équation': 'Égalité contenant une inconnue (souvent x) que l’on cherche à déterminer.',
  inconnue: 'Valeur cachée recherchée dans un problème ou une équation.',
  'géométrie': 'Branche des mathématiques étudiant figures, angles, longueurs et espaces.',
  'théorème': 'Propriété mathématique démontrée de manière rigoureuse à partir d’axiomes.',
  "chiffre d’affaires": 'Montant total des ventes facturées, avant déduction des charges.',
  marge: 'Différence entre le prix de vente et le coût d’achat ou de revient.',
  'charge fixe': 'Dépense qui reste identique même si l’activité varie peu (ex. loyer).',
  bilan: 'Photographie du patrimoine d’une entreprise à une date donnée (Actif = Passif).',
  orientation: 'Choix réfléchi d’un parcours d’études selon ses forces et ses projets.',
  'filière': 'Spécialisation scolaire ou universitaire regroupant des matières liées.',
  'hypothèse': 'Proposition de départ que l’on teste pour vérifier si elle est vraie.',
  'démonstration': 'Enchaînement logique d’étapes prouvant qu’une conclusion est certaine.',
  // Secondaire 2 & 3
  fonction: 'Relation associant à chaque valeur d’entrée x une unique valeur de sortie f(x).',
  vecteur: 'Objet mathématique défini par une direction, un sens et une norme (longueur).',
  SYSCOHADA: 'Référentiel comptable commun harmonisé dans l’espace OHADA (9 classes de comptes).',
  TVA: 'Taxe sur la Valeur Ajoutée : impôt indirect (16 % en RDC) collecté pour l’État.',
  'TVA 16 %': 'Taux normal de TVA en RDC appliqué sur les ventes imposables (TTC = HT × 1,16).',
  TTC: 'Toutes Taxes Comprises : prix final payé par le client incluant la TVA.',
  facture: 'Pièce justificative commerciale détaillant quantités, prix HT, TVA et total TTC.',
  bordereau: 'Document de suivi prouvant la livraison, le versement ou le transfert d’éléments.',
  BFR: 'Besoin en Fonds de Roulement : argent immobilisé par le cycle d’exploitation (stocks + clients − fournisseurs).',
  dissertation: 'Texte argumenté structuré en introduction, développement nuancé et conclusion.',
  argumentation: 'Art de défendre une idée à l’aide de preuves, d’exemples et de logique.',
  corridor: 'Axe logistique majeur reliant zones de production, ports et marchés.',
  'base de données': 'Ensemble structuré d’informations organisées en tables interrogeables.',
  sauvegarde: 'Copie de sécurité conservée sur un autre support (règle 3-2-1).',
  'débit': 'Colonne gauche d’un compte comptable (augmente actifs et charges).',
  'crédit': 'Colonne droite d’un compte comptable (augmente passifs et produits).',
  journal: 'Registre chronologique enregistrant chaque opération selon la partie double.',
  'grand livre': 'Regroupement de tous les mouvements classés compte par compte.',
  balance: 'Tableau de contrôle vérifiant que le total des débits égale le total des crédits.',
  CMUP: 'Coût Moyen Unitaire Pondéré servant à valoriser les sorties de stock.',
  PEPS: 'Premier Entré, Premier Sorti (FIFO) : méthode de valorisation des stocks.',
  'annuité': 'Versement périodique constant ou variable destiné à rembourser ou constituer un capital.',
  capitalisation: 'Calcul de la valeur future d’un capital placé avec intérêts composés.',
  actualisation: 'Calcul de la valeur actuelle d’une somme future compte tenu d’un taux.',
  IBP: 'Impôt sur les Bénéfices et Profits applicable aux sociétés en RDC.',
  SARL: 'Société à Responsabilité Limitée : responsabilité des associés limitée aux apports.',
  ExETat: 'Examen d’État sanctionnant la fin des études secondaires en RDC.',
  // Supérieur / U0–U3 / Master / Doc / Pro
  'dérivée': 'Taux de variation instantané d’une fonction permettant d’identifier pentes et extrema.',
  matrice: 'Tableau rectangulaire de nombres utilisé pour résoudre des systèmes linéaires.',
  combinatoire: 'Étude du dénombrement (arrangements, permutations et combinaisons).',
  'espérance': 'Moyenne théorique pondérée des valeurs possibles d’une variable aléatoire.',
  prudence: 'Principe comptable imposant de comptabiliser les pertes probables sans anticiper les gains latents.',
  amortissement: 'Constatation comptable de la perte de valeur irréversible d’un bien immobilisé dans le temps.',
  'élasticité': 'Sensibilité relative de la demande (ou de l’offre) à une variation de prix ou de revenu.',
  "coût d’opportunité": 'Valeur de la meilleure alternative à laquelle on renonce en faisant un choix.',
  Kelsen: 'Théorie de la hiérarchie des normes juridiques (constitution, traités, lois, règlements).',
  'hiérarchie': 'Classement ordonné de règles ou de responsabilités selon leur autorité.',
  Porter: 'Modèle d’analyse des 5 forces concurrentielles structurant un secteur d’activité.',
  'point mort': 'Niveau de chiffre d’affaires à partir duquel les recettes couvrent exactement toutes les charges.',
  SOP: 'Procédure Opérationnelle Standard décrivant étape par étape l’exécution fiable d’une tâche.',
  RECHERCHEX: 'Fonction Excel moderne permettant de rechercher une valeur dans un tableau avec gestion d’erreur.',
  'SOMME.SI.ENS': 'Fonction Excel additionnant des cellules selon plusieurs critères simultanés.',
  'coût marginal': 'Coût supplémentaire supporté pour produire une unité additionnelle.',
  extremum: 'Valeur maximale ou minimale atteinte par une fonction sur un intervalle.',
  Gauss: 'Méthode d’élimination systématique permettant de résoudre un système d’équations linéaires.',
  Leontief: 'Modèle entrées-sorties analysant l’interdépendance productive entre secteurs économiques.',
  commettant: 'Personne qui donne autorité à un préposé et répond civilement des actes liés à la mission.',
  'préposé': 'Collaborateur agissant sous le lien de subordination d’un commettant.',
  '3C': 'Méthode d’expression professionnelle : Clair, Concis, Complet.',
  Assets: 'Terme anglophone désignant l’Actif (biens et créances contrôlés par l’entité).',
  Liabilities: 'Terme anglophone désignant les Dettes et obligations envers des tiers.',
  Equity: 'Capitaux propres appartenant aux associés (Assets − Liabilities).',
  RSE: 'Responsabilité Sociétale des Entreprises intégrant impacts sociaux et environnementaux.',
  'médiane': 'Valeur centrale qui partage une série ordonnée en deux moitiés égales.',
  Laspeyres: 'Indice mesurant l’évolution des prix avec les quantités de l’année de base.',
  'base 360': 'Convention bancaire calculant les intérêts à court terme sur une année commerciale de 360 jours.',
  escompte: 'Opération permettant d’encaisser un effet de commerce avant son échéance moyennant agios.',
  PODC: 'Quatre piliers du management : Planifier, Organiser, Diriger, Contrôler.',
  SMART: 'Critères d’un objectif efficace : Spécifique, Mesurable, Atteignable, Réaliste, Temporel.',
  proforma: 'Devis estimatif non comptabilisé précisant les conditions avant commande.',
  avoir: 'Facture rectificative réduisant la dette d’un client suite à un retour ou rabais.',
  'lettre de change': 'Titre par lequel un tireur ordonne à un tiré de payer une somme à une échéance donnée.',
  RCCM: 'Registre du Commerce et du Crédit Mobilier attestant l’immatriculation officielle.',
  CCJA: 'Cour Commune de Justice et d’Arbitrage assurant l’interprétation uniforme du droit OHADA.',
  SIG: 'Soldes Intermédiaires de Gestion décomposant la formation du résultat (VA, EBE, etc.).',
  CAF: 'Capacité d’Autofinancement : flux potentiel de trésorerie généré par l’activité.',
  FRNG: 'Fonds de Roulement Net Global : ressources stables moins emplois stables.',
  'coûts complets': 'Méthode répartissant charges directes et indirectes pour obtenir le coût de revient complet.',
  'seuil de rentabilité': 'Chiffre d’affaires minimum couvrant l’ensemble des charges fixes et variables.',
  VAN: 'Valeur Actuelle Nette mesurant la création de valeur actualisée d’un investissement.',
  TRI: 'Taux de Rentabilité Interne : taux d’actualisation qui annule la VAN du projet.',
  AUSCGIE: 'Acte Uniforme OHADA relatif au Droit des Sociétés Commerciales et du GIE.',
  'fiscalité RDC': 'Ensemble des règles fiscales nationales administrées notamment par la DGI.',
  IPR: 'Impôt Professionnel sur les Rémunérations prélevé sur les salaires.',
  CNSS: 'Caisse Nationale de Sécurité Sociale gérant cotisations et prestations sociales.',
  'inférence': 'Passage rigoureux de résultats d’un échantillon à des conclusions sur une population.',
  'Power Query': 'Outil d’extraction, nettoyage et transformation automatisée de données dans Excel/BI.',
  'bilan consolidé': 'Bilan unique présentant la situation financière globale d’un groupe de sociétés.',
  audit: 'Examen indépendant et méthodique vérifiant la fiabilité d’informations ou de processus.',
  'contrôle interne': 'Dispositif de procédures sécurisant les actifs et prévenant erreurs ou fraudes.',
  reporting: 'Synthèse périodique d’indicateurs clés destinée au pilotage et à la décision.',
  'mémoire': 'Travail de recherche structuré et soutenu oralement en fin de cycle académique.',
  'évaluation': 'Estimation argumentée de la valeur économique ou de la performance d’un actif.',
  'flux de trésorerie': 'Entrées et sorties réelles d’argent sur une période donnée.',
  'risque opérationnel': 'Risque de perte lié à des procédures défaillantes, erreurs humaines ou pannes.',
  gouvernance: 'Ensemble des règles de décision, contrôle et transparence d’une organisation.',
  'conformité': 'Respect vérifiable des lois, normes réglementaires et politiques internes.',
  ohada: 'Organisation pour l’Harmonisation en Afrique du Droit des Affaires (17 États membres).',
  'stratégie': 'Choix à long terme d’allocation des ressources pour atteindre un avantage durable.',
  WACC: 'Coût Moyen Pondéré du Capital servant de taux d’actualisation d’un projet ou d’une entreprise.',
  DCF: 'Méthode d’évaluation par actualisation des flux de trésorerie disponibles futurs.',
  LBO: 'Rachat d’entreprise à effet de levier financé en partie par de la dette.',
  'contrôle de gestion': 'Pilotage mesurant l’écart entre objectifs budgétés et réalisations réelles.',
  'audit interne': 'Fonction indépendante évaluant l’efficacité des contrôles et risques de l’entité.',
  'stratégie corporate': 'Décisions portant sur le portefeuille d’activités, fusions et acquisitions d’un groupe.',
  microfinance: 'Services financiers adaptés aux entrepreneurs et ménages peu bancarisés.',
  'risque souverain': 'Risque de défaut ou de restriction de paiement lié à la stabilité d’un État.',
  'méthodologie': 'Démarche rigoureuse et reproductible guidant une enquête ou une analyse.',
  'cartographie des risques': 'Classement visuel des risques selon leur probabilité et leur impact.',
  épistémologie: 'Étude critique des méthodes, fondements et limites de la connaissance scientifique.',
  'contribution originale': 'Apport inédit démontré par une recherche qui enrichit les savoirs existants.',
  'revue de littérature': 'Synthèse critique et structurée des travaux scientifiques publiés sur un sujet.',
  économétrie: 'Application des méthodes statistiques aux données économiques pour tester des hypothèses.',
  endogénéité: 'Biais statistique survenant lorsqu’une variable explicative est corrélée au terme d’erreur.',
  reproductibilité: 'Capacité d’une étude à fournir les mêmes résultats lorsqu’un tiers répète son protocole.',
  crise: 'Situation critique menaçant la continuité ou la réputation et exigeant une décision rapide.',
  'levée de fonds': 'Opération permettant à une entreprise d’attirer des investisseurs pour financer sa croissance.',
  'pacte d’associés': 'Accord juridique confidentiel fixant les droits, devoirs et règles de sortie entre associés.',
  dilution: 'Réduction du pourcentage de capital détenu par un associé après l’émission de nouvelles parts.',
  arbitrage: 'Choix stratégique entre plusieurs options en comparant leurs gains, coûts et risques.',
};

function resolveLexiconDefinition(term: string, course: Course, session: LessonSession): string {
  const exact = LEXICON_DEFINITIONS[term];
  if (exact) return exact;
  const lowerMatch = Object.entries(LEXICON_DEFINITIONS).find(
    ([k]) => k.toLowerCase() === term.toLowerCase()
  );
  if (lowerMatch) return lowerMatch[1];
  const matchedTopic = course.keyTopics.find((t) =>
    t.toLowerCase().includes(term.toLowerCase())
  );
  if (matchedTopic) {
    return `Notion abordée dans « ${course.name} » : ${matchedTopic}.`;
  }
  return `Terme utile pour comprendre « ${session.title} » dans le cours « ${course.name} ».`;
}

/**
 * Sélectionne en priorité les termes du lexique réellement liés au cours/à la séance.
 */
function pickRelevantLexiconTerms(
  course: Course,
  session: LessonSession,
  profile: LevelProfile
): Array<{ term: string; definition: string }> {
  const hay = `${course.name} ${course.keyTopics.join(' ')} ${session.title} ${session.lessonBody} ${session.concreteExample}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

  const matched = profile.lexicon.filter((term) => hay.includes(norm(term)));
  const unmatched = profile.lexicon.filter((term) => !hay.includes(norm(term)));
  const chosen = [...matched, ...unmatched].slice(0, 4);

  return chosen.map((term) => ({
    term,
    definition: resolveLexiconDefinition(term, course, session),
  }));
}

/**
 * Génère des notes de cours claires, progressives et sans répétition inutile
 * pour l'ensemble des 16 paliers (maternelle → exécutif).
 */
export function getDetailedLectureNotes(
  course: Course,
  session: LessonSession,
  stage: AcademicStage,
  batchSeed = 0
): {
  notes: DetailedLectureNotes;
  exercises: LessonExercise[];
} {
  const profile = getLevelProfile(stage.id);
  const notes =
    session.detailedLectureNotes ||
    generateDifferentiatedNotes(course, session, stage, profile);

  const generatedSuite = generateDetailedExerciseSuite(
    course,
    session,
    stage,
    batchSeed,
    stage.courses
  );

  if (batchSeed === 0 && session.drillExercises && session.drillExercises.length > 0) {
    const embeddedEnriched: LessonExercise[] = session.drillExercises.map((ex, idx) => ({
      ...ex,
      corePrinciple: ex.corePrinciple || `${course.name} : ${session.objective}`,
      trapBreakdown:
        ex.trapBreakdown ||
        'Vérifiez attentivement les données utiles, les unités et chaque condition avant de conclure.',
      memoryAnchor:
        ex.memoryAnchor ||
        `Repère : « ${(ex.options[ex.correctIndex] || '').slice(0, 85)} »`,
      id: ex.id || `${session.id}_emb_${idx}`,
    }));
    const combined = deduplicateExercises([...embeddedEnriched, ...generatedSuite]);
    return {
      notes,
      exercises: combined.slice(0, 6),
    };
  }

  return {
    notes,
    exercises: generatedSuite,
  };
}

function getStagePitfalls(stageId: string, course: Course): string[] {
  switch (stageId) {
    case 'stage_m1':
      return [
        'Confondre la taille d’un objet (gros/petit) avec sa couleur ou sa forme.',
        'Aller trop vite sans observer et nommer chaque élément un par un.',
      ];
    case 'stage_m2':
      return [
        'Oublier la règle d’alternance dans une suite logique (ex. rouge, bleu, rouge, bleu).',
        'Placer un objet différent dans le même panier sans vérifier le critère de tri.',
      ];
    case 'stage_m3':
      return [
        'Compter les lettres écrites au lieu de frapper les syllabes entendues à l’oral.',
        'Oublier ce qui a été retiré lors d’un petit calcul avec des jetons.',
      ];
    case 'stage_p1':
      return [
        'Oublier la retenue dans une addition ou une soustraction posée.',
        'Additionner le prix et le billet donné au lieu de soustraire pour rendre la monnaie.',
      ];
    case 'stage_p2':
      return [
        'Calculer un gain sur tout le stock acheté en oubliant les unités non vendues.',
        'Confondre aire (surface) et périmètre (tour) ou oublier l’unité finale (CDF, kg, m).',
      ];
    case 'stage_p3':
      return [
        'Prendre le montant de la remise pour le prix final à payer.',
        'Lire trop vite une consigne demandant plusieurs réponses exactes.',
      ];
    case 'stage_s1':
      return [
        'Confondre le chiffre d’affaires encaissé avec le bénéfice net après charges.',
        'Déplacer un terme d’un côté à l’autre d’une équation sans inverser son signe.',
      ];
    case 'stage_s2':
      return [
        'Inclure la TVA collectée (16 %) dans la marge ou dans les charges déductibles.',
        'Valider une opération sans pièce justificative ni contrôle du stock.',
      ];
    case 'stage_s3':
      return [
        'Inverser le Débit et le Crédit sur un compte de charge (classe 6) ou de produit (classe 7).',
        'Oublier le plancher fiscal d’IBP lorsque le taux proportionnel est inférieur.',
      ];
    case 'stage_u0':
      return [
        'Négliger le domaine de définition ou les unités économiques d’une fonction.',
        'Calculer un point mort sans séparer charges fixes et charges variables unitaires.',
      ];
    case 'stage_u1':
      return [
        'Oublier le facteur d’exposant dans une dérivée ou confondre q* et P(q*).',
        'Confondre les conventions de base 360 et 365 sans vérifier l’énoncé.',
        `Droit OHADA (${course.code}) : confondre patrimoine personnel de l’associé et personnalité morale de la société.`,
      ];
    case 'stage_u2':
    case 'stage_u3':
    case 'stage_m_prof':
    case 'stage_doc':
    case 'stage_pro':
      return [
        'Valider un projet à VAN positive sans vérifier la tension sur le BFR et le FRNG.',
        'Utiliser la moyenne arithmétique au lieu de la médiane sur une distribution fortement asymétrique.',
        'Citer une norme fiscale ou OHADA sans vérifier sa date d’effet et son champ d’application.',
      ];
    default:
      return ['Relisez attentivement les hypothèses et les unités avant de conclure.'];
  }
}

function getRealWorldIntro(stage: AcademicStage, course: Course, session: LessonSession): string {
  const cleanTitle = session.title.replace(/^Séance\s*\d+\s*:\s*/i, '');
  const isYoung = stage.category === 'maternelle';
  if (isYoung) {
    return `Dans cette séance de « ${course.name} », nous découvrons ensemble une notion utile chaque jour : observe, écoute puis nomme ce que tu vois.`;
  }
  if (stage.category === 'primaire') {
    return `À travers des situations concrètes de la vie quotidienne, « ${cleanTitle} » vous aide à comprendre la méthode étape par étape avant de vous exercer.`;
  }
  if (stage.category === 'secondaire') {
    return `Cette séance de « ${course.name} » relie le raisonnement théorique à des applications pratiques vérifiables, pour construire des bases solides.`;
  }
  return `Séance « ${cleanTitle} » (${course.code}) : maîtrisez le mécanisme clé, ses limites d’application et sa mise en œuvre professionnelle.`;
}

function generateDifferentiatedNotes(
  course: Course,
  session: LessonSession,
  stage: AcademicStage,
  profile: LevelProfile
): DetailedLectureNotes {
  const pitfalls = getStagePitfalls(stage.id, course);
  const isYoung = stage.category === 'maternelle';
  const correctAnswer = session.checkOptions[session.correctIndex] || '';

  // Évite d'afficher deux fois exactement la même liste si keyTopics est vide
  const distinctTopics = course.keyTopics.filter(Boolean).slice(0, 4);

  const sections: DetailedLectureNotes['sections'] = [
    {
      title: isYoung ? 'Comprendre la leçon' : 'Notions essentielles du cours',
      content: session.lessonBody,
      keyPoints: distinctTopics.length > 0 ? distinctTopics : undefined,
    },
    {
      title: isYoung ? 'Exemple concret à observer' : 'Mise en pratique guidée',
      content: isYoung
        ? `Regarde cet exemple simple puis essaie de répéter l’idée à voix haute avec tes propres mots.`
        : `Analysez la situation ci-dessous en repérant les données utiles et la règle appliquée.`,
      exampleBox: session.concreteExample,
      formulaOrRule: correctAnswer
        ? `${correctAnswer} — ${session.checkExplanation}`
        : session.checkExplanation,
    },
  ];

  // Troisième bloc compact uniquement s'il apporte une vraie valeur distincte (pas de redite !)
  if (session.checkQuestion && correctAnswer) {
    sections.push({
      title: isYoung ? 'Petit défi avant les exercices' : 'Vérification rapide de compréhension',
      content: isYoung
        ? `Question : ${session.checkQuestion}\n\nAstuce : vérifie calmement ce que tu viens de voir sur l’exemple avant de passer aux exercices.`
        : `Avant de passer aux exercices, assurez-vous de savoir répondre sans aide à la question suivante :\n« ${session.checkQuestion} »`,
      keyPoints: [
        isYoung
          ? 'Avant de répondre, dis si tu sais déjà ou si tu hésites.'
          : 'Auto-évaluez votre certitude avant chaque réponse pour cibler vos révisions.',
      ],
    });
  }

  // Questions d'auto-évaluation véritables (jamais de fragments nominaux ni d'IDs techniques)
  const cleanTitle = session.title.replace(/^Séance\s*\d+\s*:\s*/i, '');
  const blocusReviewQuestions: string[] = [
    isYoung
      ? `Peux-tu donner un exemple de « ${cleanTitle} » autour de toi ?`
      : `Comment résumeriez-vous en deux phrases le principe central de « ${cleanTitle} » ?`,
    isYoung
      ? `Quelle erreur faut-il éviter dans « ${course.name} » ?`
      : `Quelle confusion fréquente faut-il éviter sur « ${course.name} » et comment la repérer ?`,
    distinctTopics[0]
      ? isYoung
        ? `Comment reconnais-tu « ${distinctTopics[0]} » ?`
        : `Dans quel cas concret appliquez-vous « ${distinctTopics[0]} » ?`
      : `Quelles données faut-il vérifier avant de valider votre réponse sur ce thème ?`,
  ];

  return {
    introduction: getRealWorldIntro(stage, course, session),
    sections,
    lexique: pickRelevantLexiconTerms(course, session, profile),
    pitfallsToAvoid: pitfalls,
    blocusReviewQuestions,
  };
}
