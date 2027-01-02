import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, Scale, ShieldCheck } from 'lucide-react';
import {
  CONDITION_MODE_LABELS,
  canSelectQuestionForAssessment,
  computeCognitiveSimilarity,
  describeConditionProfile,
  type AssistanceConditionMode,
  type ExposureContextType,
  type QuestionIntegrityProfile,
  type QuestionIntegrityStatus,
} from '../engine/questionIntegrityEngine';
import { EvidenceSufficiencyEngine } from '../engine/integratedLearningEngine';

const DEFAULT_QUESTION_PROFILES: QuestionIntegrityProfile[] = [
  {
    questionId: 'ACC-SYS-001',
    competencyIds: ['syscohada_journal'],
    cognitiveFamilyId: 'debit_credit_achat_credit',
    exposureCount: 8,
    certificativeExposureCount: 3,
    knownVariants: ['ACC-SYS-004'],
    integrityStatus: 'available',
  },
  {
    questionId: 'ACC-SYS-009',
    competencyIds: ['syscohada_bilan'],
    cognitiveFamilyId: 'ratio_liquidite_pme',
    exposureCount: 27,
    certificativeExposureCount: 11,
    knownVariants: ['ACC-SYS-014', 'ACC-SYS-018'],
    integrityStatus: 'monitor',
  },
  {
    questionId: 'FISC-RDC-004',
    competencyIds: ['tva_dgi_rdc'],
    cognitiveFamilyId: 'calcul_tva_nette',
    exposureCount: 34,
    certificativeExposureCount: 14,
    knownVariants: ['FISC-RDC-011'],
    integrityStatus: 'quarantined',
    quarantineReason: 'Exposition certificative dépassée (14/12). Conservée pour révision formative uniquement.',
  },
];

const STATUS_BADGE: Record<QuestionIntegrityStatus, { label: string; cls: string }> = {
  available: { label: 'Disponible', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  monitor: { label: 'À surveiller', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  quarantined: { label: 'Quarantaine', cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
  retired: { label: 'Retirée', cls: 'bg-slate-700/60 text-slate-300 border-slate-600' },
};

const RECONCILE_LABEL: Record<string, { label: string; cls: string }> = {
  convergent: { label: 'Preuves convergentes', cls: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30' },
  conflicting: { label: 'Contradiction détectée', cls: 'text-rose-300 bg-rose-500/10 border-rose-500/30' },
  insufficient: { label: 'Preuves insuffisantes', cls: 'text-amber-300 bg-amber-500/10 border-amber-500/30' },
  non_comparable: { label: 'Conditions non comparables', cls: 'text-sky-300 bg-sky-500/10 border-sky-500/30' },
};

/**
 * Interactive admin control panel exposing the existing AEHS Question Exposure & Integrity Engine
 * and Evidence Conflict Reconciliation Engine (zero duplicated engine logic).
 */
export const AdminStudioIntegrityTab: React.FC = () => {
  const [exposureContext, setExposureContext] = useState<ExposureContextType>('certificative');
  const [profiles, setProfiles] = useState<QuestionIntegrityProfile[]>(DEFAULT_QUESTION_PROFILES);

  // Similarity detector state
  const [qAText, setQAText] = useState('Calculer le résultat net d’une opération commerciale de vente à crédit.');
  const [qBText, setQBText] = useState('Déterminer le bénéfice financier d’une transaction commerciale réalisée à crédit.');
  const [competencyId, setCompetencyId] = useState('syscohada_resultat');

  // Condition profile preview
  const [condMode, setCondMode] = useState<AssistanceConditionMode>('no_assistance');
  const [verifiedFlag, setVerifiedFlag] = useState(true);

  // Evidence reconciliation simulator
  const [scoreA, setScoreA] = useState(88);
  const [assistedA, setAssistedA] = useState(true);
  const [scoreB, setScoreB] = useState(48);
  const [assistedB, setAssistedB] = useState(false);
  const [scoreC, setScoreC] = useState(42);
  const [assistedC, setAssistedC] = useState(false);

  const similarity = useMemo(
    () =>
      computeCognitiveSimilarity(
        { text: qAText, competencyId },
        { text: qBText, competencyId }
      ),
    [qAText, qBText, competencyId]
  );

  const conditionPreview = useMemo(
    () => describeConditionProfile(condMode, verifiedFlag),
    [condMode, verifiedFlag]
  );

  const reconciliation = useMemo(
    () =>
      EvidenceSufficiencyEngine.reconcile(competencyId, [
        {
          evidenceId: 'obs_1',
          scorePct: scoreA,
          assisted: assistedA,
          difficulty: 'standard',
          nature: 'application',
          timestamp: Date.now() - 86400000 * 5,
        },
        {
          evidenceId: 'obs_2',
          scorePct: scoreB,
          assisted: assistedB,
          difficulty: 'standard',
          nature: 'application',
          timestamp: Date.now() - 86400000 * 2,
        },
        {
          evidenceId: 'obs_3',
          scorePct: scoreC,
          assisted: assistedC,
          difficulty: 'standard',
          nature: 'application',
          timestamp: Date.now() - 3600000,
        },
      ]),
    [competencyId, scoreA, assistedA, scoreB, assistedB, scoreC, assistedC]
  );

  const toggleQuarantine = (questionId: string) => {
    setProfiles((prev) =>
      prev.map((p) =>
        p.questionId !== questionId
          ? p
          : {
              ...p,
              integrityStatus: p.integrityStatus === 'quarantined' ? 'available' : 'quarantined',
              quarantineReason:
                p.integrityStatus === 'quarantined'
                  ? undefined
                  : 'Mise en quarantaine manuelle par contrôle qualité admin (historique préservé).',
            }
      )
    );
  };

  const recMeta = RECONCILE_LABEL[reconciliation.status] || RECONCILE_LABEL.insufficient;

  return (
    <div className="space-y-5">
      {/* 1. Question Exposure & Quarantine Control */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Exposition &amp; intégrité des questions (jeux de contrôle)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Alimenté par <code className="text-cyan-400">questionIntegrityEngine.ts</code> : une question en quarantaine reste utilisable en révision mais est exclue des examens certificatifs.
            </p>
          </div>
          <label className="text-xs text-slate-300 flex items-center gap-2">
            <span>Contexte :</span>
            <select
              value={exposureContext}
              onChange={(e) => setExposureContext(e.target.value as ExposureContextType)}
              className="rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
            >
              <option value="practice">Pratique libre</option>
              <option value="formative">Évaluation formative</option>
              <option value="certificative">Examen certificatif</option>
              <option value="transfer">Épreuve de transfert</option>
            </select>
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3 font-medium">Question</th>
                <th className="py-2 pr-3 font-medium">Expositions (total / certif.)</th>
                <th className="py-2 pr-3 font-medium">Statut</th>
                <th className="py-2 pr-3 font-medium">Éligibilité ({exposureContext})</th>
                <th className="py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {profiles.map((prof) => {
                const check = canSelectQuestionForAssessment(prof, exposureContext);
                const badge = STATUS_BADGE[check.status];
                return (
                  <tr key={prof.questionId}>
                    <td className="py-2.5 pr-3">
                      <div className="font-mono text-slate-200">{prof.questionId}</div>
                      <div className="text-[11px] text-slate-400">
                        Famille : {prof.cognitiveFamilyId} · Variantes : {prof.knownVariants.length}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-300">
                      {prof.exposureCount} / {prof.certificativeExposureCount}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        {check.allowed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        )}
                        <span>{check.reason}</span>
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleQuarantine(prof.questionId)}
                        className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-950 hover:border-cyan-500 text-[11px] font-semibold text-slate-200 cursor-pointer transition-colors"
                      >
                        {prof.integrityStatus === 'quarantined' ? 'Réhabiliter' : 'Quarantaine'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Cognitive Similarity Detector + Condition Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-cyan-400" />
            Détecteur de variantes similaires
          </h3>
          <input
            type="text"
            value={competencyId}
            onChange={(e) => setCompetencyId(e.target.value)}
            placeholder="ID compétence"
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-slate-100 font-mono"
          />
          <textarea
            rows={2}
            value={qAText}
            onChange={(e) => setQAText(e.target.value)}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-100"
          />
          <textarea
            rows={2}
            value={qBText}
            onChange={(e) => setQBText(e.target.value)}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-100"
          />
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs flex items-center justify-between gap-2">
            <span className="text-slate-300">{similarity.reason}</span>
            <span
              className={`font-mono font-bold tabular-nums shrink-0 ${
                similarity.sameCognitiveFamily ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              Score {Math.round(similarity.score * 100)} %
            </span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Scale className="w-4 h-4 text-amber-400" />
            Profil de conditions d’assistance
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <select
              value={condMode}
              onChange={(e) => setCondMode(e.target.value as AssistanceConditionMode)}
              className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-100"
            >
              {(Object.keys(CONDITION_MODE_LABELS) as AssistanceConditionMode[]).map((k) => (
                <option key={k} value={k}>
                  {CONDITION_MODE_LABELS[k]}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedFlag}
                onChange={(e) => setVerifiedFlag(e.target.checked)}
              />
              <span>Vérifié techniquement</span>
            </label>
          </div>
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1">
            <p className="font-semibold text-slate-100">{conditionPreview.allowedResourcesNote}</p>
            <p className="text-slate-400">{conditionPreview.interpretationLabel}</p>
            <p className="text-[11px] text-slate-500">
              Origine : {conditionPreview.verifiedByPlatform ? 'plateforme vérifiée' : 'déclaration apprenant'}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Evidence Conflict Reconciliation Simulator */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-100">
            Réconciliation des preuves contradictoires (moteur déterministe)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Alimenté par <code className="text-cyan-400">EvidenceSufficiencyEngine.reconcile</code> : évite de calculer une moyenne trompeuse entre exercices assistés et épreuves autonomes.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {[
            { label: 'Observation 1', score: scoreA, setScore: setScoreA, assisted: assistedA, setAssisted: setAssistedA },
            { label: 'Observation 2', score: scoreB, setScore: setScoreB, assisted: assistedB, setAssisted: setAssistedB },
            { label: 'Observation 3', score: scoreC, setScore: setScoreC, assisted: assistedC, setAssisted: setAssistedC },
          ].map((obs) => (
            <div key={obs.label} className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200">{obs.label}</span>
                <span className="font-mono text-cyan-300 tabular-nums">{obs.score} %</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={obs.score}
                onChange={(e) => obs.setScore(Number(e.target.value))}
                className="w-full"
              />
              <label className="flex items-center gap-2 text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={obs.assisted}
                  onChange={(e) => obs.setAssisted(e.target.checked)}
                />
                <span>Avec assistance IA/indices</span>
              </label>
            </div>
          ))}
        </div>

        <div className={`p-3.5 rounded-lg border text-xs space-y-1 ${recMeta.cls}`}>
          <div className="font-bold flex items-center justify-between gap-2">
            <span>{recMeta.label}</span>
            <span className="font-mono text-[11px] uppercase">Action : {reconciliation.nextAction}</span>
          </div>
          {reconciliation.conflictReason && <p className="opacity-90">{reconciliation.conflictReason}</p>}
          <p className="text-[11px] opacity-75">Règle : {reconciliation.ruleVersion}</p>
        </div>
      </div>
    </div>
  );
};
