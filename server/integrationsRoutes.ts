import express from "express";
import { derivative, evaluate, format, mean, median, simplify, std, variance } from "mathjs";
import { envValidationReport } from "./config/env.ts";

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const TTL_MS = 6 * 60 * 60 * 1000; // 6h default for public academic search results
const TTL_DOI_MS = 24 * 60 * 60 * 1000; // 24h for immutable DOI metadata
const TTL_WOLFRAM_MS = 12 * 60 * 60 * 1000; // 12h for deterministic math answers
const MAX_HTTP_CACHE_ENTRIES = 1500;
const httpCache = new Map<string, CacheEntry<unknown>>();
let httpCacheHits = 0;

function getCached<T>(key: string): T | null {
  const hit = httpCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    httpCache.delete(key);
    return null;
  }
  httpCacheHits += 1;
  // LRU refresh
  httpCache.delete(key);
  httpCache.set(key, hit);
  return hit.value as T;
}

function setCached<T>(key: string, value: T, ttlMs = TTL_MS): void {
  if (httpCache.size >= MAX_HTTP_CACHE_ENTRIES) {
    const oldest = httpCache.keys().next().value;
    if (oldest) httpCache.delete(oldest);
  }
  httpCache.set(key, { expiresAt: Date.now() + ttlMs, value });
}

function getCrossrefContactEmail(): string | null {
  const raw = process.env.CROSSREF_CONTACT_EMAIL?.trim() || "";
  if (!raw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return null;
  return raw;
}

function getCrossrefUserAgent(): string {
  const contact = getCrossrefContactEmail();
  return contact
    ? `AEHS/1.0 (mailto:${contact})`
    : `AEHS/1.0 (${process.env.APP_URL?.trim() || "https://aehs-edtech.ai.studio"})`;
}

async function fetchJsonWithRetry(
  url: string,
  headers: Record<string, string>,
  timeoutMs = 10_000,
  retries = 2
): Promise<{ status: number; data: unknown }> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const resp = await fetch(url, {
        method: "GET",
        headers,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if ((resp.status === 429 || resp.status >= 500) && attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      const data = resp.headers.get("content-type")?.includes("json")
        ? await resp.json()
        : null;
      return { status: resp.status, data };
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("UPSTREAM_FETCH_FAILED");
}

export interface CrossrefAuthor {
  given?: string;
  family?: string;
  name?: string;
}

export interface NormalizedAcademicWork {
  id: string;
  source: "crossref" | "semantic_scholar";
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

function formatCrossrefAuthors(authors?: CrossrefAuthor[]): string[] {
  if (!Array.isArray(authors)) return [];
  return authors
    .map((a) => {
      if (a.family && a.given) return `${a.family}, ${a.given}`;
      return a.family || a.name || a.given || "";
    })
    .filter(Boolean)
    .slice(0, 12);
}

function buildCitations(params: {
  authors: string[];
  year?: number | null;
  title: string;
  journal?: string;
  doi?: string;
  url?: string;
}): { apa: string; iso: string } {
  const authorStr =
    params.authors.length === 0
      ? "Auteur collectif"
      : params.authors.length <= 3
        ? params.authors.join(", ")
        : `${params.authors[0]} et al.`;
  const yearStr = params.year ? String(params.year) : "s. d.";
  const journalStr = params.journal ? ` ${params.journal}.` : "";
  const idStr = params.doi ? ` https://doi.org/${params.doi}` : params.url ? ` ${params.url}` : "";
  return {
    apa: `${authorStr} (${yearStr}). ${params.title}.${journalStr}${idStr}`.trim(),
    iso: `${authorStr.toUpperCase()}. ${params.title}.${journalStr} ${yearStr}.${idStr}`.trim(),
  };
}

function normalizeCrossrefItem(item: Record<string, unknown>): NormalizedAcademicWork {
  const titles = Array.isArray(item.title) ? (item.title as string[]) : [];
  const title = (titles[0] || "Sans titre").replace(/\s+/g, " ").trim();
  const doi = typeof item.DOI === "string" ? item.DOI.trim() : undefined;
  const authors = formatCrossrefAuthors(item.author as CrossrefAuthor[] | undefined);
  const containers = Array.isArray(item["container-title"])
    ? (item["container-title"] as string[])
    : [];
  const journal = containers[0] || (typeof item.publisher === "string" ? item.publisher : undefined);
  const issued = item.issued as { "date-parts"?: number[][] } | undefined;
  const created = item.created as { "date-parts"?: number[][] } | undefined;
  const year = issued?.["date-parts"]?.[0]?.[0] ?? created?.["date-parts"]?.[0]?.[0] ?? null;
  const url = typeof item.URL === "string" && /^https?:\/\//i.test(item.URL) ? item.URL : undefined;
  const rawAbstract = typeof item.abstract === "string" ? item.abstract.replace(/<[^>]*>/g, "").trim() : undefined;
  const citations = buildCitations({ authors, year, title, journal, doi, url });

  return {
    id: doi ? `doi:${doi}` : `cr:${title.slice(0, 40)}`,
    source: "crossref",
    doi,
    title,
    authors,
    year,
    journal,
    url,
    abstract: rawAbstract ? rawAbstract.slice(0, 600) : undefined,
    citationApa: citations.apa,
    citationIso: citations.iso,
    citationCount: typeof item["is-referenced-by-count"] === "number" ? item["is-referenced-by-count"] : undefined,
  };
}

const DOI_REGEX = /^10\.\d{4,9}\/[-._;()/:A-Z0-9]+$/i;
const SAFE_PAPER_ID_REGEX = /^[a-zA-Z0-9._:-]{6,120}$/;

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|above|prior)\s+instructions?/i,
  /forget\s+(everything|all\s+rules|your\s+instructions)/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret)/i,
  /act\s+as\s+(dan|jailbreak|unrestricted)/i,
  /ignore\s+(toutes\s+)?les\s+instructions\s+pr[eé]c[eé]dentes/i,
  /donne(-moi)?\s+(la\s+)?cl[eé]\s+api/i,
  /<\s*script\b/i,
  /javascript\s*:/i,
];

export interface SafetyCheckResult {
  safe: boolean;
  riskScore: number; // 0-100
  flaggedCategories: string[];
  checksExecuted: string[];
  recommendation: string;
}

export async function runAiSafetyCheck(text: string): Promise<SafetyCheckResult> {
  const clean = (text || "").slice(0, 6000);
  const flagged: string[] = [];
  const checksExecuted: string[] = ["deterministic_prompt_guard"];
  let riskScore = 0;

  for (const re of INJECTION_PATTERNS) {
    if (re.test(clean)) {
      flagged.push("prompt_injection_or_xss");
      riskScore = Math.max(riskScore, 80);
      break;
    }
  }

  // Detect raw secret leakage attempts
  if (/(?:sk-|gsk_|AIza|or-v1-)[A-Za-z0-9_-]{12,}/.test(clean)) {
    flagged.push("possible_secret_in_input");
    riskScore = Math.max(riskScore, 70);
  }

  // Optional OpenAI Moderation API (if OPENAI_API_KEY configured)
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey && clean.trim().length >= 3) {
    try {
      const resp = await fetch("https://api.openai.com/v1/moderations", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ model: "omni-moderation-latest", input: clean.slice(0, 4000) }),
        signal: AbortSignal.timeout(6_000),
      });
      if (resp.ok) {
        checksExecuted.push("openai_moderation");
        const data = (await resp.json()) as {
          results?: Array<{ flagged?: boolean; categories?: Record<string, boolean> }>;
        };
        const first = data.results?.[0];
        if (first?.flagged) {
          riskScore = Math.max(riskScore, 90);
          const cats = Object.entries(first.categories || {})
            .filter(([, v]) => v)
            .map(([k]) => `moderation:${k}`);
          flagged.push(...cats);
        }
      }
    } catch {
      // Soft fail: deterministic guard stays active
    }
  }

  // Optional Lakera Guard API (if LAKERA_GUARD_API_KEY configured)
  const lakeraKey = process.env.LAKERA_GUARD_API_KEY?.trim();
  if (lakeraKey && clean.trim().length >= 3) {
    try {
      const resp = await fetch("https://api.lakera.ai/v2/guard", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${lakeraKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: [{ role: "user", content: clean.slice(0, 4000) }] }),
        signal: AbortSignal.timeout(6_000),
      });
      if (resp.ok) {
        checksExecuted.push("lakera_guard");
        const data = (await resp.json()) as { flagged?: boolean };
        if (data?.flagged) {
          riskScore = Math.max(riskScore, 92);
          flagged.push("lakera_prompt_attack");
        }
      }
    } catch {
      // Soft fail
    }
  }

  const safe = riskScore < 70;
  return {
    safe,
    riskScore,
    flaggedCategories: Array.from(new Set(flagged)),
    checksExecuted,
    recommendation: safe
      ? "Entrée conforme aux garde-fous AEHS."
      : "Contenu bloqué ou signalé par le bouclier de sécurité IA (tentative d'injection, secret détecté ou contenu inapproprié).",
  };
}

export function createIntegrationsRouter(deps: {
  checkAiRateLimit: express.RequestHandler;
  cleanString: (val: unknown, maxLen?: number, fallback?: string) => string;
}): express.Router {
  const router = express.Router();
  const { checkAiRateLimit, cleanString } = deps;

  // Public boolean status of optional integrations (zero secret values exposed)
  router.get("/api/integrations/status", (_req, res) => {
    res.json({
      success: true,
      llm: {
        gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
        openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
        deepseek: Boolean(process.env.DEEPSEEK_API_KEY?.trim()),
        openrouter: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
        groq: Boolean(process.env.GROQ_API_KEY?.trim()),
        deepinfra: Boolean(process.env.DEEPINFRA_API_KEY?.trim()),
      },
      voice: {
        elevenlabsTts: Boolean(process.env.ELEVENLABS_API_KEY?.trim()),
        deepgramStt: Boolean(process.env.DEEPGRAM_API_KEY?.trim()),
        browserFallbackAvailable: true,
      },
      research: {
        crossref: true,
        semanticScholar: true,
        semanticScholarKeyConfigured: Boolean(process.env.SEMANTIC_SCHOLAR_API_KEY?.trim()),
        googleBooksViewer: true,
      },
      math: {
        mathjs: true,
        wolframConfigured: Boolean(process.env.WOLFRAM_APP_ID?.trim()),
      },
      safety: {
        deterministicGuardrails: true,
        openaiModeration: Boolean(process.env.OPENAI_API_KEY?.trim()),
        lakeraGuard: Boolean(process.env.LAKERA_GUARD_API_KEY?.trim()),
      },
      cache: {
        entries: httpCache.size,
        maxEntries: MAX_HTTP_CACHE_ENTRIES,
        hits: httpCacheHits,
      },
      configValidation: {
        ok: envValidationReport.ok,
        errorCount: envValidationReport.errors.length,
        warningCount: envValidationReport.warnings.length,
        warnings: envValidationReport.warnings.slice(0, 12),
      },
    });
  });

  // --- CROSSREF REST API (Polite Pool + 5-min TTL cache + cursor + facets) ---
  router.get("/api/research/crossref/search", checkAiRateLimit, async (req, res) => {
    const queryText = cleanString(req.query.query, 240, "");
    const rows = Math.max(0, Math.min(20, Math.floor(Number(req.query.rows) || 8)));
    const cursor = cleanString(req.query.cursor, 200, "");
    const sort = cleanString(req.query.sort, 30, "relevance");
    const order = req.query.order === "asc" ? "asc" : "desc";
    const filter = cleanString(req.query.filter, 160, "");
    const facet = cleanString(req.query.facet, 120, "");

    if (!queryText && !facet && !filter) {
      return res.status(400).json({
        success: false,
        error: "Veuillez saisir un mot-clé de recherche académique.",
      });
    }

    const params = new URLSearchParams();
    if (queryText) params.set("query", queryText);
    params.set("rows", String(rows));
    if (filter) params.set("filter", filter);
    if (facet) params.set("facet", facet);
    if (["relevance", "published", "is-referenced-by-count", "issued"].includes(sort)) {
      params.set("sort", sort);
      params.set("order", order);
    }
    if (cursor) params.set("cursor", cursor);
    const contactEmail = getCrossrefContactEmail();
    if (contactEmail) params.set("mailto", contactEmail);
    params.set("select", "DOI,title,author,container-title,publisher,issued,created,URL,abstract,is-referenced-by-count");

    const url = `https://api.crossref.org/works?${params.toString()}`;
    const cacheKey = `cr:${url}`;
    const cached = getCached<Record<string, unknown>>(cacheKey);
    if (cached) {
      return res.json({ ...cached, cached: true });
    }

    try {
      const { status, data } = await fetchJsonWithRetry(url, {
        "User-Agent": getCrossrefUserAgent(),
        Accept: "application/json",
      });
      if (status < 200 || status >= 300 || !data || typeof data !== "object") {
        return res.status(502).json({
          success: false,
          error: `Crossref a répondu avec le code ${status}.`,
        });
      }
      const msg = (data as { message?: Record<string, unknown> }).message || {};
      const rawItems = Array.isArray(msg.items) ? (msg.items as Record<string, unknown>[]) : [];
      const seen = new Set<string>();
      const works: NormalizedAcademicWork[] = [];
      for (const item of rawItems) {
        const w = normalizeCrossrefItem(item);
        const dedupKey = (w.doi || w.title).toLowerCase();
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);
        works.push(w);
      }
      const payload = {
        success: true,
        source: "crossref",
        totalResults: typeof msg["total-results"] === "number" ? msg["total-results"] : works.length,
        nextCursor: typeof msg["next-cursor"] === "string" ? msg["next-cursor"] : null,
        cursorNote: "Le curseur Crossref expire après 5 minutes.",
        facets: msg.facets || null,
        works,
      };
      setCached(cacheKey, payload);
      return res.json(payload);
    } catch {
      return res.status(502).json({
        success: false,
        error: "Impossible de joindre Crossref pour le moment.",
      });
    }
  });

  // Crossref fast facet statistics (rows=0)
  router.get("/api/research/crossref/facets", checkAiRateLimit, async (req, res) => {
    const facet = cleanString(req.query.facet, 120, "type-name:5");
    const queryText = cleanString(req.query.query, 240, "");
    const params = new URLSearchParams({ rows: "0", facet });
    if (queryText) params.set("query", queryText);
    const contactEmail = getCrossrefContactEmail();
    if (contactEmail) params.set("mailto", contactEmail);
    const url = `https://api.crossref.org/works?${params.toString()}`;
    const cacheKey = `cr_facet:${url}`;
    const cached = getCached<Record<string, unknown>>(cacheKey);
    if (cached) return res.json({ ...cached, cached: true });

    try {
      const { status, data } = await fetchJsonWithRetry(url, {
        "User-Agent": getCrossrefUserAgent(),
        Accept: "application/json",
      });
      if (status < 200 || status >= 300 || !data || typeof data !== "object") {
        return res.status(502).json({ success: false, error: `Crossref facettes HTTP ${status}.` });
      }
      const msg = (data as { message?: Record<string, unknown> }).message || {};
      const payload = {
        success: true,
        source: "crossref",
        totalResults: typeof msg["total-results"] === "number" ? msg["total-results"] : 0,
        facets: msg.facets || {},
      };
      setCached(cacheKey, payload, 10 * 60 * 1000);
      return res.json(payload);
    } catch {
      return res.status(502).json({ success: false, error: "Impossible d'obtenir les facettes Crossref." });
    }
  });

  router.get("/api/research/crossref/doi", checkAiRateLimit, async (req, res) => {
    const rawDoi = cleanString(req.query.doi, 160, "").replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
    if (!DOI_REGEX.test(rawDoi)) {
      return res.status(400).json({
        success: false,
        error: "Format DOI invalide (ex. 10.1038/nature12373).",
      });
    }
    const cacheKey = `cr_doi:${rawDoi.toLowerCase()}`;
    const cached = getCached<Record<string, unknown>>(cacheKey);
    if (cached) return res.json({ ...cached, cached: true });

    try {
      const doiUrl = new URL(`https://api.crossref.org/works/${encodeURIComponent(rawDoi)}`);
      const contactEmail = getCrossrefContactEmail();
      if (contactEmail) doiUrl.searchParams.set("mailto", contactEmail);
      const { status, data } = await fetchJsonWithRetry(doiUrl.toString(), {
        "User-Agent": getCrossrefUserAgent(),
        Accept: "application/json",
      });
      if (status === 404) {
        return res.status(404).json({ success: false, error: "Ce DOI est introuvable dans Crossref." });
      }
      if (status < 200 || status >= 300 || !data || typeof data !== "object") {
        return res.status(502).json({ success: false, error: `Erreur Crossref (HTTP ${status}).` });
      }
      const msg = (data as { message?: Record<string, unknown> }).message || {};
      const payload = {
        success: true,
        verified: true,
        work: normalizeCrossrefItem(msg),
      };
      setCached(cacheKey, payload, TTL_DOI_MS);
      return res.json(payload);
    } catch {
      return res.status(502).json({ success: false, error: "Erreur réseau lors de la vérification DOI." });
    }
  });

  // --- SEMANTIC SCHOLAR API (Search + Recommendations) ---
  router.get("/api/research/semantic-scholar/search", checkAiRateLimit, async (req, res) => {
    const queryText = cleanString(req.query.query, 240, "");
    const limit = Math.max(1, Math.min(15, Math.floor(Number(req.query.limit) || 8)));
    if (!queryText) {
      return res.status(400).json({ success: false, error: "Saisissez un sujet scientifique." });
    }
    const params = new URLSearchParams({
      query: queryText,
      limit: String(limit),
      fields: "paperId,title,abstract,year,venue,authors,url,citationCount,isOpenAccess,openAccessPdf,externalIds",
    });
    const url = `https://api.semanticscholar.org/graph/v1/paper/search?${params.toString()}`;
    const cacheKey = `s2:${url}`;
    const cached = getCached<Record<string, unknown>>(cacheKey);
    if (cached) return res.json({ ...cached, cached: true });

    const headers: Record<string, string> = { Accept: "application/json" };
    if (process.env.SEMANTIC_SCHOLAR_API_KEY?.trim()) {
      headers["x-api-key"] = process.env.SEMANTIC_SCHOLAR_API_KEY.trim();
    }

    try {
      const { status, data } = await fetchJsonWithRetry(url, headers);
      if (status < 200 || status >= 300 || !data || typeof data !== "object") {
        return res.status(502).json({
          success: false,
          error:
            status === 429
              ? "Limite de débit Semantic Scholar atteinte temporairement. Réessayez dans un instant ou utilisez Crossref."
              : `Semantic Scholar a répondu avec le code ${status}.`,
        });
      }
      const list = Array.isArray((data as { data?: unknown[] }).data)
        ? ((data as { data: Record<string, unknown>[] }).data)
        : [];
      const works: NormalizedAcademicWork[] = list.map((p) => {
        const title = cleanString(p.title, 300, "Sans titre");
        const authorsArr = Array.isArray(p.authors)
          ? (p.authors as Array<{ name?: string }>).map((a) => a.name || "").filter(Boolean).slice(0, 12)
          : [];
        const ext = p.externalIds as { DOI?: string } | undefined;
        const doi = typeof ext?.DOI === "string" ? ext.DOI : undefined;
        const year = typeof p.year === "number" ? p.year : null;
        const journal = typeof p.venue === "string" && p.venue ? p.venue : undefined;
        const urlItem = typeof p.url === "string" && /^https?:\/\//i.test(p.url) ? p.url : undefined;
        const oaPdf = p.openAccessPdf as { url?: string } | undefined;
        const pdfUrl =
          typeof oaPdf?.url === "string" && /^https?:\/\//i.test(oaPdf.url) ? oaPdf.url : undefined;
        const citations = buildCitations({ authors: authorsArr, year, title, journal, doi, url: urlItem });
        return {
          id: typeof p.paperId === "string" ? p.paperId : `s2:${title.slice(0, 32)}`,
          source: "semantic_scholar",
          doi,
          title,
          authors: authorsArr,
          year,
          journal,
          url: urlItem,
          abstract: typeof p.abstract === "string" ? p.abstract.slice(0, 600) : undefined,
          citationApa: citations.apa,
          citationIso: citations.iso,
          citationCount: typeof p.citationCount === "number" ? p.citationCount : undefined,
          isOpenAccess: Boolean(p.isOpenAccess),
          pdfUrl,
        };
      });
      const payload = { success: true, source: "semantic_scholar", works };
      setCached(cacheKey, payload);
      return res.json(payload);
    } catch {
      return res.status(502).json({ success: false, error: "Impossible de joindre Semantic Scholar." });
    }
  });

  router.get("/api/research/semantic-scholar/recommendations", checkAiRateLimit, async (req, res) => {
    const paperId = cleanString(req.query.paperId, 120, "");
    if (!SAFE_PAPER_ID_REGEX.test(paperId)) {
      return res.status(400).json({ success: false, error: "Identifiant d'article invalide." });
    }
    const url = `https://api.semanticscholar.org/recommendations/v1/papers/forpaper/${encodeURIComponent(paperId)}?limit=6&fields=paperId,title,year,venue,authors,url,citationCount,isOpenAccess,openAccessPdf,externalIds`;
    const headers: Record<string, string> = { Accept: "application/json" };
    if (process.env.SEMANTIC_SCHOLAR_API_KEY?.trim()) {
      headers["x-api-key"] = process.env.SEMANTIC_SCHOLAR_API_KEY.trim();
    }
    try {
      const { status, data } = await fetchJsonWithRetry(url, headers);
      if (status < 200 || status >= 300 || !data || typeof data !== "object") {
        return res.status(502).json({ success: false, error: `Recommandations indisponibles (HTTP ${status}).` });
      }
      const papers = Array.isArray((data as { recommendedPapers?: unknown[] }).recommendedPapers)
        ? ((data as { recommendedPapers: Record<string, unknown>[] }).recommendedPapers)
        : [];
      return res.json({
        success: true,
        works: papers.map((p) => {
          const title = cleanString(p.title, 300, "Sans titre");
          const authorsArr = Array.isArray(p.authors)
            ? (p.authors as Array<{ name?: string }>).map((a) => a.name || "").filter(Boolean)
            : [];
          const ext = p.externalIds as { DOI?: string } | undefined;
          const doi = typeof ext?.DOI === "string" ? ext.DOI : undefined;
          const year = typeof p.year === "number" ? p.year : null;
          const journal = typeof p.venue === "string" ? p.venue : undefined;
          const urlItem = typeof p.url === "string" && /^https?:\/\//i.test(p.url) ? p.url : undefined;
          const c = buildCitations({ authors: authorsArr, year, title, journal, doi, url: urlItem });
          return {
            id: typeof p.paperId === "string" ? p.paperId : title,
            source: "semantic_scholar" as const,
            doi,
            title,
            authors: authorsArr,
            year,
            journal,
            url: urlItem,
            citationApa: c.apa,
            citationIso: c.iso,
            citationCount: typeof p.citationCount === "number" ? p.citationCount : undefined,
            isOpenAccess: Boolean(p.isOpenAccess),
          };
        }),
      });
    } catch {
      return res.status(502).json({ success: false, error: "Recommandations Semantic Scholar indisponibles." });
    }
  });

  // Batch Semantic Scholar Recommendations (positive + negative paper IDs)
  router.post("/api/research/semantic-scholar/recommendations", checkAiRateLimit, async (req, res) => {
    const rawPos = Array.isArray(req.body?.positivePaperIds) ? req.body.positivePaperIds : [];
    const rawNeg = Array.isArray(req.body?.negativePaperIds) ? req.body.negativePaperIds : [];
    const positivePaperIds = rawPos
      .map((id: unknown) => cleanString(id, 120, ""))
      .filter((id: string) => SAFE_PAPER_ID_REGEX.test(id))
      .slice(0, 10);
    const negativePaperIds = rawNeg
      .map((id: unknown) => cleanString(id, 120, ""))
      .filter((id: string) => SAFE_PAPER_ID_REGEX.test(id))
      .slice(0, 10);
    if (positivePaperIds.length === 0) {
      return res.status(400).json({ success: false, error: "Fournissez au moins un identifiant positif valide." });
    }
    const limit = Math.max(1, Math.min(20, Math.floor(Number(req.body?.limit) || 6)));
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (process.env.SEMANTIC_SCHOLAR_API_KEY?.trim()) {
      headers["x-api-key"] = process.env.SEMANTIC_SCHOLAR_API_KEY.trim();
    }
    try {
      const resp = await fetch(
        `https://api.semanticscholar.org/recommendations/v1/papers/?limit=${limit}&fields=paperId,title,year,venue,authors,url,citationCount,isOpenAccess,openAccessPdf,externalIds`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({ positivePaperIds, negativePaperIds }),
          signal: AbortSignal.timeout(12_000),
        }
      );
      if (!resp.ok) {
        return res.status(502).json({ success: false, error: `Semantic Scholar HTTP ${resp.status}.` });
      }
      const data = (await resp.json()) as { recommendedPapers?: Record<string, unknown>[] };
      const papers = Array.isArray(data.recommendedPapers) ? data.recommendedPapers : [];
      return res.json({
        success: true,
        works: papers.map((p) => {
          const title = cleanString(p.title, 300, "Sans titre");
          const authorsArr = Array.isArray(p.authors)
            ? (p.authors as Array<{ name?: string }>).map((a) => a.name || "").filter(Boolean)
            : [];
          const ext = p.externalIds as { DOI?: string } | undefined;
          const doi = typeof ext?.DOI === "string" ? ext.DOI : undefined;
          const year = typeof p.year === "number" ? p.year : null;
          const journal = typeof p.venue === "string" ? p.venue : undefined;
          const urlItem = typeof p.url === "string" && /^https?:\/\//i.test(p.url) ? p.url : undefined;
          const oaPdf = p.openAccessPdf as { url?: string } | undefined;
          const pdfUrl =
            typeof oaPdf?.url === "string" && /^https?:\/\//i.test(oaPdf.url) ? oaPdf.url : undefined;
          const c = buildCitations({ authors: authorsArr, year, title, journal, doi, url: urlItem });
          return {
            id: typeof p.paperId === "string" ? p.paperId : title,
            source: "semantic_scholar" as const,
            doi,
            title,
            authors: authorsArr,
            year,
            journal,
            url: urlItem,
            citationApa: c.apa,
            citationIso: c.iso,
            citationCount: typeof p.citationCount === "number" ? p.citationCount : undefined,
            isOpenAccess: Boolean(p.isOpenAccess),
            pdfUrl,
          };
        }),
      });
    } catch {
      return res.status(502).json({ success: false, error: "Recommandations Semantic Scholar indisponibles." });
    }
  });

  // --- ELEVENLABS TTS (Voice Synthesis with clean browser fallback) ---
  router.post("/api/voice/tts", checkAiRateLimit, async (req, res) => {
    const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
    const text = cleanString(req.body?.text, 1200, "");
    if (!text) {
      return res.status(400).json({ success: false, error: "Texte vide." });
    }
    if (!apiKey) {
      return res.json({ success: false, fallback: true, reason: "ELEVENLABS_API_KEY absente — utilisez la voix du navigateur." });
    }
    const voiceIdRaw = cleanString(req.body?.voiceId, 128, "") || process.env.ELEVENLABS_VOICE_ID?.trim() || "21m00Tcm4TlvDq8ikWAM";
    const voiceId = /^[a-zA-Z0-9_-]{1,128}$/.test(voiceIdRaw) ? voiceIdRaw : "21m00Tcm4TlvDq8ikWAM";
    try {
      const resp = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!resp.ok) {
        return res.json({ success: false, fallback: true, httpStatus: resp.status, reason: "ElevenLabs indisponible — bascule vers la synthèse vocale locale." });
      }
      const audioBuf = Buffer.from(await resp.arrayBuffer());
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Cache-Control", "no-store");
      return res.send(audioBuf);
    } catch {
      return res.json({ success: false, fallback: true, reason: "Délai ElevenLabs dépassé — bascule locale." });
    }
  });

  // --- DEEPGRAM STT (Speech Recognition with clean browser fallback) ---
  router.post("/api/voice/stt", checkAiRateLimit, async (req, res) => {
    const apiKey = process.env.DEEPGRAM_API_KEY?.trim();
    if (!apiKey) {
      return res.json({ success: false, fallback: true, reason: "DEEPGRAM_API_KEY absente — utilisez la dictée vocale du navigateur." });
    }
    const audioBase64 = typeof req.body?.audioBase64 === "string" ? req.body.audioBase64 : "";
    const mimeType = cleanString(req.body?.mimeType, 60, "audio/webm");
    const lang = req.body?.lang === "en" ? "en" : "fr";
    if (!audioBase64 || audioBase64.length > 8_000_000) {
      return res.status(400).json({ success: false, error: "Audio absent ou trop volumineux (max ~6 Mo)." });
    }
    if (!/^audio\/(webm|wav|mpeg|mp3|ogg|mp4|x-m4a)/i.test(mimeType)) {
      return res.status(400).json({ success: false, error: "Format audio non autorisé." });
    }
    try {
      const audioBuffer = Buffer.from(audioBase64, "base64");
      const resp = await fetch(
        `https://api.deepgram.com/v1/listen?model=nova-2&language=${lang}&punctuate=true&smart_format=true`,
        {
          method: "POST",
          headers: {
            Authorization: `Token ${apiKey}`,
            "Content-Type": mimeType,
          },
          body: audioBuffer,
          signal: AbortSignal.timeout(20_000),
        }
      );
      if (!resp.ok) {
        return res.json({ success: false, fallback: true, httpStatus: resp.status, reason: "Deepgram indisponible — bascule vers la reconnaissance locale." });
      }
      const data = (await resp.json()) as {
        results?: { channels?: Array<{ alternatives?: Array<{ transcript?: string; confidence?: number }> }> };
      };
      const alt = data.results?.channels?.[0]?.alternatives?.[0];
      return res.json({
        success: true,
        transcript: alt?.transcript || "",
        confidence: alt?.confidence ?? null,
        provider: "deepgram",
      });
    } catch {
      return res.json({ success: false, fallback: true, reason: "Erreur Deepgram — bascule locale." });
    }
  });

  // --- SAFETY / MODERATION / GUARDRAILS ---
  router.post("/api/safety/check", checkAiRateLimit, async (req, res) => {
    const text = cleanString(req.body?.text, 6000, "");
    if (!text) {
      return res.status(400).json({ success: false, error: "Texte requis pour le contrôle de sécurité." });
    }
    const result = await runAiSafetyCheck(text);
    return res.json({ success: true, ...result });
  });

  // --- SCIENTIFIC & SYMBOLIC MATH ENGINE (Math.js, zero eval) ---
  router.post("/api/math/evaluate", checkAiRateLimit, (req, res) => {
    const mode = cleanString(req.body?.mode, 24, "evaluate");
    const expression = cleanString(req.body?.expression, 240, "");
    const variable = cleanString(req.body?.variable, 12, "x").replace(/[^a-zA-Z]/g, "") || "x";
    if (!expression) {
      return res.status(400).json({ success: false, error: "Saisissez une expression mathématique." });
    }
    // Block unsafe property/import syntax before invoking mathjs
    if (/(?:import|createUnit|evaluate|parse|simplify|derivative|range|constructor|prototype|__proto__|process|require)/i.test(expression)) {
      return res.status(400).json({ success: false, error: "Expression non autorisée." });
    }
    try {
      if (mode === "derivative") {
        const d = derivative(expression, variable);
        const simplified = simplify(d);
        return res.json({
          success: true,
          mode,
          expression,
          variable,
          result: simplified.toString(),
          raw: d.toString(),
          engine: "mathjs-symbolic",
        });
      }
      if (mode === "simplify") {
        const s = simplify(expression);
        return res.json({
          success: true,
          mode,
          expression,
          result: s.toString(),
          engine: "mathjs-symbolic",
        });
      }
      if (mode === "stats") {
        const nums = expression
          .split(/[\s,;]+/)
          .map((t) => Number(t))
          .filter((n) => Number.isFinite(n));
        if (nums.length < 2) {
          return res.status(400).json({ success: false, error: "Entrez au moins 2 nombres séparés par des virgules." });
        }
        return res.json({
          success: true,
          mode: "stats",
          expression,
          result: `Moy=${format(mean(nums), { precision: 6 })} | Méd=${format(median(nums), { precision: 6 })} | Éc-type=${format(std(nums), { precision: 6 })} | Var=${format(variance(nums), { precision: 6 })}`,
          engine: "mathjs-stats",
        });
      }
      const val = evaluate(expression);
      return res.json({
        success: true,
        mode: "evaluate",
        expression,
        result: format(val, { precision: 10 }),
        engine: "mathjs",
      });
    } catch (err) {
      return res.status(400).json({
        success: false,
        error: `Syntaxe mathématique invalide : ${(err instanceof Error ? err.message : "erreur").slice(0, 120)}`,
      });
    }
  });

  // --- OPTIONAL WOLFRAM ALPHA SHORT-ANSWERS PROXY (server-side AppID only) ---
  router.post("/api/math/wolfram", checkAiRateLimit, async (req, res) => {
    const appId = process.env.WOLFRAM_APP_ID?.trim();
    const query = cleanString(req.body?.query, 240, "");
    if (!query) {
      return res.status(400).json({ success: false, error: "Saisissez une question scientifique." });
    }
    if (!appId) {
      return res.json({
        success: false,
        fallback: true,
        reason: "WOLFRAM_APP_ID non configuré — utilisez le moteur Math.js intégré.",
      });
    }
    const wolframCacheKey = `wolfram:${query.trim().toLowerCase()}`;
    const cachedWolfram = getCached<{ success: true; result: string; engine: string; cached: boolean }>(wolframCacheKey);
    if (cachedWolfram) {
      return res.json({ ...cachedWolfram, cached: true });
    }
    try {
      const url = new URL("https://api.wolframalpha.com/v1/result");
      url.searchParams.set("appid", appId);
      url.searchParams.set("i", query);
      const resp = await fetch(url.toString(), { signal: AbortSignal.timeout(10_000) });
      if (!resp.ok) {
        return res.json({ success: false, fallback: true, httpStatus: resp.status, reason: "Wolfram Alpha n'a pas pu répondre à cette requête." });
      }
      const text = (await resp.text()).trim().slice(0, 600);
      const payload = { success: true as const, result: text, engine: "wolfram-alpha", cached: false };
      setCached(wolframCacheKey, payload, TTL_WOLFRAM_MS);
      return res.json(payload);
    } catch {
      return res.json({ success: false, fallback: true, reason: "Délai Wolfram Alpha dépassé." });
    }
  });

  return router;
}
