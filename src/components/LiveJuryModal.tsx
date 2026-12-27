import React, { useState, useEffect, useRef } from 'react';
import { speakFrench, stopSpeech, isSpeechSupported } from '../utils/speech';
import {
  JuryArchiveRecord,
  JuryMemberReactions,
  JuryMemberScores,
  JuryTranscriptTurn,
} from '../types/virtualLife';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
  CheckCircle2,
  AlertCircle,
  Users,
  Award,
  RotateCcw,
  BookOpen,
  ShieldAlert,
  Archive,
  Loader2,
  Lock,
} from 'lucide-react';

interface CoachingData {
  plan: string[];
  rubric: string[];
  keyPoints: string[];
  tips: string[];
  readinessPrompt: string;
}

interface LiveJuryModalProps {
  isOpen: boolean;
  onClose: () => void;
  stageId: string;
  stageCategory: 'maternelle' | 'primaire' | 'secondaire' | 'universite' | 'carriere';
  stageTitle: string;
  juryTitle: string;
  topicPrompt: string;
  courseHighlights?: string[];
  learnerName: string;
  learnerAge: number;
  isAlreadyPassed?: boolean;
  existingRecord?: JuryArchiveRecord | null;
  previousAttemptsCount?: number;
  onPassJury: (targetId: string, scoreOn20: number, record: JuryArchiveRecord) => void;
  onSaveJuryRecord?: (record: JuryArchiveRecord) => void;
  onPenalty?: (
    stageId: string,
    type: 'jury_fail' | 'jury_abandon',
    pointsPenalty: number,
    energyPenalty: number,
    reason: string
  ) => void;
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

type JuryMemberKey = 'president' | 'rapporteur' | 'specialiste' | 'critique';

const JURY_MEMBERS: Array<{
  key: JuryMemberKey;
  shortTitle: string;
  roleLabel: string;
}> = [
  { key: 'president', shortTitle: 'Président du Jury', roleLabel: 'Stratégie & Gouvernance' },
  { key: 'rapporteur', shortTitle: 'Professeur Rapporteur', roleLabel: 'Finance, Méthode & Droit' },
  { key: 'specialiste', shortTitle: 'Spécialiste Technique', roleLabel: 'Normes, Chiffres & Exactitude' },
  { key: 'critique', shortTitle: 'Examinateur Critique', roleLabel: 'Risques & Objections Terrain' },
];

function resolveLegacyScore(scores: JuryMemberScores | null | undefined, key: JuryMemberKey): number | undefined {
  if (!scores) return undefined;
  const direct = scores[key];
  if (typeof direct === 'number' && direct > 0) return direct;
  if (key === 'critique' && typeof scores.examinateur === 'number' && scores.examinateur > 0) {
    return scores.examinateur;
  }
  return undefined;
}

function resolveLegacyReaction(reactions: JuryMemberReactions | null | undefined, key: JuryMemberKey): string {
  if (!reactions) return '';
  const direct = reactions[key];
  if (direct) return direct;
  if (key === 'critique' && reactions.examinateur) return reactions.examinateur;
  return '';
}

function getLevelConfig(stageCategory: LiveJuryModalProps['stageCategory']) {
  if (stageCategory === 'maternelle' || stageCategory === 'primaire') {
    return { maxRounds: 3, passingThreshold: 12, rigorLabel: 'Éveil & Bases' };
  }
  if (stageCategory === 'secondaire') {
    return { maxRounds: 4, passingThreshold: 13, rigorLabel: 'Analyse & Structuration' };
  }
  if (stageCategory === 'universite') {
    return { maxRounds: 5, passingThreshold: 14, rigorLabel: 'Académique & Critique' };
  }
  return { maxRounds: 6, passingThreshold: 14, rigorLabel: 'Direction & Souveraineté' };
}

export const LiveJuryModal: React.FC<LiveJuryModalProps> = ({
  isOpen,
  onClose,
  stageId,
  stageCategory,
  stageTitle,
  juryTitle,
  topicPrompt,
  courseHighlights = [],
  learnerName,
  learnerAge,
  isAlreadyPassed = false,
  existingRecord = null,
  previousAttemptsCount = 0,
  onPassJury,
  onSaveJuryRecord,
  onPenalty,
}) => {
  const { maxRounds, passingThreshold, rigorLabel } = getLevelConfig(stageCategory);
  const isArchivedLocked = Boolean(isAlreadyPassed || existingRecord?.passed);

  const [phase, setPhase] = useState<'archive' | 'coach' | 'defense'>(
    isArchivedLocked ? 'archive' : 'coach'
  );
  const [coachData, setCoachData] = useState<CoachingData | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachConfirmed, setCoachConfirmed] = useState(false);

  const [turns, setTurns] = useState<JuryTranscriptTurn[]>([]);
  const [candidateCount, setCandidateCount] = useState<number>(0);
  const [activeSpeakerKey, setActiveSpeakerKey] = useState<JuryMemberKey>('president');
  const [liveScore, setLiveScore] = useState<number | null>(null);
  const [latestReactions, setLatestReactions] = useState<JuryMemberReactions | null>(null);
  const [latestScores, setLatestScores] = useState<JuryMemberScores | null>(null);
  const [correctionsList, setCorrectionsList] = useState<string[]>([]);
  const [finalVerdict, setFinalVerdict] = useState<JuryArchiveRecord | null>(null);
  const [showAbandonConfirm, setShowAbandonConfirm] = useState(false);

  const [answerDraft, setAnswerDraft] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => isSpeechSupported());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const speechRecAvailable =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
          .webkitSpeechRecognition
    );

  const speakIfActive = (text: string) => {
    if (!voiceEnabled || !isSpeechSupported() || !text) return;
    speakFrench(text, { rate: learnerAge <= 11 ? 0.9 : 0.98 });
  };

  const stopAudioAndMic = () => {
    stopSpeech();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    setIsListening(false);
  };

  const fetchCoaching = async () => {
    setCoachLoading(true);
    setCoachError(null);
    try {
      const res = await fetch('/api/jury-live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'coach',
          learnerName,
          learnerAge,
          stageCategory,
          stageTitle,
          juryTitle,
          topicPrompt,
          courseHighlights,
          maxRounds,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setCoachError(data?.error || 'Impossible de charger la préparation IA pour le moment.');
        return;
      }
      setCoachData({
        plan: Array.isArray(data.plan) ? data.plan : [],
        rubric: Array.isArray(data.rubric) ? data.rubric : [],
        keyPoints: Array.isArray(data.keyPoints) ? data.keyPoints : [],
        tips: Array.isArray(data.tips) ? data.tips : [],
        readinessPrompt: String(data.readinessPrompt || ''),
      });
    } catch {
      setCoachError('Connexion impossible pour le coaching IA. Réessayez.');
    } finally {
      setCoachLoading(false);
    }
  };

  const fetchJuryTurn = async (
    evalRound: number,
    candidateText: string,
    currentTurns: JuryTranscriptTurn[]
  ) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/jury-live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'defense',
          learnerName,
          learnerAge,
          stageCategory,
          stageTitle,
          juryTitle,
          topicPrompt,
          courseHighlights,
          round: evalRound,
          maxRounds,
          learnerAnswer: candidateText,
          history: currentTurns.map((t) => ({ speaker: t.speaker, text: t.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setErrorMsg(data?.error || 'Impossible d’obtenir la réponse du jury IA. Réessayez.');
        return;
      }

      const speakerKey: JuryMemberKey =
        data.speakerKey === 'rapporteur' ||
        data.speakerKey === 'specialiste' ||
        data.speakerKey === 'critique'
          ? data.speakerKey
          : data.speakerKey === 'examinateur'
          ? 'critique'
          : 'president';
      const member = String(data.juryMember || 'Président du Jury');
      const reply = String(data.reply || '');
      const question = String(data.questionAsked || '');
      const validScore = typeof data.scoreOn20 === 'number' && data.scoreOn20 > 0 ? data.scoreOn20 : null;
      const reactions: JuryMemberReactions | null = data.memberReactions
        ? {
            president: String(data.memberReactions.president || ''),
            rapporteur: String(data.memberReactions.rapporteur || ''),
            specialiste: String(data.memberReactions.specialiste || ''),
            critique: String(data.memberReactions.critique || data.memberReactions.examinateur || ''),
          }
        : null;
      const memberScores: JuryMemberScores | null = data.memberScores
        ? {
            president: Number(data.memberScores.president) || 0,
            rapporteur: Number(data.memberScores.rapporteur) || 0,
            specialiste: Number(data.memberScores.specialiste) || 0,
            critique: Number(data.memberScores.critique ?? data.memberScores.examinateur) || 0,
          }
        : null;
      const newCorrections = Array.isArray(data.corrections)
        ? data.corrections.map((c: unknown) => String(c)).filter(Boolean)
        : [];

      setActiveSpeakerKey(speakerKey);
      if (candidateText) {
        setLiveScore(validScore);
        setLatestScores(memberScores);
      }
      if (reactions) setLatestReactions(reactions);
      if (newCorrections.length > 0) setCorrectionsList(newCorrections);

      const spokenText = `${reply} ${question}`.trim();
      if (!spokenText) {
        setErrorMsg('Le jury IA n’a pas renvoyé de réponse lisible. Veuillez réessayer.');
        return;
      }
      const juryEntry: JuryTranscriptTurn = {
        speaker: member,
        role: 'jury',
        memberKey: speakerKey,
        text: spokenText,
        scoreOn20: candidateText ? validScore : null,
        reactions: reactions || undefined,
      };
      const updatedTranscript = [...currentTurns, juryEntry];
      setTurns(updatedTranscript);
      speakIfActive(spokenText);

      // Final verdict ONLY after candidate completed ALL required rounds AND got real AI scores
      if (candidateText && evalRound >= maxRounds && validScore !== null && memberScores && reactions) {
        const passed = Boolean(data.passed) && validScore >= passingThreshold;
        const archiveRecord: JuryArchiveRecord = {
          stageId,
          stageTitle,
          juryTitle,
          passed,
          finalScoreOn20: validScore,
          passingThreshold,
          maxRounds,
          attemptsCount: previousAttemptsCount + 1,
          completedAtIso: new Date().toISOString(),
          memberScores,
          memberReactions: reactions,
          verdictSummary: String(
            data.verdictSummary ||
              (passed
                ? `Admis avec ${validScore}/20 (seuil ${passingThreshold}/20).`
                : `Ajourné (${validScore}/20, minimum requis ${passingThreshold}/20).`)
          ),
          corrections: newCorrections,
          coachingPlan: coachData?.plan || [],
          transcript: updatedTranscript,
        };
        setFinalVerdict(archiveRecord);
        onSaveJuryRecord?.(archiveRecord);
        if (passed && !isAlreadyPassed) {
          onPassJury(stageId, validScore, archiveRecord);
        } else if (!passed) {
          onPenalty?.(
            stageId,
            'jury_fail',
            Math.max(5, Math.round((passingThreshold - validScore) * 4)),
            10,
            `Ajournement au Jury IA de ${stageTitle} (${validScore}/20 < ${passingThreshold}/20)`
          );
        }
      }
    } catch {
      setErrorMsg('Impossible de joindre le jury en direct. Réessayez dans un instant.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopAudioAndMic();
      return;
    }

    setTurns([]);
    setCandidateCount(0);
    setLiveScore(null);
    setLatestReactions(null);
    setLatestScores(null);
    setCorrectionsList([]);
    setFinalVerdict(null);
    setAnswerDraft('');
    setErrorMsg(null);
    setShowAbandonConfirm(false);
    setCoachConfirmed(false);

    if (isArchivedLocked) {
      setPhase('archive');
    } else {
      setPhase('coach');
      setCoachData(null);
      void fetchCoaching();
    }

    return () => {
      stopAudioAndMic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, stageId, isArchivedLocked]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, loading]);

  if (!isOpen) return null;

  const handleStartOfficialDefense = () => {
    stopAudioAndMic();
    setPhase('defense');
    setTurns([]);
    setCandidateCount(0);
    setLiveScore(null);
    setLatestReactions(null);
    setLatestScores(null);
    setCorrectionsList([]);
    setFinalVerdict(null);
    setAnswerDraft('');
    setErrorMsg(null);
    void fetchJuryTurn(1, '', []);
  };

  const handleAttemptClose = () => {
    if (phase === 'defense' && !finalVerdict && turns.length > 0 && !isArchivedLocked) {
      setShowAbandonConfirm(true);
      return;
    }
    stopAudioAndMic();
    onClose();
  };

  const handleConfirmAbandon = () => {
    stopAudioAndMic();
    onPenalty?.(
      stageId,
      'jury_abandon',
      15,
      15,
      `Abandon en cours de soutenance officielle devant le Jury IA (${stageTitle})`
    );
    setShowAbandonConfirm(false);
    onClose();
  };

  const toggleMicrophone = () => {
    if (!speechRecAvailable) {
      setErrorMsg(
        'La dictée vocale n’est pas supportée sur ce navigateur. Saisissez votre réponse directement ci-dessous.'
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

  const handleSubmitCandidateTurn = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = answerDraft.trim();
    if (!text || loading || finalVerdict) return;
    stopAudioAndMic();

    const candidateEntry: JuryTranscriptTurn = {
      speaker: learnerName,
      role: 'candidate',
      text,
    };
    const nextTurns = [...turns, candidateEntry];
    const nextCount = candidateCount + 1;
    setTurns(nextTurns);
    setCandidateCount(nextCount);
    setAnswerDraft('');
    void fetchJuryTurn(nextCount, text, nextTurns);
  };

  const renderArchiveView = (record: JuryArchiveRecord | null) => (
    <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-white dark:bg-[#111927]">
      <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
            <Archive className="w-4 h-4" />
            <span>Soutenance officielle validée — Archive en lecture seule</span>
          </div>
          <p className="text-xs text-emerald-800 dark:text-emerald-300">
            La soutenance obligatoire pour <strong>{stageTitle}</strong> est unique par niveau et déjà validée. Vous pouvez consulter ici vos notes, réactions et corrections à tout moment.
          </p>
        </div>
        {record ? (
          <div className="px-4 py-2 rounded-xl bg-white dark:bg-[#111927] border border-emerald-300 dark:border-emerald-700 text-right">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-[#475569] dark:text-[#94A3B8]">
              Note Finale
            </div>
            <div className="text-xl font-mono font-bold text-[#047857] dark:text-emerald-400 tabular-nums">
              {record.finalScoreOn20}/20
            </div>
          </div>
        ) : (
          <div className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111927] border border-emerald-300 dark:border-emerald-700 text-xs font-semibold text-[#047857] dark:text-emerald-300 inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Validée</span>
          </div>
        )}
      </div>

      {record ? (
        <>
          <div className="text-xs text-[#475569] dark:text-[#94A3B8] flex flex-wrap items-center gap-4">
            <span>Date : {new Date(record.completedAtIso).toLocaleString('fr-FR')}</span>
            <span>Échanges : {record.maxRounds}</span>
            <span>Seuil requis : {record.passingThreshold}/20</span>
            <span>Tentatives : {record.attemptsCount}</span>
          </div>

          {/* Per-member archived scores & feedback */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {JURY_MEMBERS.map((m) => {
              const s = resolveLegacyScore(record.memberScores, m.key);
              const rText = resolveLegacyReaction(record.memberReactions, m.key);
              if (s === undefined && !rText) return null;
              return (
                <div
                  key={m.key}
                  className="p-3.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {m.shortTitle}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                      {s !== undefined ? `${s}/20` : '—'}
                    </span>
                  </div>
                  <div className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                    {m.roleLabel}
                  </div>
                  <p className="text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                    {rText}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] text-xs text-[#0F172A] dark:text-[#F1F5F9]">
            <strong>Verdict du jury :</strong> {record.verdictSummary}
          </div>

          {record.corrections && record.corrections.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#475569] dark:text-[#94A3B8]">
                Corrections &amp; Recommandations du jury
              </h3>
              <ul className="space-y-1.5 text-xs text-[#0F172A] dark:text-[#F1F5F9]">
                {record.corrections.map((c, idx) => (
                  <li
                    key={idx}
                    className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]"
                  >
                    {idx + 1}. {c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {record.transcript && record.transcript.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#475569] dark:text-[#94A3B8]">
                Transcription complète des échanges
              </h3>
              <div className="space-y-2.5">
                {record.transcript.map((turn, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${turn.role === 'candidate' ? 'items-end' : 'items-start'}`}
                  >
                    <div className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                      {turn.speaker}
                      {typeof turn.scoreOn20 === 'number' && ` (${turn.scoreOn20}/20)`}
                    </div>
                    <div
                      className={`max-w-[88%] px-3.5 py-2.5 rounded-xl text-xs leading-relaxed ${
                        turn.role === 'candidate'
                          ? 'bg-[#0F4C81] text-white'
                          : 'bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                      }`}
                    >
                      {turn.text}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="p-6 text-center rounded-xl bg-[#EFF3F8] dark:bg-[#182235] text-xs text-[#475569] dark:text-[#94A3B8]">
          Cette soutenance a été validée dans une session antérieure. Aucune nouvelle soutenance n’est requise pour ce niveau.
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
              {phase === 'archive' ? <Archive className="w-5 h-5" /> : <Users className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {juryTitle}
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
                {stageTitle} · Niveau : {rigorLabel} · {maxRounds} échanges · Seuil : {passingThreshold}/20
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {phase === 'defense' && (
              <div className="px-3 py-1.5 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-xs font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                {liveScore !== null ? `Note analysée : ${liveScore}/20` : 'Note : En attente'}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                if (voiceEnabled) stopSpeech();
                setVoiceEnabled((v) => !v);
              }}
              className="p-2 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
              title={voiceEnabled ? 'Couper la voix du jury' : 'Activer la voix du jury'}
            >
              {voiceEnabled ? (
                <Volume2 className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={handleAttemptClose}
              className="p-2 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
              aria-label="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Abandon penalty confirmation */}
        {showAbandonConfirm && (
          <div className="px-6 py-3 bg-red-50 dark:bg-red-950/50 border-b border-red-200 dark:border-red-800 flex flex-wrap items-center justify-between gap-3 text-xs text-red-950 dark:text-red-100">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
              <span>
                Abandonner une soutenance en cours entraîne une <strong>pénalité officielle</strong> (-15 pts d’évaluation, -15% d’énergie).
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAbandonConfirm(false)}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111927] border border-red-300 dark:border-red-700 font-semibold cursor-pointer"
              >
                Continuer la soutenance
              </button>
              <button
                type="button"
                onClick={handleConfirmAbandon}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer"
              >
                Abandonner (pénalité)
              </button>
            </div>
          </div>
        )}

        {/* PHASE 1: READ-ONLY ARCHIVE */}
        {phase === 'archive' ? (
          renderArchiveView(existingRecord)
        ) : phase === 'coach' ? (
          /* PHASE 2: MANDATORY PRE-DEFENSE AI COACHING */
          <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-white dark:bg-[#111927]">
            <div className="p-4 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                <BookOpen className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                <span>Préparation assistée par IA avant la soutenance officielle</span>
              </div>
              <p className="text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                <strong>Sujet officiel :</strong> {topicPrompt}
              </p>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                Aucune note n’est attribuée pendant cette préparation. Vous affronterez ensuite les <strong>4 examinateurs indépendants du Jury</strong> ({maxRounds} échanges obligatoires, seuil de validation {passingThreshold}/20).
              </p>
            </div>

            {coachLoading ? (
              <div className="py-12 text-center space-y-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                <Loader2 className="w-7 h-7 animate-spin mx-auto text-[#0F4C81] dark:text-[#38BDF8]" />
                <p>Préparation du plan de soutenance et des critères du jury...</p>
              </div>
            ) : coachError ? (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-3 text-xs text-amber-950 dark:text-amber-200">
                <p>{coachError}</p>
                <button
                  type="button"
                  onClick={() => void fetchCoaching()}
                  className="px-3.5 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] text-white font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Recharger le coaching IA</span>
                </button>
              </div>
            ) : coachData ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F4C81] dark:text-[#38BDF8]">
                    Plan de soutenance recommandé
                  </h3>
                  <ol className="space-y-1.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] list-decimal list-inside">
                    {coachData.plan.map((p, i) => (
                      <li key={i} className="leading-relaxed">
                        {p}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F4C81] dark:text-[#38BDF8]">
                    Critères des 4 examinateurs du jury
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] list-disc list-inside">
                    {coachData.rubric.map((r, i) => (
                      <li key={i} className="leading-relaxed">
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F172A] dark:text-[#F1F5F9]">
                    Notions clés à mobiliser
                  </h3>
                  <ul className="space-y-1 text-xs text-[#0F172A] dark:text-[#F1F5F9] list-disc list-inside">
                    {coachData.keyPoints.map((k, i) => (
                      <li key={i}>{k}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F172A] dark:text-[#F1F5F9]">
                    Conseils d’éloquence &amp; objections
                  </h3>
                  <ul className="space-y-1 text-xs text-[#0F172A] dark:text-[#F1F5F9] list-disc list-inside">
                    {coachData.tips.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}

            <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146] space-y-3">
              <label className="flex items-start gap-2.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={coachConfirmed}
                  onChange={(e) => setCoachConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-[#D9E1EC]"
                />
                <span>
                  J’ai pris connaissance du plan, des critères des 4 examinateurs et de la règle de pénalité en cas d’abandon ou d’ajournement.
                </span>
              </label>

              <button
                type="button"
                disabled={!coachConfirmed || coachLoading || !coachData}
                onClick={handleStartOfficialDefense}
                className="w-full py-3 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] disabled:opacity-45 text-white text-sm font-semibold cursor-pointer"
              >
                Ouvrir la soutenance officielle devant les 4 examinateurs du Jury
              </button>
            </div>
          </div>
        ) : (
          /* PHASE 3: LIVE 4-MEMBER DEFENSE */
          <>
            {/* All 4 Active Jury Examiners Desk */}
            <div className="px-6 py-3 bg-[#EFF3F8] dark:bg-[#0B111B] border-b border-[#D9E1EC] dark:border-[#243146] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {JURY_MEMBERS.map((m) => {
                const isSpeakingNow = activeSpeakerKey === m.key && !finalVerdict;
                const reactionText = resolveLegacyReaction(latestReactions, m.key);
                const memberScore = resolveLegacyScore(latestScores, m.key);
                return (
                  <div
                    key={m.key}
                    className={`p-2.5 rounded-xl border text-[11px] space-y-1 transition-colors ${
                      isSpeakingNow
                        ? 'bg-[#0F4C81] text-white border-[#0F4C81]'
                        : 'bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] border-[#D9E1EC] dark:border-[#243146]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="truncate">{m.shortTitle}</span>
                      <span className="font-mono tabular-nums shrink-0">
                        {memberScore ? `${memberScore}/20` : '—'}
                      </span>
                    </div>
                    <div
                      className={`text-[10px] ${
                        isSpeakingNow ? 'text-white/85' : 'text-[#475569] dark:text-[#94A3B8]'
                      }`}
                    >
                      {isSpeakingNow ? 'Interroge maintenant' : m.roleLabel}
                    </div>
                    {reactionText && (
                      <p
                        className={`text-[10px] leading-snug line-clamp-2 ${
                          isSpeakingNow ? 'text-white/95' : 'text-[#0F172A] dark:text-[#F1F5F9]'
                        }`}
                      >
                        « {reactionText} »
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Context Bar */}
            <div className="px-6 py-2 bg-[#EBF3FA] dark:bg-[#162B44] border-b border-[#D9E1EC] dark:border-[#243146] flex flex-wrap items-center justify-between gap-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]">
              <span className="truncate max-w-xl">
                <strong>Sujet :</strong> {topicPrompt}
              </span>
              <span className="font-mono font-semibold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums shrink-0">
                Réponse {candidateCount} / {maxRounds}
              </span>
            </div>

            {/* Conversation Feed */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-6 space-y-4 bg-white dark:bg-[#111927]"
            >
              {turns.map((turn, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${turn.role === 'candidate' ? 'items-end' : 'items-start'}`}
                >
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] mb-1">
                    {turn.speaker}
                    {typeof turn.scoreOn20 === 'number' && (
                      <span className="ml-2 font-mono text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                        ({turn.scoreOn20}/20)
                      </span>
                    )}
                  </div>
                  <div
                    className={`max-w-[88%] px-4 py-3 rounded-xl text-sm leading-relaxed ${
                      turn.role === 'candidate'
                        ? 'bg-[#0F4C81] text-white'
                        : 'bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                    }`}
                  >
                    {turn.text}
                  </div>
                  {turn.role === 'jury' && turn.reactions && (
                    <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5 max-w-[96%] text-[10px]">
                      <div className="px-2.5 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]">
                        <strong>Président :</strong> {turn.reactions.president}
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]">
                        <strong>Rapporteur :</strong> {turn.reactions.rapporteur}
                      </div>
                      {turn.reactions.specialiste && (
                        <div className="px-2.5 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]">
                          <strong>Spécialiste :</strong> {turn.reactions.specialiste}
                        </div>
                      )}
                      {(turn.reactions.critique || turn.reactions.examinateur) && (
                        <div className="px-2.5 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]">
                          <strong>Critique :</strong> {turn.reactions.critique || turn.reactions.examinateur}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="text-xs text-[#475569] dark:text-[#94A3B8] italic flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Les 4 examinateurs du jury analysent votre argumentation...</span>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-200">
                  {errorMsg}
                </div>
              )}

              {finalVerdict && (
                <div
                  className={`p-5 rounded-xl border space-y-3 ${
                    finalVerdict.passed
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200'
                      : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-bold">
                      {finalVerdict.passed ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 text-[#047857] dark:text-emerald-400" />
                          <span>Délibération : Soutenance Validée (unique pour ce niveau)</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-5 h-5 text-[#B45309] dark:text-amber-400" />
                          <span>Délibération : Soutenance Ajournée (pénalité appliquée)</span>
                        </>
                      )}
                    </div>
                    <span className="text-lg font-mono font-bold tabular-nums">
                      {finalVerdict.finalScoreOn20} / 20
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed">{finalVerdict.verdictSummary}</p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    {JURY_MEMBERS.map((m) => {
                      const sc = resolveLegacyScore(finalVerdict.memberScores, m.key);
                      if (sc === undefined) return null;
                      return (
                        <div
                          key={m.key}
                          className="p-2 rounded-lg bg-white/80 dark:bg-[#111927] border border-current/15 text-center"
                        >
                          <div className="font-semibold truncate">{m.shortTitle}</div>
                          <div className="font-mono font-bold tabular-nums">{sc}/20</div>
                        </div>
                      );
                    })}
                  </div>

                  {correctionsList.length > 0 && (
                    <div className="text-xs space-y-1">
                      <div className="font-bold">Corrections &amp; axes de progression :</div>
                      <ul className="list-disc list-inside space-y-0.5">
                        {correctionsList.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3 pt-1">
                    {!finalVerdict.passed && (
                      <button
                        type="button"
                        onClick={() => {
                          setPhase('coach');
                          setCoachConfirmed(false);
                          setFinalVerdict(null);
                          void fetchCoaching();
                        }}
                        className="px-4 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Se repréparer &amp; Repasser</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>
                        {finalVerdict.passed
                          ? 'Continuer vers l’Examen QI (Étape 5)'
                          : 'Fermer et réviser'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Live Input Bar */}
            {!finalVerdict && (
              <form
                onSubmit={handleSubmitCandidateTurn}
                className="p-4 border-t border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#0B111B] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  <span>
                    {isListening
                      ? 'Microphone actif : parlez clairement devant les 4 examinateurs du jury...'
                      : speechRecAvailable
                      ? 'Utilisez le micro ou rédigez votre argumentation complète.'
                      : 'Saisissez votre plaidoirie structurée.'}
                  </span>
                  <button
                    type="button"
                    onClick={handleAttemptClose}
                    className="text-red-600 dark:text-red-400 font-semibold hover:underline cursor-pointer"
                  >
                    Abandonner
                  </button>
                </div>

                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={toggleMicrophone}
                    disabled={loading}
                    className={`px-3.5 py-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      isListening
                        ? 'bg-red-600 hover:bg-red-700 text-white'
                        : 'bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="w-4 h-4" />
                        <span>Arrêter</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                        <span>Micro</span>
                      </>
                    )}
                  </button>

                  <textarea
                    rows={2}
                    maxLength={1200}
                    value={answerDraft}
                    onChange={(e) => setAnswerDraft(e.target.value)}
                    placeholder="Répondez précisément au jury avec des arguments et exemples de votre niveau..."
                    className="flex-1 px-3.5 py-2 text-sm bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]"
                  />

                  <button
                    type="submit"
                    disabled={loading || !answerDraft.trim()}
                    className="px-4 py-3 bg-[#0F4C81] hover:bg-[#0B3B66] disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Répondre</span>
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
};
