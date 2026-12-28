import React, { useEffect, useMemo, useState } from 'react';
import {
  Send,
  Bot,
  User,
  HelpCircle,
  GraduationCap,
  ShieldCheck,
  Volume2,
  AlertTriangle,
  Calendar,
  Sparkles,
  Target,
  Mic,
  BookOpen,
} from 'lucide-react';
import { VirtualLifeState } from '../types/virtualLife';
import { AcademicStage } from '../data/curriculumData';
import { VoiceMicButton } from './VoiceMicButton';
import { speakText, isSpeechSupported } from '../utils/speech';
import { InteractiveItemV2Card } from './InteractiveItemV2Card';
import { ItemV2 } from '../engine/assessmentEngineV2';
import { PositionBag } from '../engine/seededRandom';
import {
  diagnoseErrorPatterns,
  loadErrorAttemptsLocal,
  TutorModeId,
} from '../utils/tutorDiagnostics';
import {
  fetchRecentChatHistory,
  retrieveRelevantChatContext,
  saveChatHistoryTurn,
} from '../utils/learnerRecordSync';
import { AI_SPECIALIST_PROFILES } from '../config/aiSpecialistProfiles';
import {
  enqueueOfflineAiTask,
  listOfflineAiTasks,
  OfflineAiTask,
  removeOfflineAiTask,
} from '../utils/offlineCache';
import {
  buildChatStorageKey,
  clearChatThread,
  loadSavedChatThread,
  saveChatThread,
} from '../utils/chatAutoSave';

interface AiCoachTabProps {
  life: VirtualLifeState;
  currentStage: AcademicStage;
  onRewardCoins?: (amount: number, reason: string) => void;
}

interface ChatMessage {
  sender: 'ai' | 'user';
  personaLabel?: string;
  text: string;
  time: string;
  reasoning?: string;
  sources?: string[];
  transmettreScore?: number | null;
}

interface TutorModeResult {
  mode: TutorModeId;
  title: string;
  summary: string;
  offlineStaticFallback?: boolean;
  blocks?: Array<{ heading: string; content: string }>;
  items?: ItemV2[];
}

const TUTOR_DIAGNOSTIC_MODES: Array<{
  id: TutorModeId;
  label: string;
  shortDesc: string;
}> = [
  { id: 'explain_differently', label: 'Explique-moi autrement', shortDesc: 'Image, analogie, pas à pas' },
  { id: 'why_wrong', label: 'Pourquoi ma réponse est fausse ?', shortDesc: 'Diagnostic ciblé' },
  { id: 'plan_7_days', label: 'Plan de révision 7 jours', shortDesc: 'Calendrier selon erreurs' },
  { id: 'custom_mock_exam', label: 'Examen blanc personnalisé', shortDesc: 'Banque pondérée' },
  { id: 'eloquence_coach', label: 'Coach d’éloquence', shortDesc: 'Voix & posture MediaPipe' },
  { id: 'drill_error', label: 'Entraîne-moi sur l’erreur', shortDesc: '5 exos < 10 min' },
];

const PROFESSOR_PERSONAS = [
  { id: 'clarisse', label: 'Maîtresse Clarisse (Maternelle)' },
  { id: 'mentor', label: 'Mentor Primaire' },
  { id: 'coach', label: 'Coach Secondaire' },
  { id: 'prof_finance', label: 'Prof. Finance & Marchés' },
  { id: 'prof_compta', label: 'Prof. SYSCOHADA' },
  { id: 'prof_droit', label: 'Prof. Droit OHADA & DGI' },
  { id: 'prof_eco', label: 'Prof. Économie & État' },
  { id: 'prof_sciences', label: 'Prof. Sciences, Maths & IA' },
  { id: 'assesseur_carriere', label: 'Assesseur Carrière' },
];

export const AiCoachTab: React.FC<AiCoachTabProps> = ({
  life,
  currentStage,
  onRewardCoins,
}) => {
  const defaultPersona =
    currentStage.category === 'maternelle'
      ? 'clarisse'
      : currentStage.category === 'primaire'
      ? 'mentor'
      : currentStage.category === 'secondaire'
      ? 'coach'
      : currentStage.category === 'carriere'
      ? 'assesseur_carriere'
      : 'prof_finance';

  const [personaId, setPersonaId] = useState(defaultPersona);
  const [mode, setMode] = useState<'ask' | 'transmettre'>('ask');
  const [socraticStrict, setSocraticStrict] = useState(true);
  const [selectedCourseName, setSelectedCourseName] = useState(
    currentStage.courses[0]?.name || 'Programme général'
  );
  const [expandedExplainIdx, setExpandedExplainIdx] = useState<number | null>(null);

  const buildWelcomeMessage = (pid: string): ChatMessage => ({
    sender: 'ai',
    personaLabel:
      pid === 'clarisse' ? 'Madame Clarisse · Maîtresse IA' : 'Conseil des Professeurs IA AEHS',
    text:
      pid === 'clarisse'
        ? `Bonjour ${life.learnerName} ! Je suis Madame Clarisse. Toutes nos discussions sont sauvegardées automatiquement pour ne rien perdre. Quelle notion veux-tu explorer aujourd’hui ?`
        : `Bonjour ${life.learnerName} ! Choisissez un mode de diagnostic ci-dessous ou posez une question à votre professeur spécialisé. En mode « Transmettre à l’IA » (Étape 4 AEHS), expliquez une notion avec vos mots pour prouver votre maîtrise.`,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    reasoning: 'Accueil calibré selon le LevelProfile du palier actif.',
    sources: [`Programme AEHS — ${currentStage.title}`],
  });

  const activeThreadStorageKey = buildChatStorageKey(
    life.learnerName || 'guest',
    `aicoach_${currentStage.id}_${personaId}`
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = loadSavedChatThread<ChatMessage>(
      buildChatStorageKey(life.learnerName || 'guest', `aicoach_${currentStage.id}_${defaultPersona}`)
    );
    return saved && saved.messages.length > 0 ? saved.messages : [buildWelcomeMessage(defaultPersona)];
  });
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<number | null>(null);
  const [inputQuery, setInputQuery] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingAiQueue, setPendingAiQueue] = useState<OfflineAiTask[]>([]);
  const [replayingQueue, setReplayingQueue] = useState(false);

  // Restore saved thread immediately whenever the user switches persona (e.g. Madame Clarisse) or stage
  useEffect(() => {
    const saved = loadSavedChatThread<ChatMessage>(activeThreadStorageKey);
    if (saved && saved.messages.length > 0) {
      setMessages(saved.messages);
      setLastAutoSavedAt(saved.savedAtMs);
      return;
    }
    setMessages([buildWelcomeMessage(personaId)]);
    setLastAutoSavedAt(null);
  }, [activeThreadStorageKey]);

  // Auto-save every single message change immediately to localStorage
  useEffect(() => {
    if (!messages || messages.length === 0) return;
    const savedAt = saveChatThread(activeThreadStorageKey, messages, 60);
    if (savedAt) setLastAutoSavedAt(savedAt);
  }, [activeThreadStorageKey, messages]);

  // Also hydrate remote turns when authenticated and local thread only has the welcome message
  useEffect(() => {
    let active = true;
    void fetchRecentChatHistory(24).then((turns) => {
      if (!active || turns.length === 0) return;
      const expectedThreadId = `professor_${currentStage.id}_${personaId}`;
      const relevant = turns
        .filter((t) => t.channel === 'professor' && (!t.threadId || t.threadId === expectedThreadId))
        .slice(0, 12)
        .reverse();
      if (relevant.length === 0) return;
      setMessages((prev) => {
        if (prev.length > 1) return prev;
        const restored: ChatMessage[] = relevant.map((t) => ({
          sender: t.role === 'user' ? 'user' : 'ai',
          personaLabel: t.role === 'assistant' ? 'Mémoire Professeur IA AEHS' : undefined,
          text: t.content,
          time: new Date(t.createdAtIso).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        }));
        return [...prev, ...restored];
      });
    });
    return () => {
      active = false;
    };
  }, [currentStage.id, personaId]);

  const refreshPendingAiQueue = async () => {
    const items = await listOfflineAiTasks();
    setPendingAiQueue(items);
    return items;
  };

  const replayOfflineAiQueue = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const queued = await listOfflineAiTasks();
    if (queued.length === 0) {
      setPendingAiQueue([]);
      return;
    }
    setReplayingQueue(true);
    try {
      for (const task of queued) {
        try {
          const res = await fetch('/api/professor-chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              personaId: task.personaId,
              mode: task.mode,
              learnerName: life.learnerName,
              age: life.age,
              stageTitle: task.stageTitle,
              courseName: task.courseName,
              message: task.message,
              history: [],
              socraticStrict: true,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.success && data.reply) {
            await removeOfflineAiTask(task.id);
            setMessages((prev) => [
              ...prev,
              {
                sender: 'ai',
                personaLabel: `${data.personaLabel || 'Professeur IA AEHS'} · File hors-ligne traitée`,
                text: `Question différée (${task.courseName}) : « ${task.message.slice(0, 80)} »\n\n${data.reply}`,
                reasoning: data.reasoning,
                sources: data.sources || [],
                transmettreScore: data.transmettreScore,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ]);
          }
        } catch {
          break;
        }
      }
      await refreshPendingAiQueue();
    } finally {
      setReplayingQueue(false);
    }
  };

  useEffect(() => {
    void refreshPendingAiQueue().then((items) => {
      if (items.length > 0 && (typeof navigator === 'undefined' || navigator.onLine)) {
        void replayOfflineAiQueue();
      }
    });
    const onOnline = () => {
      void replayOfflineAiQueue();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [examDateIso, setExamDateIso] = useState<string>(() =>
    new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)
  );
  const [activeDiagnosticMode, setActiveDiagnosticMode] = useState<TutorModeId | null>(null);
  const [tutorModeLoading, setTutorModeLoading] = useState(false);
  const [tutorModeResult, setTutorModeResult] = useState<TutorModeResult | null>(null);

  const preferredLang = life.accessibilityPrefs?.preferredLanguage || 'fr';

  const recentAttempts = useMemo(() => loadErrorAttemptsLocal(), [messages.length, tutorModeResult]);
  const diagnosedClusters = useMemo(
    () => diagnoseErrorPatterns(recentAttempts),
    [recentAttempts]
  );
  const remediationAlerts = useMemo(
    () => diagnosedClusters.filter((c) => c.remediationAlert),
    [diagnosedClusters]
  );
  const positionBag = useMemo(() => new PositionBag(), [tutorModeResult?.title]);

  const promptSuggestions =
    mode === 'transmettre'
      ? [
          `Voici mon explication claire du cours ${selectedCourseName} : ...`,
          'Je vais vous expliquer la différence entre FRNG, BFR et Trésorerie Nette avec un exemple...',
        ]
      : [
          `Explique-moi le point le plus important de ${selectedCourseName}`,
          'Quels pièges réglementaires éviter sur ce chapitre ?',
          'Donne-moi un cas pratique inspiré d’une PME à Kinshasa',
        ];

  const handleRunTutorMode = async (modeId: TutorModeId) => {
    setActiveDiagnosticMode(modeId);
    setTutorModeLoading(true);
    const topCluster = diagnosedClusters[0];
    try {
      const res = await fetch('/api/tutor/mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: modeId,
          levelId: currentStage.id,
          learnerAge: life.age,
          courseName: selectedCourseName,
          misconceptionId: topCluster?.misconceptionId || 'CONCEPT_CONFUSION_VOISINE',
          message: inputQuery.trim() || selectedCourseName,
          examDateIso,
          attempts: recentAttempts.slice(0, 50),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTutorModeResult({
          mode: modeId,
          title: data.title,
          summary: data.summary,
          offlineStaticFallback: Boolean(data.offlineStaticFallback),
          blocks: Array.isArray(data.blocks) ? data.blocks : undefined,
          items: Array.isArray(data.items) ? data.items : undefined,
        });
      }
    } catch {
      setTutorModeResult({
        mode: modeId,
        title: 'Mode hors-ligne vérifié',
        summary: 'Connexion serveur indisponible : appui sur les règles vérifiées du programme.',
        offlineStaticFallback: true,
        blocks: [
          {
            heading: 'Repli pédagogique hors-ligne',
            content:
              topCluster?.meta.remediationRule ||
              'Relisez les encadrés « Pièges d’examen » de la séance active avant de reprendre les exercices.',
          },
        ],
      });
    } finally {
      setTutorModeLoading(false);
    }
  };

  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      sender: 'user',
      text: textToSend.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const cleanMessage = textToSend.trim();
    const threadId = `professor_${currentStage.id}_${personaId}`;

    setMessages((prev) => [...prev, userMsg]);
    if (!queryText) setInputQuery('');
    setLoading(true);

    void saveChatHistoryTurn({
      threadId,
      role: 'user',
      channel: 'professor',
      content: cleanMessage,
      modality: 'text',
    });

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      await enqueueOfflineAiTask({
        id: `aiq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        personaId,
        mode,
        stageTitle: currentStage.title,
        courseName: selectedCourseName,
        message: cleanMessage,
        createdAtMs: Date.now(),
      });
      await refreshPendingAiQueue();
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          personaLabel: 'File d’attente Hors-Ligne AEHS',
          text: `Vous êtes hors connexion : votre question sur « ${selectedCourseName} » est enregistrée dans la file d’attente IA. Elle sera traitée automatiquement dès le retour du réseau.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setLoading(false);
      return;
    }

    try {
      const relevantPast = retrieveRelevantChatContext(cleanMessage, 4).map((t) => ({
        role: t.role === 'user' ? 'user' : 'model',
        text: t.content,
      }));
      const liveRecent = messages.slice(-6).map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.text,
      }));
      const history = [...relevantPast, ...liveRecent].slice(-8);

      const res = await fetch('/api/professor-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personaId,
          mode,
          learnerName: life.learnerName,
          age: life.age,
          stageTitle: currentStage.title,
          courseName: selectedCourseName,
          message: cleanMessage,
          history,
          socraticStrict,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'ai',
            personaLabel: data.personaLabel,
            text: data.reply,
            reasoning: data.reasoning,
            sources: data.sources || [],
            transmettreScore: data.transmettreScore,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        void saveChatHistoryTurn({
          threadId,
          role: 'assistant',
          channel: 'professor',
          content: String(data.reply),
          modality: 'text',
        });
        if (mode === 'transmettre' && data.transmettreValidated && onRewardCoins) {
          onRewardCoins(15, `Méthode AEHS Étape 4 — Transmission validée (${data.transmettreScore}/20)`);
        }
      } else {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'ai',
            personaLabel: 'Service IA en temps réel',
            text:
              data.error ||
              `Erreur serveur (${res.status}) : impossible d’obtenir une réponse raisonnée de l’IA pour le moment. Réessayez dans un instant.`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } catch {
      await enqueueOfflineAiTask({
        id: `aiq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        personaId,
        mode,
        stageTitle: currentStage.title,
        courseName: selectedCourseName,
        message: cleanMessage,
        createdAtMs: Date.now(),
      });
      await refreshPendingAiQueue();
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          personaLabel: 'File d’attente Hors-Ligne AEHS',
          text: `Réseau instable : votre question sur « ${selectedCourseName} » a été ajoutée à la file hors-ligne pour envoi automatique dès reconnexion.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0F4C81] dark:text-[#38BDF8]">
              9 Professeurs Spécialisés · Diagnostic d’Erreurs · Rattrapage Vérifié
            </p>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-1">
              4 familles spécialisées : {AI_SPECIALIST_PROFILES.map((profile) => profile.label).join(' · ')}
            </p>
            <h1 className="text-2xl font-bold font-display text-[#0F172A] dark:text-[#F1F5F9] mt-1">
              Tuteur IA Diagnostic & Collège des Professeurs
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
              Calibré pour {life.learnerName} ({life.age} ans · {currentStage.title}). Posez vos questions, analysez vos erreurs ou générez un rattrapage ciblé.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EFF3F8] dark:bg-[#182235] rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setMode('ask')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                mode === 'ask'
                  ? 'bg-white dark:bg-[#111927] text-[#0F4C81] dark:text-[#38BDF8] shadow-sm'
                  : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              Poser une question
            </button>
            <button
              type="button"
              onClick={() => setMode('transmettre')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                mode === 'transmettre'
                  ? 'bg-white dark:bg-[#111927] text-[#0F4C81] dark:text-[#38BDF8] shadow-sm'
                  : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              Transmettre à l’IA (AEHS 4)
            </button>
          </div>
        </div>

        {pendingAiQueue.length > 0 && (
          <div className="p-3.5 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[#0F172A] dark:text-[#F1F5F9]">
              <strong>{pendingAiQueue.length}</strong> question{pendingAiQueue.length > 1 ? 's' : ''} IA en attente de réseau dans la file hors-ligne.
            </div>
            <button
              type="button"
              disabled={replayingQueue}
              onClick={() => void replayOfflineAiQueue()}
              className="px-3 py-1.5 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {replayingQueue ? 'Synchronisation...' : 'Envoyer maintenant'}
            </button>
          </div>
        )}

        {/* 14-day misconception alert banner (>= 3 errors) */}
        {remediationAlerts.length > 0 && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 dark:text-amber-100 space-y-0.5">
                <div className="font-bold">
                  Alerte remédiation (14 jours) : {remediationAlerts[0].count} erreurs détectées sur « {remediationAlerts[0].meta.label} »
                </div>
                <div>{remediationAlerts[0].meta.remediationRule}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleRunTutorMode('drill_error')}
              className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              Lancer 5 exos de rattrapage
            </button>
          </div>
        )}

        {/* 6 Diagnostic Tutor Modes */}
        <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
              <span>6 Modes du Tuteur IA Personnalisé</span>
            </span>
            <label className="flex items-center gap-1.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
              <Calendar className="w-3.5 h-3.5" />
              <span>Échéance examen :</span>
              <input
                type="date"
                value={examDateIso}
                onChange={(e) => setExamDateIso(e.target.value)}
                className="px-2 py-1 rounded border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] text-[11px]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {TUTOR_DIAGNOSTIC_MODES.map((m) => {
              const active = activeDiagnosticMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={tutorModeLoading}
                  onClick={() => handleRunTutorMode(m.id)}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81]/60 dark:hover:border-[#38BDF8]/60'
                  }`}
                >
                  <div className="text-[11px] font-bold leading-tight">{m.label}</div>
                  <div className="text-[10px] text-[#475569] dark:text-[#94A3B8] mt-1">
                    {m.shortDesc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
              Professeur / Persona IA
            </label>
            <select
              value={personaId}
              onChange={(e) => setPersonaId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {PROFESSOR_PERSONAS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
              Matière ciblée
            </label>
            <select
              value={selectedCourseName}
              onChange={(e) => setSelectedCourseName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {currentStage.courses.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => setSocraticStrict((v) => !v)}
              className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                socraticStrict
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                  : 'border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Mode Socrate Strict : {socraticStrict ? 'Activé' : 'Désactivé'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Diagnostic / Remediation Result Panel */}
      {(tutorModeLoading || tutorModeResult) && (
        <div className="rounded-xl border border-[#BFD9F2] dark:border-[#264366] bg-white dark:bg-[#111927] p-5 space-y-4 shadow-xs">
          {tutorModeLoading ? (
            <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Analyse déterministe et génération validée côté serveur...
            </div>
          ) : tutorModeResult ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9E1EC] dark:border-[#243146] pb-3">
                <div>
                  <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                    {tutorModeResult.mode === 'eloquence_coach' ? (
                      <Mic className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                    ) : tutorModeResult.mode === 'plan_7_days' ? (
                      <Calendar className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                    ) : tutorModeResult.mode === 'drill_error' || tutorModeResult.mode === 'custom_mock_exam' ? (
                      <Target className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                    ) : (
                      <BookOpen className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                    )}
                    <span>{tutorModeResult.title}</span>
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                    {tutorModeResult.summary}
                  </p>
                </div>
                {tutorModeResult.offlineStaticFallback && (
                  <span className="text-[10px] font-semibold px-2 py-1 rounded bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8]">
                    Repli banque statique vérifiée
                  </span>
                )}
              </div>

              {tutorModeResult.blocks && tutorModeResult.blocks.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {tutorModeResult.blocks.map((blk, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235]/60 border border-[#D9E1EC] dark:border-[#243146] space-y-1 text-xs"
                    >
                      <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">{blk.heading}</div>
                      <p className="text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">{blk.content}</p>
                    </div>
                  ))}
                </div>
              )}

              {tutorModeResult.items && tutorModeResult.items.length > 0 && (
                <div className="space-y-4">
                  {tutorModeResult.items.map((item, idx) => (
                    <InteractiveItemV2Card
                      key={`${item.id}_${tutorModeResult.mode}_${idx}`}
                      item={item}
                      learnerId={life.learnerName || 'aehs'}
                      learnerName={life.learnerName}
                      learnerAge={life.age}
                      stageId={currentStage.id}
                      stageOrder={currentStage.order}
                      stageTitle={currentStage.title}
                      stageCategory={currentStage.category}
                      attemptSeed={`${tutorModeResult.mode}_${idx}`}
                      positionBag={positionBag}
                      onScored={(_it, res) => {
                        if (res.isCorrect && onRewardCoins) {
                          onRewardCoins(5, 'Exercice de rattrapage validé');
                        }
                      }}
                    />
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] mr-1 flex items-center gap-1">
          <HelpCircle className="w-3.5 h-3.5" /> Pistes :
        </span>
        {promptSuggestions.map((sug, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => (mode === 'transmettre' ? setInputQuery(sug) : handleSend(sug))}
            className="px-3 py-1.5 bg-white dark:bg-[#111927] hover:bg-[#EBF3FA] dark:hover:bg-[#162B44] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-medium rounded-xl transition-colors cursor-pointer"
          >
            {sug}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-6 space-y-4 min-h-[400px] max-h-[600px] flex flex-col justify-between shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D9E1EC] dark:border-[#243146] text-[11px] text-[#475569] dark:text-[#94A3B8]">
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              Sauvegarde auto active
              {lastAutoSavedAt
                ? ` · ${new Date(lastAutoSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                : ''}
            </span>
          </span>
          {messages.length > 1 && (
            <button
              type="button"
              onClick={() => {
                clearChatThread(activeThreadStorageKey);
                setMessages([buildWelcomeMessage(personaId)]);
                setLastAutoSavedAt(null);
              }}
              className="text-[11px] font-semibold text-[#64748B] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
            >
              Effacer cette discussion
            </button>
          )}
        </div>
        <div className="space-y-4 overflow-y-auto pr-2 flex-1">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  msg.sender === 'ai'
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                    : 'bg-[#182235] text-white'
                }`}
              >
                {msg.sender === 'ai' ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
              </div>
              <div
                className={`max-w-[82%] rounded-xl px-4 py-3 space-y-2 text-sm ${
                  msg.sender === 'user'
                    ? 'bg-[#0F4C81] text-white'
                    : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] border border-[#D9E1EC] dark:border-[#243146]'
                }`}
              >
                <div className="flex items-center justify-between gap-4 text-[11px] opacity-80">
                  <span className="font-semibold">
                    {msg.sender === 'ai' ? msg.personaLabel || 'Professeur IA AEHS' : life.learnerName}
                  </span>
                  <span>{msg.time}</span>
                </div>

                {typeof msg.transmettreScore === 'number' && (
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    <GraduationCap className="w-4 h-4" />
                    <span className="tabular-nums">Note Transmission AEHS : {msg.transmettreScore}/20</span>
                  </div>
                )}

                <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                {msg.sender === 'ai' && isSpeechSupported() && (
                  <button
                    type="button"
                    onClick={() => speakText(msg.text, { lang: preferredLang })}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F4C81] dark:text-[#38BDF8] hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Écouter la réponse</span>
                  </button>
                )}

                {msg.sender === 'ai' && (msg.reasoning || (msg.sources && msg.sources.length > 0)) && (
                  <div className="pt-1 border-t border-[#D9E1EC] dark:border-[#243146]">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedExplainIdx((cur) => (cur === idx ? null : idx))
                      }
                      className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] hover:underline cursor-pointer"
                    >
                      {expandedExplainIdx === idx ? 'Masquer l’explicabilité' : 'Pourquoi cette réponse ?'}
                    </button>
                    {expandedExplainIdx === idx && (
                      <div className="mt-2 p-2.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-xs space-y-1 text-[#0F172A] dark:text-[#F1F5F9]">
                        {msg.reasoning && (
                          <p>
                            <strong>Démarche :</strong> {msg.reasoning}
                          </p>
                        )}
                        {msg.sources && msg.sources.length > 0 && (
                          <p>
                            <strong>Sources vérifiées :</strong> {msg.sources.join(' · ')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Le professeur spécialisé prépare votre explication vérifiée...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="pt-4 border-t border-[#D9E1EC] dark:border-[#243146] space-y-2"
        >
          {voiceError && (
            <div className="text-xs text-rose-600 dark:text-rose-400">{voiceError}</div>
          )}
          <div className="flex items-center gap-2 sm:gap-3">
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder={
                mode === 'transmettre'
                  ? `Expliquez avec vos propres mots le cours "${selectedCourseName}" pour être évalué(e)...`
                  : 'Posez votre question au professeur spécialisé...'
              }
              className="flex-1 px-4 py-3 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
              disabled={loading}
            />
            <VoiceMicButton
              lang={preferredLang}
              compact
              onError={(m) => setVoiceError(m)}
              onTranscript={(spoken) => {
                setVoiceError('');
                setInputQuery((prev) => (prev ? `${prev} ${spoken}` : spoken));
              }}
            />
            <button
              type="submit"
              disabled={loading || !inputQuery.trim()}
              className="px-5 py-3 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] font-semibold text-sm rounded-xl transition-colors cursor-pointer flex items-center gap-2 shrink-0"
            >
              <span>{mode === 'transmettre' ? 'Enseigner' : 'Envoyer'}</span>
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
