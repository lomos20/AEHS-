import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, AlertCircle } from 'lucide-react';
import type { SimulatorToolId } from '../../data/masterTrainingCatalog';
import {
  loadFormationProgress,
  pushFormationProgressToServer,
  saveFormationProgress,
} from '../../utils/formationProgression';
import { auth } from '../../firebase';

interface GraderRule {
  label: string;
  check: (input: string) => boolean;
}

interface SimulatorMissionSpec {
  missionTitle: string;
  prompt: string;
  placeholder: string;
  targetTierKey: string;
  rules: GraderRule[];
}

export const SIMULATOR_AUTO_MISSIONS: Record<SimulatorToolId, SimulatorMissionSpec> = {
  desktop: {
    missionTitle: 'Organisation de poste & sauvegarde',
    prompt: 'Décrivez votre arborescence de dossiers (Projets, Finances, Archives), une règle de nommage et un plan de sauvegarde.',
    placeholder: 'Ex. Dossiers : Projets/2026_Client, Finances/Factures, Archives/ · Nommage : AAAA-MM-JJ_Sujet · Sauvegarde cloud hebdomadaire...',
    targetTierKey: 'F01-auto-desktop',
    rules: [
      { label: 'Contient une structure de dossiers', check: (s) => /dossier|arborescence|projets|archives/i.test(s) },
      { label: 'Inclut une convention de nommage ou date', check: (s) => /nommage|date|aaaa|\d{4}/i.test(s) },
      { label: 'Mentionne une stratégie de sauvegarde', check: (s) => /sauvegarde|backup|cloud|copie/i.test(s) },
    ],
  },
  word: {
    missionTitle: 'Rapport professionnel structuré (Word)',
    prompt: 'Collez un extrait de document comprenant : un titre, un objectif, une section de faits/données et une conclusion avec action.',
    placeholder: 'Titre : Note de synthèse · Objectif : ... · Analyse : ... · Conclusion / Action : ...',
    targetTierKey: 'F01-auto-word',
    rules: [
      { label: 'Titre ou en-tête explicite', check: (s) => /titre|objet|note|rapport/i.test(s) },
      { label: 'Objectif ou contexte posé', check: (s) => /objectif|contexte|but|problème/i.test(s) },
      { label: 'Conclusion ou recommandation d’action', check: (s) => /conclusion|recommandation|action|décision/i.test(s) },
      { label: 'Volume minimal exploitable (≥ 60 car.)', check: (s) => s.trim().length >= 60 },
    ],
  },
  excel: {
    missionTitle: 'Audit de formules Excel / Tableur',
    prompt: 'Écrivez au moins deux formules Excel valides : une agrégation (=SOMME ou =MOYENNE) et une condition (=SI ou =RECHERCHEV).',
    placeholder: '=SOMME(B2:B10) · =SI(C2>=100;"Validé";"À revoir")',
    targetTierKey: 'F01-auto-excel',
    rules: [
      { label: 'Présence d’une formule d’agrégation (=SOMME / =MOYENNE / =SUM)', check: (s) => /=(SOMME|MOYENNE|SUM|AVERAGE)\s*\([^)]+\)/i.test(s) },
      { label: 'Présence d’une logique conditionnelle ou recherche (=SI / =RECHERCHEV / =INDEX)', check: (s) => /=(SI|IF|RECHERCHEV|VLOOKUP|INDEX|XLOOKUP)\s*\([^)]+\)/i.test(s) },
      { label: 'Référence de cellule valide (ex. B2:B10)', check: (s) => /[A-Z]{1,2}\d+(?::[A-Z]{1,2}\d+)?/.test(s) },
    ],
  },
  powerpoint: {
    missionTitle: 'Plan de présentation exécutive (PowerPoint)',
    prompt: 'Structurez une présentation en 3+ diapositives : Problème, Solution/Chiffres, et Appel à l’action final.',
    placeholder: 'Slide 1 : Problème ... · Slide 2 : Solution & indicateurs ... · Slide 3 : Décision demandée ...',
    targetTierKey: 'F01-auto-ppt',
    rules: [
      { label: 'Au moins 3 diapositives/blocs identifiés', check: (s) => (s.match(/slide|diapo|page\s*\d|1\.|2\.|3\./gi) || []).length >= 3 },
      { label: 'Problème ou enjeu formulé', check: (s) => /problème|enjeu|constat|besoin/i.test(s) },
      { label: 'Conclusion / appel à l’action', check: (s) => /action|décision|budget|calendrier|étape/i.test(s) },
    ],
  },
  sage_erp: {
    missionTitle: 'Écriture comptable SYSCOHADA / Sage équilibrée',
    prompt: 'Saisissez une écriture avec deux comptes SYSCOHADA (ex. 411 Client, 701 Ventes, 521 Banque, 601 Achats) et des montants Débit = Crédit.',
    placeholder: 'Débit 411 Client : 150000 · Crédit 701 Ventes : 150000',
    targetTierKey: 'F02-auto-sage',
    rules: [
      { label: 'Mention explicite Débit et Crédit', check: (s) => /débit|debit/i.test(s) && /crédit|credit/i.test(s) },
      { label: 'Deux classes de comptes SYSCOHADA valides (ex. 411, 521, 601, 701)', check: (s) => (s.match(/\b[1-8]\d{2,3}\b/g) || []).length >= 2 },
      { label: 'Égalité arithmétique des deux montants saisis', check: (s) => {
        const nums = (s.replace(/[\s\u00a0]/g, '').match(/\d{4,}/g) || []).map(Number).filter((n) => n >= 100);
        return nums.length >= 2 && nums.some((n, i) => nums.indexOf(n) !== i);
      }},
    ],
  },
  terminal_code: {
    missionTitle: 'Validation syntaxique Python / HTML / CLI',
    prompt: 'Écrivez soit une fonction Python (def ... return ...), soit un bloc HTML sémantique (<section>/<h1>/<p>), soit une séquence Termux (mkdir/cd/ls).',
    placeholder: 'def calcul_ttc(ht, tva=0.16):\n    return round(ht * (1 + tva), 2)',
    targetTierKey: 'F04-auto-code',
    rules: [
      {
        label: 'Structure Python, HTML sémantique ou commande CLI reconnue',
        check: (s) =>
          (/\bdef\s+\w+\s*\(/.test(s) && /\breturn\b/.test(s)) ||
          (/<(section|main|header|h1|form|article)\b/i.test(s) && /<\/\w+>/i.test(s)) ||
          (/\b(mkdir|ls|cd|grep|python3?|git)\b/i.test(s) && s.includes('\n') || s.split(/&&|;/).length >= 2),
      },
      { label: 'Lisibilité & longueur minimale (≥ 25 car.)', check: (s) => s.trim().length >= 25 },
      { label: 'Absence d’appel dangereux (eval / innerHTML / rm -rf /)', check: (s) => !/\beval\s*\(|innerHTML|rm\s+-rf\s+\//i.test(s) },
    ],
  },
  ai_lab: {
    missionTitle: 'Architecture de prompt IA rigoureux',
    prompt: 'Rédigez un prompt complet contenant : un Rôle, un Contexte précis, une Contrainte (format/ton) et une vérification anti-hallucination.',
    placeholder: 'Rôle : Analyste financier · Contexte : PME en RDC · Format : tableau 3 colonnes · Vérification : cite tes hypothèses et signale toute incertitude.',
    targetTierKey: 'F03-auto-ai',
    rules: [
      { label: 'Rôle ou posture clairement assignés', check: (s) => /rôle|role|agis comme|expert|analyste|formateur/i.test(s) },
      { label: 'Format ou contrainte de sortie précisé', check: (s) => /format|tableau|liste|points|mots|ton|étape/i.test(s) },
      { label: 'Garde-fou d’exactitude / vérification des sources', check: (s) => /source|hypothèse|incertitude|vérifi|invente pas|factuel/i.test(s) },
    ],
  },
  creative_marketing: {
    missionTitle: 'Brief de campagne digitale & SEO',
    prompt: 'Rédigez un mini-brief comprenant : une Cible, une Offre/Promesse, un Canal (SEO, YouTube, Meta, Email) et un KPI chiffré.',
    placeholder: 'Cible : dirigeants PME · Promesse : ... · Canal : SEO & YouTube · KPI : 120 leads qualifiés/mois',
    targetTierKey: 'F05-auto-mkt',
    rules: [
      { label: 'Cible ou audience identifiée', check: (s) => /cible|audience|client|dirigeant|étudiant|jeune/i.test(s) },
      { label: 'Canal d’acquisition précisé', check: (s) => /seo|youtube|facebook|instagram|email|linkedin|ads/i.test(s) },
      { label: 'Indicateur chiffré (KPI / objectif mesurable)', check: (s) => /kpi|taux|conversion|lead|clic|vente|%|\d+/i.test(s) },
    ],
  },
  markets_crypto: {
    missionTitle: 'Plan de gestion du risque financier',
    prompt: 'Définissez une règle de risque avant toute position : Capital engagé (%), Stop-loss maximal, et avertissement contre le levier excessif.',
    placeholder: 'Risque max : 1% du capital par opération · Stop-loss : -5% · Pas de levier non maîtrisé ni de pari.',
    targetTierKey: 'F07-auto-risk',
    rules: [
      { label: 'Plafond de risque chiffré (%)', check: (s) => /\d+\s*%/.test(s) && /risque|capital|perte/i.test(s) },
      { label: 'Règle de sortie (stop-loss / limite)', check: (s) => /stop|limite|sortie|seuil|plafond/i.test(s) },
      { label: 'Discipline / gestion du levier', check: (s) => /levier|discipline|diversifi|pari|prudence/i.test(s) },
    ],
  },
  interview_leadership: {
    missionTitle: 'Réponse d’entretien structurée (STAR)',
    prompt: 'Répondez à « Quel a été votre principal impact ? » selon la méthode STAR : Situation, Tâche, Action, Résultat chiffré.',
    placeholder: 'Situation : ... · Tâche : ... · Action : ... · Résultat : +22 % de satisfaction client en 2 mois.',
    targetTierKey: 'F08-auto-star',
    rules: [
      { label: 'Contexte ou situation posée', check: (s) => /situation|contexte|équipe|projet|client/i.test(s) },
      { label: 'Action personnelle claire', check: (s) => /j’ai|j'ai|action|mis en place|conçu|piloté|organisé/i.test(s) },
      { label: 'Résultat observable ou chiffré', check: (s) => /résultat|impact|%|\+|\d+/i.test(s) },
    ],
  },
};

export const SimulatorAutoGrader: React.FC<{ activeTool: SimulatorToolId }> = ({ activeTool }) => {
  const spec = SIMULATOR_AUTO_MISSIONS[activeTool];
  const [answer, setAnswer] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const evaluation = useMemo(() => {
    const results = spec.rules.map((r) => ({
      label: r.label,
      passed: r.check(answer),
    }));
    const passedCount = results.filter((r) => r.passed).length;
    const scorePct = Math.round((passedCount / Math.max(1, results.length)) * 100);
    return { results, passedCount, total: results.length, scorePct };
  }, [spec, answer]);

  const handleSaveProof = async () => {
    if (evaluation.scorePct < 60) {
      setSavedMsg('Atteignez au moins 60 % de critères validés avant d’enregistrer cette preuve.');
      return;
    }
    const uid = auth.currentUser?.uid || 'guest';
    const current = loadFormationProgress(uid);
    const proofText = `[Auto-correction ${evaluation.scorePct}%] ${spec.missionTitle} — ${answer.trim().slice(0, 600)}`;
    const next = {
      ...current,
      deliverableNotes: {
        ...current.deliverableNotes,
        [spec.targetTierKey]: proofText,
      },
      lastUpdatedAt: Date.now(),
    };
    saveFormationProgress(next, uid);
    if (auth.currentUser) {
      await pushFormationProgressToServer(
        next,
        async () => (auth.currentUser ? auth.currentUser.getIdToken() : null),
        uid
      );
      setSavedMsg(`Preuve auto-corrigée (${evaluation.scorePct} %) enregistrée et synchronisée.`);
    } else {
      setSavedMsg(`Preuve auto-corrigée (${evaluation.scorePct} %) enregistrée dans le cache local.`);
    }
  };

  return (
    <div className="mt-6 pt-5 border-t border-[#D9E1EC] dark:border-[#243146] space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-[#0B57D0] dark:text-[#78A6FA] shrink-0" />
          <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Auto-correction pratique · {spec.missionTitle}
          </h4>
        </div>
        <span className="text-xs font-semibold tabular-nums text-[#0B57D0] dark:text-[#78A6FA]">
          Score : {evaluation.scorePct} % ({evaluation.passedCount}/{evaluation.total})
        </span>
      </div>
      <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{spec.prompt}</p>
      <textarea
        rows={3}
        value={answer}
        onChange={(e) => {
          setAnswer(e.target.value);
          setSavedMsg(null);
        }}
        placeholder={spec.placeholder}
        className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9]"
      />
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
        {evaluation.results.map((r, i) => (
          <li
            key={i}
            className={`flex items-center gap-1.5 ${
              r.passed
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            {r.passed ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{r.label}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => void handleSaveProof()}
          className="px-4 py-2 rounded-lg bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
        >
          Enregistrer comme preuve vérifiée
        </button>
        {savedMsg && (
          <span className="text-xs text-[#0B57D0] dark:text-[#78A6FA]">{savedMsg}</span>
        )}
      </div>
    </div>
  );
};
