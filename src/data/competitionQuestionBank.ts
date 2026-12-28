import type { CompetitionSkillDomain } from '../config/aehsEconomy.ts';

export interface CompetitionQuestionItem {
  id: string;
  domain: CompetitionSkillDomain;
  domainLabel: string;
  tier: 1 | 2 | 3; // 1 = Initiation, 2 = Intermédiaire, 3 = Avancé / Excellence
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const COMPETITION_DOMAIN_LABELS: Record<CompetitionSkillDomain, string> = {
  langage: 'Langage & Expression',
  logique: 'Logique & Sciences',
  economie: 'Économie & OHADA',
  social: 'Social, RDC & Éthique',
};

export const COMPETITION_QUESTION_BANK: CompetitionQuestionItem[] = [
  // ================= LANGAGE & EXPRESSION =================
  {
    id: 'cmp_lan_1',
    domain: 'langage',
    domainLabel: 'Langage & Expression',
    tier: 1,
    prompt: 'Dans un courriel professionnel adressé à un partenaire, quelle formule de clôture est la plus adaptée ?',
    options: [
      'Allez à plus tard !',
      'Veuillez agréer mes salutations distinguées.',
      'Merci de répondre vite svp.',
      'C’est bon, on se capte.',
    ],
    correctIndex: 1,
    explanation: 'Une formule courtoise et formelle maintient la crédibilité professionnelle.',
  },
  {
    id: 'cmp_lan_2',
    domain: 'langage',
    domainLabel: 'Langage & Expression',
    tier: 1,
    prompt: 'Quel mot complète correctement : « Ces propositions ont été _____ par l’équipe. » ?',
    options: ['adopté', 'adoptée', 'adoptées', 'adoptés'],
    correctIndex: 2,
    explanation: 'Avec l’auxiliaire être, le participe s’accorde avec le sujet féminin pluriel « ces propositions ».',
  },
  {
    id: 'cmp_lan_3',
    domain: 'langage',
    domainLabel: 'Langage & Expression',
    tier: 2,
    prompt: 'Quelle phrase évite le pléonasme (répétition inutile de sens) ?',
    options: [
      'Ils ont prévu d’anticiper à l’avance.',
      'Ils ont anticipé la hausse des coûts.',
      'Ils vont monter en haut du bureau.',
      'Ils répètent encore de nouveau la règle.',
    ],
    correctIndex: 1,
    explanation: '« Anticiper » contient déjà l’idée d’agir à l’avance : les autres phrases contiennent des pléonasmes.',
  },
  {
    id: 'cmp_lan_4',
    domain: 'langage',
    domainLabel: 'Langage & Expression',
    tier: 2,
    prompt: 'Dans un rapport exécutif, quel objectif remplit le résumé initial (Executive Summary) ?',
    options: [
      'Remplacer totalement les données chiffrées',
      'Permettre à un décideur de saisir l’essentiel en 60 secondes',
      'Ajouter des citations littéraires décoratives',
      'Allonger artificiellement le document',
    ],
    correctIndex: 1,
    explanation: 'Un résumé exécutif synthétise problème, recommandation et impact mesurable dès la première page.',
  },
  {
    id: 'cmp_lan_5',
    domain: 'langage',
    domainLabel: 'Langage & Expression',
    tier: 3,
    prompt: 'Quelle structure d’argumentation réfute une objection avec la plus grande rigueur académique ?',
    options: [
      'Ignorer totalement l’objection',
      'Représenter fidèlement l’objection puis y répondre par des preuves',
      'Caricaturer l’objection (homme de paille)',
      'Invoquer uniquement l’ancienneté de l’auteur',
    ],
    correctIndex: 1,
    explanation: 'Le principe de charité argumentative (reformuler fidèlement avant de réfuter) fonde la rigueur scientifique.',
  },
  {
    id: 'cmp_lan_6',
    domain: 'langage',
    domainLabel: 'Langage & Expression',
    tier: 3,
    prompt: 'Quel connecteur logique exprime une concession tout en maintenant la thèse principale ?',
    options: ['Par conséquent', 'Bien que', 'C’est pourquoi', 'Notamment'],
    correctIndex: 1,
    explanation: '« Bien que » reconnaît un fait opposé sans invalider la proposition principale.',
  },

  // ================= LOGIQUE & SCIENCES =================
  {
    id: 'cmp_log_1',
    domain: 'logique',
    domainLabel: 'Logique & Sciences',
    tier: 1,
    prompt: 'Un cahier coûte 2 500 FC. Combien coûtent 6 cahiers après une remise globale de 1 000 FC ?',
    options: ['13 500 FC', '14 000 FC', '14 500 FC', '15 000 FC'],
    correctIndex: 1,
    explanation: '6 × 2 500 = 15 000 FC, moins 1 000 FC de remise = 14 000 FC.',
  },
  {
    id: 'cmp_log_2',
    domain: 'logique',
    domainLabel: 'Logique & Sciences',
    tier: 1,
    prompt: 'Si tous les membres actifs ont accès au défi, et que Sarah est active, que peut-on conclure ?',
    options: [
      'Sarah n’a pas accès au défi',
      'Sarah a accès au défi',
      'Seule Sarah a accès au défi',
      'Rien ne peut être conclu',
    ],
    correctIndex: 1,
    explanation: 'C’est un syllogisme direct (modus ponens) : universel + cas particulier ⇒ conclusion certaine.',
  },
  {
    id: 'cmp_log_3',
    domain: 'logique',
    domainLabel: 'Logique & Sciences',
    tier: 2,
    prompt: 'Un prix baisse de 20 % puis remonte de 20 %. Par rapport au prix initial, il est :',
    options: ['Identique', 'Plus élevé de 4 %', 'Inférieur de 4 %', 'Inférieur de 2 %'],
    correctIndex: 2,
    explanation: '0,80 × 1,20 = 0,96 : soit une baisse nette de 4 %.',
  },
  {
    id: 'cmp_log_4',
    domain: 'logique',
    domainLabel: 'Logique & Sciences',
    tier: 2,
    prompt: 'Dans une série de mesures [12, 14, 15, 16, 98], quel indicateur décrit le mieux le niveau typique ?',
    options: ['La moyenne arithmétique', 'La médiane (15)', 'L’amplitude (86)', 'La somme brute'],
    correctIndex: 1,
    explanation: 'La valeur aberrante 98 fausse fortement la moyenne ; la médiane (15) reste robuste.',
  },
  {
    id: 'cmp_log_5',
    domain: 'logique',
    domainLabel: 'Logique & Sciences',
    tier: 3,
    prompt: 'Deux événements indépendants ont respectivement une probabilité de 0,4 et 0,5. Quelle est la probabilité qu’ils se produisent ensemble ?',
    options: ['0,10', '0,20', '0,45', '0,90'],
    correctIndex: 1,
    explanation: 'Pour des événements indépendants, P(A ∩ B) = P(A) × P(B) = 0,4 × 0,5 = 0,20.',
  },
  {
    id: 'cmp_log_6',
    domain: 'logique',
    domainLabel: 'Logique & Sciences',
    tier: 3,
    prompt: 'Quelle erreur statistique consiste à conclure qu’A cause B simplement parce qu’A et B évoluent ensemble ?',
    options: [
      'Le biais de confirmation',
      'La confusion entre corrélation et causalité',
      'L’erreur d’arrondi',
      'La variance résiduelle',
    ],
    correctIndex: 1,
    explanation: 'Une corrélation peut provenir d’un facteur confondant ou du hasard : elle ne prouve pas à elle seule la causalité.',
  },

  // ================= ÉCONOMIE & OHADA =================
  {
    id: 'cmp_eco_1',
    domain: 'economie',
    domainLabel: 'Économie & OHADA',
    tier: 1,
    prompt: 'Une boutique achète un produit 8 000 FC et le revend 10 000 FC. Quel est son taux de marge sur coût d’achat ?',
    options: ['15 %', '20 %', '25 %', '30 %'],
    correctIndex: 2,
    explanation: 'Marge = 2 000 FC. Taux de marge = 2 000 / 8 000 = 25 % (et taux de marque = 20 %).',
  },
  {
    id: 'cmp_eco_2',
    domain: 'economie',
    domainLabel: 'Économie & OHADA',
    tier: 1,
    prompt: 'Pourquoi sépare-t-on strictement la caisse personnelle du fondateur et la caisse de l’entreprise ?',
    options: [
      'Pour compliquer la lecture du journal',
      'Pour respecter l’autonomie patrimoniale et piloter la vraie rentabilité',
      'Parce que la loi interdit au fondateur de se rémunérer',
      'Pour augmenter les frais bancaires',
    ],
    correctIndex: 1,
    explanation: 'Le principe d’entité évite d’épuiser la trésorerie de l’entreprise et garantit des comptes sincères.',
  },
  {
    id: 'cmp_eco_3',
    domain: 'economie',
    domainLabel: 'Économie & OHADA',
    tier: 2,
    prompt: 'En SYSCOHADA, quelle relation lie le FRNG, le BFR et la Trésorerie nette ?',
    options: [
      'Trésorerie nette = FRNG + BFR',
      'Trésorerie nette = FRNG - BFR',
      'FRNG = Trésorerie nette - BFR',
      'BFR = Passif immobilisé - Stocks',
    ],
    correctIndex: 1,
    explanation: 'Si le FRNG couvre le BFR, la trésorerie nette est positive : TN = FRNG - BFR.',
  },
  {
    id: 'cmp_eco_4',
    domain: 'economie',
    domainLabel: 'Économie & OHADA',
    tier: 2,
    prompt: 'Si une PME encaisse ses clients en 60 jours (DSO) et paie ses fournisseurs en 15 jours (DPO), quel risque grandit ?',
    options: [
      'Un excédent de cash permanent',
      'Une tension de trésorerie même en étant rentable',
      'Une baisse automatique de l’impôt',
      'Une disparition du stock',
    ],
    correctIndex: 1,
    explanation: 'Le décalage de 45 jours gonfle fortement le BFR et peut asphyxier la trésorerie.',
  },
  {
    id: 'cmp_eco_5',
    domain: 'economie',
    domainLabel: 'Économie & OHADA',
    tier: 3,
    prompt: 'Un projet a des charges fixes annuelles de 12 000 $, un prix unitaire de 50 $ et un coût variable de 30 $. Quel est son seuil de rentabilité en unités ?',
    options: ['240 unités', '400 unités', '600 unités', '800 unités'],
    correctIndex: 2,
    explanation: 'Marge sur coût variable unitaire = 50 - 30 = 20 $. Seuil = 12 000 / 20 = 600 unités.',
  },
  {
    id: 'cmp_eco_6',
    domain: 'economie',
    domainLabel: 'Économie & OHADA',
    tier: 3,
    prompt: 'Dans l’Acte Uniforme OHADA sur le droit comptable (AUDCIF), quel principe impose la cohérence des méthodes d’un exercice à l’autre ?',
    options: [
      'Permanence des méthodes',
      'Libre réévaluation annuelle',
      'Compensabilité absolue',
      'Actualisation immédiate',
    ],
    correctIndex: 0,
    explanation: 'La permanence des méthodes assure la comparabilité fiable des états financiers dans le temps.',
  },

  // ================= SOCIAL, RDC & ÉTHIQUE =================
  {
    id: 'cmp_soc_1',
    domain: 'social',
    domainLabel: 'Social, RDC & Éthique',
    tier: 1,
    prompt: 'Sur une plateforme éducative, pourquoi ne sanctionne-t-on jamais automatiquement 10 comptes sur le même Wi-Fi d’université ?',
    options: [
      'Parce que les étudiants ne passent jamais de tests',
      'Parce qu’un réseau partagé n’est pas une preuve de fraude',
      'Parce qu’aucun compte n’a d’identifiant',
      'Parce que la vérification humaine est interdite',
    ],
    correctIndex: 1,
    explanation: 'Un IP partagé (campus, cybercafé, famille) est fréquent : seule une vérification humaine équitable peut décider.',
  },
  {
    id: 'cmp_soc_2',
    domain: 'social',
    domainLabel: 'Social, RDC & Éthique',
    tier: 1,
    prompt: 'Quel comportement traduit le mieux l’intelligence émotionnelle en équipe projet ?',
    options: [
      'Couper la parole dès qu’un désaccord surgit',
      'Écouter calmement puis reformuler avant de proposer un compromis',
      'Transférer toute la faute au plus jeune membre',
      'Rester silencieux puis saboter la décision',
    ],
    correctIndex: 1,
    explanation: 'L’écoute active et la reformulation désamorcent les tensions et renforcent la coopération.',
  },
  {
    id: 'cmp_soc_3',
    domain: 'social',
    domainLabel: 'Social, RDC & Éthique',
    tier: 2,
    prompt: 'Pourquoi un sponsor finançant un concours éducatif ne doit-il jamais siéger pour modifier le classement ?',
    options: [
      'Pour réduire le nombre de participants',
      'Pour préserver la neutralité, la méritocratie et la crédibilité du diplôme',
      'Pour empêcher toute communication publique',
      'Parce que le classement n’existe pas',
    ],
    correctIndex: 1,
    explanation: 'La séparation stricte entre financement et jury garantit l’équité académique.',
  },
  {
    id: 'cmp_soc_4',
    domain: 'social',
    domainLabel: 'Social, RDC & Éthique',
    tier: 2,
    prompt: 'Concernant un apprenant mineur inscrit à un concours officiel, quelle garantie est indispensable ?',
    options: [
      'Publier son adresse exacte en ligne',
      'Obtenir le consentement du représentant légal et protéger ses données',
      'Lui imposer des paiements récurrents',
      'Supprimer tout droit d’accompagnement',
    ],
    correctIndex: 1,
    explanation: 'La protection des mineurs impose consentement parental, confidentialité et absence d’incitation financière.',
  },
  {
    id: 'cmp_soc_5',
    domain: 'social',
    domainLabel: 'Social, RDC & Éthique',
    tier: 3,
    prompt: 'Dans un vote de gouvernance transparent, que signifie tracer lorsque l’autorité finale écarte la majorité ?',
    options: [
      'Rendre la décision impossible à lire',
      'Assurer la redevabilité et permettre d’évaluer la qualité de gouvernance dans la durée',
      'Annuler l’existence du scrutin',
      'Interdire toute critique constructive',
    ],
    correctIndex: 1,
    explanation: 'La traçabilité claire entre vote pondéré des membres et décision souveraine permet la transparence institutionnelle.',
  },
  {
    id: 'cmp_soc_6',
    domain: 'social',
    domainLabel: 'Social, RDC & Éthique',
    tier: 3,
    prompt: 'Quelle mesure soutient le mieux le développement local durable d’une PME congolaise ?',
    options: [
      'Ignorer la formation des jeunes collaborateurs',
      'Investir dans la compétence locale, la qualité traçable et le respect des engagements',
      'Vendre sous le coût de revient indéfiniment',
      'Dépendre d’un unique fournisseur sans contrat',
    ],
    correctIndex: 1,
    explanation: 'La montée en compétence locale et la fiabilité contractuelle créent une valeur pérenne.',
  },
];

function simpleDeterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Sélectionne un lot équilibré couvrant les 4 compétences (langage, logique, economie, social)
 * adapté au niveau de l'édition de concours.
 */
export function selectCompetitionQuestionsForEdition(params: {
  editionId: string;
  category: 'Initiation' | 'Intermédiaire' | 'Avancé' | 'Championnat d’excellence';
  count?: number;
}): CompetitionQuestionItem[] {
  const maxTier: 1 | 2 | 3 =
    params.category === 'Initiation'
      ? 2
      : params.category === 'Intermédiaire'
      ? 2
      : 3;
  const preferredTier: 1 | 2 | 3 =
    params.category === 'Initiation'
      ? 1
      : params.category === 'Intermédiaire'
      ? 2
      : 3;
  const targetCount = params.count ?? (params.category === 'Initiation' ? 8 : 10);
  const domains: CompetitionSkillDomain[] = ['langage', 'logique', 'economie', 'social'];
  const picked: CompetitionQuestionItem[] = [];
  const usedIds = new Set<string>();

  // 1) Guarantee balanced coverage across ALL 4 domains first
  for (let round = 0; round < 3 && picked.length < targetCount; round += 1) {
    for (const d of domains) {
      if (picked.length >= targetCount) break;
      const candidates = COMPETITION_QUESTION_BANK.filter(
        (q) =>
          q.domain === d &&
          !usedIds.has(q.id) &&
          (round === 0 ? q.tier === preferredTier : q.tier <= maxTier || round >= 2)
      );
      if (candidates.length === 0) continue;
      const idx =
        simpleDeterministicHash(`${params.editionId}:${d}:${round}`) % candidates.length;
      const item = candidates[idx];
      usedIds.add(item.id);
      picked.push(item);
    }
  }

  return picked;
}
