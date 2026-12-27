import React, { useState } from 'react';
import {
  Search,
  BookOpen,
  ShieldCheck,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  Sparkles,
  FileSearch,
} from 'lucide-react';
import { GoogleBookViewer } from './GoogleBookViewer';

interface AcademicWork {
  id: string;
  source: 'crossref' | 'semantic_scholar';
  doi?: string;
  title: string;
  authors: string[];
  year?: number | null;
  journal?: string;
  url?: string;
  abstract?: string;
  citationApa: string;
  citationIso: string;
  citationCount?: number;
  isOpenAccess?: boolean;
  pdfUrl?: string;
}

function isSafeHttpUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const AcademicResearchPanel: React.FC = () => {
  const [source, setSource] = useState<'crossref' | 'semantic' | 'doi' | 'books'>('crossref');
  const [query, setQuery] = useState('SYSCOHADA comptabilité entreprise Afrique');
  const [doiInput, setDoiInput] = useState('');
  const [bookIdInput, setBookIdInput] = useState('ISBN:0738531367');
  const [activeBookId, setActiveBookId] = useState('ISBN:0738531367');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [crossrefItems, setCrossrefItems] = useState<AcademicWork[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [doiRecord, setDoiRecord] = useState<AcademicWork | null>(null);
  const [semanticItems, setSemanticItems] = useState<AcademicWork[]>([]);
  const [recItems, setRecItems] = useState<AcademicWork[]>([]);
  const [recLoadingId, setRecLoadingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyCitation = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  const runCrossrefSearch = async (cursor?: string) => {
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({ query: q, rows: '8' });
      if (cursor) params.set('cursor', cursor);
      const resp = await fetch(`/api/research/crossref/search?${params.toString()}`);
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setErrorMsg(data?.error || 'Recherche Crossref indisponible pour le moment.');
        return;
      }
      const rows = Array.isArray(data.works) ? (data.works as AcademicWork[]) : [];
      setCrossrefItems((prev) => (cursor ? [...prev, ...rows] : rows));
      setNextCursor(typeof data.nextCursor === 'string' && data.nextCursor ? data.nextCursor : null);
    } catch {
      setErrorMsg('Impossible de joindre le service Crossref.');
    } finally {
      setLoading(false);
    }
  };

  const runSemanticSearch = async () => {
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setErrorMsg(null);
    setRecItems([]);
    try {
      const params = new URLSearchParams({ query: q, limit: '8' });
      const resp = await fetch(`/api/research/semantic-scholar/search?${params.toString()}`);
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setErrorMsg(data?.error || 'Recherche Semantic Scholar indisponible pour le moment.');
        return;
      }
      setSemanticItems(Array.isArray(data.works) ? (data.works as AcademicWork[]) : []);
    } catch {
      setErrorMsg('Impossible de joindre Semantic Scholar.');
    } finally {
      setLoading(false);
    }
  };

  const verifyDoi = async () => {
    const clean = doiInput.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    setDoiRecord(null);
    try {
      const resp = await fetch(`/api/research/crossref/doi?doi=${encodeURIComponent(clean)}`);
      const data = await resp.json();
      if (!resp.ok || !data?.success || !data.work) {
        setErrorMsg(data?.error || 'DOI introuvable ou invalide.');
        return;
      }
      setDoiRecord(data.work as AcademicWork);
    } catch {
      setErrorMsg('Erreur réseau lors de la vérification du DOI.');
    } finally {
      setLoading(false);
    }
  };

  const loadRecommendations = async (paperId: string) => {
    setRecLoadingId(paperId);
    setErrorMsg(null);
    try {
      const resp = await fetch(
        `/api/research/semantic-scholar/recommendations?paperId=${encodeURIComponent(paperId)}&limit=4`
      );
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setErrorMsg(data?.error || 'Recommandations indisponibles.');
        return;
      }
      setRecItems(Array.isArray(data.works) ? (data.works as AcademicWork[]) : []);
    } catch {
      setErrorMsg('Erreur lors du chargement des articles similaires.');
    } finally {
      setRecLoadingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold font-display text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
              <FileSearch className="w-5 h-5 text-[#0F4C81] dark:text-[#38BDF8]" />
              <span>Recherche Scientifique &amp; Liseuse Académique</span>
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Sources vérifiées : Crossref (DOI &amp; citations APA/ISO), Semantic Scholar (littérature évaluée par les pairs) et Google Books.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 p-1 bg-[#EFF3F8] dark:bg-[#182235] rounded-xl text-xs">
            {(
              [
                { id: 'crossref', label: 'Crossref' },
                { id: 'semantic', label: 'Semantic Scholar' },
                { id: 'doi', label: 'Vérifier un DOI' },
                { id: 'books', label: 'Google Books' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSource(tab.id);
                  setErrorMsg(null);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                  source === tab.id
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {(source === 'crossref' || source === 'semantic') && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (source === 'crossref') void runCrossrefSearch();
              else void runSemanticSearch();
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ex : audit financier OHADA, microfinance RDC, gouvernance PME..."
                className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="px-4 py-2 min-h-[42px] rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>Rechercher</span>
            </button>
          </form>
        )}

        {source === 'doi' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void verifyDoi();
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={doiInput}
              onChange={(e) => setDoiInput(e.target.value)}
              placeholder="Ex : 10.1038/s41586-020-2649-2"
              className="flex-1 min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <button
              type="submit"
              disabled={loading || !doiInput.trim()}
              className="px-4 py-2 min-h-[42px] rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>Vérifier le DOI</span>
            </button>
          </form>
        )}

        {source === 'books' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveBookId(bookIdInput.trim());
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={bookIdInput}
              onChange={(e) => setBookIdInput(e.target.value)}
              placeholder="ISBN:0738531367 ou identifiant OCLC/LCCN"
              className="flex-1 min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <button
              type="submit"
              className="px-4 py-2 min-h-[42px] rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Ouvrir l’aperçu</span>
            </button>
          </form>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            {errorMsg}
          </div>
        )}
      </div>

      {source === 'crossref' && crossrefItems.length > 0 && (
        <div className="space-y-3">
          {crossrefItems.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-4 space-y-2.5 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1 min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {item.title}
                  </h3>
                  <p className="text-[#475569] dark:text-[#94A3B8]">
                    {item.authors.join(', ') || 'Auteur non précisé'}
                    {item.year ? ` (${item.year})` : ''}
                    {item.journal ? ` · ${item.journal}` : ''}
                  </p>
                  {item.doi && (
                    <div className="font-mono text-[11px] text-[#0F4C81] dark:text-[#38BDF8]">
                      DOI : {item.doi}
                    </div>
                  )}
                </div>
                {isSafeHttpUrl(item.url) && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] font-semibold shrink-0"
                  >
                    <span>Source</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void copyCitation(`apa-${item.id}`, item.citationApa)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] font-semibold cursor-pointer"
                >
                  {copiedKey === `apa-${item.id}` ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  <span>Copier APA</span>
                </button>
                <button
                  type="button"
                  onClick={() => void copyCitation(`iso-${item.id}`, item.citationIso)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] font-semibold cursor-pointer"
                >
                  {copiedKey === `iso-${item.id}` ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  <span>Copier ISO 690</span>
                </button>
              </div>
            </div>
          ))}
          {nextCursor && (
            <button
              type="button"
              disabled={loading}
              onClick={() => void runCrossrefSearch(nextCursor)}
              className="px-4 py-2 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] cursor-pointer"
            >
              {loading ? 'Chargement...' : 'Charger plus de résultats'}
            </button>
          )}
        </div>
      )}

      {source === 'doi' && doiRecord && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200 text-sm">
            <ShieldCheck className="w-5 h-5" />
            <span>Référence DOI vérifiée auprès de Crossref</span>
          </div>
          <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] text-sm">{doiRecord.title}</div>
          <div className="text-[#475569] dark:text-[#94A3B8]">
            {doiRecord.authors.join(', ')} {doiRecord.year ? `(${doiRecord.year})` : ''}
            {doiRecord.journal ? ` · ${doiRecord.journal}` : ''}
          </div>
          <div className="p-3 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
            <div className="font-bold text-[11px] uppercase text-[#475569] dark:text-[#94A3B8]">Citation APA</div>
            <p>{doiRecord.citationApa}</p>
          </div>
          <div className="p-3 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
            <div className="font-bold text-[11px] uppercase text-[#475569] dark:text-[#94A3B8]">Citation ISO 690</div>
            <p>{doiRecord.citationIso}</p>
          </div>
        </div>
      )}

      {source === 'semantic' && semanticItems.length > 0 && (
        <div className="space-y-3">
          {semanticItems.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-4 space-y-2 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1 flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{p.title}</h3>
                  <p className="text-[#475569] dark:text-[#94A3B8]">
                    {p.authors.join(', ') || 'Auteur non précisé'}
                    {p.year ? ` (${p.year})` : ''}
                    {p.journal ? ` · ${p.journal}` : ''}
                    {typeof p.citationCount === 'number' ? (
                      <>
                        {' · '}
                        <span className="font-mono font-semibold">{p.citationCount} citations</span>
                      </>
                    ) : null}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {p.isOpenAccess && isSafeHttpUrl(p.pdfUrl) && (
                    <a
                      href={p.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold"
                    >
                      PDF ouvert
                    </a>
                  )}
                  {isSafeHttpUrl(p.url) && (
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] font-semibold"
                    >
                      <span>Fiche</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
              {p.abstract && (
                <p className="text-[#475569] dark:text-[#94A3B8] line-clamp-3 leading-relaxed">
                  {p.abstract}
                </p>
              )}
              <button
                type="button"
                onClick={() => void loadRecommendations(p.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] font-semibold text-[#0F4C81] dark:text-[#38BDF8] cursor-pointer"
              >
                {recLoadingId === p.id ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Sparkles className="w-3 h-3" />
                )}
                <span>Articles similaires</span>
              </button>
            </div>
          ))}

          {recItems.length > 0 && (
            <div className="rounded-xl border border-[#BFD9F2] dark:border-[#264366] bg-[#EBF3FA] dark:bg-[#162B44] p-4 space-y-2.5 text-xs">
              <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                Recommandations Semantic Scholar
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {recItems.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] space-y-1"
                  >
                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] line-clamp-2">{r.title}</div>
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      {r.year || '—'} · {r.citationCount ?? 0} citations
                    </div>
                    {isSafeHttpUrl(r.url) && (
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8] hover:underline"
                      >
                        <span>Consulter</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {source === 'books' && <GoogleBookViewer identifier={activeBookId} />}
    </div>
  );
};
