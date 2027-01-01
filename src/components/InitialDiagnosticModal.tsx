import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Compass, Sparkles, X } from 'lucide-react';
import { AcademicStage } from '../data/curriculumData';
import { CognitiveProfile, LearningTrack } from '../types/virtualLife';
import { savePsychometricAttempt } from '../utils/learnerRecordSync';
import { PositionBag, hashSeed, placeCorrect } from '../engine/seededRandom';

interface DiagnosticQuestion {
  id: string;
  axis: keyof Omit<CognitiveProfile, 'lastSummary'>;
  axisLabel: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface InitialDiagnosticModalProps {
  isOpen: boolean;
  learnerName: string;
  learnerAge: number;
  currentStage: AcademicStage;
  isMandatory?: boolean;
  mode?: 'initial' | 'entry_promotion';
  onComplete: (result: {
    scorePct: number;
    correctCount: number;
    totalCount: number;
    recommendedTrack: LearningTrack;
    cognitiveProfile: CognitiveProfile;
  }) => void;
  onSkip: () => void;
}

function buildStageSpecificNotions(stage: AcademicStage): DiagnosticQuestion[] {
  const axes: Array<{ axis: keyof Omit<CognitiveProfile, 'lastSummary'>; label: string }> = [
    { axis: 'logique', label: 'Logique du niveau' },
    { axis: 'capaciteFinanciere', label: 'Maîtrise appliquée' },
    { axis: 'communication', label: 'Expression & méthode' },
    { axis: 'capaciteEntrepreneuriale', label: 'Initiative & décision' },
    { axis: 'creativite', label: 'Analyse des notions' },
  ];
  const collected: DiagnosticQuestion[] = [];
  const usedPrompts = new Set<string>();

  for (const course of stage.courses) {
    if (collected.length >= 6) break;
    const candidateQ = (course.quizQuestions || []).find(
      (q) =>
        q.options &&
        q.options.length >= 3 &&
        !usedPrompts.has(q.question.trim().toLowerCase())
    );
    if (candidateQ) {
      usedPrompts.add(candidateQ.question.trim().toLowerCase());
      const ax = axes[collected.length % axes.length];
      collected.push({
        id: `entry_${stage.id}_${collected.length}`,
        axis: ax.axis,
        axisLabel: `${ax.label} · ${course.name.slice(0, 28)}`,
        prompt: candidateQ.question,
        options: candidateQ.options.slice(0, 4),
        correctIndex: Math.min(candidateQ.correctIndex, candidateQ.options.slice(0, 4).length - 1),
        explanation:
          candidateQ.explanation ||
          `Notion introductive de ${course.name} (${stage.title}).`,
      });
    }
  }
  return collected;
}

function buildDiagnosticQuestions(stage: AcademicStage, mode: 'initial' | 'entry_promotion' = 'initial'): DiagnosticQuestion[] {
  const baseQuestions: DiagnosticQuestion[] = (() => {
    if (stage.category === 'maternelle') {
    return [
      { id: 'dm1', axis: 'logique', axisLabel: 'Logique & Nombres', prompt: 'Si tu as 2 pommes rouges et qu’on t’en donne 1 autre, combien en as-tu ?', options: ['2', '3', '4', '1'], correctIndex: 1, explanation: '2 pommes + 1 pomme = 3 pommes.' },
      { id: 'dm2', axis: 'memoire', axisLabel: 'Observation', prompt: 'Quelle forme n’a aucun coin et roule facilement comme un ballon ?', options: ['Le rond (cercle)', 'Le carré', 'Le triangle', 'Le cube'], correctIndex: 0, explanation: 'Le rond est tout lisse sans aucun coin.' },
      { id: 'dm3', axis: 'communication', axisLabel: 'Langage & Politesse', prompt: 'Que dit-on poliment quand on arrive le matin en classe ?', options: ['Bonjour !', 'Au revoir !', 'Rien du tout', 'Bonne nuit !'], correctIndex: 0, explanation: 'On dit « Bonjour » avec le sourire.' },
      { id: 'dm4', axis: 'creativite', axisLabel: 'Couleurs', prompt: 'De quelle couleur est généralement une banane bien mûre ?', options: ['Bleue', 'Jaune', 'Noire', 'Grise'], correctIndex: 1, explanation: 'La banane mûre est jaune.' },
      { id: 'dm5', axis: 'leadership', axisLabel: 'Vivre ensemble', prompt: 'Si un ami n’a plus de crayon, quelle est la meilleure attitude ?', options: ['Partager ou prêter un crayon', 'Cacher tous les crayons', 'Crier fort', 'Partir'], correctIndex: 0, explanation: 'Le partage et l’entraide construisent la classe.' },
      { id: 'dm6', axis: 'logique', axisLabel: 'Comparaison', prompt: 'Lequel de ces animaux est le plus grand ?', options: ['Une fourmi', 'Un éléphant', 'Un poussin', 'Une abeille'], correctIndex: 1, explanation: 'L’éléphant est beaucoup plus grand.' },
      { id: 'dm7', axis: 'memoire', axisLabel: 'Motricité', prompt: 'Combien de doigts as-tu sur une seule main ?', options: ['3', '5', '10', '2'], correctIndex: 1, explanation: 'Une main compte 5 doigts.' },
      { id: 'dm8', axis: 'capaciteFinanciere', axisLabel: 'Soin des objets', prompt: 'Pourquoi range-t-on ses jouets dans le bac après avoir joué ?', options: ['Pour ne rien abîmer ni perdre', 'Pour les prêter à un autre élève', 'Pour les cacher sous la chaise', 'Pour les laver à l’eau froide'], correctIndex: 0, explanation: 'Ranger ses jouets dans le bac protège nos affaires pour le lendemain.' },
      { id: 'dm9', axis: 'communication', axisLabel: 'Écoute', prompt: 'Que fait-on quand la maîtresse explique une histoire ?', options: ['On écoute attentivement', 'On court partout', 'On tape sur la table', 'On se bouche les oreilles'], correctIndex: 0, explanation: 'Bien écouter aide à retenir.' },
      { id: 'dm10', axis: 'creativite', axisLabel: 'Tri & Rangement', prompt: 'Si tu dois ranger des billes rouges et bleues séparément, comment fais-tu ?', options: ['Les rouges ensemble et les bleues ensemble', 'Toutes dans la poche', 'On les mélange exprès', 'On les cache'], correctIndex: 0, explanation: 'Trier consiste à regrouper ce qui se ressemble.' },
      { id: 'dm11', axis: 'capaciteEntrepreneuriale', axisLabel: 'Initiative', prompt: 'Pour arroser une petite plante en classe, de quoi a-t-elle besoin ?', options: ['D’eau et de lumière', 'De cailloux seulement', 'De peinture', 'De savon'], correctIndex: 0, explanation: 'Une plante grandit avec de l’eau et la lumière.' },
      { id: 'dm12', axis: 'logique', axisLabel: 'Suite simple', prompt: 'Complète la suite : 1, 2, 3, ... ?', options: ['5', '4', '1', '0'], correctIndex: 1, explanation: 'Après 3 vient 4.' },
      { id: 'dm13', axis: 'memoire', axisLabel: 'Hygiène', prompt: 'Quand doit-on se laver les mains au savon ?', options: ['Avant de manger', 'Jamais', 'Seulement le dimanche', 'En dormant'], correctIndex: 0, explanation: 'Se laver les mains avant de manger protège la santé.' },
      { id: 'dm14', axis: 'leadership', axisLabel: 'Confiance', prompt: 'Si tu n’arrives pas tout de suite à faire un puzzle, que fais-tu ?', options: ['J’essaie calmement encore une fois', 'Je déchire le puzzle', 'Je pleure sans essayer', 'J’abandonne pour toujours'], correctIndex: 0, explanation: 'Persévérer calmement fait grandir le cerveau.' },
      { id: 'dm15', axis: 'capaciteFinanciere', axisLabel: 'Économie d’eau', prompt: 'Après s’être lavé les mains, que fait-on avec le robinet ?', options: ['On le ferme bien', 'On le laisse couler toute la journée', 'On l’arrache', 'On regarde l’eau couler'], correctIndex: 0, explanation: 'Fermer le robinet évite le gaspillage.' },
    ];
  }

  if (stage.category === 'primaire') {
    return [
      { id: 'dp1', axis: 'logique', axisLabel: 'Calcul', prompt: 'Combien font 8 × 7 ?', options: ['54', '56', '63', '48'], correctIndex: 1, explanation: '8 × 7 = 56.' },
      { id: 'dp2', axis: 'capaciteFinanciere', axisLabel: 'Monnaie', prompt: 'Tu paies un cahier de 1 200 CDF avec un billet de 5 000 CDF. Combien te rend-on ?', options: ['3 800 CDF', '4 200 CDF', '3 200 CDF', '6 200 CDF'], correctIndex: 0, explanation: '5 000 − 1 200 = 3 800 CDF.' },
      { id: 'dp3', axis: 'communication', axisLabel: 'Grammaire', prompt: 'Dans « Les élèves étudient sérieusement », quel est le verbe conjugué ?', options: ['élèves', 'étudient', 'sérieusement', 'Les'], correctIndex: 1, explanation: '« étudient » est le verbe étudier au présent.' },
      { id: 'dp4', axis: 'memoire', axisLabel: 'Géométrie', prompt: 'Combien de côtés égaux possède un carré ?', options: ['2', '3', '4', '6'], correctIndex: 2, explanation: 'Un carré a 4 côtés égaux et 4 angles droits.' },
      { id: 'dp5', axis: 'capaciteEntrepreneuriale', axisLabel: 'Épargne', prompt: 'Si tu épargnes 500 CDF chaque jour pendant 6 jours, combien auras-tu ?', options: ['2 500 CDF', '3 000 CDF', '3 500 CDF', '1 100 CDF'], correctIndex: 1, explanation: '6 × 500 = 3 000 CDF.' },
      { id: 'dp6', axis: 'logique', axisLabel: 'Fraction', prompt: 'La moitié de 120 est égale à :', options: ['40', '60', '30', '240'], correctIndex: 1, explanation: '120 ÷ 2 = 60.' },
      { id: 'dp7', axis: 'leadership', axisLabel: 'Civisme', prompt: 'En groupe de travail, le rôle d’un bon chef d’équipe est de :', options: ['Écouter chacun et répartir les tâches justement', 'Faire tout tout seul sans écouter', 'Accuser les autres', 'Ne rien faire'], correctIndex: 0, explanation: 'Un bon leader coordonne et écoute.' },
      { id: 'dp8', axis: 'creativite', axisLabel: 'Sciences', prompt: 'Quel organe pompe le sang dans tout le corps humain ?', options: ['L’estomac', 'Le cœur', 'Le poumon', 'Le rein'], correctIndex: 1, explanation: 'Le cœur assure la circulation du sang.' },
      { id: 'dp9', axis: 'memoire', axisLabel: 'Mesures', prompt: 'Combien y a-t-il de centimètres dans 1 mètre ?', options: ['10 cm', '100 cm', '1 000 cm', '50 cm'], correctIndex: 1, explanation: '1 m = 100 cm.' },
      { id: 'dp10', axis: 'communication', axisLabel: 'Orthographe', prompt: 'Quelle phrase est correctement écrite ?', options: ['Ils ont fini leur devoir.', 'Ils on fini leur devoir.', 'Ils sont fini leur devoir.', 'Ils ont finit leur devoir.'], correctIndex: 0, explanation: '« ont » (verbe avoir) et participe passé « fini ».' },
      { id: 'dp11', axis: 'capaciteFinanciere', axisLabel: 'Budget', prompt: 'Si une dépense est plus grande que l’argent disponible, la caisse devient :', options: ['En déficit', 'Infinie', 'Doublée', 'Gratuite'], correctIndex: 0, explanation: 'Dépenser plus que ce qu’on possède crée un déficit.' },
      { id: 'dp12', axis: 'logique', axisLabel: 'Temps', prompt: 'Combien de minutes y a-t-il dans 2 heures ?', options: ['60 min', '90 min', '120 min', '180 min'], correctIndex: 2, explanation: '2 × 60 = 120 minutes.' },
      { id: 'dp13', axis: 'creativite', axisLabel: 'Méthode AEHS', prompt: 'Pourquoi doit-on expliquer ce qu’on a appris avec ses propres mots ?', options: ['Pour prouver qu’on a vraiment compris', 'Pour perdre du temps', 'Pour copier le voisin', 'C’est inutile'], correctIndex: 0, explanation: 'Reformuler ancre la connaissance dans le cerveau.' },
      { id: 'dp14', axis: 'capaciteEntrepreneuriale', axisLabel: 'Qualité', prompt: 'Un petit vendeur de jus fidélise ses clients grâce à :', options: ['La propreté, l’honnêteté et un bon accueil', 'Des prix cachés', 'Des produits périmés', 'L’impolitesse'], correctIndex: 0, explanation: 'Qualité et confiance sont la base de tout commerce.' },
      { id: 'dp15', axis: 'leadership', axisLabel: 'Persévérance', prompt: 'Que faire après une erreur dans un exercice ?', options: ['Lire la correction pour comprendre la cause', 'Fermer le cahier définitivement', 'Accuser le stylo', 'Cacher la feuille'], correctIndex: 0, explanation: 'Chaque erreur comprise devient un progrès.' },
    ];
  }

  // Secondaire, Université, Carrière
  return [
    { id: 'du1', axis: 'capaciteFinanciere', axisLabel: 'Comptabilité SYSCOHADA', prompt: 'Quelle équation traduit l’équilibre fondamental du Bilan SYSCOHADA ?', options: ['Actif = Passif (Capitaux Propres + Dettes)', 'Actif = Produits − Charges', 'Ventes = Bénéfice + TVA', 'Trésorerie = Chiffre d’Affaires'], correctIndex: 0, explanation: 'Tout emploi (Actif) est financé par une ressource (Passif).' },
    { id: 'du2', axis: 'logique', axisLabel: 'Trésorerie', prompt: 'Comment calcule-t-on la Trésorerie Nette (TN) à partir du FRNG et du BFR ?', options: ['TN = FRNG + BFR', 'TN = FRNG − BFR', 'TN = BFR ÷ FRNG', 'TN = Chiffre d’Affaires − TVA'], correctIndex: 1, explanation: 'TN = FRNG − BFR : le FRNG doit couvrir le BFR pour dégager un excédent de cash.' },
    { id: 'du3', axis: 'capaciteFinanciere', axisLabel: 'Fiscalité RDC (TVA)', prompt: 'Une facture Hors Taxes s’élève à 1 000 000 CDF. Avec la TVA légale de 16 % en RDC, quel est le TTC ?', options: ['1 160 000 CDF', '1 180 000 CDF', '840 000 CDF', '1 016 000 CDF'], correctIndex: 0, explanation: '1 000 000 × 1,16 = 1 160 000 CDF.' },
    { id: 'du4', axis: 'capaciteEntrepreneuriale', axisLabel: 'Rentabilité', prompt: 'Le Seuil de Rentabilité (Point Mort) est atteint lorsque :', options: ['La Marge sur Coût Variable couvre exactement les Charges Fixes', 'Les ventes égalent zéro', 'Les dettes dépassent le capital', 'On embauche 10 personnes'], correctIndex: 0, explanation: 'À ce niveau exact, le Résultat Net est nul (0 perte, 0 profit).' },
    { id: 'du5', axis: 'leadership', axisLabel: 'Droit OHADA', prompt: 'Dans une SARL conforme à l’Acte Uniforme OHADA, la responsabilité des associés est en principe :', options: ['Limitée au montant de leurs apports', 'Illimitée sur tous leurs biens personnels', 'Interdite aux nationaux', 'Nulle pour le gérant fautif même en cas de fraude'], correctIndex: 0, explanation: 'La SARL protège le patrimoine privé des associés, sauf faute de gestion ou fraude.' },
    { id: 'du6', axis: 'logique', axisLabel: 'Mathématiques Financières', prompt: 'Un capital de 10 000 USD placé à 10 % d’intérêt composé annuel vaut après 2 ans :', options: ['12 000 USD', '12 100 USD', '11 000 USD', '10 200 USD'], correctIndex: 1, explanation: '10 000 × (1,10)² = 10 000 × 1,21 = 12 100 USD.' },
    { id: 'du7', axis: 'communication', axisLabel: 'Communication Pro', prompt: 'Dans une note de synthèse à un Directeur Général, quelle structure est la plus efficace ?', options: ['Conclusion & recommandation chiffrée en tête, puis arguments et preuves', 'Raconter son histoire personnelle sur 4 pages sans chiffres', 'Écrire uniquement des abréviations internes', 'Omettre les risques'], correctIndex: 0, explanation: 'La méthode pyramidale (BLUF) va droit à la décision.' },
    { id: 'du8', axis: 'memoire', axisLabel: 'Méthode AEHS', prompt: 'Quelle différence existe entre Chiffre d’Affaires (Ventes) et Cash disponible en banque ?', options: ['Les ventes à crédit sont du CA mais pas encore du cash encaissé', 'Aucune, ils sont toujours strictement identiques', 'Le cash est toujours supérieur au CA', 'La TVA appartient définitivement au bénéfice'], correctIndex: 0, explanation: 'Vendre à crédit augmente le CA sans faire entrer immédiatement le cash.' },
    { id: 'du9', axis: 'capaciteEntrepreneuriale', axisLabel: 'Gestion Commerciale', prompt: 'Dans un modèle économique sain, quel ratio entre Valeur Vie Client (LTV) et Coût d’Acquisition (CAC) est visé ?', options: ['LTV / CAC ≥ 3', 'LTV / CAC < 0,5', 'CAC = 10 × LTV', 'LTV = 0'], correctIndex: 0, explanation: 'Un client doit rapporter au moins 3 fois ce qu’il coûte à acquérir.' },
    { id: 'du10', axis: 'leadership', axisLabel: 'Éthique & Gouvernance', prompt: 'Un directeur financier découvre une facture fictive destinée à réduire l’impôt DGI. Que doit-il faire ?', options: ['Refuser l’écriture frauduleuse et alerter la direction/audit', 'L’enregistrer discrètement', 'Doubler le montant', 'Effacer les traces'], correctIndex: 0, explanation: 'L’intégrité comptable protège l’entreprise contre le redressement et les sanctions pénales.' },
    { id: 'du11', axis: 'creativite', axisLabel: 'Stratégie Multi-Entreprises', prompt: 'Pourquoi une entreprise de BTP exige-t-elle une avance de démarrage (ex. 25 %) avant de lancer un chantier ?', options: ['Pour financer les matériaux et éviter la rupture de trésorerie', 'Pour payer des dividendes le premier jour', 'Parce que la comptabilité l’interdit sinon', 'Pour augmenter son BFR négativement'], correctIndex: 0, explanation: 'L’avance client réduit le besoin de financement initial.' },
    { id: 'du12', axis: 'logique', axisLabel: 'Analyse de Données', prompt: 'Une entreprise vend un produit 25 000 CDF avec un coût variable unitaire de 15 000 CDF. Quel est son taux de marge sur coût variable ?', options: ['40 %', '60 %', '25 %', '10 %'], correctIndex: 0, explanation: 'Marge unitaire = 10 000 CDF ; 10 000 / 25 000 = 40 %.' },
    { id: 'du13', axis: 'communication', axisLabel: 'Négociation', prompt: 'Lors d’un audit ou entretien, quel argument convainc le mieux un jury ou recruteur ?', options: ['Un résultat quantifié, une preuve légale/normative et un plan d’action', 'Des promesses vagues sans chiffres', 'Critiquer ses anciens collègues', 'Lire une fiche sans la comprendre'], correctIndex: 0, explanation: 'Preuves chiffrées + rigueur + impact convainquent immédiatement.' },
    { id: 'du14', axis: 'memoire', axisLabel: 'Fiscalité IBP', prompt: 'En RDC, si 30 % du bénéfice fiscal est inférieur à 1 % du Chiffre d’Affaires, combien paie une société à la DGI ?', options: ['Le minimum forfaitaire de 1 % du CA', '0 CDF', '50 % du capital social', 'Uniquement les frais bancaires'], correctIndex: 0, explanation: 'L’impôt minimum est égal à 1 % du CA réalisé.' },
    { id: 'du15', axis: 'creativite', axisLabel: 'Amélioration Continue', prompt: 'Si vos ventes augmentent de 30 % mais votre Trésorerie baisse fortement, quelle est la cause la plus fréquente ?', options: ['Explosion du BFR (clients impayés ou stocks excessifs)', 'Trop d’argent en caisse', 'Baisse des impôts', 'Suppression des charges fixes'], correctIndex: 0, explanation: 'C’est le piège de la croissance mal financée (crise de BFR).' },
  ];
  })();

  const rawList = (() => {
    if (mode === 'entry_promotion') {
      const stageNotions = buildStageSpecificNotions(stage);
      if (stageNotions.length > 0) {
        const remaining = baseQuestions.slice(0, Math.max(4, 12 - stageNotions.length));
        return [...stageNotions, ...remaining];
      }
    }
    return baseQuestions;
  })();

  const bag = new PositionBag();
  return rawList.map((item, qIdx) => {
    const safeIdx = Math.max(0, Math.min(item.correctIndex, item.options.length - 1));
    const correct = item.options[safeIdx];
    const distractors = item.options.filter((_, idx) => idx !== safeIdx);
    const seed = hashSeed(`${stage.id}_${mode}_${item.id}_${qIdx}`);
    const pos = bag.next(item.options.length, seed);
    const placed = placeCorrect(correct, distractors, pos, seed + 19);
    return {
      ...item,
      options: placed.options,
      correctIndex: placed.correctIndex,
    };
  });
}

export const InitialDiagnosticModal: React.FC<InitialDiagnosticModalProps> = ({
  isOpen,
  learnerName,
  learnerAge,
  currentStage,
  isMandatory = false,
  mode = 'initial',
  onComplete,
  onSkip,
}) => {
  const questions = useMemo(() => buildDiagnosticQuestions(currentStage, mode), [currentStage, mode]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [finished, setFinished] = useState(false);

  if (!isOpen) return null;

  const q = questions[idx];
  const answeredCount = Object.keys(answers).length;

  const computeSummary = () => {
    let correctCount = 0;
    const axisTotals: Record<keyof Omit<CognitiveProfile, 'lastSummary'>, { ok: number; total: number }> = {
      memoire: { ok: 0, total: 0 },
      logique: { ok: 0, total: 0 },
      communication: { ok: 0, total: 0 },
      leadership: { ok: 0, total: 0 },
      creativite: { ok: 0, total: 0 },
      capaciteFinanciere: { ok: 0, total: 0 },
      capaciteEntrepreneuriale: { ok: 0, total: 0 },
    };

    questions.forEach((item, i) => {
      axisTotals[item.axis].total += 1;
      if (answers[i] === item.correctIndex) {
        correctCount += 1;
        axisTotals[item.axis].ok += 1;
      }
    });

    const scorePct = Math.round((correctCount / questions.length) * 100);
    const recommendedTrack: LearningTrack =
      scorePct >= 80 ? 'accelere' : scorePct < 50 ? 'renforce' : 'standard';

    const toScore = (a: { ok: number; total: number }) =>
      a.total === 0 ? 55 : Math.min(98, Math.max(30, Math.round(35 + (a.ok / a.total) * 60)));

    const cognitiveProfile: CognitiveProfile = {
      memoire: toScore(axisTotals.memoire),
      logique: toScore(axisTotals.logique),
      communication: toScore(axisTotals.communication),
      leadership: toScore(axisTotals.leadership),
      creativite: toScore(axisTotals.creativite),
      capaciteFinanciere: toScore(axisTotals.capaciteFinanciere),
      capaciteEntrepreneuriale: toScore(axisTotals.capaciteEntrepreneuriale),
      lastSummary: `Diagnostic initial validé (${correctCount}/${questions.length} · ${scorePct}%) — Parcours recommandé : ${
        recommendedTrack === 'accelere'
          ? 'Accéléré & Excellence'
          : recommendedTrack === 'renforce'
          ? 'Renforcé & Guidé'
          : 'Standard Équilibré'
      }.`,
    };

    return { scorePct, correctCount, totalCount: questions.length, recommendedTrack, cognitiveProfile };
  };

  const summary = finished ? computeSummary() : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] shadow-2xl p-6 space-y-5 my-auto">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#D9E1EC] dark:border-[#243146]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
              <Compass className="w-4 h-4" />
              <span>
                {mode === 'entry_promotion'
                  ? `Test QI d’Entrée Obligatoire · ${questions.length} Questions`
                  : `Test de Positionnement Initial · ${questions.length} Questions`}
              </span>
            </div>
            <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-1">
              {mode === 'entry_promotion'
                ? `Évaluation de vos capacités avant les cours de ${currentStage.title}`
                : `Calibrage Pédagogique de ${learnerName} (${learnerAge} ans)`}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              {mode === 'entry_promotion'
                ? `Ce test obligatoire mesure vos acquis sur les notions de la classe supérieure (${currentStage.title}) avant de débloquer officiellement ses cours.`
                : `Niveau : ${currentStage.title} · Définit automatiquement votre parcours (Renforcé, Standard ou Accéléré) et votre profil adaptatif.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="text-xs text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9] flex items-center gap-1 cursor-pointer shrink-0 py-1 px-2.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] transition-colors"
            title={isMandatory ? 'Passer pour l’instant (Parcours Standard par défaut)' : 'Faire le test plus tard'}
          >
            <X className="w-4 h-4" />
            <span>{isMandatory ? 'Passer pour l’instant' : 'Plus tard'}</span>
          </button>
        </div>

        {!finished ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#94A3B8]">
              <span className="font-semibold text-[#0F4C81] dark:text-[#38BDF8]">{q.axisLabel}</span>
              <span className="font-mono tabular-nums">
                Question {idx + 1} / {questions.length} ({answeredCount} répondue{answeredCount > 1 ? 's' : ''})
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-[#EFF3F8] dark:bg-[#182235] overflow-hidden">
              <div
                className="h-full bg-[#0F4C81] dark:bg-[#38BDF8] transition-all"
                style={{ width: `${Math.round(((idx + 1) / questions.length) * 100)}%` }}
              />
            </div>

            <div className="p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
              {q.prompt}
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {q.options.map((opt, oIdx) => {
                const selected = answers[idx] === oIdx;
                return (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [idx]: oIdx }))}
                    className={`p-3.5 rounded-xl border text-left text-xs font-medium transition-all active:scale-[0.99] cursor-pointer flex items-center gap-3 ${
                      selected
                        ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] text-[#0F172A] dark:text-white ring-1 ring-[#0F4C81] dark:ring-[#38BDF8]'
                        : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-mono font-bold shrink-0 ${
                        selected
                          ? 'bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B]'
                          : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8]'
                      }`}
                    >
                      {String.fromCharCode(65 + oIdx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                className="px-4 py-2 rounded-xl border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] disabled:opacity-40 cursor-pointer"
              >
                Précédent
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onSkip}
                  className="px-3 py-2 text-xs text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white cursor-pointer"
                >
                  Passer ce test
                </button>
                {idx < questions.length - 1 ? (
                  <button
                    type="button"
                    disabled={answers[idx] === undefined}
                    onClick={() => setIdx((i) => i + 1)}
                    className="px-5 py-2 rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-40 text-white dark:text-[#0B111B] text-xs font-semibold cursor-pointer"
                  >
                    Suivant →
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={answers[idx] === undefined}
                    onClick={() => setFinished(true)}
                    className="px-5 py-2 rounded-xl bg-[#047857] hover:bg-[#065F46] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Calculer mon profil & Parcours</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : summary ? (
          <div className="space-y-4">
            <div className="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#047857] dark:text-emerald-300 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>Profil de raisonnement AEHS (provisoire)</span>
                </div>
                <div className="font-display text-2xl font-bold text-[#0F172A] dark:text-white mt-1 tabular-nums">
                  {summary.correctCount} / {summary.totalCount} ({summary.scorePct}%)
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                  {summary.cognitiveProfile.lastSummary} Aucun QI ni percentile n’est attribué avant étalonnage sur données réelles.
                </p>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B111B] border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-[#047857] dark:text-emerald-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#B45309] dark:text-amber-400" />
                <span>Profil enregistré · 0 AC</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              {[
                { k: 'Mémoire', v: summary.cognitiveProfile.memoire },
                { k: 'Logique', v: summary.cognitiveProfile.logique },
                { k: 'Comm.', v: summary.cognitiveProfile.communication },
                { k: 'Leadership', v: summary.cognitiveProfile.leadership },
                { k: 'Créativité', v: summary.cognitiveProfile.creativite },
                { k: 'Finance', v: summary.cognitiveProfile.capaciteFinanciere },
                { k: 'Entreprise', v: summary.cognitiveProfile.capaciteEntrepreneuriale },
              ].map((ax) => (
                <div
                  key={ax.k}
                  className="p-2.5 rounded-xl bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between"
                >
                  <span className="text-[#475569] dark:text-[#94A3B8]">{ax.k}</span>
                  <span className="font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                    {ax.v}%
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                void savePsychometricAttempt({
                  testVersion: 'aehs_diag_v2_provisional',
                  ageAtTesting: learnerAge,
                  stageId: currentStage.id,
                  status: 'submitted',
                  provisionalScore: summary.scorePct,
                  domainSummary: summary.cognitiveProfile as unknown as Record<string, unknown>,
                });
                onComplete(summary);
              }}
              className="w-full py-3 rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-sm font-semibold cursor-pointer"
            >
              Appliquer mon parcours recommandé et entrer en classe
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
};
