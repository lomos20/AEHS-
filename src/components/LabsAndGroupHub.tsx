import React, { useState, useEffect } from 'react';
import {
  FlaskConical,
  Languages,
  FileEdit,
  Users,
  Compass,
  Send,
  CheckCircle2,
  Volume2,
  ShieldCheck,
  Briefcase,
  Layers,
  Wrench,
} from 'lucide-react';
import { VirtualLifeState } from '../types/virtualLife';
import { ACADEMIC_STAGES } from '../data/curriculumData';
import { VoiceMicButton } from './VoiceMicButton';
import { speakText, isSpeechSupported } from '../utils/speech';
import {
  AEHS_TWELVE_LABS,
  CYBER_RANGE_SCENARIOS,
  VIRTUAL_WORLD_ROLES,
} from '../data/labsAndCyberData';
import { ActiveExerciseWorkbench } from './ActiveExerciseWorkbench';

export type LabTab =
  | 'sciences'
  | 'langues'
  | 'communication_pro'
  | 'groupe_ia'
  | 'app'
  | '12_labs'
  | 'cyberrange'
  | 'exercices_actifs'
  | 'monde_pro'
  | 'recherche_infinie';

interface LabsAndGroupHubProps {
  life: VirtualLifeState;
  initialTab?: LabTab;
  onRewardCoins: (amount: number, reason: string) => void;
  onRequestIdToken?: () => Promise<string | null>;
}

export const LabsAndGroupHub: React.FC<LabsAndGroupHubProps> = ({
  life,
  initialTab,
  onRewardCoins,
  onRequestIdToken,
}) => {
  const [activeTab, setActiveTab] = useState<LabTab>(initialTab || 'sciences');
  const [subTopic, setSubTopic] = useState('Algorithmique & Logique Décisionnelle');
  const [submission, setSubmission] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [loading, setLoading] = useState(false);

  const [labResult, setLabResult] = useState<{
    scoreOn20: number;
    feedback: string;
    correctedOrModelText: string;
    keyTakeaways: string[];
  } | null>(null);

  // Group work AI state
  const [groupTopic, setGroupTopic] = useState(
    'Plan bancable d’une unité agro-industrielle conforme OHADA à Kinshasa'
  );
  const [learnerRole, setLearnerRole] = useState('Directeur(trice) de Projet');
  const [groupContribution, setGroupContribution] = useState('');
  const [groupResult, setGroupResult] = useState<{
    teammates: Array<{ agentName: string; reaction: string }>;
    teamDeliverableSynthesis: string;
    individualScore: number;
    teamScore: number;
    nextQuestionForUser: string;
  } | null>(null);

  const [selectedLabId, setSelectedLabId] = useState<string>(AEHS_TWELVE_LABS[0].id);
  const [selectedCyberId, setSelectedCyberId] = useState<string>(CYBER_RANGE_SCENARIOS[0].id);
  const [cyberChoice, setCyberChoice] = useState<number | null>(null);
  const [cyberReport, setCyberReport] = useState('');
  const [cyberFeedback, setCyberFeedback] = useState<string | null>(null);

  const [selectedRoleId, setSelectedRoleId] = useState<string>(VIRTUAL_WORLD_ROLES[1].id);
  const [worldDeliverable, setWorldDeliverable] = useState('');
  const [worldFeedback, setWorldFeedback] = useState<string | null>(null);

  const currentStage =
    ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];

  const handleTabChange = (tab: LabTab) => {
    setActiveTab(tab);
    setLabResult(null);
    if (tab === 'sciences') setSubTopic('Algorithmique, Probabilités & Cybersécurité');
    if (tab === 'langues') setSubTopic('Anglais des Affaires & Finance (EN Business)');
    if (tab === 'communication_pro') setSubTopic('Rapport d’Audit Exécutif & Lettre Formelle');
    if (tab === 'app') setSubTopic('Cas Interdisciplinaire : Compta + Fiscalité DGI + Droit OHADA');
  };

  const [infiniteLabs, setInfiniteLabs] = useState<Array<Record<string, any>>>([]);
  const [researchProjects, setResearchProjects] = useState<Array<Record<string, any>>>([]);
  const [selectedInfiniteLabId, setSelectedInfiniteLabId] = useState('lab_eco_fin');
  const [newDomainTitle, setNewDomainTitle] = useState('');
  const [newDomainDesc, setNewDomainDesc] = useState('');
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjProblem, setNewProjProblem] = useState('');
  const [newProjMode, setNewProjMode] = useState<'individuel' | 'collectif'>('individuel');
  const [ethicsIp, setEthicsIp] = useState(false);
  const [ethicsCit, setEthicsCit] = useState(false);
  const [ethicsConsent, setEthicsConsent] = useState(false);
  const [ethicsRepro, setEthicsRepro] = useState(false);
  const [researchNotice, setResearchNotice] = useState<string | null>(null);

  const loadInfiniteLabs = async () => {
    try {
      const r = await fetch('/api/labs/overview', { cache: 'no-store' });
      const d = await r.json();
      if (d?.success) {
        setInfiniteLabs(Array.isArray(d.labs) ? d.labs : []);
        setResearchProjects(Array.isArray(d.projects) ? d.projects : []);
      }
    } catch {}
  };

  useEffect(() => {
    void loadInfiniteLabs();
  }, []);

  useEffect(() => {
    if (initialTab) {
      handleTabChange(initialTab);
    }
  }, [initialTab]);

  const handleSubmitLab = async () => {
    if (!submission.trim()) return;
    setLoading(true);
    try {
      const resp = await fetch('/api/lab-interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          labType: activeTab,
          subTopic,
          learnerName: life.learnerName,
          age: life.age,
          submission,
        }),
      });
      const data = await resp.json();
      if (data.success) {
        setLabResult({
          scoreOn20: data.scoreOn20,
          feedback: data.feedback,
          correctedOrModelText: data.correctedOrModelText,
          keyTakeaways: data.keyTakeaways || [],
        });
        if (data.scoreOn20 >= 14) {
          onRewardCoins(15, `Atelier validé en laboratoire (${subTopic})`);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitGroupWork = async () => {
    if (!groupContribution.trim()) return;
    setLoading(true);
    try {
      const resp = await fetch('/api/group-work-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerName: life.learnerName,
          stageTitle: currentStage.title,
          topic: groupTopic,
          learnerRole,
          userContribution: groupContribution,
        }),
      });
      const data = await resp.json();
      if (data.success) {
        setGroupResult(data);
        if (data.individualScore >= 14) {
          onRewardCoins(20, `Travail de Groupe IA validé (${data.individualScore}/20)`);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const tabOptions: Array<{ id: LabTab; label: string; icon: React.ReactNode }> = [
    { id: 'sciences', label: 'Sciences & Tech', icon: <FlaskConical className="w-3.5 h-3.5" /> },
    { id: '12_labs', label: '12 Laboratoires', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'exercices_actifs', label: 'Exercices Actifs', icon: <Wrench className="w-3.5 h-3.5" /> },
    { id: 'cyberrange', label: 'CyberRange (Défensif)', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'monde_pro', label: 'Monde Pro (11 Rôles)', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { id: 'langues', label: 'Langues (FR/EN/LN/Lokele)', icon: <Languages className="w-3.5 h-3.5" /> },
    { id: 'communication_pro', label: 'Communication Pro', icon: <FileEdit className="w-3.5 h-3.5" /> },
    { id: 'groupe_ia', label: 'Travail de Groupe IA', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'app', label: 'Cas APP', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'recherche_infinie', label: 'Infinite Research Labs', icon: <FlaskConical className="w-3.5 h-3.5" /> },
  ];

  const subTopicChoices: Record<'sciences' | 'langues' | 'communication_pro' | 'app', string[]> = {
    sciences: [
      'Algorithmique, Probabilités & Cybersécurité',
      'Mathématiques Appliquées & Statistiques',
      'Science des Données & Modélisation IA',
    ],
    langues: [
      'Français Académique & Synthèse Juridique',
      'Anglais des Affaires & Finance (EN Business)',
      'Lingala Professionnel & Relation Client RDC',
      'Lokele Culturel & Patrimoine Linguistique',
    ],
    communication_pro: [
      'Rapport d’Audit Exécutif & Lettre Formelle',
      'Procès-Verbal de Conseil d’Administration',
      'Discours Stratégique & Note de Synthèse',
    ],
    app: [
      'Cas Interdisciplinaire : Compta + Fiscalité DGI + Droit OHADA',
      'Audit de Crise de Trésorerie (PME Lubumbashi)',
      'Plan Export ZLECAf & Conformité Douanière',
    ],
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6 space-y-4">
        <div>
          <p className="text-xs font-medium text-[#1877F2] dark:text-[#4599FF]">
            Pratique Transversale · 3 Coéquipiers IA · Langues & Sciences
          </p>
          <h2 className="text-2xl font-bold text-[#050505] dark:text-[#E4E6EB] mt-1">
            Laboratoires Pratiques & Travail de Groupe IA
          </h2>
          <p className="text-sm text-[#65676B] dark:text-[#B0B3B8] mt-1">
            Entraînez-vous aux sciences, aux langues (FR, EN, Lingala, Lokele), à la rédaction professionnelle, aux problèmes interdisciplinaires (APP) et collaborez avec 3 agents IA experts.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-xl w-fit">
          {tabOptions.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleTabChange(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-[#1877F2] text-white shadow-sm'
                  : 'text-[#65676B] dark:text-[#B0B3B8] hover:text-[#050505] dark:hover:text-white'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'recherche_infinie' ? (
        <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6 space-y-5 text-xs">
          <div>
            <div className="text-xs font-bold uppercase text-[#1877F2] dark:text-[#4599FF]">
              Chapitre 12 · AEHS Infinite Research Labs (Domaines Ouverts &amp; Revue par les Pairs)
            </div>
            <h3 className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB] mt-0.5">
              Laboratoires de Recherche Évolutifs &amp; Cycle Scientifique en 10 Étapes
            </h3>
            <p className="text-[#65676B] dark:text-[#B0B3B8]">
              Explorez les {infiniteLabs.length || 10} domaines de départ, proposez de nouveaux champs interdisciplinaires et menez des projets individuels ou collectifs. Aucun travail scientifique n’est validé par simple génération IA (Ch. 12.4).
            </p>
          </div>

          {researchNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 font-semibold text-emerald-800 dark:text-emerald-200">
              {researchNotice}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {infiniteLabs.map((lab) => (
              <button
                key={lab.id}
                type="button"
                onClick={() => setSelectedInfiniteLabId(lab.id)}
                className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                  selectedInfiniteLabId === lab.id
                    ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2] font-bold'
                    : 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042]'
                }`}
              >
                <div className="truncate">{lab.title}</div>
                <div className="text-[10px] text-[#65676B] dark:text-[#B0B3B8] truncate">{lab.coordinatorRole}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Propose new interdisciplinary lab */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setResearchNotice(null);
                const token = onRequestIdToken ? await onRequestIdToken() : null;
                if (!token) {
                  setResearchNotice('Connectez-vous avec Google pour créer un laboratoire interdisciplinaire.');
                  return;
                }
                const resp = await fetch('/api/labs/propose-domain', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                  body: JSON.stringify({ title: newDomainTitle.trim(), description: newDomainDesc.trim() }),
                });
                const d = await resp.json();
                if (resp.ok && d.success) {
                  setNewDomainTitle('');
                  setNewDomainDesc('');
                  setResearchNotice(`Nouveau laboratoire « ${d.lab.title} » ouvert.`);
                  await loadInfiniteLabs();
                } else {
                  setResearchNotice(d.error || 'Création refusée.');
                }
              }}
              className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-2.5"
            >
              <div className="font-bold text-sm">Proposer un domaine interdisciplinaire (Ch. 12.1)</div>
              <input
                type="text"
                required
                placeholder="Ex : Économie circulaire & transition énergétique"
                value={newDomainTitle}
                onChange={(e) => setNewDomainTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042]"
              />
              <textarea
                rows={2}
                required
                placeholder="Problématiques, sources et méthodologie attendues..."
                value={newDomainDesc}
                onChange={(e) => setNewDomainDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1877F2] text-white font-bold cursor-pointer"
              >
                Ouvrir le laboratoire
              </button>
            </form>

            {/* Launch research project with Ch. 12.5 ethics checklist */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setResearchNotice(null);
                const token = onRequestIdToken ? await onRequestIdToken() : null;
                if (!token) {
                  setResearchNotice('Connectez-vous avec Google pour lancer un projet de recherche.');
                  return;
                }
                const resp = await fetch('/api/labs/projects', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                  body: JSON.stringify({
                    labId: selectedInfiniteLabId,
                    title: newProjTitle.trim(),
                    problemStatement: newProjProblem.trim(),
                    mode: newProjMode,
                    learnerName: life.learnerName,
                    ethicsChecklist: {
                      ipRespected: ethicsIp,
                      citationsVerified: ethicsCit,
                      consentAndPrivacyChecked: ethicsConsent,
                      humanSubjectsProtocolChecked: true,
                      reproducibilityDocumented: ethicsRepro,
                    },
                  }),
                });
                const d = await resp.json();
                if (resp.ok && d.success) {
                  setNewProjTitle('');
                  setNewProjProblem('');
                  setResearchNotice(`Projet ${d.project.id} enregistré à l’étape « ${d.project.currentStep} ».`);
                  await loadInfiniteLabs();
                } else {
                  setResearchNotice(d.error || 'Soumission refusée.');
                }
              }}
              className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-2.5"
            >
              <div className="font-bold text-sm">Lancer un projet scientifique &amp; Charte éthique (Ch. 12.4–12.5)</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Titre du projet"
                  value={newProjTitle}
                  onChange={(e) => setNewProjTitle(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042]"
                />
                <select
                  value={newProjMode}
                  onChange={(e) => setNewProjMode(e.target.value as 'individuel' | 'collectif')}
                  className="px-3 py-2 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042]"
                >
                  <option value="individuel">Projet individuel</option>
                  <option value="collectif">Projet collectif</option>
                </select>
              </div>
              <textarea
                rows={2}
                required
                placeholder="Problématique scientifique (≥ 15 caractères)"
                value={newProjProblem}
                onChange={(e) => setNewProjProblem(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042]"
              />
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={ethicsIp} onChange={(e) => setEthicsIp(e.target.checked)} />
                  <span>Propriété intellectuelle respectée</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={ethicsCit} onChange={(e) => setEthicsCit(e.target.checked)} />
                  <span>Citations &amp; sources vérifiées</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={ethicsConsent} onChange={(e) => setEthicsConsent(e.target.checked)} />
                  <span>Consentement &amp; données personnelles</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={ethicsRepro} onChange={(e) => setEthicsRepro(e.target.checked)} />
                  <span>Reproductibilité documentée</span>
                </label>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1877F2] text-white font-bold cursor-pointer"
              >
                Créer le projet de recherche
              </button>
            </form>
          </div>

          {researchProjects.length > 0 && (
            <div className="space-y-2">
              <div className="font-bold text-sm">Projets de recherche actifs ({researchProjects.length})</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {researchProjects.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{p.title}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-bold text-[10px]">
                        {p.status} · {p.currentStep}
                      </span>
                    </div>
                    <div className="text-[#65676B] dark:text-[#B0B3B8]">{p.problemStatement}</div>
                    <button
                      type="button"
                      onClick={async () => {
                        const token = onRequestIdToken ? await onRequestIdToken() : null;
                        if (!token) return;
                        const resp = await fetch(`/api/labs/projects/${p.id}/advance`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                          body: JSON.stringify({
                            currentStep: p.currentStep === 'sources' ? 'hypothese' : 'revue_pairs',
                            ethicsChecklist: {
                              ipRespected: ethicsIp || p.ethicsChecklist?.ipRespected,
                              citationsVerified: ethicsCit || p.ethicsChecklist?.citationsVerified,
                              consentAndPrivacyChecked: ethicsConsent || p.ethicsChecklist?.consentAndPrivacyChecked,
                              reproducibilityDocumented: ethicsRepro || p.ethicsChecklist?.reproducibilityDocumented,
                            },
                          }),
                        });
                        const d = await resp.json();
                        setResearchNotice(d.success ? `Projet ${p.id} avancé à ${d.project.currentStep}.` : d.error);
                        await loadInfiniteLabs();
                      }}
                      className="px-3 py-1 rounded-lg bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] font-bold cursor-pointer"
                    >
                      Avancer l’étape du protocole
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : activeTab === '12_labs' ? (() => {
        const currentLab =
          AEHS_TWELVE_LABS.find((l) => l.id === selectedLabId) || AEHS_TWELVE_LABS[0];
        return (
          <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6 space-y-5">
            <div>
              <div className="text-xs font-bold uppercase text-[#1877F2] dark:text-[#4599FF]">
                Chantier 3 · 12 Laboratoires Économiques, Juridiques & Scientifiques
              </div>
              <h3 className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB]">
                Sélectionnez un laboratoire spécialisé
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {AEHS_TWELVE_LABS.map((lab) => (
                <button
                  key={lab.id}
                  type="button"
                  onClick={() => {
                    setSelectedLabId(lab.id);
                    setSubTopic(lab.title);
                  }}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                    currentLab.id === lab.id
                      ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2]'
                      : 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042]'
                  }`}
                >
                  <div className="font-bold text-[#050505] dark:text-[#E4E6EB]">{lab.title}</div>
                  <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] mt-1">
                    {lab.subtopics.slice(0, 3).join(' · ')}
                  </div>
                </button>
              ))}
            </div>
            <div className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-2 text-xs">
              <div className="font-bold text-[#1877F2] dark:text-[#4599FF]">
                Brief du Laboratoire · {currentLab.title}
              </div>
              <p className="text-[#050505] dark:text-[#E4E6EB]">{currentLab.sampleBrief}</p>
              <p className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
                <strong>Règle déterministe :</strong> {currentLab.deterministicCheckHint}
              </p>
            </div>
            <textarea
              rows={4}
              value={submission}
              onChange={(e) => setSubmission(e.target.value)}
              placeholder="Rédigez votre résolution chiffrée et argumentée pour ce laboratoire..."
              className="w-full p-3 text-sm rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#18191A] text-[#050505] dark:text-[#E4E6EB]"
            />
            <button
              type="button"
              disabled={loading || !submission.trim()}
              onClick={handleSubmitLab}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {loading ? 'Évaluation...' : 'Évaluer dans ce laboratoire'}
            </button>
          </div>
        );
      })() : activeTab === 'exercices_actifs' ? (
        <ActiveExerciseWorkbench defaultMode="journal" onRewardCoins={onRewardCoins} />
      ) : activeTab === 'cyberrange' ? (() => {
        const scenario =
          CYBER_RANGE_SCENARIOS.find((s) => s.id === selectedCyberId) || CYBER_RANGE_SCENARIOS[0];
        return (
          <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold uppercase text-[#1877F2] dark:text-[#4599FF]">
                  AEHS CyberRange · 10 Scénarios Défensifs Isolés (Données 100% Fictives)
                </div>
                <h3 className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB]">
                  Laboratoire de Cybersécurité Défensive & Protection des Données
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] text-xs font-semibold">
                {scenario.difficulty} · Risque {scenario.riskLevel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
              {CYBER_RANGE_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setSelectedCyberId(sc.id);
                    setCyberChoice(null);
                    setCyberFeedback(null);
                  }}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                    scenario.id === sc.id
                      ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2] font-bold'
                      : 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042]'
                  }`}
                >
                  <div className="truncate">{sc.title}</div>
                  <div className="text-[10px] text-[#65676B] dark:text-[#B0B3B8]">{sc.difficulty}</div>
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-2 text-xs">
              <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                {scenario.fictionalNotice} · Âge conseillé : {scenario.minAge}+ ans
              </div>
              <p className="text-sm font-medium text-[#050505] dark:text-[#E4E6EB]">{scenario.situation}</p>
              <ul className="list-disc pl-5 text-[#65676B] dark:text-[#B0B3B8] space-y-1">
                {scenario.clues.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-bold">Identifiez la cause probable de l’incident :</div>
              {scenario.causeOptions.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCyberChoice(idx)}
                  className={`w-full p-3 rounded-xl border text-left cursor-pointer ${
                    cyberChoice === idx
                      ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2] font-semibold'
                      : 'bg-white dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="font-bold block">Votre rapport d’incident & mesures correctives :</label>
              <textarea
                rows={3}
                value={cyberReport}
                onChange={(e) => setCyberReport(e.target.value)}
                placeholder={`Intégrez ces éléments : ${scenario.reportChecklist.join(', ')}...`}
                className="w-full p-3 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#18191A]"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (cyberChoice === null) {
                  setCyberFeedback('Sélectionnez d’abord une cause probable.');
                  return;
                }
                const rightCause = cyberChoice === scenario.correctCauseIndex;
                const reportOk = cyberReport.trim().length >= 30;
                if (rightCause && reportOk) {
                  setCyberFeedback(
                    `Incident maîtrisé ! Action de référence : ${scenario.recommendedAction}`
                  );
                  onRewardCoins?.(15, `CyberRange validé : ${scenario.title}`);
                } else {
                  setCyberFeedback(
                    rightCause
                      ? 'Cause exacte, mais complétez votre rapport d’incident défensif (au moins 30 caractères).'
                      : 'Cause inexacte. Réexaminez les indices du journal fictif.'
                  );
                }
              }}
              className="px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold cursor-pointer"
            >
              Valider la réponse défensive
            </button>
            {cyberFeedback && (
              <div className="p-3 rounded-xl bg-[#E7F3FF] dark:bg-[#263951] border border-[#1877F2]/40 text-xs">
                {cyberFeedback}
              </div>
            )}
          </div>
        );
      })() : activeTab === 'monde_pro' ? (() => {
        const role =
          VIRTUAL_WORLD_ROLES.find((r) => r.id === selectedRoleId) || VIRTUAL_WORLD_ROLES[0];
        return (
          <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6 space-y-5">
            <div>
              <div className="text-xs font-bold uppercase text-[#1877F2] dark:text-[#4599FF]">
                Chantier 9 · Monde Professionnel Virtuel (11 Postes avec Collègues & DG IA)
              </div>
              <h3 className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB]">
                Incarnez un poste réel face à vos collègues et clients IA
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {VIRTUAL_WORLD_ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setSelectedRoleId(r.id);
                    setWorldFeedback(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    role.id === r.id
                      ? 'bg-[#1877F2] text-white border-[#1877F2]'
                      : 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042]'
                  }`}
                >
                  {r.title}
                </button>
              ))}
            </div>
            <div className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-3 text-xs">
              <div className="font-bold text-[#1877F2] dark:text-[#4599FF]">
                {role.title} · {role.department}
              </div>
              <p className="text-sm text-[#050505] dark:text-[#E4E6EB]">{role.missionBrief}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <div className="font-bold mb-1">Dossier transmis :</div>
                  <ul className="list-disc pl-4 text-[#65676B] dark:text-[#B0B3B8]">
                    {role.documentsProvided.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-bold mb-1">Collègues & Superviseurs IA :</div>
                  <ul className="space-y-1 text-[#65676B] dark:text-[#B0B3B8]">
                    {role.aiColleagues.map((col) => (
                      <li key={col.name}>
                        <strong>{col.name}</strong> ({col.role}) : {col.stance}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              <label className="font-bold block">{role.deliverablePrompt}</label>
              <textarea
                rows={4}
                value={worldDeliverable}
                onChange={(e) => setWorldDeliverable(e.target.value)}
                placeholder="Rédigez votre livrable professionnel (chiffres, conformité, décisions)..."
                className="w-full p-3 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#18191A]"
              />
              <button
                type="button"
                onClick={() => {
                  const len = worldDeliverable.trim().length;
                  if (len < 40) {
                    setWorldFeedback('Livrable insuffisant : fournissez une analyse structurée d’au moins 40 caractères.');
                    return;
                  }
                  setWorldFeedback(
                    `Livrable transmis au comité (${role.aiColleagues.map((c) => c.name).join(', ')}). Critères contrôlés : ${role.evaluationCriteria.join(' · ')}.`
                  );
                  onRewardCoins?.(20, `Mission poste ${role.title} soumise`);
                }}
                className="px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold cursor-pointer"
              >
                Soumettre le livrable au comité IA
              </button>
              {worldFeedback && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-400 text-emerald-900 dark:text-emerald-200">
                  {worldFeedback}
                </div>
              )}
            </div>
          </div>
        );
      })() : activeTab === 'groupe_ia' ? (
        <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6 space-y-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Travail de Groupe IA : Vous + 3 Experts IA Spécialisés
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Vous pilotez l’équipe avec l’Analyste Financier IA, le Juriste OHADA IA et le Stratège Marché IA. Double évaluation : votre apport individuel et le livrable collectif.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Projet collectif à livrer
              </label>
              <input
                type="text"
                value={groupTopic}
                onChange={(e) => setGroupTopic(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Votre rôle dans l’équipe
              </label>
              <input
                type="text"
                value={learnerRole}
                onChange={(e) => setLearnerRole(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Votre proposition ou arbitrage à soumettre à vos 3 coéquipiers IA
            </label>
            <textarea
              rows={4}
              value={groupContribution}
              onChange={(e) => setGroupContribution(e.target.value)}
              placeholder="Ex : Je propose un capital de départ de 25 M CDF en SARL, une marge cible de 28% et un paiement fournisseurs à 45 jours..."
              className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={loading || !groupContribution.trim()}
              onClick={handleSubmitGroupWork}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-60 text-white text-sm font-semibold"
            >
              <Send className="w-4 h-4" />
              {loading ? 'Débat des 3 coéquipiers IA...' : 'Partager avec l’équipe IA'}
            </button>
            <VoiceMicButton
              lang={life.accessibilityPrefs?.preferredLanguage || 'fr'}
              label="Dicter ma proposition"
              onError={(m) => setVoiceError(m)}
              onTranscript={(spoken) => {
                setVoiceError('');
                setGroupContribution((prev) => (prev ? `${prev} ${spoken}` : spoken));
              }}
            />
          </div>
          {voiceError && <p className="text-xs text-rose-600 dark:text-rose-400">{voiceError}</p>}

          {groupResult && (
            <div className="space-y-4 pt-4 border-t border-[#E4E6EB] dark:border-[#3E4042]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042]">
                  <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Note Individuelle</div>
                  <div className="text-xl font-bold text-[#1877F2] dark:text-[#4599FF] tabular-nums">
                    {groupResult.individualScore} / 20
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042]">
                  <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Note Livrable Équipe</div>
                  <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {groupResult.teamScore} / 20
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {groupResult.teammates.map((tm, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A] space-y-1.5"
                  >
                    <div className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">{tm.agentName}</div>
                    <p className="text-xs text-[#050505] dark:text-[#E4E6EB] leading-relaxed">{tm.reaction}</p>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] space-y-1.5">
                <div className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
                  Synthèse du Livrable Commun
                </div>
                <p className="text-sm text-[#050505] dark:text-[#E4E6EB]">{groupResult.teamDeliverableSynthesis}</p>
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 pt-1">
                  Relance de l’équipe : {groupResult.nextQuestionForUser}
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Atelier / Spécialité du laboratoire
            </label>
            <select
              value={subTopic}
              onChange={(e) => setSubTopic(e.target.value)}
              className="w-full md:w-1/2 px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              {subTopicChoices[activeTab].map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Rédigez votre réponse, algorithme, traduction, lettre professionnelle ou solution APP
            </label>
            <textarea
              rows={5}
              value={submission}
              onChange={(e) => setSubmission(e.target.value)}
              placeholder={
                activeTab === 'langues'
                  ? 'Écrivez une phrase ou un paragraphe (en Français, Anglais Business, Lingala ou Lokele) pour correction et enrichissement...'
                  : activeTab === 'communication_pro'
                  ? 'Rédigez un courrier officiel, un extrait de PV ou une recommandation d’audit...'
                  : 'Exposez votre raisonnement étape par étape, calculs ou pseudocode...'
              }
              className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={loading || !submission.trim()}
              onClick={handleSubmitLab}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-60 text-white text-sm font-semibold"
            >
              <Send className="w-4 h-4" />
              {loading ? 'Évaluation experte en cours...' : 'Soumettre au superviseur IA'}
            </button>
            <VoiceMicButton
              lang={activeTab === 'langues' && subTopic.toLowerCase().includes('anglais') ? 'en' : 'fr'}
              label="Dicter au micro"
              onError={(m) => setVoiceError(m)}
              onTranscript={(spoken) => {
                setVoiceError('');
                setSubmission((prev) => (prev ? `${prev} ${spoken}` : spoken));
              }}
            />
          </div>
          {voiceError && <p className="text-xs text-rose-600 dark:text-rose-400">{voiceError}</p>}

          {labResult && (
            <div className="p-5 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A] space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" /> Retour du Superviseur IA
                </span>
                <div className="flex items-center gap-3">
                  {isSpeechSupported() && (
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          `${labResult.feedback}. ${labResult.correctedOrModelText}`,
                          {
                            lang:
                              activeTab === 'langues' && subTopic.toLowerCase().includes('anglais')
                                ? 'en'
                                : 'fr',
                          }
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1877F2] dark:text-[#4599FF] hover:underline cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Écouter</span>
                    </button>
                  )}
                  <span className="font-mono text-sm font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums">
                    {labResult.scoreOn20} / 20
                  </span>
                </div>
              </div>
              <p className="text-sm text-[#050505] dark:text-[#E4E6EB]">{labResult.feedback}</p>
              <div className="p-3 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] space-y-1">
                <div className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">
                  Version Corrigée / Modèle de Référence
                </div>
                <p className="text-xs text-[#050505] dark:text-[#E4E6EB] whitespace-pre-wrap leading-relaxed">
                  {labResult.correctedOrModelText}
                </p>
              </div>
              {labResult.keyTakeaways.length > 0 && (
                <ul className="list-disc pl-5 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                  {labResult.keyTakeaways.map((k, idx) => (
                    <li key={idx}>{k}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
