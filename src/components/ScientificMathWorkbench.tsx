import React, { useState } from 'react';
import { Calculator, Loader2, Sparkles, AlertCircle } from 'lucide-react';

type MathMode = 'evaluate' | 'derivative' | 'simplify' | 'stats' | 'wolfram';

const PRESETS: Array<{ label: string; mode: MathMode; expression: string; variable?: string }> = [
  { label: 'VAN actualisée', mode: 'evaluate', expression: '-100000 + 35000/(1.1^1) + 45000/(1.1^2) + 55000/(1.1^3)' },
  { label: 'Dérivée coût marginal', mode: 'derivative', expression: '0.5*x^3 - 6*x^2 + 30*x + 120', variable: 'x' },
  { label: 'Simplification algébrique', mode: 'simplify', expression: '2*x + 3*x - 4 + 2*(x + 5)' },
  { label: 'Statistiques (séries)', mode: 'stats', expression: '12, 15, 14, 18, 16, 13, 19' },
  { label: 'Intérêts composés', mode: 'evaluate', expression: '25000 * (1 + 0.08/12)^(12*5)' },
];

export const ScientificMathWorkbench: React.FC = () => {
  const [mode, setMode] = useState<MathMode>('evaluate');
  const [expression, setExpression] = useState('-100000 + 35000/(1.1^1) + 45000/(1.1^2) + 55000/(1.1^3)');
  const [variable, setVariable] = useState('x');
  const [result, setResult] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const runMath = async (custom?: { mode: MathMode; expression: string; variable?: string }) => {
    const activeMode = custom?.mode || mode;
    const activeExpr = (custom?.expression ?? expression).trim();
    const activeVar = (custom?.variable ?? variable).trim() || 'x';
    if (!activeExpr) return;

    setLoading(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const endpoint = activeMode === 'wolfram' ? '/api/math/wolfram' : '/api/math/evaluate';
      const payload =
        activeMode === 'wolfram'
          ? { query: activeExpr }
          : { mode: activeMode, expression: activeExpr, variable: activeVar };
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setErrorMsg(data?.reason || data?.error || 'Expression mathématique invalide.');
        return;
      }
      setResult(String(data.result ?? ''));
    } catch {
      setErrorMsg('Impossible de joindre le moteur Math.js serveur.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold font-display text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
            <span>Moteur Mathématique Exact (Math.js)</span>
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Calcul numérique, dérivation symbolique et simplification algébrique vérifiés côté serveur (sans approximation IA).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] text-xs">
          {(
            [
              { id: 'evaluate', label: 'Évaluer' },
              { id: 'derivative', label: 'Dériver' },
              { id: 'simplify', label: 'Simplifier' },
              { id: 'stats', label: 'Statistiques' },
              { id: 'wolfram', label: 'Wolfram' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                setResult(null);
                setErrorMsg(null);
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                mode === tab.id
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                  : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setMode(p.mode);
              setExpression(p.expression);
              if (p.variable) setVariable(p.variable);
              void runMath(p);
            }}
            className="px-2.5 py-1 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8] cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runMath();
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <input
          type="text"
          value={expression}
          onChange={(e) => setExpression(e.target.value)}
          placeholder="Ex : 2*x^3 + 5*x - 7 ou sqrt(144) + sin(pi/2)"
          className="flex-1 min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
        />
        {mode === 'derivative' && (
          <input
            type="text"
            value={variable}
            onChange={(e) => setVariable(e.target.value.slice(0, 6))}
            aria-label="Variable de dérivation"
            className="w-20 min-h-[42px] px-3 py-2 text-sm font-mono text-center rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
          />
        )}
        <button
          type="submit"
          disabled={loading || !expression.trim()}
          className="px-4 py-2 min-h-[42px] rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>Calculer</span>
        </button>
      </form>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {result !== null && (
        <div className="p-4 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
            Résultat exact ({mode}) :
          </span>
          <span className="font-mono text-base font-bold text-[#0F4C81] dark:text-[#38BDF8] break-all">
            {result}
          </span>
        </div>
      )}
    </div>
  );
};
