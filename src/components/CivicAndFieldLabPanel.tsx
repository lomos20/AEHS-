import React, { useState } from 'react';
import { BookOpenCheck, CheckCircle2, FileWarning, Landmark, Scale, ShieldCheck } from 'lucide-react';
import { CIVIC_INTELLIGENCE_GUIDES, FIELD_LAB_PROTOCOLS } from '../data/laborMarketAndCivicData';
import { buildOralDefenseQuestions } from '../utils/authorshipAndLoadEngines';
import {
  saveAuthorshipEntry,
  saveContestationRecord,
} from '../utils/learnerRecordSync';

export const CivicAndFieldLabPanel: React.FC<{ stageOrder: number }> = ({ stageOrder }) => {
  const [subTab, setSubTab] = useState<'civic' | 'field'>('civic');
  const preferredBand =
    stageOrder <= 6 ? 'primaire' : stageOrder <= 9 ? 'secondaire' : stageOrder <= 13 ? 'licence' : 'master_doc_pro';

  return (
    <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D9E1EC] dark:border-[#243146]">
        <div className="font-display flex items-center gap-2 font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
          <Landmark className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
          <span>Citoyenneté Numérique (RDC) & FieldLab Terrain</span>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('civic')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              subTab === 'civic'
                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
            }`}
          >
            Civic Intelligence Lab
          </button>
          <button
            type="button"
            onClick={() => setSubTab('field')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              subTab === 'field'
                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
            }`}
          >
            FieldLab (Terrain)
          </button>
        </div>
      </div>

      {subTab === 'civic' ? (
        <div className="space-y-3 text-xs">
          <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
            L’AEHS informe et forme sans jamais se substituer à l’administration congolaise. Aucun tarif, délai ou identifiant gouvernemental n’est inventé ni demandé.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {CIVIC_INTELLIGENCE_GUIDES.map((g) => (
              <div
                key={g.id}
                className={`p-3.5 rounded-xl border space-y-2 ${
                  g.levelBand === preferredBand
                    ? 'border-[#BFD9F2] dark:border-[#264366] bg-[#EBF3FA] dark:bg-[#162B44]'
                    : 'border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#0B111B]'
                }`}
              >
                <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-between gap-2">
                  <span>{g.title}</span>
                  {g.levelBand === preferredBand && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] shrink-0">Votre palier</span>
                  )}
                </div>
                <div className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">Autorité : {g.authority}</div>
                <div className="text-[11px] italic text-[#0F172A] dark:text-[#F1F5F9]">{g.officialPortalNote}</div>
                <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                  {g.stepsToVerify.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
                <div className="text-[11px] text-[#B45309] dark:text-amber-300 flex items-start gap-1.5 pt-1">
                  <FileWarning className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>Signaux d’alerte : {g.fraudRedFlags.join(' · ')}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {FIELD_LAB_PROTOCOLS.map((fl) => (
            <div key={fl.id} className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#0B111B] space-y-2">
              <div className="text-[10px] font-mono uppercase text-[#0F4C81] dark:text-[#38BDF8]">{fl.levelLabel}</div>
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{fl.title}</div>
              <p className="text-[11px] opacity-90">{fl.objective}</p>
              <ol className="list-decimal list-inside space-y-0.5 text-[11px]">
                {fl.protocolSteps.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
              <div className="text-[10px] text-[#B45309] dark:text-amber-300">Sécurité : {fl.safetyRules}</div>
              <div className="text-[10px] font-semibold text-[#047857] dark:text-emerald-300">Preuve exigée : {fl.requiredProof}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const AuthorshipAndJusticePanel: React.FC<{ stageTitle: string; stageOrder: number }> = ({
  stageTitle,
  stageOrder,
}) => {
  const [tab, setTab] = useState<'authorship' | 'justice'>('authorship');

  // Authorship Ledger
  const [workTitle, setWorkTitle] = useState('');
  const [contribution, setContribution] = useState('');
  const [aiUsed, setAiUsed] = useState('');
  const [sourcesText, setSourcesText] = useState('');
  const [defenseQuestions, setDefenseQuestions] = useState<string[]>([]);
  const [loadingDefense, setLoadingDefense] = useState(false);

  // Academic Justice System
  const [refId, setRefId] = useState('');
  const [rubricCrit, setRubricCrit] = useState('Calcul / Méthodologie attendue');
  const [origDecision, setOrigDecision] = useState('');
  const [contestReason, setContestReason] = useState('');
  const [contestLoading, setContestLoading] = useState(false);
  const [contestTicket, setContestTicket] = useState<{
    id: string;
    status: string;
    finalVerdict?: string;
    independentReview?: string;
  } | null>(null);
  const [contestError, setContestError] = useState('');
  const [authSaved, setAuthSaved] = useState(false);

  const handleGenerateDefense = async () => {
    setLoadingDefense(true);
    const sourcesCited = sourcesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      const res = await fetch('/api/authorship/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: workTitle || 'Mon dossier AEHS',
          stageOrder,
          learnerContribution: contribution,
          sourcesCited,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.questions)) {
        setDefenseQuestions(data.questions);
      } else {
        setDefenseQuestions(buildOralDefenseQuestions({ title: workTitle || 'Mon travail', stageOrder, sourcesCited }));
      }
    } catch {
      setDefenseQuestions(buildOralDefenseQuestions({ title: workTitle || 'Mon travail', stageOrder, sourcesCited }));
    } finally {
      setLoadingDefense(false);
    }
    void saveAuthorshipEntry({
      title: workTitle || 'Mon dossier AEHS',
      contribution: contribution || 'Contribution personnelle déclarée',
      aiUsed,
      sources: sourcesText,
      stageOrder,
    });
    setAuthSaved(true);
  };

  const handleSubmitContest = async () => {
    setContestError('');
    setContestTicket(null);
    setContestLoading(true);
    try {
      const res = await fetch('/api/ai-contest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: 'evaluation',
          referenceId: refId || `EVAL-${Date.now().toString(36).toUpperCase()}`,
          rubricCriterion: rubricCrit,
          originalDecision: origDecision,
          reason: contestReason,
          stageTitle,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setContestError(data.error || 'Recours impossible pour le moment.');
        return;
      }
      setContestTicket(data.ticket);
      if (data.ticket) {
        void saveContestationRecord({
          ticketId: String(data.ticket.id || `CNST-${Date.now()}`),
          referenceId: refId || `EVAL-${Date.now().toString(36).toUpperCase()}`,
          rubricCriterion: rubricCrit,
          originalDecision: origDecision || 'Non précisée',
          reason: contestReason,
          verdict: data.ticket.finalVerdict || 'escaladee_humain',
          independentReview: String(data.ticket.independentReview || ''),
          provider: String(data.ticket.provider || 'gemini'),
        });
      }
    } catch {
      setContestError('Connexion interrompue avec le service Academic Justice.');
    } finally {
      setContestLoading(false);
    }
  };

  return (
    <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 shadow-xs text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D9E1EC] dark:border-[#243146]">
        <div className="font-display font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
          {tab === 'authorship' ? (
            <BookOpenCheck className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
          ) : (
            <Scale className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
          )}
          <span>Intégrité Académique & Justice Éducative</span>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('authorship')}
            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
              tab === 'authorship'
                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
            }`}
          >
            Contribution intellectuelle
          </button>
          <button
            type="button"
            onClick={() => setTab('justice')}
            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
              tab === 'justice'
                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
            }`}
          >
            Contester une note (IA indépendante)
          </button>
        </div>
      </div>

      {tab === 'authorship' ? (
        <div className="space-y-2.5">
          <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
            Aucune sanction automatique par détecteur IA : déclarez honnêtement vos contributions et préparez votre défense orale.
          </p>
          <input
            type="text"
            value={workTitle}
            onChange={(e) => setWorkTitle(e.target.value)}
            placeholder="Titre du devoir, projet ou mémoire"
            className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <textarea
            rows={2}
            value={contribution}
            onChange={(e) => setContribution(e.target.value)}
            placeholder="Ce que j’ai réalisé personnellement (calculs, idées, rédaction, vérifications)..."
            className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={aiUsed}
              onChange={(e) => setAiUsed(e.target.value)}
              placeholder="Aide IA utilisée (ex: relecture, indice)"
              className="px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <input
              type="text"
              value={sourcesText}
              onChange={(e) => setSourcesText(e.target.value)}
              placeholder="Sources citées (séparées par virgules)"
              className="px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </div>
          <button
            type="button"
            disabled={loadingDefense}
            onClick={handleGenerateDefense}
            className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold cursor-pointer disabled:opacity-50"
          >
            {loadingDefense ? 'Préparation des questions...' : 'Générer mes questions de défense orale'}
          </button>
          {defenseQuestions.length > 0 && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] dark:text-emerald-400" /> Questions pour défendre votre travail :
              </div>
              <ol className="list-decimal list-inside space-y-0.5 text-[11px]">
                {defenseQuestions.map((q, i) => <li key={i}>{q}</li>)}
              </ol>
              {authSaved && (
                <div className="text-[10px] font-semibold text-[#047857] dark:text-emerald-300 pt-1">
                  Déclaration archivée dans votre registre d’intégrité AEHS.
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
            Un second examinateur IA indépendant analyse votre recours. La décision initiale est toujours conservée pour traçabilité.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={refId}
              onChange={(e) => setRefId(e.target.value)}
              placeholder="Référence de l’évaluation (optionnel)"
              className="px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <input
              type="text"
              value={rubricCrit}
              onChange={(e) => setRubricCrit(e.target.value)}
              placeholder="Critère exact du barème contesté"
              className="px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </div>
          <input
            type="text"
            value={origDecision}
            onChange={(e) => setOrigDecision(e.target.value)}
            placeholder="Note ou décision initiale reçue"
            className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <textarea
            rows={2}
            value={contestReason}
            onChange={(e) => setContestReason(e.target.value)}
            placeholder="Expliquez précisément l’erreur relevée et vos preuves..."
            className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <button
            type="button"
            disabled={contestLoading || !contestReason.trim()}
            onClick={handleSubmitContest}
            className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{contestLoading ? 'Réexamen indépendant en cours...' : 'Soumettre à un examinateur indépendant'}</span>
          </button>
          {contestError && <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300">{contestError}</div>}
          {contestTicket && (
            <div className="p-3 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] space-y-1">
              <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">Ticket {contestTicket.id} · {contestTicket.status}</div>
              <p className="text-[11px]">{contestTicket.independentReview}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
