import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Presentation,
  FileText,
  Volume2,
  Plus,
  Trash2,
  Home,
  Languages,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { speakText } from '../utils/speech';

type SuiteApp = 'home' | 'sheets' | 'slides' | 'english' | 'literacy';

const SHEET_COLS = ['A', 'B', 'C', 'D', 'E'] as const;
const SHEET_ROWS = [1, 2, 3, 4, 5, 6] as const;

function colIndex(letter: string): number {
  return SHEET_COLS.indexOf(letter.toUpperCase() as (typeof SHEET_COLS)[number]);
}

function getNumericCell(grid: Record<string, string>, ref: string, visited: Set<string>): number {
  const key = ref.toUpperCase();
  if (visited.has(key)) return 0;
  visited.add(key);
  const raw = (grid[key] || '').trim();
  if (!raw) return 0;
  if (raw.startsWith('=')) {
    const res = evaluateSheetFormula(raw, grid, visited);
    const n = Number(res);
    return Number.isFinite(n) ? n : 0;
  }
  const n = Number(raw.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

function expandRange(rangeStr: string): string[] {
  const m = rangeStr.trim().match(/^([A-E])([1-6]):([A-E])([1-6])$/i);
  if (!m) return [];
  const c1 = colIndex(m[1]);
  const r1 = Number(m[2]);
  const c2 = colIndex(m[3]);
  const r2 = Number(m[4]);
  const refs: string[] = [];
  for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
    for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
      refs.push(`${SHEET_COLS[c]}${r}`);
    }
  }
  return refs;
}

/**
 * Deterministic safe spreadsheet formula evaluator supporting =SUM, =AVG, =MIN, =MAX, and simple =A1+B1.
 * Zero eval() or Function() usage.
 */
function evaluateSheetFormula(
  formula: string,
  grid: Record<string, string>,
  visited = new Set<string>()
): string {
  const expr = formula.slice(1).trim();
  const upper = expr.toUpperCase();

  const fnMatch = upper.match(/^(SUM|AVG|MIN|MAX)\(([^)]+)\)$/);
  if (fnMatch) {
    const fn = fnMatch[1];
    const parts = fnMatch[2].split(',').flatMap((p) => {
      const trimmed = p.trim();
      if (trimmed.includes(':')) return expandRange(trimmed);
      return [trimmed];
    });
    const nums = parts.map((ref) => getNumericCell(grid, ref, new Set(visited)));
    if (nums.length === 0) return '0';
    if (fn === 'SUM') return String(Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100);
    if (fn === 'AVG') return String(Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100);
    if (fn === 'MIN') return String(Math.min(...nums));
    if (fn === 'MAX') return String(Math.max(...nums));
  }

  const binMatch = upper.match(/^([A-E][1-6])\s*([+\-*/])\s*([A-E][1-6])$/);
  if (binMatch) {
    const a = getNumericCell(grid, binMatch[1], new Set(visited));
    const b = getNumericCell(grid, binMatch[3], new Set(visited));
    const op = binMatch[2];
    if (op === '+') return String(Math.round((a + b) * 100) / 100);
    if (op === '-') return String(Math.round((a - b) * 100) / 100);
    if (op === '*') return String(Math.round(a * b * 100) / 100);
    if (op === '/') return b !== 0 ? String(Math.round((a / b) * 100) / 100) : '#DIV/0!';
  }

  const refMatch = upper.match(/^([A-E][1-6])$/);
  if (refMatch) return String(getNumericCell(grid, refMatch[1], new Set(visited)));

  return '#FORMULE';
}

interface SlideItem {
  id: string;
  title: string;
  body: string;
}

const ENGLISH_MODULES = [
  {
    level: 'A1–A2 · Fondations',
    reading: 'The small shop buys goods for 400 and sells them for 550. The gross profit is 150.',
    prompt: 'Explain in 2 short English sentences how you calculate profit.',
    keyWords: ['buy', 'sell', 'profit'],
  },
  {
    level: 'B1–B2 · Professionnel',
    reading: 'Cash flow measures real money available today, whereas accounting profit includes unpaid invoices.',
    prompt: 'Write a short polite email asking a supplier for a 15-day payment extension.',
    keyWords: ['dear', 'payment', 'days'],
  },
  {
    level: 'C1 · Savant & Recherche',
    reading: 'A falsifiable hypothesis must specify observable conditions under which the claim would be rejected.',
    prompt: 'State one limitation of a small sample study in academic English.',
    keyWords: ['sample', 'limitation', 'general'],
  },
];

const DIGITAL_LITERACY_STEPS = [
  { band: 'Maternelle', skill: 'Reconnaître clavier, souris, écran et boutons lecture/pause.' },
  { band: 'Primaire', skill: 'Saisir un texte propre, enregistrer un dossier, créer un tableau simple.' },
  { band: 'Secondaire', skill: 'Utiliser styles Word, formules =SUM/=AVG sous tableur et 5 diapositives claires.' },
  { band: 'Université & Master', skill: 'Automatiser des tableaux financiers, annexer des preuves et citer ses sources.' },
  { band: 'Doctorat & Pro', skill: 'Concevoir des dossiers exécutifs, audits SBOM et soutenances bilingues.' },
];

export const OfficeAndEnglishLab: React.FC = () => {
  const [activeApp, setActiveApp] = useState<SuiteApp>('home');

  // Spreadsheet state
  const [grid, setGrid] = useState<Record<string, string>>({
    A1: 'Poste',
    B1: 'Mois 1',
    C1: 'Mois 2',
    D1: 'Total',
    A2: 'Ventes',
    B2: '450000',
    C2: '520000',
    D2: '=SUM(B2:C2)',
    A3: 'Achats',
    B3: '260000',
    C3: '290000',
    D3: '=SUM(B3:C3)',
    A4: 'Marge brute',
    B4: '=B2-B3',
    C4: '=C2-C3',
    D4: '=SUM(B4:C4)',
    A5: 'Moyenne',
    B5: '=AVG(B2:B4)',
    C5: '=AVG(C2:C4)',
    D5: '=AVG(D2:D4)',
  });
  const [selectedCell, setSelectedCell] = useState<string>('D2');

  // Slides state
  const [slides, setSlides] = useState<SlideItem[]>([
    {
      id: 'sl_1',
      title: 'Diagnostic de l’entreprise',
      body: '• Chiffre d’affaires mensuel en hausse\n• Trésorerie sous tension due aux délais clients',
    },
    {
      id: 'sl_2',
      title: 'Plan d’action recommandé',
      body: '• Négocier un acompte de 30 %\n• Suivre le tableau de trésorerie chaque semaine',
    },
  ]);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  // English state
  const [engIdx, setEngIdx] = useState(0);
  const [engDraft, setEngDraft] = useState('');
  const [engChecked, setEngChecked] = useState(false);

  const engResult = useMemo(() => {
    const mod = ENGLISH_MODULES[engIdx];
    const lower = engDraft.toLowerCase();
    const hits = mod.keyWords.filter((kw) => lower.includes(kw));
    const words = engDraft.trim().split(/\s+/).filter(Boolean).length;
    return { hits, total: mod.keyWords.length, words };
  }, [engDraft, engIdx]);

  const currentSlide = slides[Math.min(activeSlideIdx, slides.length - 1)] || slides[0];

  const renderCellDisplay = (ref: string): string => {
    const raw = grid[ref] || '';
    if (raw.startsWith('=')) return evaluateSheetFormula(raw, grid);
    return raw;
  };

  return (
    <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 text-xs shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D9E1EC] dark:border-[#243146]">
        <div className="flex items-center gap-2 font-display font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
          {activeApp !== 'home' && (
            <button
              type="button"
              onClick={() => setActiveApp('home')}
              className="p-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] cursor-pointer"
              aria-label="Accueil suite bureautique"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
          <Home className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
          <span>Suite Bureautique AEHS, Informatique & Anglais Savant</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {([
            ['home', 'Accueil'],
            ['sheets', 'Tableur'],
            ['slides', 'Présentations'],
            ['literacy', 'Informatique'],
            ['english', 'Anglais'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveApp(id)}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                activeApp === id
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                  : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeApp === 'home' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => setActiveApp('sheets')}
            className="text-left p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] hover:border-[#047857] dark:hover:border-emerald-400 transition cursor-pointer space-y-1.5"
          >
            <FileSpreadsheet className="w-6 h-6 text-[#047857] dark:text-emerald-400" />
            <div className="font-display font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">Tableur (style Excel)</div>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              Cellules, budgets et formules en direct (=SUM, =AVG, =MIN, =MAX, arithmétique).
            </p>
          </button>
          <button
            type="button"
            onClick={() => setActiveApp('slides')}
            className="text-left p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] hover:border-[#B45309] dark:hover:border-amber-400 transition cursor-pointer space-y-1.5"
          >
            <Presentation className="w-6 h-6 text-[#B45309] dark:text-amber-400" />
            <div className="font-display font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">Diapositives (style PowerPoint)</div>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              Créez vos slides de soutenance, mémoire ou conseil d’administration.
            </p>
          </button>
          <button
            type="button"
            onClick={() => setActiveApp('literacy')}
            className="text-left p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] hover:border-[#0F4C81] dark:hover:border-[#38BDF8] transition cursor-pointer space-y-1.5"
          >
            <FileText className="w-6 h-6 text-[#0F4C81] dark:text-[#38BDF8]" />
            <div className="font-display font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">Parcours Informatique</div>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              Progression complète de la Maternelle au Doctorat vers les logiciels métier.
            </p>
          </button>
          <button
            type="button"
            onClick={() => setActiveApp('english')}
            className="text-left p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] hover:border-purple-500 transition cursor-pointer space-y-1.5"
          >
            <Languages className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            <div className="font-display font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">Programme d’Anglais</div>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              Lecture, écriture et écoute/oral (audio TTS) du niveau A1 jusqu’au niveau savant.
            </p>
          </button>
        </div>
      )}

      {activeApp === 'sheets' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 p-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]">
            <span className="font-mono font-bold px-2 py-0.5 rounded bg-[#047857] text-white">
              {selectedCell}
            </span>
            <input
              type="text"
              value={grid[selectedCell] || ''}
              onChange={(e) => setGrid((prev) => ({ ...prev, [selectedCell]: e.target.value }))}
              placeholder="Valeur ou formule (ex: =SUM(B2:C2), =AVG(B2:B4), =B2-B3)"
              className="flex-1 min-w-[180px] px-2.5 py-1 rounded border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] font-mono"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr>
                  <th className="w-8 p-1.5 border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]" />
                  {SHEET_COLS.map((c) => (
                    <th key={c} className="p-1.5 border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] font-mono">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SHEET_ROWS.map((r) => (
                  <tr key={r}>
                    <td className="p-1.5 border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] text-center font-mono font-bold">
                      {r}
                    </td>
                    {SHEET_COLS.map((c) => {
                      const ref = `${c}${r}`;
                      const isSel = selectedCell === ref;
                      return (
                        <td
                          key={ref}
                          onClick={() => setSelectedCell(ref)}
                          className={`p-1.5 border cursor-pointer font-mono min-w-[92px] tabular-nums ${
                            isSel
                              ? 'border-2 border-[#047857] dark:border-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 text-[#0F172A] dark:text-[#F1F5F9]'
                              : 'border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9]'
                          }`}
                        >
                          {renderCellDisplay(ref)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeApp === 'slides' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 space-y-2">
            {slides.map((sl, i) => (
              <div
                key={sl.id}
                onClick={() => setActiveSlideIdx(i)}
                className={`p-2.5 rounded-lg border cursor-pointer flex items-center justify-between gap-2 ${
                  i === activeSlideIdx
                    ? 'border-[#B45309] dark:border-amber-400 bg-amber-50 dark:bg-amber-950/30'
                    : 'border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]'
                }`}
              >
                <span className="font-semibold truncate text-[#0F172A] dark:text-[#F1F5F9]">
                  {i + 1}. {sl.title || 'Sans titre'}
                </span>
                {slides.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSlides((prev) => prev.filter((_, idx) => idx !== i));
                      setActiveSlideIdx(0);
                    }}
                    className="p-1 hover:text-red-600 cursor-pointer"
                    aria-label="Supprimer la diapositive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                setSlides((prev) => [...prev, { id: `sl_${Date.now()}`, title: 'Nouvelle diapositive', body: '• Point clé 1\n• Point clé 2' }]);
                setActiveSlideIdx(slides.length);
              }}
              className="w-full py-2 rounded-lg bg-[#B45309] hover:bg-amber-800 text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Ajouter une diapositive
            </button>
          </div>
          <div className="md:col-span-8 p-5 rounded-xl border-2 border-[#D9E1EC] dark:border-[#243146] bg-gradient-to-br from-[#F7F8FA] to-[#EBF3FA] dark:from-[#0B111B] dark:to-[#111927] space-y-3">
            <input
              type="text"
              value={currentSlide.title}
              onChange={(e) =>
                setSlides((prev) =>
                  prev.map((s, idx) => (idx === activeSlideIdx ? { ...s, title: e.target.value } : s))
                )
              }
              className="w-full text-lg font-display font-extrabold text-[#0F172A] dark:text-[#F1F5F9] bg-transparent border-b border-[#D9E1EC] dark:border-[#243146] pb-1 outline-none"
            />
            <textarea
              rows={6}
              value={currentSlide.body}
              onChange={(e) =>
                setSlides((prev) =>
                  prev.map((s, idx) => (idx === activeSlideIdx ? { ...s, body: e.target.value } : s))
                )
              }
              className="w-full bg-transparent text-sm leading-relaxed text-[#0F172A] dark:text-[#F1F5F9] outline-none resize-none"
            />
            <div className="text-[10px] text-[#475569] dark:text-[#94A3B8] text-right">
              Diapositive {activeSlideIdx + 1} / {slides.length} · AEHS Presentations
            </div>
          </div>
        </div>
      )}

      {activeApp === 'literacy' && (
        <div className="space-y-2">
          {DIGITAL_LITERACY_STEPS.map((st, idx) => (
            <div
              key={st.band}
              className="p-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] flex items-start gap-3"
            >
              <span className="w-6 h-6 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-mono font-bold flex items-center justify-center shrink-0 tabular-nums">
                {idx + 1}
              </span>
              <div>
                <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{st.band}</div>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{st.skill}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeApp === 'english' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {ENGLISH_MODULES.map((m, i) => (
              <button
                key={m.level}
                type="button"
                onClick={() => {
                  setEngIdx(i);
                  setEngChecked(false);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  engIdx === i ? 'bg-purple-600 text-white' : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                {m.level}
              </button>
            ))}
          </div>
          <div className="p-3.5 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-2">
            <div className="font-bold text-purple-900 dark:text-purple-200">Reading & Listening</div>
            <p className="text-sm italic text-[#0F172A] dark:text-[#F1F5F9]">
              “{ENGLISH_MODULES[engIdx].reading}”
            </p>
            <button
              type="button"
              onClick={() => speakText(ENGLISH_MODULES[engIdx].reading, { lang: 'en' })}
              className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" /> Écouter la prononciation (EN)
            </button>
          </div>
          <div className="space-y-1.5">
            <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">Writing Task : {ENGLISH_MODULES[engIdx].prompt}</div>
            <textarea
              rows={3}
              value={engDraft}
              onChange={(e) => {
                setEngDraft(e.target.value);
                setEngChecked(false);
              }}
              placeholder="Write your answer in English here..."
              className="w-full p-2.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <button
              type="button"
              onClick={() => setEngChecked(true)}
              className="px-4 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold cursor-pointer transition-colors"
            >
              Vérifier mon texte anglais
            </button>
            {engChecked && (
              <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong>{engResult.words} mots</strong> · Notions clés présentes :{' '}
                  <strong>{engResult.hits.length}/{engResult.total}</strong>
                  {engResult.hits.length > 0 ? ` (${engResult.hits.join(', ')})` : ''}.
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
