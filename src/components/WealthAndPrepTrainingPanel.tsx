import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Compass,
  Dumbbell,
  Eye,
  HelpCircle,
  Lock,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  WEALTH_MASTERY_TRACK,
  getStageWealthAndPrep,
} from '../data/wealthMasteryTrack';
import { PositionBag, hashSeed, placeCorrect } from '../engine/seededRandom';

interface WealthAndPrepTrainingPanelProps {
  stageId: string;
  stageTitle: string;
  completedPrepTrainingIds: string[];
  wealthMilestonesCompleted: string[];
  onCompletePrepTraining: (prepId: string, stageTitle: string, prepTitle: string) => void;
  onCompleteWealthMilestone?: (wealthId: string, stageTitle: string, wealthTitle: string) => void;
  compactMode?: boolean;
  onReadyProceed?: () => void;
  proceedLabel?: string;
}

export const WealthAndPrepTrainingPanel: React.FC<WealthAndPrepTrainingPanelProps> = ({
  stageId,
  stageTitle,
  completedPrepTrainingIds,
  wealthMilestonesCompleted,
  onCompletePrepTraining,
  onCompleteWealthMilestone,
  compactMode = false,
  onReadyProceed,
  proceedLabel = 'Passer à l’évaluation débloquée',
}) => {
  const moduleData = getStageWealthAndPrep(stageId);
  const { wealthModule, prepTraining } = moduleData;

  const isPrepDone = completedPrepTrainingIds.includes(prepTraining.id);
  const isWealthDone = wealthMilestonesCompleted.includes(wealthModule.id);

  const [drillIdx, setDrillIdx] = useState(0);
  const [solvedDrills, setSolvedDrills] = useState<Record<string, number>>({});
  const [wrongDrillSelection, setWrongDrillSelection] = useState<Record<string, number | null>>({});
  const [showHint, setShowHint] = useState<Record<string, boolean>>({});
  const [clickedAnomalyLineId, setClickedAnomalyLineId] = useState<string | null>(null);
  const [anomalyFound, setAnomalyFound] = useState(false);
  const [showAll16Paliers, setShowAll16Paliers] = useState(false);

  const shuffledDrills = useMemo(() => {
    const bag = new PositionBag();
    return prepTraining.drills.map((d) => {
      const seed = hashSeed(`${stageId}_${prepTraining.id}_${d.id}`);
      const safeIdx = Math.max(0, Math.min(d.correctIndex, d.options.length - 1));
      const correct = d.options[safeIdx];
      const distractors = d.options.filter((_, i) => i !== safeIdx);
      const pos = bag.next(d.options.length, seed);
      const placed = placeCorrect(correct, distractors, pos, seed + 17);
      return {
        ...d,
        options: placed.options,
        correctIndex: placed.correctIndex,
      };
    });
  }, [stageId, prepTraining]);

  const currentDrill = shuffledDrills[drillIdx] || shuffledDrills[0];
  const allDrillsSolved = shuffledDrills.every(
    (d) => solvedDrills[d.id] === d.correctIndex
  );
  const canConfirmPrep = !isPrepDone && allDrillsSolved && anomalyFound;

  const handleSelectDrillOption = (optIdx: number) => {
    if (isPrepDone) return;
    if (solvedDrills[currentDrill.id] === currentDrill.correctIndex) return;

    if (optIdx === currentDrill.correctIndex) {
      setSolvedDrills((prev) => ({ ...prev, [currentDrill.id]: optIdx }));
      setWrongDrillSelection((prev) => ({ ...prev, [currentDrill.id]: null }));
    } else {
      setWrongDrillSelection((prev) => ({ ...prev, [currentDrill.id]: optIdx }));
      setShowHint((prev) => ({ ...prev, [currentDrill.id]: true }));
    }
  };

  const handleClickAnomalyLine = (lineId: string, isAnomaly: boolean) => {
    if (isPrepDone || anomalyFound) return;
    setClickedAnomalyLineId(lineId);
    if (isAnomaly) {
      setAnomalyFound(true);
    }
  };

  const clickedLineObj = prepTraining.anomalyDossier.lines.find(
    (l) => l.id === clickedAnomalyLineId
  );

  return (
    <div className="space-y-4">
      {/* 1. Filière Rare : Devenir son propre patron & Architecture de la Richesse */}
      {!compactMode && (
        <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#D9E1EC] dark:border-[#243146]">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span>Filière Souveraine · Bâtir Son Entreprise &amp; Architecture Patrimoniale</span>
              </div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {wealthModule.pillarTag} — {wealthModule.title}
              </h3>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowAll16Paliers((v) => !v)}
                className="px-3 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#E2E8F0] dark:hover:bg-[#243146] border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
              >
                {showAll16Paliers ? 'Masquer les 16 paliers' : 'Voir le cursus Richesse (16 paliers)'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1.5">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Principe d’architecture patrimoniale
              </div>
              <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                {wealthModule.coreConcept}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 space-y-1.5">
              <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>Règle de réalité économique</span>
              </div>
              <p className="text-amber-900/90 dark:text-amber-100/90 leading-relaxed">
                {wealthModule.capitalistRealityRule}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] space-y-1.5">
              <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                Cas concret &amp; Mécanisme chiffré
              </div>
              <p className="text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                {wealthModule.concreteExample}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/60 flex flex-col justify-between gap-2.5">
              <div className="space-y-1">
                <div className="font-bold text-emerald-900 dark:text-emerald-200">
                  Mission immédiate de terrain
                </div>
                <p className="text-emerald-900/90 dark:text-emerald-100/90 leading-relaxed">
                  {wealthModule.patronActionMission}
                </p>
              </div>
              {onCompleteWealthMilestone && (
                <button
                  type="button"
                  disabled={isWealthDone}
                  onClick={() => {
                    if (!isWealthDone) {
                      onCompleteWealthMilestone(
                        wealthModule.id,
                        stageTitle,
                        wealthModule.title
                      );
                    }
                  }}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    isWealthDone
                      ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 cursor-not-allowed'
                      : 'bg-[#047857] hover:bg-[#065F46] text-white cursor-pointer'
                  }`}
                >
                  {isWealthDone ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Principe assimilé et verrouillé</span>
                    </>
                  ) : (
                    <>
                      <Award className="w-3.5 h-3.5" />
                      <span>Confirmer la maîtrise de ce pilier (+20 XP · 0 AC en pré-monétisation)</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {showAll16Paliers && (
            <div className="pt-3 border-t border-[#D9E1EC] dark:border-[#243146] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {WEALTH_MASTERY_TRACK.map((item) => {
                const isCurrent = item.stageId === stageId;
                const done = wealthMilestonesCompleted.includes(item.wealthModule.id);
                return (
                  <div
                    key={item.stageId}
                    className={`p-3 rounded-lg border text-xs space-y-1 ${
                      isCurrent
                        ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8]'
                        : done
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                        : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                      <span>Palier {item.stageOrder}</span>
                      {done && <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] dark:text-emerald-400" />}
                    </div>
                    <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                      {item.wealthModule.title}
                    </div>
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      {item.wealthModule.pillarTag}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 2. Séance d'Entraînement Préalable Obligatoire */}
      <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#D9E1EC] dark:border-[#243146]">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
              <Dumbbell className="w-4 h-4 shrink-0" />
              <span>Entraînement Préalable Obligatoire · Préparation aux Stages, Pratiques &amp; Tutoriel</span>
            </div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {prepTraining.title}
            </h3>
          </div>

          <div className="text-xs font-semibold shrink-0">
            {isPrepDone ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="w-4 h-4" />
                <span>Pré-entraînement validé &amp; verrouillé</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 tabular-nums">
                <span>
                  {Object.keys(solvedDrills).length}/3 exercices · {anomalyFound ? '1/1' : '0/1'} audit
                </span>
              </span>
            )}
          </div>
        </div>

        <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
          {prepTraining.warmupBrief}
        </p>

        {isPrepDone ? (
          <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-100">
              <ShieldCheck className="w-4 h-4 text-[#047857] dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Séance d’entraînement validée pour <strong>{stageTitle}</strong>. Vos réflexes sont prêts pour les stages, travaux pratiques et le projet tutoriel. Cette validation est définitive.
              </span>
            </div>
            {onReadyProceed && (
              <button
                type="button"
                onClick={onReadyProceed}
                className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                {proceedLabel}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Part A: 3 Guided Preparatory Drills */}
            <div className="lg:col-span-7 p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                  Atelier {drillIdx + 1}/3 · {currentDrill.phaseLabel}
                </span>
                <div className="flex items-center gap-1.5">
                  {shuffledDrills.map((d, i) => {
                    const solved = solvedDrills[d.id] === d.correctIndex;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDrillIdx(i)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer tabular-nums ${
                          drillIdx === i
                            ? 'bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B]'
                            : solved
                            ? 'bg-[#047857] text-white'
                            : 'bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] border border-[#D9E1EC] dark:border-[#243146]'
                        }`}
                      >
                        {i + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                {currentDrill.question}
              </div>

              <div className="space-y-2">
                {currentDrill.options.map((opt, idx) => {
                  const isSolved = solvedDrills[currentDrill.id] === currentDrill.correctIndex;
                  const isCorrectOpt = idx === currentDrill.correctIndex;
                  const isWrongPicked = wrongDrillSelection[currentDrill.id] === idx;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isSolved}
                      onClick={() => handleSelectDrillOption(idx)}
                      className={`w-full p-2.5 rounded-lg border text-left text-xs transition-colors flex items-center gap-2 ${
                        isSolved && isCorrectOpt
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-100 font-semibold'
                          : isWrongPicked
                          ? 'bg-red-50 dark:bg-red-950/40 border-red-400 text-red-900 dark:text-red-100'
                          : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81] dark:hover:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-md bg-[#EFF3F8] dark:bg-[#182235] flex items-center justify-center font-mono text-[11px] font-bold shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setShowHint((prev) => ({
                      ...prev,
                      [currentDrill.id]: !prev[currentDrill.id],
                    }))
                  }
                  className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{showHint[currentDrill.id] ? 'Masquer l’indice' : 'Afficher l’indice maïeutique'}</span>
                </button>

                {drillIdx < prepTraining.drills.length - 1 && (
                  <button
                    type="button"
                    onClick={() => setDrillIdx((prev) => Math.min(2, prev + 1))}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                  >
                    Exercice suivant
                  </button>
                )}
              </div>

              {showHint[currentDrill.id] && (
                <div className="p-2.5 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] text-xs text-[#0F172A] dark:text-[#F1F5F9]">
                  <strong>Indice d’entraînement :</strong> {currentDrill.hint}
                </div>
              )}

              {solvedDrills[currentDrill.id] === currentDrill.correctIndex && (
                <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-100">
                  <strong>Réussi :</strong> {currentDrill.explanation}
                </div>
              )}
            </div>

            {/* Part B: Interactive Document Anomaly Inspector */}
            <div className="lg:col-span-5 p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] flex flex-col justify-between space-y-3">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" />
                    <span>{prepTraining.anomalyDossier.title}</span>
                  </span>
                  <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
                    {prepTraining.anomalyDossier.documentType}
                  </span>
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  {prepTraining.anomalyDossier.context}
                </p>

                <div className="space-y-1.5">
                  {prepTraining.anomalyDossier.lines.map((line) => {
                    const isPicked = clickedAnomalyLineId === line.id;
                    const highlightSuccess = anomalyFound && line.isAnomaly;
                    const highlightFalseAlarm = isPicked && !line.isAnomaly;
                    return (
                      <button
                        key={line.id}
                        type="button"
                        disabled={anomalyFound}
                        onClick={() => handleClickAnomalyLine(line.id, line.isAnomaly)}
                        className={`w-full p-2.5 rounded-lg border text-left text-xs transition-colors ${
                          highlightSuccess
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-100'
                            : highlightFalseAlarm
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-amber-900 dark:text-amber-100'
                            : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81] dark:hover:border-[#38BDF8] cursor-pointer'
                        }`}
                      >
                        <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {line.label}
                        </div>
                        <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          {line.detail}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {clickedLineObj && (
                  <div
                    className={`p-2.5 rounded-lg border text-xs ${
                      clickedLineObj.isAnomaly
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-emerald-900 dark:text-emerald-100'
                        : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-900 dark:text-amber-100'
                    }`}
                  >
                    {clickedLineObj.diagnosticIfClicked}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={!canConfirmPrep}
                onClick={() => {
                  if (canConfirmPrep) {
                    onCompletePrepTraining(prepTraining.id, stageTitle, prepTraining.title);
                  }
                }}
                className={`w-full min-h-[42px] py-2.5 px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                  canConfirmPrep
                    ? 'bg-[#0F4C81] hover:bg-[#0B3B66] text-white cursor-pointer'
                    : 'bg-[#D9E1EC] dark:bg-[#243146] text-[#475569] dark:text-[#94A3B8] cursor-not-allowed'
                }`}
              >
                {!allDrillsSolved || !anomalyFound ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Terminez les 3 exercices + l’anomalie</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Valider ce Pré-entraînement Obligatoire</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
