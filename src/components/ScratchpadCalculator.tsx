import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calculator, Copy, CheckCircle2, Trash2, Plus, X } from 'lucide-react';

export interface ScratchpadEntry {
  id: string;
  label: string;
  expression: string;
  result: string;
  unit: string;
  sessionTag: string;
  createdAtIso: string;
}

const STORAGE_KEY = 'aehs_scratchpad_calculator_v1';

/**
 * Deterministic safe arithmetic evaluator (+, -, *, /, parentheses, decimals).
 * Zero eval() or Function() usage.
 */
function safeEvaluateArithmetic(rawExpr: string): number | null {
  const cleaned = rawExpr
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/,/g, '.');
  if (!cleaned || !/^[0-9+\-*/().]+$/.test(cleaned)) return null;

  let pos = 0;
  const peek = () => cleaned[pos];
  const consume = () => cleaned[pos++];

  const parseNumber = (): number => {
    let start = pos;
    if (peek() === '+' || peek() === '-') consume();
    while (pos < cleaned.length && /[0-9.]/.test(cleaned[pos])) pos++;
    const token = cleaned.slice(start, pos);
    const num = Number(token);
    if (!Number.isFinite(num)) throw new Error('NaN');
    return num;
  };

  const parseFactor = (): number => {
    if (peek() === '(') {
      consume();
      const val = parseExpr();
      if (peek() !== ')') throw new Error('Paren');
      consume();
      return val;
    }
    if (peek() === '-') {
      consume();
      return -parseFactor();
    }
    if (peek() === '+') {
      consume();
      return parseFactor();
    }
    return parseNumber();
  };

  const parseTerm = (): number => {
    let val = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const rhs = parseFactor();
      if (op === '*') val *= rhs;
      else {
        if (rhs === 0) throw new Error('Div0');
        val /= rhs;
      }
    }
    return val;
  };

  const parseExpr = (): number => {
    let val = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const rhs = parseTerm();
      if (op === '+') val += rhs;
      else val -= rhs;
    }
    return val;
  };

  try {
    const out = parseExpr();
    if (pos !== cleaned.length || !Number.isFinite(out)) return null;
    return Math.round(out * 10000) / 10000;
  } catch {
    return null;
  }
}

interface ScratchpadCalculatorProps {
  sessionTag?: string;
  onInsertAppendix?: (appendixText: string) => void;
  compact?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  courseTitle?: string;
  sessionTitle?: string;
}

export const ScratchpadCalculator: React.FC<ScratchpadCalculatorProps> = ({
  sessionTag,
  onInsertAppendix,
  compact = false,
  isOpen,
  onClose,
  courseTitle,
  sessionTitle,
}) => {
  const effectiveTag = sessionTag || [courseTitle, sessionTitle].filter(Boolean).join(' · ') || 'Général';
  const [entries, setEntries] = useState<ScratchpadEntry[]>(() => {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as ScratchpadEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [label, setLabel] = useState('');
  const [expression, setExpression] = useState('');
  const [unit, setUnit] = useState('CDF');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, 60)));
    } catch {
      // Ignore quota
    }
  }, [entries]);

  const handleCompute = () => {
    setError('');
    const result = safeEvaluateArithmetic(expression);
    if (result === null) {
      setError('Expression invalide. Utilisez uniquement chiffres, +, -, *, /, parenthèses.');
      return;
    }
    const item: ScratchpadEntry = {
      id: `calc_${Date.now().toString(36)}`,
      label: label.trim() || 'Calcul intermédiaire',
      expression: expression.trim(),
      result: result.toLocaleString('fr-FR'),
      unit: unit.trim() || 'u.',
      sessionTag: effectiveTag,
      createdAtIso: new Date().toISOString(),
    };
    setEntries((prev) => [item, ...prev].slice(0, 60));
    setLabel('');
    setExpression('');
  };

  const buildAppendixText = (): string => {
    if (entries.length === 0) return '';
    const lines = [
      'ANNEXE — CALCULS JUSTIFICATIFS (ScratchpadCalculator AEHS)',
      ...entries.map(
        (e, i) =>
          `${i + 1}. ${e.label} [${e.sessionTag}] : ${e.expression} = ${e.result} ${e.unit}`
      ),
    ];
    return lines.join('\n');
  };

  const handleCopy = () => {
    const txt = buildAppendixText();
    if (!txt) return;
    navigator.clipboard?.writeText(txt).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (isOpen === false) return null;

  const panelContent = (
    <div className={`rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] ${compact ? 'p-3' : 'p-4'} space-y-3 text-xs min-w-0 ${isOpen ? 'w-full max-w-xl max-h-[88dvh] overflow-y-auto shadow-2xl' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-display font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          <Calculator className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
          <span>Calculatrice de brouillon & Annexe traçable</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-[#475569] dark:text-[#94A3B8] tabular-nums">
            {entries.length} calcul{entries.length > 1 ? 's' : ''} enregistré{entries.length > 1 ? 's' : ''}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
              aria-label="Fermer la calculatrice"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Libellé (ex: Total, Moyenne)"
          className="sm:col-span-4 px-2.5 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
        />
        <input
          type="text"
          value={expression}
          onChange={(e) => setExpression(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleCompute()}
          placeholder="Calcul (ex: (12+8)*2)"
          className="sm:col-span-5 px-2.5 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] font-mono"
        />
        <input
          type="text"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          placeholder="Unité"
          className="sm:col-span-1 px-2 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] text-center"
        />
        <button
          type="button"
          onClick={handleCompute}
          className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Calculer
        </button>
      </div>

      {error && <div className="text-[11px] text-red-600 dark:text-red-400">{error}</div>}

      {entries.length > 0 && (
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]"
            >
              <div className="min-w-0">
                <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                  {entry.label}{' '}
                  <span className="text-[10px] font-normal text-[#475569] dark:text-[#94A3B8]">
                    [{entry.sessionTag}]
                  </span>
                </div>
                <div className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums">
                  {entry.expression} ={' '}
                  <strong className="text-[#0F4C81] dark:text-[#38BDF8]">
                    {entry.result} {entry.unit}
                  </strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEntries((prev) => prev.filter((x) => x.id !== entry.id))}
                className="p-1 text-[#475569] dark:text-[#94A3B8] hover:text-red-600 cursor-pointer"
                aria-label="Supprimer le calcul"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {entries.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Annexe copiée' : 'Copier comme annexe'}</span>
          </button>
          {onInsertAppendix && (
            <button
              type="button"
              onClick={() => onInsertAppendix(buildAppendixText())}
              className="px-3 py-1.5 rounded-lg bg-[#047857] hover:bg-[#065F46] text-white font-semibold cursor-pointer transition-colors"
            >
              Insérer dans mon rapport Word
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (isOpen === true && onClose) {
    const modal = (
      <div
        className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {panelContent}
      </div>
    );
    return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
  }

  return panelContent;
};
