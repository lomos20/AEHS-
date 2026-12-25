import React, { useState, useEffect, useRef } from 'react';
import { speakFrench, stopSpeech, isSpeechSupported } from '../utils/speech';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
  CheckCircle2,
  AlertCircle,
  Landmark,
  Newspaper,
  GraduationCap,
  RotateCcw,
  ClipboardCheck,
} from 'lucide-react';

export type EloquenceMode = 'parlement' | 'presse' | 'cours_magistral';

interface EloquenceScores {
  eloquence: number;
  rigor: number;
  composure: number;
  overall: number;
}

interface EloquenceCriteriaFeedback {
  eloquence: string;
  rigor: string;
  composure: string;
}

interface EloquenceTurn {
  speaker: string;
  role: 'interlocutor' | 'candidate';
  text: string;
  overallOn20?: number | null;
  scores?: EloquenceScores | null;
  criteriaFeedback?: EloquenceCriteriaFeedback | null;
  corrections?: string[];
}

interface EloquenceArenaModalProps {
  isOpen: boolean;
  onClose: () => void;
  learnerName: string;
  learnerAge: number;
  stageTitle: string;
  passedModes: string[];
  onPassMode: (mode: EloquenceMode, scoreOn20: number) => void;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const PASSING_THRESHOLD = 14;

const MODE_PRESETS: {
  id: EloquenceMode;
  title: string;
  subtitle: string;
  topicPrompt: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'parlement',
    title: 'Débat Parlementaire',
    subtitle: 'Défendez une réforme budgétaire, fiscale ou industrielle devant les députés.',
    topicPrompt:
      'Projet de loi de financement des PME locales, réforme fiscale DGI et création d’emplois productifs.',
    icon: Landmark,
  },
  {
    id: 'presse',
    title: 'Conférence de Presse & Crise',
    subtitle: 'Répondez en direct aux journalistes économiques lors d’une crise de trésorerie ou de change.',
    topicPrompt:
      'Communication de crise face à une tension inflationniste et maintien de la confiance des investisseurs.',
    icon: Newspaper,
  },
  {
    id: 'cours_magistral',
    title: 'Cours Magistral (Professeur)',
    subtitle: 'Enseignez un concept complexe devant un amphithéâtre exigeant et le doyen.',
    topicPrompt:
      'Expliquer l’articulation entre le Bilan OHADA, le BFR, la TVA 16% et le seuil de rentabilité.',
    icon: GraduationCap,
  },
];

function parseValidScore(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(20, Math.round(num * 10) / 10));
}

export const EloquenceArenaModal: React.FC<EloquenceArenaModalProps> = ({
  isOpen,
  onClose,
  learnerName,
  learnerAge,
  stageTitle,
  passedModes,
  onPassMode,
}) => {
  const MAX_ROUNDS = 3;
  const [selectedMode, setSelectedMode] = useState<EloquenceMode>('parlement');
  const [turns, setTurns] = useState<EloquenceTurn[]>([]);
  const [round, setRound] = useState<number>(1);
  const [scores, setScores] = useState<EloquenceScores | null>(null);
  const [latestFeedback, setLatestFeedback] = useState<EloquenceCriteriaFeedback | null>(null);
  const [latestCorrections, setLatestCorrections] = useState<string[]>([]);
  const [finalVerdict, setFinalVerdict] = useState<{
    passed: boolean;
    overallOn20: number;
    summary: string;
    corrections: string[];
  } | null>(null);

  const [answerDraft, setAnswerDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(() => isSpeechSupported());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedRequest, setFailedRequest] = useState<{
    mode: EloquenceMode;
    round: number;
    candidateText: string;
    turnsSnapshot: EloquenceTurn[];
  } | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const requestSeqRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const speechRecAvailable =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
          .webkitSpeechRecognition
    );

  const currentPreset = MODE_PRESETS.find((m) => m.id === selectedMode) || MODE_PRESETS[0];

  const speakIfActive = (text: string) => {
    if (!voiceEnabled || !isSpeechSupported() || !text.trim()) return;
    speakFrench(text, { rate: learnerAge <= 11 ? 0.9 : 0.98 });
  };

  const abortInFlight = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  };

  const fetchTurn = async (
    mode: EloquenceMode,
    targetRound: number,
    candidateText: string,
    currentTurns: EloquenceTurn[]
  ) => {
    abortInFlight();
    const seq = ++requestSeqRef.current;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setErrorMsg(null);
    setFailedRequest(null);
    const preset = MODE_PRESETS.find((m) => m.id === mode) || MODE_PRESETS[0];

    try {
      const res = await fetch('/api/eloquence-live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          mode,
          learnerName,
          learnerAge,
          stageTitle,
          topicPrompt: preset.topicPrompt,
          round: targetRound,
          maxRounds: MAX_ROUNDS,
          learnerAnswer: candidateText,
          history: currentTurns
            .filter((t) => t.text.trim().length > 0)
            .map((t) => ({ speaker: t.speaker, text: t.text })),
        }),
      });

      const data = await res.json().catch(() => null);
      if (seq !== requestSeqRef.current) return;

      if (!res.ok || !data || data.success === false) {
        setErrorMsg(
          data?.error ||
            'Le simulateur oral IA n’a pas pu répondre correctement. Veuillez réessayer.'
        );
        setFailedRequest({
          mode,
          round: targetRound,
          candidateText,
          turnsSnapshot: currentTurns,
        });
        return;
      }

      const speakerRole =
        typeof data.speakerRole === 'string' && data.speakerRole.trim()
          ? data.speakerRole.trim()
          : 'Modérateur AEHS';
      const reply = typeof data.reply === 'string' ? data.reply.trim() : '';
      const q = typeof data.interruptionQuestion === 'string' ? data.interruptionQuestion.trim() : '';
      const fullText = `${reply} ${q}`.trim();

      // Strictly refuse to render empty speech bubbles
      if (!fullText) {
        setErrorMsg(
          'La réponse du modérateur IA est arrivée vide. Cliquez sur Réessayer pour relancer ce tour.'
        );
        setFailedRequest({
          mode,
          round: targetRound,
          candidateText,
          turnsSnapshot: currentTurns,
        });
        return;
      }

      const isOpening = !candidateText || Boolean(data.isOpening);
      let evaluatedScores: EloquenceScores | null = null;
      let criteriaFeedback: EloquenceCriteriaFeedback | null = null;
      let corrections: string[] = [];

      if (!isOpening) {
        const el = parseValidScore(data.eloquenceScore);
        const ri = parseValidScore(data.rigorScore);
        const co = parseValidScore(data.composureScore);
        const ov = parseValidScore(data.overallOn20);

        if (el === null || ri === null || co === null) {
          setErrorMsg(
            'L’évaluation IA n’a pas fourni les 3 notes détaillées (Éloquence, Rigueur, Sang-froid). Réessayez ce tour.'
          );
          setFailedRequest({
            mode,
            round: targetRound,
            candidateText,
            turnsSnapshot: currentTurns,
          });
          return;
        }

        const computedOverall =
          ov !== null ? ov : Math.round(((el + ri + co) / 3) * 10) / 10;

        evaluatedScores = {
          eloquence: el,
          rigor: ri,
          composure: co,
          overall: computedOverall,
        };

        if (data.criteriaFeedback && typeof data.criteriaFeedback === 'object') {
          criteriaFeedback = {
            eloquence: String(data.criteriaFeedback.eloquence || '').trim(),
            rigor: String(data.criteriaFeedback.rigor || '').trim(),
            composure: String(data.criteriaFeedback.composure || '').trim(),
          };
        }

        corrections = Array.isArray(data.corrections)
          ? data.corrections.map((c: unknown) => String(c || '').trim()).filter(Boolean)
          : [];

        setScores(evaluatedScores);
        setLatestFeedback(criteriaFeedback);
        setLatestCorrections(corrections);
      }

      setTurns((prev) => [
        ...prev,
        {
          speaker: speakerRole,
          role: 'interlocutor',
          text: fullText,
          overallOn20: evaluatedScores ? evaluatedScores.overall : null,
          scores: evaluatedScores,
          criteriaFeedback,
          corrections,
        },
      ]);
      speakIfActive(fullText);

      if (!isOpening && targetRound >= MAX_ROUNDS && evaluatedScores) {
        const threshold =
          typeof data.passingThreshold === 'number'
            ? data.passingThreshold
            : PASSING_THRESHOLD;
        const passed = Boolean(data.passed) && evaluatedScores.overall >= threshold;
        setFinalVerdict({
          passed,
          overallOn20: evaluatedScores.overall,
          summary:
            typeof data.verdictSummary === 'string' && data.verdictSummary.trim()
              ? data.verdictSummary.trim()
              : passed
                ? `Tribune maîtrisée (${evaluatedScores.overall}/20, seuil ${threshold}/20).`
                : `Ajourné (${evaluatedScores.overall}/20, minimum requis ${threshold}/20).`,
          corrections,
        });
        if (passed && !passedModes.includes(mode)) {
          onPassMode(mode, evaluatedScores.overall);
        }
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError' || seq !== requestSeqRef.current) {
        return;
      }
      setErrorMsg('Impossible de joindre le simulateur oral. Vérifiez la connexion et réessayez.');
      setFailedRequest({
        mode,
        round: targetRound,
        candidateText,
        turnsSnapshot: currentTurns,
      });
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  const startSession = (modeToRun: EloquenceMode) => {
    abortInFlight();
    stopSpeech();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    setIsListening(false);
    setTurns([]);
    setRound(1);
    setScores(null);
    setLatestFeedback(null);
    setLatestCorrections([]);
    setFinalVerdict(null);
    setAnswerDraft('');
    setErrorMsg(null);
    setFailedRequest(null);
    fetchTurn(modeToRun, 1, '', []);
  };

  useEffect(() => {
    if (isOpen) {
      startSession(selectedMode);
    } else {
      abortInFlight();
      requestSeqRef.current += 1;
      stopSpeech();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      setIsListening(false);
    }
    return () => {
      abortInFlight();
      requestSeqRef.current += 1;
      stopSpeech();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, [isOpen, selectedMode]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, loading, errorMsg]);

  if (!isOpen) return null;

  const toggleMicrophone = () => {
    if (!speechRecAvailable) {
      setErrorMsg(
        'La dictée vocale n’est pas disponible sur ce navigateur. Saisissez votre intervention ci-dessous.'
      );
      return;
    }
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    stopSpeech();
    const Ctor =
      (
        window as unknown as {
          SpeechRecognition?: new () => BrowserSpeechRecognition;
          webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          SpeechRecognition?: new () => BrowserSpeechRecognition;
          webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
        }
      ).webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = 'fr-FR';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (ev) => {
      let full = '';
      for (let i = 0; i < ev.results.length; i++) {
        full += ev.results[i][0].transcript + ' ';
      }
      setAnswerDraft(full.trim());
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  };

  const hasOpeningTurn = turns.some((t) => t.role === 'interlocutor');

  const handleSubmitTurn = (e: React.FormEvent) => {
    e.preventDefault();
    const text = answerDraft.trim();
    if (!text || loading || finalVerdict || !hasOpeningTurn) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
    stopSpeech();

    const nextTurns: EloquenceTurn[] = [
      ...turns,
      { speaker: learnerName, role: 'candidate', text },
    ];
    setTurns(nextTurns);
    setAnswerDraft('');

    const candidateCount = nextTurns.filter((t) => t.role === 'candidate').length;
    const evalRound = Math.min(MAX_ROUNDS, candidateCount);
    setRound(evalRound);
    fetchTurn(selectedMode, evalRound, text, nextTurns);
  };

  const handleRetryFailed = () => {
    if (!failedRequest || loading) return;
    fetchTurn(
      failedRequest.mode,
      failedRequest.round,
      failedRequest.candidateText,
      failedRequest.turnsSnapshot
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-2 sm:p-4">
      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl w-full max-w-4xl max-h-[94vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#D9E1EC] dark:border-[#243146] flex items-start sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
              Atelier d’Éloquence Politique, Pédagogie & Gestion de Crise (Direct)
            </h2>
            <p className="text-[11px] sm:text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Orateur : {learnerName} · {passedModes.length} / 3 tribunes validées · Seuil : {PASSING_THRESHOLD}/20
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (voiceEnabled) stopSpeech();
                setVoiceEnabled((v) => !v);
              }}
              aria-label={voiceEnabled ? 'Couper la voix' : 'Activer la voix'}
              className="p-2 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
            >
              {voiceEnabled ? (
                <Volume2 className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
              aria-label="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 3 Mode Selectors */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#EFF3F8] dark:bg-[#182235] border-b border-[#D9E1EC] dark:border-[#243146] grid grid-cols-1 sm:grid-cols-3 gap-2">
          {MODE_PRESETS.map((mode) => {
            const Icon = mode.icon;
            const active = selectedMode === mode.id;
            const done = passedModes.includes(mode.id);
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setSelectedMode(mode.id)}
                className={`p-2.5 sm:p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-[#0F4C81] dark:border-[#38BDF8]'
                    : 'bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81]/60 dark:hover:border-[#38BDF8]/60'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold gap-2">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{mode.title}</span>
                  </span>
                  {done && (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-white/80 dark:text-[#0B111B]' : 'text-[#047857] dark:text-emerald-400'
                      }`}
                    />
                  )}
                </div>
                <div
                  className={`text-[11px] mt-1 line-clamp-2 ${
                    active ? 'text-white/85 dark:text-[#0B111B]/85' : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {mode.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Rubric Strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#EBF3FA] dark:bg-[#162B44] border-b border-[#BFD9F2] dark:border-[#264366] flex flex-col gap-1.5 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <span className="text-[#0F172A] dark:text-[#F1F5F9] leading-snug line-clamp-2 flex-1 min-w-[200px]">
              <strong>Thème :</strong> {currentPreset.topicPrompt}
            </span>
            <span className="font-mono text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums shrink-0">
              Tour {round}/{MAX_ROUNDS}
            </span>
          </div>

          {scores ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              <span>Éloquence : <strong>{scores.eloquence}/20</strong></span>
              <span>Rigueur : <strong>{scores.rigor}/20</strong></span>
              <span>Sang-froid : <strong>{scores.composure}/20</strong></span>
              <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                Moyenne : {scores.overall}/20
              </span>
            </div>
          ) : (
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              En attente de votre première intervention orale — aucune note n’est attribuée avant votre réponse.
            </div>
          )}
        </div>

        {/* Feed */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-white dark:bg-[#111927]">
          {turns
            .filter((t) => t.text.trim().length > 0)
            .map((t, i) => (
              <div
                key={i}
                className={`flex flex-col ${t.role === 'candidate' ? 'items-end' : 'items-start'}`}
              >
                <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.speaker}
                  {typeof t.overallOn20 === 'number' && (
                    <span className="ml-2 font-mono text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                      ({t.overallOn20}/20)
                    </span>
                  )}
                </div>
                <div
                  className={`max-w-[92%] sm:max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed space-y-2 ${
                    t.role === 'candidate'
                      ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{t.text}</p>

                  {t.scores && (
                    <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146] space-y-1.5 text-[11px]">
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                        <ClipboardCheck className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
                        <span>Correction justifiée sur grille</span>
                      </div>
                      <div className="space-y-1 text-[#0F172A]/90 dark:text-[#F1F5F9]/90">
                        <div>
                          <span className="font-mono font-bold">Éloquence ({t.scores.eloquence}/20)</span>
                          {t.criteriaFeedback?.eloquence ? ` : ${t.criteriaFeedback.eloquence}` : ''}
                        </div>
                        <div>
                          <span className="font-mono font-bold">Rigueur ({t.scores.rigor}/20)</span>
                          {t.criteriaFeedback?.rigor ? ` : ${t.criteriaFeedback.rigor}` : ''}
                        </div>
                        <div>
                          <span className="font-mono font-bold">Sang-froid ({t.scores.composure}/20)</span>
                          {t.criteriaFeedback?.composure ? ` : ${t.criteriaFeedback.composure}` : ''}
                        </div>
                      </div>
                      {t.corrections && t.corrections.length > 0 && (
                        <ul className="list-disc list-inside space-y-0.5 pt-1 text-[#0F172A]/85 dark:text-[#F1F5F9]/85">
                          {t.corrections.map((c, ci) => (
                            <li key={ci}>{c}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

          {loading && (
            <div className="text-xs text-[#475569] dark:text-[#94A3B8] italic">
              {hasOpeningTurn
                ? 'Analyse détaillée de votre argumentation en cours...'
                : 'Ouverture de la tribune en direct...'}
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-xl text-xs text-amber-950 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span>{errorMsg}</span>
              {failedRequest && (
                <button
                  type="button"
                  onClick={handleRetryFailed}
                  disabled={loading}
                  className="px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer self-start sm:self-auto"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Réessayer</span>
                </button>
              )}
            </div>
          )}

          {finalVerdict && (
            <div
              className={`p-4 sm:p-5 rounded-xl border space-y-3 ${
                finalVerdict.passed
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200'
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-bold">
                  {finalVerdict.passed ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                      <span>Tribune Validée !</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-5 h-5 text-amber-700 dark:text-amber-400" />
                      <span>Prestation à Renforcer</span>
                    </>
                  )}
                </div>
                <span className="text-lg font-mono font-bold tabular-nums">
                  {finalVerdict.overallOn20} / 20
                </span>
              </div>
              <p className="text-xs leading-relaxed">{finalVerdict.summary}</p>
              {(finalVerdict.corrections.length > 0 || latestCorrections.length > 0) && (
                <div className="space-y-1 text-xs">
                  <div className="font-bold">Points clés de correction :</div>
                  <ul className="list-disc list-inside space-y-0.5">
                    {(finalVerdict.corrections.length > 0
                      ? finalVerdict.corrections
                      : latestCorrections
                    ).map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
              {latestFeedback && (
                <div className="text-[11px] opacity-90 space-y-0.5">
                  {latestFeedback.eloquence && <div><strong>Éloquence :</strong> {latestFeedback.eloquence}</div>}
                  {latestFeedback.rigor && <div><strong>Rigueur :</strong> {latestFeedback.rigor}</div>}
                  {latestFeedback.composure && <div><strong>Sang-froid :</strong> {latestFeedback.composure}</div>}
                </div>
              )}
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => startSession(selectedMode)}
                  className="px-4 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Nouvelle prise de parole</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Input — cleanly stacked on mobile so textarea stays full width */}
        {!finalVerdict && (
          <form
            onSubmit={handleSubmitTurn}
            className="p-3 sm:p-4 border-t border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] flex flex-col gap-2.5"
          >
            <textarea
              rows={3}
              maxLength={900}
              value={answerDraft}
              onChange={(e) => setAnswerDraft(e.target.value)}
              disabled={!hasOpeningTurn || loading}
              placeholder={
                hasOpeningTurn
                  ? "Exposez votre argumentation à l'oral ou saisissez votre discours structuré..."
                  : 'Patientez pendant l’ouverture de la tribune...'
              }
              className="w-full min-h-[76px] px-3.5 py-2.5 text-sm bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#475569] dark:placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8] disabled:opacity-60 resize-y"
            />

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={toggleMicrophone}
                disabled={loading || !hasOpeningTurn}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50 ${
                  isListening
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                )}
                <span>{isListening ? 'Arrêter' : 'Parler (Direct)'}</span>
              </button>

              <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums hidden sm:inline">
                {answerDraft.length}/900
              </span>

              <button
                type="submit"
                disabled={loading || !hasOpeningTurn || !answerDraft.trim()}
                className="px-4 py-2.5 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] text-xs font-semibold rounded-xl flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Intervenir</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
