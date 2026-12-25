import React from 'react';
import { Calculator, CheckCircle2, AlertTriangle, Sparkles, Scale } from 'lucide-react';
import { RubricCriterionResult } from '../data/wealthMasteryTrack';

export interface EvaluationRubricDisplayData {
  passed: boolean;
  scorePct: number;
  totalScore?: number;
  totalMax?: number;
  thresholdPct?: number;
  levelLabel?: string;
  gradingSource?: 'ai' | 'local';
  calculationSummary?: string;
  wordCount?: number;
  rubricBreakdown: RubricCriterionResult[];
  missingCriteria?: string[];
}

interface EvaluationRubricCardProps {
  title: string;
  feedback: string;
  rubric: EvaluationRubricDisplayData;
}

export const EvaluationRubricCard: React.FC<EvaluationRubricCardProps> = ({
  title,
  feedback,
  rubric,
}) => {
  const threshold = rubric.thresholdPct ?? 75;
  const computedTotal = rubric.rubricBreakdown.reduce((sum, c) => sum + c.score, 0);
  const computedMax = rubric.rubricBreakdown.reduce((sum, c) => sum + c.maxScore, 0) || 100;
  const displayTotal = rubric.totalScore ?? computedTotal;
  const displayMax = rubric.totalMax ?? computedMax;
  const displayPct = Math.round((displayTotal / Math.max(1, displayMax)) * 100);
  const formulaTerms = rubric.rubricBreakdown.map((c) => c.score).join(' + ');

  return (
    <div
      className={`p-4 border rounded-xl space-y-3 text-xs ${
        rubric.passed
          ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
          : 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100'
      }`}
    >
      {/* Header with exact total */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 font-bold text-[#050505] dark:text-[#E4E6EB]">
            <Sparkles className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF] shrink-0" />
            <span>{title}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
            {rubric.levelLabel && (
              <span className="inline-flex items-center gap-1 font-medium">
                <Scale className="w-3 h-3 shrink-0" />
                Barème : {rubric.levelLabel}
              </span>
            )}
            <span className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] text-[10px] font-semibold">
              {rubric.gradingSource === 'ai'
                ? 'Corrigé par IA (6 critères)'
                : 'Grille locale traçable (6 critères)'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`font-mono font-extrabold tabular-nums px-2.5 py-1 rounded-lg text-xs inline-flex items-center gap-1.5 ${
              rubric.passed ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
            }`}
          >
            {rubric.passed ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" />
            )}
            <span>
              {displayTotal}/{displayMax} ({displayPct}%)
            </span>
          </span>
        </div>
      </div>

      {/* Transparent Formula Strip */}
      <div className="p-2.5 rounded-lg bg-white/90 dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#050505] dark:text-[#E4E6EB]">
            <Calculator className="w-3.5 h-3.5 text-[#1877F2] dark:text-[#4599FF] shrink-0" />
            <span>Traçabilité du calcul :</span>
          </span>
          <span className="font-mono tabular-nums font-bold text-[#050505] dark:text-[#E4E6EB]">
            {formulaTerms} = {displayTotal}/{displayMax} ({displayPct}%)
          </span>
        </div>
        <div className="relative h-2 bg-slate-200 dark:bg-[#3A3B3C] rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              rubric.passed ? 'bg-emerald-600' : 'bg-amber-500'
            }`}
            style={{ width: `${Math.max(0, Math.min(100, displayPct))}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-slate-900/70 dark:bg-white/70"
            style={{ left: `${threshold}%` }}
            title={`Seuil de validation : ${threshold}%`}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#65676B] dark:text-[#B0B3B8]">
          <span>
            {rubric.wordCount ? `${rubric.wordCount} mots analysés · ` : ''}
            Seuil de validation : {threshold} %
          </span>
          <span className="font-semibold">
            {rubric.passed ? 'VALIDÉ' : 'À RENFORCER'}
          </span>
        </div>
      </div>

      {/* Global Feedback */}
      <p className="text-xs leading-relaxed text-[#050505] dark:text-[#E4E6EB]">
        {feedback}
      </p>

      {/* Per-criterion Detailed Breakdown with Justifications */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
        {rubric.rubricBreakdown.map((crit) => {
          const pct = Math.round((crit.score / Math.max(1, crit.maxScore)) * 100);
          return (
            <div
              key={crit.key}
              className="p-2.5 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-[11px] font-semibold text-[#050505] dark:text-[#E4E6EB] leading-snug">
                  {crit.label}
                </div>
                <span
                  className={`font-mono font-bold tabular-nums text-[11px] shrink-0 ${
                    crit.met
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {crit.score}/{crit.maxScore}
                </span>
              </div>
              <div className="h-1.5 bg-slate-200 dark:bg-[#3A3B3C] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    crit.met ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
                />
              </div>
              {crit.justification && (
                <p className="text-[10.5px] leading-relaxed text-[#65676B] dark:text-[#B0B3B8]">
                  {crit.justification}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
