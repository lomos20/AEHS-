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
 * Lexique pédagogique complet des 16 paliers AEHS (Petite Section → Exécutif).
 */
const LEXICON_DEFINITIONS: Record<string, string> = {
  rouge: 'Teinte vive observée sur la fraise, la tomate mûre ou un feu rouge.',
  bleu: 'Couleur du ciel dégagé et de l’eau limpide.',
  jaune: 'Couleur éclatante du soleil et de la banane mûre.',
  vert: 'Couleur naturelle des feuilles fraîches et de la savane verdoyante.',
  rond: 'Figure courbe sans aucun angle ni bord droit, comme un ballon ou une assiette.',
  'carré': 'Figure fermée à quatre côtés de même longueur et quatre coins droits.',
  grand: 'Qui possède une taille plus haute ou plus large que son voisin.',
  petit: 'De format réduit comparé à un objet plus grand placé à côté.',
  un: 'Un élément unique pris tout seul.',
  deux: 'Une paire formée d’un objet suivi d’un second objet.',
  trois: 'Un groupe de trois éléments comptés du doigt un à un.',
  panier: 'Contenant pratique pour rassembler et classer des objets par famille.',
  balle: 'Sphère légère qui roule dans toutes les directions.',
  fruit: 'Aliment sucré issu d’une fleur ou d’un arbre (mangue, orange, papaye).',
  toucher: 'Explorer avec les doigts pour distinguer lisse, doux, dur ou rond.',
  'écouter': 'Faire silence pour capter clairement une consigne ou une histoire.',
  doux: 'Agréable au toucher ou prononcé avec bienveillance.',
  quatre: 'Trois éléments complétés par un quatrième.',
  cinq: 'Nombre exact des doigts d’une main ouverte.',
  six: 'Une main de cinq doigts plus un doigt de l’autre main.',
  dix: 'Total des doigts de nos deux mains réunies.',
  suite: 'Enchaînement ordonné régi par une cadence régulière (ABAB ou ABC).',
  trier: 'Regrouper des objets selon une caractéristique commune (forme, teinte, taille).',
  pareil: 'Identique sur le critère observé.',
  intrus: 'Élément isolé qui ne respecte pas la règle du groupe.',
  gauche: 'Côté opposé à la droite sur la feuille et dans l’espace.',
  droite: 'Côté opposé à la gauche servant à se repérer.',
  dessus: 'Position située en haut d’un support (sur la table).',
  dessous: 'Position située en bas d’un support (sous la chaise).',
  voyelle: 'Son chanté librement à bouche ouverte : a, e, i, o, u, y.',
  tracer: 'Guider son geste proprement pour dessiner une ligne ou une lettre.',
  syllabe: 'Découpage sonore prononcé en une frappe de main (pa-pa-ye = 3).',
  rime: 'Deux mots partageant exactement le même son final à l’oral.',
  frapper: 'Taper dans ses mains pour matérialiser chaque syllabe entendue.',
  avant: 'Action placée plus tôt dans le déroulement d’une histoire.',
  'après': 'Action survenant ensuite une fois l’étape précédente accomplie.',
  ajouter: 'Réunir une quantité supplémentaire : l’ensemble grandit.',
  enlever: 'Retirer une part d’un groupe : l’ensemble diminue.',
  reste: 'Quantité demeurant disponible après retrait.',
  vingt: 'Deux paquets complets de dix unités (10 + 10).',
  triangle: 'Polygone composé de trois segments droits et trois sommets.',
  chronologie: 'Succession ordonnée des événements du début à la fin.',
  partager: 'Distribuer équitablement entre plusieurs personnes.',
  'échange': 'Remettre un objet ou un service contre un autre convenu d’avance.',
  propre: 'Nettoyé et soigné pour préserver santé et clarté.',
  classer: 'Ranger progressivement du plus petit au plus grand ou par catégorie.',
  phrase: 'Suite organisée de mots ayant un sens, débutant par une majuscule et close par un point.',
  majuscule: 'Grande lettre ouvrant une phrase ou un nom propre.',
  point: 'Signe final marquant la pause complète d’une phrase.',
  nom: 'Mot désignant un être vivant, un lieu ou un objet.',
  verbe: 'Mot exprimant une action accomplie ou un état.',
  dizaine: 'Groupement ordonné de dix unités.',
  'unité': 'Élément simple occupant le rang le plus à droite d’un nombre entier.',
  cent: 'Dix paquets complets de dix (100 unités).',
  addition: 'Opération qui rassemble plusieurs grandeurs en une somme (+).',
  soustraction: 'Opération qui retranche une quantité pour obtenir un écart (−).',
  retenue: 'Dizaine formée lorsque la colonne des unités atteint ou dépasse 10, reportée à gauche.',
  monnaie: 'Différence rendue au client qui paie avec un billet supérieur au prix.',
  'franc congolais': 'Devise nationale officielle de la RDC (code ISO : CDF).',
  cahier: 'Outil personnel où l’on consigne méthodes, traces et exercices.',
  famille: 'Communauté de proximité fondée sur la solidarité et le respect.',
  multiplication: 'Addition itérée d’un même facteur (ex. 5 × 4 = 20).',
  division: 'Partage équitable d’une quantité en parts identiques.',
  fraction: 'Portion égale d’une unité découpée en n parts (numérateur / dénominateur).',
  province: 'Subdivision territoriale majeure (la RDC compte 26 provinces).',
  'chef-lieu': 'Ville siège de l’administration provinciale.',
  grammaire: 'Système de règles structurant l’accord et la syntaxe des mots.',
  accord: 'Variation en genre et en nombre assurant la cohérence du groupe nominal ou verbal.',
  'bénéfice': 'Surplus conservé une fois déduit le coût réel des unités vendues.',
  'coût': 'Ensemble des ressources engagées pour acquérir ou produire un bien.',
  stock: 'Réserve physique disponible en magasin ou entrepôt avant vente.',
  transport: 'Acheminement organisé de voyageurs ou de cargaisons.',
  'marché': 'Espace de rencontre et d’échange entre offre et demande.',
  CDF: 'Symbole monétaire du Franc Congolais.',
  USD: 'Symbole monétaire du Dollar des États-Unis.',
  'mètre': 'Unité légale de mesure des longueurs (m).',
  kilogramme: 'Unité légale de mesure des masses (kg).',
  'décimal': 'Nombre combinant partie entière et fraction décimale après la virgule.',
  pourcentage: 'Proportion exprimée sur une base standardisée de 100 (%).',
  'proportionnalité': 'Lien constant entre deux grandeurs variant selon le même coefficient.',
  'règle de trois': 'Procédé de calcul trouvant une valeur inconnue dans une situation proportionnelle.',
  remise: 'Réduction commerciale consentie sur le tarif affiché.',
  taux: 'Coefficient exprimant un intérêt, une taxe ou une évolution relative.',
  conjugaison: 'Flexion du verbe selon la personne, le temps et le mode.',
  paragraphe: 'Unité textuelle développant une idée directrice cohérente.',
  'réinvestissement': 'Affectation des surplus dégagés au développement futur de l’activité.',
  'épargne': 'Part du revenu réservée par prudence pour un projet ou un aléa.',
  TENAFEP: 'Épreuve nationale sanctionnant la fin du cycle primaire en RDC.',
  'république': 'Forme d’organisation publique régie par la loi et l’intérêt collectif.',
  'équation': 'Égalité algébrique comportant une ou plusieurs inconnues à résoudre.',
  inconnue: 'Grandeur recherchée symbolisée généralement par x.',
  'géométrie': 'Science des figures planes, des solides et de leurs mesures.',
  'théorème': 'Énoncé mathématique rigoureusement démontré.',
  "chiffre d’affaires": 'Total des ventes facturées avant toute déduction de coûts.',
  marge: 'Écart économique entre prix de vente et coût supporté.',
  'charge fixe': 'Dépense structurelle indépendante du niveau immédiat d’activité.',
  bilan: 'État patrimonial arrêté à une date T opposant Emplois (Actif) et Ressources (Passif).',
  orientation: 'Choix structuré d’une voie d’étude en accord avec ses aptitudes.',
  'filière': 'Cursus thématique regroupant des disciplines convergentes.',
  'hypothèse': 'Postulat provisoire soumis à vérification logique ou expérimentale.',
  'démonstration': 'Suite déductive irréfutable conduisant d’axiomes à un résultat.',
  fonction: 'Correspondance associant chaque valeur d’entrée x à une unique image f(x).',
  vecteur: 'Grandeur caractérisée par sa direction, son sens et sa norme.',
  SYSCOHADA: 'Système comptable unifié régissant l’espace juridique OHADA (Classes 1 à 9).',
  TVA: 'Impôt indirect sur la consommation (16 % en régime général RDC).',
  'TVA 16 %': 'Taux ordinaire appliqué aux opérations imposables (TTC = HT × 1,16).',
  TTC: 'Montant Toutes Taxes Comprises effectivement facturé au consommateur.',
  facture: 'Pièce comptable officielle attestant la vente de biens ou services.',
  bordereau: 'Feuille récapitulative accompagnant une remise bancaire ou une livraison.',
  BFR: 'Besoin en Fonds de Roulement : trésorerie immobilisée entre achats et encaissements clients.',
  dissertation: 'Exposé critique structuré confrontant arguments, preuves et synthèse.',
  argumentation: 'Démarche logique destinée à convaincre à l’aide de faits vérifiés.',
  corridor: 'Axe stratégique reliant bassins agricoles/miniers et ports maritimes.',
  'base de données': 'Système structuré stockant des enregistrements reliés par clés uniques.',
  sauvegarde: 'Copie redondante protégée selon la règle 3-2-1 contre toute perte numérique.',
  'débit': 'Côté gauche d’un compte en T enregistrant emplois et charges.',
  'crédit': 'Côté droit d’un compte en T enregistrant ressources et produits.',
  journal: 'Livre légal enregistrant chronologiquement toute opération équilibrée Débit = Crédit.',
  'grand livre': 'Ventilation méthodique de l’ensemble des comptes ouverts.',
  balance: 'Document de contrôle vérifiant l’égalité arithmétique des totaux et soldes.',
  CMUP: 'Coût Moyen Unitaire Pondéré valorisant les stocks à chaque entrée.',
  PEPS: 'Premier Entré, Premier Sorti (FIFO) écoulant en priorité les lots les plus anciens.',
  'annuité': 'Flux périodique constant ou progressif servant à amortir un prêt.',
  capitalisation: 'Projection à une date future d’un capital placé à intérêts composés.',
  actualisation: 'Conversion en valeur d’aujourd’hui d’un flux financier futur.',
  IBP: 'Impôt sur les Bénéfices et Profits applicable aux entités lucratives en RDC.',
  SARL: 'Société à Responsabilité Limitée bornant le risque aux apports souscrits.',
  ExETat: 'Examen d’État clôturant les humanités en République Démocratique du Congo.',
  'dérivée': 'Mesure de variation instantanée servant à localiser extrema et sens de croissance.',
  matrice: 'Tableau de coefficients modélisant transformations et systèmes multi-secteurs.',
  combinatoire: 'Art de dénombrer exactement configurations et tirages.',
  'espérance': 'Moyenne théorique pondérée des issues possibles d’un aléa.',
  prudence: 'Principe exigeant de provisionner tout risque probable sans anticiper un gain latent.',
  amortissement: 'Constatation annuelle de l’usure ou obsolescence d’une immobilisation.',
  'élasticité': 'Réaction en pourcentage d’une quantité demandée suite à une variation de prix de 1 %.',
  "coût d’opportunité": 'Valeur nette de la meilleure option sacrifiée lors d’un choix économique.',
  Kelsen: 'Pyramide normative plaçant Constitution et traités au sommet du droit.',
  'hiérarchie': 'Ordre juridique ou organisationnel fixant la prééminence des normes.',
  Porter: 'Grille stratégique analysant cinq forces structurant l’intensité concurrentielle.',
  'point mort': 'Seuil d’activité où la marge sur coûts variables couvre tout juste les frais fixes.',
  SOP: 'Protocole opératoire standard décrivant sans ambiguïté l’exécution fiable d’un processus.',
  RECHERCHEX: 'Fonction tableur moderne croisant clé et plage résultat avec gestion d’erreur intégrée.',
  'SOMME.SI.ENS': 'Agrégation conditionnelle multi-critères indispensable en contrôle de gestion.',
  'coût marginal': 'Supplément de dépense induit par la production d’une unité additionnelle.',
  extremum: 'Point maximal ou minimal atteint par une fonction économique.',
  Gauss: 'Algorithme d’échelonnement résolvant systématiquement un système linéaire.',
  Leontief: 'Tableau entrées-sorties modélisant les achats intermédiaires inter-industriels.',
  commettant: 'Mandant assumant la responsabilité civile des actes accomplis dans le cadre de la mission.',
  'préposé': 'Agent subordonné exécutant une mission confiée par un commettant.',
  '3C': 'Norme rédactionnelle professionnelle : Clair, Concis, Complet.',
  Assets: 'Ressources économiques contrôlées inscrites à l’Actif du bilan.',
  Liabilities: 'Obligations actuelles envers les tiers figurant au Passif exigible.',
  Equity: 'Fonds propres nets appartenant aux actionnaires (Actif − Dettes).',
  RSE: 'Engagement mesurable de l’entreprise envers la société et l’environnement.',
  'médiane': 'Indicateur robuste partageant exactement l’effectif ordonné en deux moitiés.',
  Laspeyres: 'Indice des prix pondéré par le panier fixe de l’année de référence.',
  'base 360': 'Convention monétaire calculant l’intérêt quotidien sur 360 jours.',
  escompte: 'Cession anticipée d’un effet de commerce contre liquidité immédiate sous déduction d’agios.',
  PODC: 'Boucle managériale complète : Planifier, Organiser, Diriger, Contrôler.',
  SMART: 'Cahier d’un objectif précis : Spécifique, Mesurable, Atteignable, Réaliste, Temporel.',
  proforma: 'Offre commerciale préalable détaillant prix et délais avant commande ferme.',
  avoir: 'Note rectificative diminuant une facture antérieure suite à retour ou rabais.',
  'lettre de change': 'Effet ordonnant à un tiré de payer une somme convenue à échéance fixe.',
  RCCM: 'Registre public officialisant l’existence juridique et commerciale d’une entreprise.',
  CCJA: 'Juridiction suprême assurant l’interprétation unifiée des Actes Uniformes OHADA.',
  SIG: 'Soldes Intermédiaires de Gestion décomposant la formation du résultat (VA, EBE).',
  CAF: 'Capacité d’Autofinancement mesurant la ressource interne de trésorerie potentielle.',
  FRNG: 'Fonds de Roulement Net Global : excédent des ressources durables sur les emplois stables.',
  'coûts complets': 'Imputation complète des charges directes et indirectes au coût unitaire.',
  'seuil de rentabilité': 'Volume critique à partir duquel l’activité devient bénéficiaire.',
  VAN: 'Valeur Actuelle Nette mesurant l’enrichissement réel apporté par un projet.',
  TRI: 'Taux de Rentabilité Interne égalisant exactement flux actualisés et mise initiale.',
  AUSCGIE: 'Acte Uniforme régissant sociétés commerciales et groupements d’intérêt économique OHADA.',
  'fiscalité RDC': 'Droit fiscal congolais encadré par la DGI et les ordonnances-lois en vigueur.',
  IPR: 'Impôt Professionnel sur les Rémunérations retenu mensuellement à la source.',
  CNSS: 'Organisme légal collectant les cotisations sociales et versant les prestations.',
  'inférence': 'Estimation statistique rigoureuse généralisant un échantillon à une population.',
  'Power Query': 'Atelier d’extraction, nettoyage et fusion automatisée de tables de données.',
  'bilan consolidé': 'États unifiés présentant le périmètre économique d’un groupe comme une seule entité.',
  audit: 'Examen indépendant vérifiant la régularité et sincérité des comptes et procédures.',
  'contrôle interne': 'Architecture de validations croisées protégeant actifs et fiabilité financière.',
  reporting: 'Restitution synthétique périodique guidant les arbitrages de direction.',
  'mémoire': 'Recherche académique originale soutenue devant jury en fin de cursus.',
  'évaluation': 'Estimation multicritère de la juste valeur économique d’un actif ou entreprise.',
  'flux de trésorerie': 'Encaissements et décaissements effectifs distingués du résultat comptable.',
  'risque opérationnel': 'Probabilité de perte issue d’erreurs humaines, fraudes ou pannes de processus.',
  gouvernance: 'Système équilibrant direction, contrôle indépendant et reddition de comptes.',
  'conformité': 'Respect prouvé des normes légales, fiscales, réglementaires et déontologiques.',
  ohada: 'Espace juridique unifié de 17 États africains sécurisant la vie des affaires.',
  'stratégie': 'Déploiement de long terme créant un avantage compétitif soutenable.',
  WACC: 'Coût Moyen Pondéré du Capital servant de seuil d’exigence aux investissements.',
  DCF: 'Actualisation des flux de trésorerie disponibles pour valoriser une entreprise.',
  LBO: 'Acquisition financée avec effet de levier remboursée par les flux de la cible.',
  'contrôle de gestion': 'Pilotage analytique confrontant budgets prévisionnels et réalisations réelles.',
  'audit interne': 'Fonction indépendante évaluant la maîtrise des risques opérationnels et financiers.',
  'stratégie corporate': 'Arbitrages de portefeuille, alliances et acquisitions à l’échelle d’un groupe.',
  microfinance: 'Financement de proximité adapté aux TPE et ménages exclus du crédit classique.',
  'risque souverain': 'Probabilité d’ajustement ou de défaut pesant sur la dette publique d’un État.',
  'méthodologie': 'Protocole scientifique explicite garantissant validité et reproductibilité.',
  'cartographie des risques': 'Matrice hiérarchisant menaces selon vraisemblance et gravité financière.',
  'épistémologie': 'Analyse critique des fondements, portées et limites de la connaissance scientifique.',
  'contribution originale': 'Avancée démontrée enrichissant la littérature théorique ou empirique.',
  'revue de littérature': 'État critique synthétisant controverses et consensus scientifiques publiés.',
  'économétrie': 'Modélisation statistique vérifiant causalité et ampleur des relations économiques.',
  'endogénéité': 'Biais d’estimation provoqué par simultanéité, variable omise ou erreur de mesure.',
  'reproductibilité': 'Possibilité pour un pair indépendant de retrouver exactement les mêmes résultats.',
  crise: 'Rupture critique appelant cellule dédiée, transparence et préservation de liquidité.',
  'levée de fonds': 'Ouverture négociée du capital afin d’accélérer l’expansion stratégique.',
  'pacte d’associés': 'Convention confidentielle organisant gouvernance, préemption et sortie.',
  dilution: 'Diminution relative de la part détenue lors de l’émission de nouveaux titres.',
  arbitrage: 'Sélection rigoureuse entre options concurrentes sous contrainte de risque et capital.',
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
    return `Concept central travaillé dans « ${course.name} » : ${matchedTopic}.`;
  }
  return `Notion structurante de « ${session.title} » (${course.code}).`;
}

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

export function getDetailedLectureNotes(
  course: Course,
  session: LessonSession,
  stage: AcademicStage,
  batchSeed = 0,
  completedSessionIds?: string[]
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
    stage.courses,
    completedSessionIds
  );

  if (batchSeed === 0 && session.drillExercises && session.drillExercises.length > 0) {
    const embeddedEnriched: LessonExercise[] = session.drillExercises
      .filter(
        (ex) =>
          Array.isArray(ex.options) &&
          ex.options.length >= 2 &&
          Number.isInteger(ex.correctIndex) &&
          ex.correctIndex >= 0 &&
          ex.correctIndex < ex.options.length
      )
      .map((ex, idx) => ({
        ...ex,
        corePrinciple: ex.corePrinciple || `${course.name} : ${session.objective}`,
        trapBreakdown:
          ex.trapBreakdown ||
          'Contrôlez avec précision les unités, conditions et bornes de la situation.',
        memoryAnchor:
          ex.memoryAnchor ||
          `Repère : « ${ex.options[ex.correctIndex].slice(0, 82)} »`,
        id: ex.id || `${session.id}_emb_${idx}`,
      }));
    let combined = deduplicateExercises([...embeddedEnriched, ...generatedSuite]);
    if (combined.length < 6) {
      const backfill = generateDetailedExerciseSuite(
        course,
        session,
        stage,
        1,
        stage.courses,
        completedSessionIds
      );
      combined = deduplicateExercises([...combined, ...backfill]);
    }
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
        'Mélanger deux couleurs sans regarder le panier témoin.',
        'Toucher deux fois le même jouet quand on compte jusqu’à trois.',
      ];
    case 'stage_m2':
      return [
        'Casser l’alternance ABAB en posant deux symboles identiques de suite.',
        'Sauter un chiffre entre cinq et dix sur la file numérique.',
      ];
    case 'stage_m3':
      return [
        'Compter les lettres d’un mot écrit au lieu de frapper ses syllabes orales.',
        'Oublier la dizaine acquise lors d’un ajout entre dix et vingt.',
      ];
    case 'stage_p1':
      return [
        'Décaler les unités sous les dizaines au moment de poser l’addition.',
        'Additionner billet et prix au lieu de soustraire pour rendre la monnaie.',
      ];
    case 'stage_p2':
      return [
        'Confondre caisse totale encaissée et bénéfice sur les seuls articles vendus.',
        'Calculer longueur × largeur (aire) lorsqu’on demande le tour (périmètre).',
      ];
    case 'stage_p3':
      return [
        'Prendre la réduction brute pour le montant net final au TENAFEP.',
        'Additionner vitesse et temps au lieu d’appliquer Distance = Vitesse × Temps.',
      ];
    case 'stage_s1':
      return [
        'Prendre le volume des ventes pour le bénéfice après déduction des charges.',
        'Changer un terme de membre d’équation sans modifier son signe.',
      ];
    case 'stage_s2':
      return [
        'Intégrer la TVA collectée (16 %) dans la marge brute commerciale.',
        'Clôturer une opération sans pièce justificative ni fiche de stock.',
      ];
    case 'stage_s3':
      return [
        'Inverser Débit (emplois/charges) et Crédit (ressources/produits) au journal.',
        'Oublier le plancher fiscal sur le chiffre d’affaires lors du calcul d’IBP.',
      ];
    case 'stage_u0':
      return [
        'Négliger le signe de la dérivée seconde pour confirmer un maximum.',
        'Calculer un seuil de rentabilité sans isoler coûts variables et fixes.',
      ];
    case 'stage_u1':
      return [
        'Oublier le coefficient d’exposant en dérivant P(q) ou confondre q* et P(q*).',
        'Appliquer 365 jours quand la convention commerciale explicite indique 360 jours.',
        `Droit des affaires (${course.code}) : confondre associés personnes physiques et personne morale.`,
      ];
    case 'stage_u2':
      return [
        'Confondre excédent brut d’exploitation (EBE) et trésorerie nette (TN = FRNG − BFR).',
        'Oublier la déductibilité partielle de la TVA en amont sur immobilisations ou frais.',
      ];
    case 'stage_u3':
      return [
        'Valider un contrôle interne sur simple confiance orale sans piste d’audit écrite.',
        'Confondre valeur d’entreprise (EV) et valeur des capitaux propres (Equity Value).',
      ];
    case 'stage_m_prof':
      return [
        'Actualiser des flux libres avant impôt avec un WACC post-impôt incohérent.',
        'Évaluer une société cyclique sans neutraliser le pic ou creux conjoncturel.',
      ];
    case 'stage_doc':
      return [
        'Conclure à une causalité économétrique sans traiter le biais d’endogénéité.',
        'Présenter un protocole d’enquête impossible à répliquer à partir des annexes.',
      ];
    case 'stage_pro':
      return [
        'Signer un pacte ou une levée sans simuler la dilution et les clauses de sortie.',
        'Arbitrer une crise opérationnelle sans cellule de pilotage ni réserve de liquidité.',
      ];
    default:
      return ['Contrôlez hypothèses, unités et pièces justificatives avant validation.'];
  }
}

function getRealWorldIntro(stage: AcademicStage, course: Course, session: LessonSession): string {
  const cleanTitle = session.title.replace(/^Séance\s*\d+\s*:\s*/i, '');
  if (stage.category === 'maternelle') {
    return `Atelier Éveil (${stage.title}) — « ${cleanTitle} » : observe doucement, touche, écoute et raconte ce que tu découvres.`;
  }
  if (stage.category === 'primaire') {
    return `Atelier Découverte (${stage.title}) — « ${cleanTitle} » : pars d’une énigme du quotidien, cherche la règle et vérifie sur un cas réel.`;
  }
  if (stage.category === 'secondaire') {
    return `Atelier Maïeutique (${stage.title} · ${course.code}) — « ${cleanTitle} » : formule ton hypothèse initiale puis éprouve la méthode pas à pas.`;
  }
  return `Séminaire Maïeutique (${stage.title} · ${course.code}) — « ${cleanTitle} » : interrogez le modèle, testez ses limites et reformulez la règle de décision.`;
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
  const distinctTopics = course.keyTopics.filter(Boolean).slice(0, 4);
  const cleanTitle = session.title.replace(/^Séance\s*\d+\s*:\s*/i, '');

  const sections: DetailedLectureNotes['sections'] = [];

  if (session.socraticHook) {
    sections.push({
      title: isYoung ? 'Petite devinette de départ' : '1. Déclencheur Socratique & Intuition',
      content: session.socraticHook,
      keyPoints: [
        isYoung
          ? 'Prends le temps d’imaginer ta réponse avant de toucher.'
          : 'Formulez votre intuition initiale avant d’ouvrir la démonstration.',
      ],
    });
  }

  sections.push({
    title: isYoung ? 'Ce que je découvre aujourd’hui' : '2. Architecture & Règle Fondamentale',
    content: session.lessonBody,
    keyPoints: distinctTopics.length > 0 ? distinctTopics : undefined,
  });

  sections.push({
    title: isYoung ? 'Exemple sur la table' : '3. Démonstration Concrète & Résolution',
    content: isYoung
      ? 'Observe cet exemple pas à pas et explique-le avec tes mots simples.'
      : 'Reliez chaque donnée chiffrée ou juridique de l’exemple au principe central du cours.',
    exampleBox: session.concreteExample,
    formulaOrRule: correctAnswer
      ? `${correctAnswer} — ${session.checkExplanation}`
      : session.checkExplanation,
  });

  if (session.feynmanPrompt || (session.checkQuestion && correctAnswer)) {
    sections.push({
      title: isYoung ? 'Explique comme un grand' : '4. Synthèse Feynman & Auto-Contrôle',
      content: session.feynmanPrompt
        ? `${session.feynmanPrompt}\n\nQuestion repère : « ${session.checkQuestion} »`
        : `Avant les exercices d’atelier, vérifiez votre maîtrise sans support sur :\n« ${session.checkQuestion} »`,
      keyPoints: [
        isYoung
          ? 'Si tu sais l’expliquer à un ami, tu as gagné !'
          : 'Auto-évaluez votre degré de certitude avant chaque validation pour cibler vos rappels J+3 / J+7.',
      ],
    });
  }

  const blocusReviewQuestions: string[] = [
    session.feynmanPrompt
      ? session.feynmanPrompt
      : isYoung
      ? `Quel exemple de « ${cleanTitle} » vois-tu autour de toi ?`
      : `Comment résumeriez-vous en deux phrases simples l’idée maîtresse de « ${cleanTitle} » ?`,
    isYoung
      ? `Quelle petite erreur dois-tu éviter dans « ${course.name} » ?`
      : `Quel piège méthodologique faut-il neutraliser dans « ${course.name} » (${stage.title}) ?`,
    distinctTopics[0]
      ? isYoung
        ? `Montre comment tu reconnais « ${distinctTopics[0]} ».`
        : `Dans quelle décision de terrain appliquez-vous immédiatement « ${distinctTopics[0]} » ?`
      : `Quelles vérifications effectuez-vous avant de conclure sur cette notion ?`,
  ];

  return {
    introduction: getRealWorldIntro(stage, course, session),
    sections,
    lexique: pickRelevantLexiconTerms(course, session, profile),
    pitfallsToAvoid: pitfalls,
    blocusReviewQuestions,
  };
}
