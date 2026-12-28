import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ItemV2,
  OptionV2,
  ScoreResponseV2,
  ScoringResultV2,
  renderItemOptions,
  scoreItemV2,
} from '../engine/assessmentEngineV2';
import { PositionBag, seededShuffle, hashSeed } from '../engine/seededRandom';
import { getMisconceptionMeta } from '../engine/errorTaxonomy';
import {
  CheckCircle2,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Scale,
  AlertTriangle,
} from 'lucide-react';

interface InteractiveItemV2CardProps {
  item: ItemV2;
  learnerId: string;
  learnerName?: string;
  learnerAge?: number;
  stageId?: string;
  stageOrder?: number;
  stageTitle?: string;
  stageCategory?: string;
  courseId?: string;
  courseName?: string;
  sessionId?: string;
  attemptSeed: string | number;
  positionBag?: PositionBag;
  onScored?: (item: ItemV2, result: ScoringResultV2, response: ScoreResponseV2) => void;
}

type GradingSource = 'ai' | 'deterministic_exact' | 'deterministic_rubric';

export const InteractiveItemV2Card: React.FC<InteractiveItemV2CardProps> = ({
  item,
  learnerId,
  learnerName,
  learnerAge,
  stageId,
  stageOrder,
  stageTitle,
  stageCategory,
  courseId,
  courseName,
  sessionId,
  attemptSeed,
  positionBag: _positionBag,
  onScored,
}) => {
  // Freeze option order once per (item.id, learnerId, attemptSeed) so recreating
  // item references or sharing a mutable PositionBag can NEVER shuffle options mid-click.
  const frozenOrderRef = useRef<Record<string, string[]>>({});
  const renderKey = `${item.id}::${learnerId}::${attemptSeed}`;

  const renderedMcq = useMemo(() => {
    if (!item.options || item.options.length === 0) return null;
    const cachedIds = frozenOrderRef.current[renderKey];
    const freshBag = new PositionBag();
    const out = renderItemOptions(item, learnerId, attemptSeed, freshBag, cachedIds);
    if (!cachedIds) {
      frozenOrderRef.current[renderKey] = out.shownOptionIds;
    }
    return out;
    // Intentionally depend on stable primitive keys + options length/ids, not object ref alone
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderKey, item.type, item.options?.map((o) => o.id).join('|')]);

  const initialOrderIds = useMemo(() => {
    if (!item.orderItems) return [];
    const seed = hashSeed(`${learnerId}::order::${item.id}::${attemptSeed}`);
    return seededShuffle(item.orderItems, seed).map((x) => x.id);
  }, [item.id, item.orderItems, learnerId, attemptSeed]);

  const shuffledRightChoices = useMemo(() => {
    if (!item.matchPairs) return [];
    const seed = hashSeed(`${learnerId}::match::${item.id}::${attemptSeed}`);
    return seededShuffle(
      item.matchPairs.map((p) => p.right),
      seed
    );
  }, [item.id, item.matchPairs, learnerId, attemptSeed]);

  const [selectedSingleId, setSelectedSingleId] = useState<string>('');
  const [selectedMultiIds, setSelectedMultiIds] = useState<string[]>([]);
  const [tfAnswer, setTfAnswer] = useState<boolean | undefined>(undefined);
  const [tfJustId, setTfJustId] = useState<string>('');
  const [orderedIds, setOrderedIds] = useState<string[]>(initialOrderIds);
  const [matchedPairs, setMatchedPairs] = useState<Record<string, string>>({});
  const [clozeAnswers, setClozeAnswers] = useState<Record<string, string>>({});
  const [numericRawInput, setNumericRawInput] = useState<string>('');
  const [selectedSegmentId, setSelectedSegmentId] = useState<string>('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [shortText, setShortText] = useState<string>('');
  const [result, setResult] = useState<ScoringResultV2 | null>(null);
  const [gradingSource, setGradingSource] = useState<GradingSource | null>(null);
  const [isGrading, setIsGrading] = useState<boolean>(false);

  // Strict reset whenever item.id or attemptSeed changes (prevents stale feedback/selection bleed)
  useEffect(() => {
    setSelectedSingleId('');
    setSelectedMultiIds([]);
    setTfAnswer(undefined);
    setTfJustId('');
    setOrderedIds(initialOrderIds);
    setMatchedPairs({});
    setClozeAnswers({});
    setNumericRawInput('');
    setSelectedSegmentId('');
    setSelectedBranchId('');
    setShortText('');
    setResult(null);
    setGradingSource(null);
    setIsGrading(false);
  }, [item.id, attemptSeed, initialOrderIds]);

  const toggleMulti = (id: string) => {
    if (result) return;
    setSelectedMultiIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const moveOrder = (idx: number, dir: -1 | 1) => {
    if (result) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= orderedIds.length) return;
    const copy = [...orderedIds];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setOrderedIds(copy);
  };

  const handleValidate = async () => {
    if (result || isGrading) return;
    const response: ScoreResponseV2 = {
      selectedOptionId: selectedSingleId,
      selectedOptionIds: selectedMultiIds,
      tfAnswer,
      tfJustificationId: tfJustId,
      orderedIds,
      matchedPairs,
      clozeAnswers,
      numericRawInput,
      selectedSegmentId,
      selectedBranchId,
      shortText,
    };

    if (item.type === 'short_open' && shortText.trim().length > 0) {
      setIsGrading(true);
      try {
        const res = await fetch('/api/ai-correct', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            learnerName: learnerName || 'Apprenant',
            learnerAge: typeof learnerAge === 'number' && Number.isFinite(learnerAge) ? learnerAge : 18,
            stageId: stageId || item.levelId,
            stageOrder: typeof stageOrder === 'number' ? stageOrder : undefined,
            stageTitle: stageTitle || item.levelId || 'Cursus AEHS',
            stageCategory: stageCategory || undefined,
            courseId: courseId || item.subjectId,
            courseName: courseName || undefined,
            sessionId: sessionId || item.skillId,
            prompt: item.stem,
            learnerInput: shortText,
            expectedAnswer: item.shortOpenRubric?.modelAnswer || '',
            modelAnswer: item.shortOpenRubric?.modelAnswer || '',
            requiredKeywords: item.shortOpenRubric?.requiredKeywords || [],
            minWords: item.shortOpenRubric?.minWords || 5,
          }),
        });
        const data = await res.json();
        if (data.success) {
          const source: GradingSource =
            data.gradingSource === 'ai' ||
            data.gradingSource === 'deterministic_exact' ||
            data.gradingSource === 'deterministic_rubric'
              ? data.gradingSource
              : data.liveAI
              ? 'ai'
              : 'deterministic_rubric';
          const scored: ScoringResultV2 = {
            isCorrect: Boolean(data.passed),
            score: Math.max(0, Math.min(1, Number(data.scorePct ?? 0) / 100)),
            feedback: data.feedback || item.explanation,
            detectedMisconceptionIds: [],
          };
          setGradingSource(source);
          setResult(scored);
          onScored?.(item, scored, response);
          return;
        }
      } catch (err) {
        console.warn('AI correction unavailable, falling back explicitly to deterministic rubric:', err);
      } finally {
        setIsGrading(false);
      }

      const fallbackScored = scoreItemV2(item, response);
      setGradingSource('deterministic_rubric');
      setResult(fallbackScored);
      onScored?.(item, fallbackScored, response);
      return;
    }

    const scored = scoreItemV2(item, response);
    setGradingSource('deterministic_exact');
    setResult(scored);
    onScored?.(item, scored, response);
  };

  const hasTfJustifications = Boolean(item.tfJust?.justifications && item.tfJust.justifications.length > 0);

  const canSubmit = useMemo(() => {
    if (result || isGrading) return false;
    switch (item.type) {
      case 'single':
      case 'speed':
      case 'case':
        return Boolean(selectedSingleId);
      case 'multi':
        return selectedMultiIds.length > 0;
      case 'tf_just':
        return tfAnswer !== undefined && (!hasTfJustifications || Boolean(tfJustId));
      case 'order':
        return orderedIds.length > 0;
      case 'match':
        return Boolean(item.matchPairs?.every((p) => Boolean(matchedPairs[p.id])));
      case 'cloze':
        return Boolean(item.cloze?.blanks.every((b) => Boolean(clozeAnswers[b.id])));
      case 'numeric':
        return numericRawInput.trim().length > 0;
      case 'find_error':
        return Boolean(selectedSegmentId);
      case 'decision':
        return Boolean(selectedBranchId);
      case 'short_open':
        return shortText.trim().length >= 8;
      default:
        return false;
    }
  }, [
    result,
    isGrading,
    item,
    selectedSingleId,
    selectedMultiIds,
    tfAnswer,
    tfJustId,
    hasTfJustifications,
    orderedIds,
    matchedPairs,
    clozeAnswers,
    numericRawInput,
    selectedSegmentId,
    selectedBranchId,
    shortText,
  ]);

  return (
    <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-4 space-y-3 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
          <Sparkles className="w-4 h-4" />
          <span>{item.type.toUpperCase()}</span>
          <span className="text-[#475569] dark:text-[#94A3B8]">· Bloom : {item.bloom}</span>
        </div>
        {item.needsReview && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
            <AlertTriangle className="w-3 h-3" /> Contenu juridique/fiscal à valider
          </span>
        )}
      </div>

      <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
        {item.stem}
      </p>

      {(item.type === 'single' || item.type === 'speed' || item.type === 'case') &&
        renderedMcq && (
          <div className="space-y-2">
            {renderedMcq.options.map((opt: OptionV2, idx: number) => {
              const letter = String.fromCharCode(65 + idx);
              const isSelected = selectedSingleId === opt.id;
              let cls =
                'border-[#D9E1EC] dark:border-[#243146] hover:bg-[#EFF3F8] dark:hover:bg-[#182235]';
              if (result) {
                if (opt.correct) {
                  cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30';
                } else if (isSelected && !opt.correct) {
                  cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/30';
                }
              } else if (isSelected) {
                cls = 'border-[#0F4C81] dark:border-[#38BDF8] bg-[#EBF3FA] dark:bg-[#162B44]';
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={Boolean(result)}
                  onClick={() => setSelectedSingleId(opt.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition cursor-pointer flex items-start gap-2.5 ${cls}`}
                >
                  <span className="font-bold text-xs px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10">
                    {letter}
                  </span>
                  <span className="text-[#0F172A] dark:text-[#F1F5F9]">{opt.text}</span>
                </button>
              );
            })}
          </div>
        )}

      {item.type === 'multi' && renderedMcq && (
        <div className="space-y-2">
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            {item.hideCorrectCountHint
              ? 'Plusieurs réponses peuvent être exactes (nombre exact non communiqué). Notation partielle appliquée.'
              : 'Sélectionne toutes les réponses exactes.'}
          </p>
          {renderedMcq.options.map((opt: OptionV2) => {
            const checked = selectedMultiIds.includes(opt.id);
            return (
              <label
                key={opt.id}
                className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border text-sm cursor-pointer ${
                  result
                    ? opt.correct
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
                      : checked
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/30'
                      : 'border-[#D9E1EC] dark:border-[#243146]'
                    : checked
                    ? 'border-[#0F4C81] dark:border-[#38BDF8] bg-[#EBF3FA] dark:bg-[#162B44]'
                    : 'border-[#D9E1EC] dark:border-[#243146]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={Boolean(result)}
                  onChange={() => toggleMulti(opt.id)}
                  className="mt-1"
                />
                <span className="text-[#0F172A] dark:text-[#F1F5F9]">{opt.text}</span>
              </label>
            );
          })}
        </div>
      )}

      {item.type === 'tf_just' && item.tfJust && (
        <div className="space-y-3">
          <div className="flex gap-2">
            {[
              { label: 'Vrai', val: true },
              { label: 'Faux', val: false },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                disabled={Boolean(result)}
                onClick={() => setTfAnswer(btn.val)}
                className={`flex-1 py-2 rounded-lg border text-sm font-semibold cursor-pointer ${
                  tfAnswer === btn.val
                    ? 'border-[#0F4C81] dark:border-[#38BDF8] bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]'
                    : 'border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
              Justification :
            </p>
            {item.tfJust.justifications.map((j) => (
              <button
                key={j.id}
                type="button"
                disabled={Boolean(result)}
                onClick={() => setTfJustId(j.id)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                  tfJustId === j.id
                    ? 'border-[#0F4C81] dark:border-[#38BDF8] bg-[#EBF3FA] dark:bg-[#162B44]'
                    : 'border-[#D9E1EC] dark:border-[#243146]'
                } text-[#0F172A] dark:text-[#F1F5F9]`}
              >
                {j.text}
              </button>
            ))}
          </div>
        </div>
      )}

      {item.type === 'order' && item.orderItems && (
        <div className="space-y-2">
          {orderedIds.map((id, idx) => {
            const obj = item.orderItems!.find((x) => x.id === id);
            if (!obj) return null;
            return (
              <div
                key={id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]"
              >
                <span className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">#{idx + 1}</span>
                <span className="flex-1 text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                  {obj.label}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={Boolean(result) || idx === 0}
                    onClick={() => moveOrder(idx, -1)}
                    aria-label="Monter"
                    className="p-1.5 rounded border border-[#D9E1EC] dark:border-[#243146] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(result) || idx === orderedIds.length - 1}
                    onClick={() => moveOrder(idx, 1)}
                    aria-label="Descendre"
                    className="p-1.5 rounded border border-[#D9E1EC] dark:border-[#243146] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {item.type === 'match' && item.matchPairs && (
        <div className="space-y-2">
          {item.matchPairs.map((pair) => (
            <div key={pair.id} className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
              <div className="px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {pair.left}
              </div>
              <select
                disabled={Boolean(result)}
                value={matchedPairs[pair.id] || ''}
                onChange={(e) =>
                  setMatchedPairs((prev) => ({ ...prev, [pair.id]: e.target.value }))
                }
                className="px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <option value="">— Associer —</option>
                {shuffledRightChoices.map((rc) => (
                  <option key={rc} value={rc}>
                    {rc}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {item.type === 'cloze' && item.cloze && (
        <div className="space-y-2">
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            {item.cloze.textWithPlaceholders}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {item.cloze.blanks.map((b, i) => (
              <div key={b.id} className="space-y-1">
                <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  Trou #{i + 1}
                </label>
                <select
                  disabled={Boolean(result)}
                  value={clozeAnswers[b.id] || ''}
                  onChange={(e) =>
                    setClozeAnswers((prev) => ({ ...prev, [b.id]: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  <option value="">— Choisir —</option>
                  {b.choices.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {item.type === 'numeric' && item.numeric && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            disabled={Boolean(result)}
            value={numericRawInput}
            onChange={(e) => setNumericRawInput(e.target.value)}
            placeholder={`Réponse numérique${item.numeric.unit ? ` (ex: 60 000 ${item.numeric.unit})` : ''}`}
            className="flex-1 px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-sm text-[#0F172A] dark:text-[#F1F5F9]"
          />
          {item.numeric.unit && (
            <span className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
              {item.numeric.unit}
            </span>
          )}
        </div>
      )}

      {item.type === 'find_error' && item.findError && (
        <div className="space-y-2">
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Clique sur le segment ou la ligne qui contient l’erreur :
          </p>
          {item.findError.segments.map((seg) => (
            <button
              key={seg.id}
              type="button"
              disabled={Boolean(result)}
              onClick={() => setSelectedSegmentId(seg.id)}
              className={`w-full text-left px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                result && seg.isError
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
                  : selectedSegmentId === seg.id
                  ? 'border-[#0F4C81] dark:border-[#38BDF8] bg-[#EBF3FA] dark:bg-[#162B44]'
                  : 'border-[#D9E1EC] dark:border-[#243146]'
              } text-[#0F172A] dark:text-[#F1F5F9]`}
            >
              {seg.text}
            </button>
          ))}
        </div>
      )}

      {item.type === 'decision' && item.decisionBranches && (
        <div className="space-y-2">
          {item.decisionBranches.map((br) => (
            <button
              key={br.id}
              type="button"
              disabled={Boolean(result)}
              onClick={() => setSelectedBranchId(br.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm cursor-pointer flex items-center justify-between gap-2 ${
                selectedBranchId === br.id
                  ? 'border-[#0F4C81] dark:border-[#38BDF8] bg-[#EBF3FA] dark:bg-[#162B44]'
                  : 'border-[#D9E1EC] dark:border-[#243146]'
              } text-[#0F172A] dark:text-[#F1F5F9]`}
            >
              <span className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                {br.label}
              </span>
            </button>
          ))}
        </div>
      )}

      {item.type === 'short_open' && item.shortOpenRubric && (
        <textarea
          rows={3}
          disabled={Boolean(result)}
          value={shortText}
          onChange={(e) => setShortText(e.target.value)}
          placeholder={`Rédige ta réponse structurée (${item.shortOpenRubric.minWords} mots minimum)…`}
          className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-sm text-[#0F172A] dark:text-[#F1F5F9]"
        />
      )}

      {!result ? (
        <button
          type="button"
          disabled={!canSubmit}
          onClick={handleValidate}
          className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] text-sm font-semibold cursor-pointer"
        >
          {isGrading ? 'Correction en cours…' : 'Valider ma réponse'}
        </button>
      ) : (
        <div
          className={`p-3 rounded-lg border text-xs space-y-1.5 ${
            result.isCorrect
              ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
              : 'border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
            <span className="flex items-center gap-1.5">
              {result.isCorrect ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-600" />
              )}
              <span>
                {result.isCorrect
                  ? `Bravo ! Score : ${Math.round(result.score * 100)} %`
                  : `Score partiel/essai : ${Math.round(result.score * 100)} %`}
              </span>
            </span>
            {item.type === 'short_open' && gradingSource && (
              <span className="px-2 py-0.5 rounded bg-black/5 dark:bg-white/10 text-[10px] font-semibold">
                {gradingSource === 'ai'
                  ? 'Correction IA'
                  : gradingSource === 'deterministic_exact'
                  ? 'Vérification exacte'
                  : 'Grille déterministe'}
              </span>
            )}
          </div>
          <p>{result.feedback}</p>
          {result.detectedMisconceptionIds.length > 0 && (
            <div className="pt-1 border-t border-black/10 dark:border-white/10">
              {result.detectedMisconceptionIds.map((mid) => {
                const meta = getMisconceptionMeta(mid);
                return (
                  <p key={mid} className="font-medium">
                    Point de vigilance ({meta.id}) — {meta.label} : {meta.remediationRule}
                  </p>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
