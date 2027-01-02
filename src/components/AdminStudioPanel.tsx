import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Cloud,
  Download,
  FileCode2,
  Gauge,
  GitBranch,
  HardDrive,
  RefreshCw,
  Play,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  AEHS_PAGE_INVENTORY,
  AEHS_STUDIO_RULES_VERSION,
  AEHS_WORKING_RULES,
  collectLiveBrowserPerf,
  loadLocalAgentTraces,
  loadLocalAnalysisReports,
  loadLocalBookSkills,
  parseBookToSkillLocal,
  saveLocalAgentTraces,
  saveLocalAnalysisReports,
  saveLocalBookSkillRawText,
  saveLocalBookSkills,
  searchBookSkillsLocal,
  type AgentOrchestrationTaskType,
  type AgentTraceRecord,
  type AnalysisFinding,
  type AnalysisReportRecord,
  type BookSkillRecord,
  type FindingSeverity,
  type LiveBrowserPerfSnapshot,
  type StudioSubTab,
} from '../utils/studioGovernance';
import {
  deleteCloudAgentTrace,
  deleteCloudBookSkill,
  fetchCloudAgentTraces,
  fetchCloudAnalysisReports,
  fetchCloudBookSkills,
  publishCloudSkill,
  saveCloudAgentTrace,
  saveCloudAnalysisReport,
  saveCloudBookSkill,
  unpublishCloudSkill,
} from '../utils/studioFirestoreSync';
import { AdminStudioIntegrityTab } from './AdminStudioIntegrityTab';

interface AdminStudioPanelProps {
  authHeaders: (forceRefresh?: boolean) => Promise<Record<string, string> | null>;
  userEmail: string;
}

interface AiUsageUserRow {
  userKey: string;
  label: string;
  dateKey: string;
  totalCalls: number;
  byProvider: {
    gemini: number;
    openai: number;
    openrouter: number;
    local: number;
  };
  cacheHits: number;
  quotaBlocked: number;
  errorCalls: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  dailyLimit: number;
  remainingQuota: number;
  lastEndpoint: string;
  lastUpdatedIso: string;
}

interface AiUsageSnapshot {
  dateKey: string;
  defaultDailyLimit: number;
  totals: {
    activeUsers: number;
    totalCalls: number;
    cacheHits: number;
    quotaBlocked: number;
    errorCalls: number;
    avgLatencyMs: number;
  };
  users: AiUsageUserRow[];
}

interface RepoReviewPayload {
  rulesVersion: string;
  report: AnalysisReportRecord;
  largeChunks: Array<{ file: string; kb: number }>;
  distChunksCount: number;
  totalDistKb: number;
}

const SUB_TABS: Array<{ id: StudioSubTab; label: string; Icon: React.FC<{ className?: string }> }> = [
  { id: 'ai_quotas', label: 'Quotas IA', Icon: Gauge },
  { id: 'books_to_skills', label: 'Livres → Skills', Icon: BookOpen },
  { id: 'orchestration', label: 'Orchestration', Icon: GitBranch },
  { id: 'code_review_rules', label: 'Revue & Règles', Icon: FileCode2 },
  { id: 'perf_pages', label: 'Perf & Pages', Icon: Activity },
  { id: 'integrity_evidence', label: 'Intégrité & Preuves', Icon: ShieldCheck },
];

const SEVERITY_STYLES: Record<FindingSeverity, { label: string; text: string; bg: string; border: string }> = {
  nominal: {
    label: 'Nominal',
    text: 'text-emerald-300',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
  },
  warning: {
    label: 'À surveiller',
    text: 'text-amber-300',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
  },
  critical: {
    label: 'Critique',
    text: 'text-rose-300',
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/30',
  },
};

function triggerDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsv(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function reportToMarkdown(report: AnalysisReportRecord): string {
  const lines = [
    `# Rapport AEHS (${report.kind})`,
    `- Date : ${new Date(report.createdAtIso).toLocaleString('fr-FR')}`,
    `- Auteur : ${report.author}`,
    `- Résumé : ${report.summary}`,
    '',
    '## Constats',
    ...report.findings.map(
      (f) =>
        `- **[${SEVERITY_STYLES[f.severity].label}] ${f.target}**${f.metric ? ` (${f.metric})` : ''}\n  - Détail : ${f.detail}\n  - Recommandation : ${f.recommendation}`
    ),
  ];
  return lines.join('\n');
}

function mergeById<T extends { id: string }>(localItems: T[], cloudItems: T[], maxItems: number): T[] {
  const map = new Map<string, T>();
  for (const item of cloudItems) map.set(item.id, item);
  for (const item of localItems) {
    if (!map.has(item.id)) map.set(item.id, item);
  }
  return Array.from(map.values()).slice(0, maxItems);
}

export const AdminStudioPanel: React.FC<AdminStudioPanelProps> = ({
  authHeaders,
  userEmail,
}) => {
  const [subTab, setSubTab] = useState<StudioSubTab>('ai_quotas');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  // --- Shared persisted collections (localStorage + bounded Firestore) ---
  const [skills, setSkills] = useState<BookSkillRecord[]>(() => loadLocalBookSkills());
  const [reports, setReports] = useState<AnalysisReportRecord[]>(() => loadLocalAnalysisReports());
  const [traces, setTraces] = useState<AgentTraceRecord[]>(() => loadLocalAgentTraces());
  const [cloudStatus, setCloudStatus] = useState<'idle' | 'syncing' | 'ok' | 'local_only'>('idle');

  // --- Tab 1: AI Quotas ---
  const [usage, setUsage] = useState<AiUsageSnapshot | null>(null);
  const [usageCacheHitsTotal, setUsageCacheHitsTotal] = useState<number>(0);
  const [usageLoading, setUsageLoading] = useState(false);
  const [usageError, setUsageError] = useState<string | null>(null);
  const [quotaSearch, setQuotaSearch] = useState('');
  const [quotaSort, setQuotaSort] = useState<'calls' | 'blocked' | 'latency'>('calls');
  const [defaultLimitInput, setDefaultLimitInput] = useState('');
  const [rowLimitDrafts, setRowLimitDrafts] = useState<Record<string, string>>({});
  const [savingLimitKey, setSavingLimitKey] = useState<string | null>(null);

  // --- Tab 2: Book -> Skill ---
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookSourceName, setBookSourceName] = useState('texte_colle.txt');
  const [bookText, setBookText] = useState('');
  const [bookDocxBase64, setBookDocxBase64] = useState('');
  const [bookMode, setBookMode] = useState<'local' | 'ai_enriched'>('local');
  const [convertingBook, setConvertingBook] = useState(false);
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [skillSearchQuery, setSkillSearchQuery] = useState('');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // --- Tab 3: Orchestration ---
  const [orchTaskType, setOrchTaskType] = useState<AgentOrchestrationTaskType>('course_audit');
  const [orchTitle, setOrchTitle] = useState('Audit pédagogique OHADA');
  const [orchText, setOrchText] = useState('');
  const [orchRules, setOrchRules] = useState<string[]>(['R-SEC-02', 'R-PED-01', 'R-DATA-02']);
  const [orchUseAi, setOrchUseAi] = useState(false);
  const [orchBusy, setOrchBusy] = useState(false);
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);

  // --- Tab 4: Repo Review & Working Rules ---
  const [repoReview, setRepoReview] = useState<RepoReviewPayload | null>(null);
  const [repoLoading, setRepoLoading] = useState(false);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [findingSeverityFilter, setFindingSeverityFilter] = useState<'all' | FindingSeverity>('all');
  const [ruleCategoryFilter, setRuleCategoryFilter] = useState<string>('all');

  // --- Tab 5: Live Perf & Pages ---
  const [perfSnap, setPerfSnap] = useState<LiveBrowserPerfSnapshot>(() => collectLiveBrowserPerf());
  const [pageFilter, setPageFilter] = useState<'all' | 'warning' | 'nominal'>('all');

  const showNotice = useCallback((kind: 'ok' | 'warn' | 'err', text: string) => {
    setNotice({ kind, text });
  }, []);

  // Load bounded Firestore collections once on mount
  const syncCloudCollections = useCallback(async () => {
    setCloudStatus('syncing');
    const [skRes, rpRes, trRes] = await Promise.all([
      fetchCloudBookSkills(),
      fetchCloudAnalysisReports(),
      fetchCloudAgentTraces(),
    ]);

    let anyDenied = false;
    if (skRes.ok && skRes.data) {
      setSkills((prev) => {
        const merged = mergeById(prev, skRes.data!, 20);
        saveLocalBookSkills(merged);
        return merged;
      });
    } else if (skRes.error) {
      anyDenied = true;
    }

    if (rpRes.ok && rpRes.data) {
      setReports((prev) => {
        const merged = mergeById(prev, rpRes.data!, 25);
        saveLocalAnalysisReports(merged);
        return merged;
      });
    } else if (rpRes.error) {
      anyDenied = true;
    }

    if (trRes.ok && trRes.data) {
      setTraces((prev) => {
        const merged = mergeById(prev, trRes.data!, 25);
        saveLocalAgentTraces(merged);
        return merged;
      });
    } else if (trRes.error) {
      anyDenied = true;
    }

    setCloudStatus(anyDenied ? 'local_only' : 'ok');
  }, []);

  // Fetch AI usage stats from server
  const fetchAiUsage = useCallback(
    async (isRetry = false) => {
      setUsageLoading(true);
      setUsageError(null);
      try {
        const headers = await authHeaders(isRetry);
        if (!headers) {
          setUsageError('Session non authentifiée.');
          return;
        }
        const res = await fetch('/api/admin/studio/ai-usage', { headers, cache: 'no-store' });
        if (res.status === 401 && !isRetry) {
          await fetchAiUsage(true);
          return;
        }
        const data = await res.json();
        if (!res.ok || !data?.success) {
          setUsageError(data?.error || 'Impossible de charger les statistiques IA.');
          return;
        }
        setUsage(data.usage as AiUsageSnapshot);
        setDefaultLimitInput(String(data.usage?.defaultDailyLimit ?? 120));
        setUsageCacheHitsTotal(Number(data.cacheStats?.hits ?? data.usage?.totals?.cacheHits ?? 0));
      } catch (err) {
        setUsageError(err instanceof Error ? err.message : 'Erreur réseau.');
      } finally {
        setUsageLoading(false);
      }
    },
    [authHeaders]
  );

  const runRepoReview = useCallback(
    async (isRetry = false) => {
      setRepoLoading(true);
      setRepoError(null);
      try {
        const headers = await authHeaders(isRetry);
        if (!headers) {
          setRepoError('Session non authentifiée.');
          return;
        }
        const res = await fetch('/api/admin/studio/repo-review', { headers, cache: 'no-store' });
        if (res.status === 401 && !isRetry) {
          await runRepoReview(true);
          return;
        }
        const data = await res.json();
        if (!res.ok || !data?.success) {
          setRepoError(data?.error || 'Audit du dépôt indisponible.');
          return;
        }
        setRepoReview({
          rulesVersion: data.rulesVersion,
          report: data.report,
          largeChunks: Array.isArray(data.largeChunks) ? data.largeChunks : [],
          distChunksCount: Number(data.distChunksCount || 0),
          totalDistKb: Number(data.totalDistKb || 0),
        });
      } catch (err) {
        setRepoError(err instanceof Error ? err.message : 'Erreur réseau.');
      } finally {
        setRepoLoading(false);
      }
    },
    [authHeaders]
  );

  useEffect(() => {
    void fetchAiUsage();
    void syncCloudCollections();
  }, [fetchAiUsage, syncCloudCollections]);

  useEffect(() => {
    if (subTab === 'code_review_rules' && !repoReview && !repoLoading) {
      void runRepoReview();
    }
    if (subTab === 'perf_pages') {
      setPerfSnap(collectLiveBrowserPerf());
    }
  }, [subTab, repoReview, repoLoading, runRepoReview]);

  // --- Quota update handlers ---
  const handleSaveDailyLimit = async (userKey?: string) => {
    const raw = userKey ? rowLimitDrafts[userKey] : defaultLimitInput;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 5000) {
      showNotice('err', 'Entrez un plafond valide entre 0 et 5000 appels/jour.');
      return;
    }
    const busyKey = userKey || '__global__';
    setSavingLimitKey(busyKey);
    try {
      const headers = await authHeaders(false);
      if (!headers) return;
      const res = await fetch('/api/admin/studio/ai-usage/limit', {
        method: 'POST',
        headers,
        body: JSON.stringify({ userKey: userKey || '', dailyLimit: Math.round(parsed) }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        showNotice('err', data?.error || 'Échec de mise à jour du plafond.');
        return;
      }
      setUsage(data.usage as AiUsageSnapshot);
      if (userKey) {
        setRowLimitDrafts((prev) => {
          const next = { ...prev };
          delete next[userKey];
          return next;
        });
      } else {
        setDefaultLimitInput(String(data.dailyLimit));
      }
      showNotice(
        'ok',
        userKey
          ? `Plafond utilisateur mis à jour à ${data.dailyLimit} appels/jour.`
          : `Plafond global par défaut mis à jour à ${data.dailyLimit} appels/jour.`
      );
    } catch {
      showNotice('err', 'Erreur réseau lors de la sauvegarde du plafond.');
    } finally {
      setSavingLimitKey(null);
    }
  };

  const filteredUsageUsers = useMemo(() => {
    const rows = usage?.users ? [...usage.users] : [];
    const q = quotaSearch.trim().toLowerCase();
    const filtered = q
      ? rows.filter(
          (r) =>
            r.label.toLowerCase().includes(q) ||
            r.lastEndpoint.toLowerCase().includes(q) ||
            r.userKey.toLowerCase().includes(q)
        )
      : rows;
    filtered.sort((a, b) => {
      if (quotaSort === 'blocked') return b.quotaBlocked - a.quotaBlocked || b.totalCalls - a.totalCalls;
      if (quotaSort === 'latency') return b.p95LatencyMs - a.p95LatencyMs;
      return b.totalCalls - a.totalCalls;
    });
    return filtered;
  }, [usage, quotaSearch, quotaSort]);

  const exportUsageCsv = () => {
    if (!filteredUsageUsers.length) return;
    const header = [
      'Utilisateur',
      'Date',
      'Appels',
      'Gemini',
      'OpenAI',
      'OpenRouter',
      'Local',
      'CacheHits',
      'Bloques',
      'Erreurs',
      'LatenceMoyMs',
      'P95Ms',
      'Plafond',
      'Restant',
      'DernierEndpoint',
    ].join(',');
    const lines = filteredUsageUsers.map((r) =>
      [
        escapeCsv(r.label),
        escapeCsv(r.dateKey),
        r.totalCalls,
        r.byProvider.gemini,
        r.byProvider.openai,
        r.byProvider.openrouter,
        r.byProvider.local,
        r.cacheHits,
        r.quotaBlocked,
        r.errorCalls,
        r.avgLatencyMs,
        r.p95LatencyMs,
        r.dailyLimit,
        r.remainingQuota,
        escapeCsv(r.lastEndpoint),
      ].join(',')
    );
    triggerDownload(`aehs-quotas-ia-${usage?.dateKey || 'jour'}.csv`, [header, ...lines].join('\n'), 'text/csv;charset=utf-8');
  };

  // --- Book-to-skill handlers ---
  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBookSourceName(file.name.slice(0, 100));
    if (!bookTitle.trim()) {
      setBookTitle(file.name.replace(/\.(txt|md|docx)$/i, '').slice(0, 120));
    }
    if (/\.docx$/i.test(file.name)) {
      if (file.size > 5 * 1024 * 1024) {
        showNotice('err', 'Fichier .docx trop lourd (maximum 5 Mo).');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        setBookDocxBase64(base64);
        setBookText('');
        showNotice('ok', `Fichier Word « ${file.name} » prêt pour extraction serveur.`);
      };
      reader.readAsDataURL(file);
    } else {
      const text = await file.text();
      setBookDocxBase64('');
      setBookText(text.slice(0, 120_000));
      showNotice('ok', `Fichier « ${file.name} » chargé (${text.length} caractères).`);
    }
    e.target.value = '';
  };

  const handleConvertBook = async () => {
    if (!bookDocxBase64 && bookText.trim().length < 40) {
      showNotice('err', 'Collez au moins 40 caractères ou importez un fichier .txt, .md ou .docx.');
      return;
    }
    setConvertingBook(true);
    try {
      let skill: BookSkillRecord | null = null;
      const headers = await authHeaders(false);

      if (headers) {
        const res = await fetch('/api/admin/studio/book-to-skill', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            title: bookTitle.trim() || 'Skill sans titre',
            author: bookAuthor.trim() || 'Auteur non précisé',
            sourceName: bookSourceName,
            text: bookDocxBase64 ? '' : bookText,
            docxBase64: bookDocxBase64 || '',
            mode: bookMode,
          }),
        });
        const data = await res.json();
        if (res.ok && data?.success && data?.skill) {
          skill = data.skill as BookSkillRecord;
          if (data.shield?.flagged) {
            showNotice(
              'warn',
              `Skill créé avec alerte sécurité (${data.shield.detectedPatterns.join(', ')}). Vérifiez la source.`
            );
          } else {
            showNotice(
              'ok',
              data.fromCache
                ? 'Skill chargé depuis le cache IA existant (0 nouvel appel facturé).'
                : skill.modeUsed === 'ai_enriched'
                ? 'Skill enrichi via Gemini serveur et indexé localement.'
                : 'Skill structuré en local (0 appel IA).'
            );
          }
        } else if (data?.fallbackSkill) {
          skill = data.fallbackSkill as BookSkillRecord;
          showNotice('warn', data?.error || 'Basculé en mode local (0 appel IA).');
        } else if (!res.ok) {
          showNotice('err', data?.error || 'Erreur serveur lors de la conversion.');
          return;
        }
      }

      if (!skill && !bookDocxBase64) {
        skill = parseBookToSkillLocal({
          title: bookTitle.trim() || 'Skill sans titre',
          author: bookAuthor.trim(),
          sourceName: bookSourceName,
          rawText: bookText,
          createdBy: userEmail || 'admin',
        });
        showNotice('ok', 'Skill généré hors ligne en mode local (0 appel IA).');
      }

      if (skill) {
        if (bookText) saveLocalBookSkillRawText(skill.id, bookText);
        setSkills((prev) => {
          const next = [skill!, ...prev.filter((s) => s.id !== skill!.id)].slice(0, 20);
          saveLocalBookSkills(next);
          return next;
        });
        setSelectedSkillId(skill.id);
        setQuizAnswers({});
        const cloudRes = await saveCloudBookSkill(skill);
        if (!cloudRes.ok && cloudRes.error) {
          setCloudStatus('local_only');
          showNotice('warn', `Sauvegardé en local. Cloud : ${cloudRes.error}`);
        } else if (cloudRes.ok) {
          setCloudStatus('ok');
        }
      }
    } catch {
      if (!bookDocxBase64 && bookText.trim().length >= 40) {
        const local = parseBookToSkillLocal({
          title: bookTitle.trim() || 'Skill sans titre',
          author: bookAuthor.trim(),
          sourceName: bookSourceName,
          rawText: bookText,
          createdBy: userEmail || 'admin',
        });
        saveLocalBookSkillRawText(local.id, bookText);
        setSkills((prev) => {
          const next = [local, ...prev].slice(0, 20);
          saveLocalBookSkills(next);
          return next;
        });
        setSelectedSkillId(local.id);
        showNotice('warn', 'Serveur injoignable : skill généré et sauvegardé en local (0 appel IA).');
      } else {
        showNotice('err', 'Erreur réseau lors de la conversion.');
      }
    } finally {
      setConvertingBook(false);
    }
  };

  const handleDeleteSkill = async (skillId: string) => {
    setSkills((prev) => {
      const next = prev.filter((s) => s.id !== skillId);
      saveLocalBookSkills(next);
      return next;
    });
    if (selectedSkillId === skillId) setSelectedSkillId(null);
    await Promise.allSettled([deleteCloudBookSkill(skillId), unpublishCloudSkill(skillId)]);
    showNotice('ok', 'Skill supprimé.');
  };

  const handleTogglePublishSkill = async (skill: BookSkillRecord) => {
    const nextStatus: BookSkillRecord['status'] = skill.status === 'valide' ? 'brouillon' : 'valide';
    const updated: BookSkillRecord = {
      ...skill,
      status: nextStatus,
      updatedAtIso: new Date().toISOString(),
    };
    if (nextStatus === 'valide') {
      const pubRes = await publishCloudSkill(updated);
      if (!pubRes.ok) {
        showNotice('err', pubRes.error || 'Impossible de publier ce skill dans la Bibliothèque.');
        return;
      }
      showNotice('ok', 'Skill publié dans la Bibliothèque des apprenants (sans email ni métadonnées internes).');
    } else {
      const unpubRes = await unpublishCloudSkill(updated.id);
      if (!unpubRes.ok) {
        showNotice('warn', unpubRes.error || 'Retrait distant incomplet.');
      } else {
        showNotice('ok', 'Skill retiré de la Bibliothèque des apprenants.');
      }
    }
    setSkills((prev) => {
      const next = prev.map((s) => (s.id === updated.id ? updated : s));
      saveLocalBookSkills(next);
      return next;
    });
    await saveCloudBookSkill(updated);
  };

  const skillSearchResults = useMemo(
    () => searchBookSkillsLocal(skills, skillSearchQuery),
    [skills, skillSearchQuery]
  );

  const activeSkill = useMemo(
    () => skills.find((s) => s.id === selectedSkillId) || skills[0] || null,
    [skills, selectedSkillId]
  );

  // --- Orchestration handlers ---
  const toggleRuleForOrch = (ruleId: string) => {
    setOrchRules((prev) =>
      prev.includes(ruleId) ? prev.filter((r) => r !== ruleId) : [...prev, ruleId].slice(0, 8)
    );
  };

  const handleRunOrchestration = async () => {
    if (orchText.trim().length < 20) {
      showNotice('err', 'Saisissez un extrait ou une consigne d’au moins 20 caractères.');
      return;
    }
    setOrchBusy(true);
    try {
      const headers = await authHeaders(false);
      if (!headers) {
        showNotice('err', 'Session non authentifiée.');
        return;
      }
      const res = await fetch('/api/admin/studio/orchestrate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          taskType: orchTaskType,
          taskTitle: orchTitle.trim() || 'Analyse AEHS',
          text: orchText,
          rules: orchRules.length > 0 ? orchRules : ['R-SEC-02', 'R-PED-01'],
          useAi: orchUseAi,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.trace) {
        showNotice('err', data?.error || 'Échec de l’orchestration.');
        return;
      }
      const trace = data.trace as AgentTraceRecord;
      setTraces((prev) => {
        const next = [trace, ...prev.filter((t) => t.id !== trace.id)].slice(0, 25);
        saveLocalAgentTraces(next);
        return next;
      });
      setSelectedTraceId(trace.id);
      const cloudRes = await saveCloudAgentTrace(trace);
      if (cloudRes.ok) {
        setCloudStatus('ok');
        showNotice('ok', 'Exécution terminée et journalisée (local + Firestore).');
      } else {
        setCloudStatus('local_only');
        showNotice('warn', 'Trace enregistrée en local (synchronisation Firestore non disponible).');
      }
    } catch {
      showNotice('err', 'Erreur réseau pendant l’exécution du pipeline.');
    } finally {
      setOrchBusy(false);
    }
  };

  const handleDeleteTrace = async (traceId: string) => {
    setTraces((prev) => {
      const next = prev.filter((t) => t.id !== traceId);
      saveLocalAgentTraces(next);
      return next;
    });
    if (selectedTraceId === traceId) setSelectedTraceId(null);
    await deleteCloudAgentTrace(traceId);
  };

  const activeTrace = useMemo(
    () => traces.find((t) => t.id === selectedTraceId) || traces[0] || null,
    [traces, selectedTraceId]
  );

  // --- Save analysis reports ---
  const handleSaveReport = async (report: AnalysisReportRecord) => {
    setReports((prev) => {
      const next = [report, ...prev.filter((r) => r.id !== report.id)].slice(0, 25);
      saveLocalAnalysisReports(next);
      return next;
    });
    const res = await saveCloudAnalysisReport(report);
    if (res.ok) {
      setCloudStatus('ok');
      showNotice('ok', 'Rapport sauvegardé en local et dans Firestore.');
    } else {
      setCloudStatus('local_only');
      showNotice('warn', 'Rapport sauvegardé en local uniquement.');
    }
  };

  const buildPerfReport = (): AnalysisReportRecord => {
    const findings: AnalysisFinding[] = [
      {
        severity:
          perfSnap.navigation.ttfbMs > 1200
            ? 'critical'
            : perfSnap.navigation.ttfbMs > 600
            ? 'warning'
            : 'nominal',
        target: 'Temps de réponse initial (TTFB)',
        metric: `${perfSnap.navigation.ttfbMs} ms`,
        detail: 'Mesure réelle issue de PerformanceNavigationTiming.',
        recommendation:
          perfSnap.navigation.ttfbMs > 600
            ? 'Vérifier la latence réseau ou la mise en cache serveur.'
            : 'Réactivité initiale satisfaisante.',
      },
      {
        severity:
          perfSnap.totalLoadedJsKb > 1500
            ? 'warning'
            : 'nominal',
        target: 'JavaScript chargé dans cette session',
        metric: `${perfSnap.totalLoadedJsKb} Ko`,
        detail: `${perfSnap.loadedJsChunks.length} chunk(s) JS observés dans le navigateur.`,
        recommendation: 'Vérifier que les hubs non visités restent hors du chargement initial.',
      },
      ...perfSnap.slowResources.slice(0, 12).map((r) => ({
        severity: (r.durationMs >= 1000 ? 'critical' : 'warning') as FindingSeverity,
        target: r.name,
        metric: `${r.durationMs} ms · ${r.transferKb} Ko`,
        detail: `Ressource de type ${r.initiatorType} au-dessus du seuil de 250 ms.`,
        recommendation: 'Contrôler la mise en cache ou différer le chargement.',
      })),
    ];
    return {
      id: `perf_${Date.now()}`,
      kind: 'performance',
      author: userEmail || 'admin',
      createdAtIso: new Date().toISOString(),
      summary: `Load ${perfSnap.navigation.loadEventMs} ms · JS chargé ${perfSnap.totalLoadedJsKb} Ko · ${perfSnap.slowResources.length} ressource(s) ≥ 250 ms.`,
      findings,
    };
  };

  const pageRows = useMemo(() => {
    const rows = AEHS_PAGE_INVENTORY.map((page) => {
      const matched = perfSnap.loadedJsChunks.find((c) =>
        c.name.toLowerCase().includes(page.chunkMatchHint.toLowerCase())
      );
      const isOverBudget = matched ? matched.transferKb > page.expectedChunkBudgetKb : false;
      const isSlow = matched ? matched.durationMs >= 500 : false;
      const status: FindingSeverity = isOverBudget || isSlow ? 'warning' : 'nominal';
      return { page, matched, status };
    });
    if (pageFilter === 'all') return rows;
    return rows.filter((r) => r.status === pageFilter);
  }, [perfSnap, pageFilter]);

  const ruleCategories = useMemo(
    () => Array.from(new Set(AEHS_WORKING_RULES.map((r) => r.category))),
    []
  );

  const filteredRepoFindings = useMemo(() => {
    const all = repoReview?.report.findings || [];
    if (findingSeverityFilter === 'all') return all;
    return all.filter((f) => f.severity === findingSeverityFilter);
  }, [repoReview, findingSeverityFilter]);

  const filteredWorkingRules = useMemo(() => {
    if (ruleCategoryFilter === 'all') return AEHS_WORKING_RULES;
    return AEHS_WORKING_RULES.filter((r) => r.category === ruleCategoryFilter);
  }, [ruleCategoryFilter]);

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Studio Gouvernance &amp; Performance · {AEHS_STUDIO_RULES_VERSION}</span>
          </div>
          <h2 className="text-lg font-bold text-slate-100">
            Pilotage IA, Convertisseur de livres, Règles et Diagnostic réel
          </h2>
          <p className="text-xs text-slate-400 max-w-3xl">
            Mesures réelles uniquement (aucune simulation). Les textes bruts des livres restent en local sur cet appareil ; Firestore reçoit des fiches compactes plafonnées (max 25 documents par liste).
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-300 flex items-center gap-2">
            {cloudStatus === 'ok' ? (
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <HardDrive className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>
              {cloudStatus === 'syncing'
                ? 'Synchronisation…'
                : cloudStatus === 'ok'
                ? 'Local + Firestore'
                : 'Stockage local actif'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void syncCloudCollections()}
            className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${cloudStatus === 'syncing' ? 'animate-spin' : ''}`} />
            Sync
          </button>
        </div>
      </div>

      {/* Transient Feedback Banner */}
      {notice && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            notice.kind === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : notice.kind === 'warn'
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-300 hover:text-white font-semibold cursor-pointer"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Segmented Sub-Tab Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3" role="tablist" aria-label="Modules du Studio AEHS">
        {SUB_TABS.map(({ id, label, Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-colors cursor-pointer ${
                active
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================
          SUB-TAB 1: QUOTAS IA PAR UTILISATEUR
      ================================================================ */}
      {subTab === 'ai_quotas' && (
        <div className="space-y-5">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: 'Utilisateurs actifs', value: usage?.totals.activeUsers ?? 0, sub: usage?.dateKey || 'Aujourd’hui' },
              { label: 'Appels IA du jour', value: usage?.totals.totalCalls ?? 0, sub: `Plafond défaut : ${usage?.defaultDailyLimit ?? 120}` },
              { label: 'Réponses en cache', value: usageCacheHitsTotal, sub: 'Appels économisés' },
              { label: 'Requêtes bloquées', value: usage?.totals.quotaBlocked ?? 0, sub: 'Plafond atteint (429)' },
              { label: 'Latence moyenne', value: `${usage?.totals.avgLatencyMs ?? 0} ms`, sub: `${usage?.totals.errorCalls ?? 0} erreur(s)` },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1">
                <div className="text-[11px] font-medium text-slate-400">{kpi.label}</div>
                <div className="text-xl font-bold text-slate-100 font-mono tabular-nums">{kpi.value}</div>
                <div className="text-[11px] text-slate-500">{kpi.sub}</div>
              </div>
            ))}
          </div>

          {/* Controls: Global Limit, Search, Sort, CSV, Refresh */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center gap-3 justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={quotaSearch}
                  onChange={(e) => setQuotaSearch(e.target.value)}
                  placeholder="Filtrer utilisateur ou route…"
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 w-56"
                />
              </div>
              <select
                value={quotaSort}
                onChange={(e) => setQuotaSort(e.target.value as 'calls' | 'blocked' | 'latency')}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="calls">Trier : Appels</option>
                <option value="blocked">Trier : Bloqués</option>
                <option value="latency">Trier : Latence P95</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs text-slate-400">Plafond défaut / jour :</label>
              <input
                type="number"
                min={5}
                max={5000}
                value={defaultLimitInput}
                onChange={(e) => setDefaultLimitInput(e.target.value)}
                className="w-20 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono tabular-nums text-slate-100 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="button"
                disabled={savingLimitKey === '__global__'}
                onClick={() => void handleSaveDailyLimit()}
                className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                Appliquer
              </button>
              <button
                type="button"
                onClick={exportUsageCsv}
                disabled={filteredUsageUsers.length === 0}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() => void fetchAiUsage()}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${usageLoading ? 'animate-spin' : ''}`} /> Actualiser
              </button>
            </div>
          </div>

          {/* Usage Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            {usageLoading && !usage ? (
              <div className="p-8 text-center text-xs text-slate-400">Chargement des compteurs IA…</div>
            ) : usageError ? (
              <div className="p-6 text-center space-y-3">
                <div className="text-xs text-rose-300">{usageError}</div>
                <button
                  type="button"
                  onClick={() => void fetchAiUsage()}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200 cursor-pointer"
                >
                  Réessayer
                </button>
              </div>
            ) : filteredUsageUsers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Aucun appel IA enregistré pour aujourd’hui. Les compteurs se remplissent en temps réel dès la première requête /api/ai* ou /api/admin/studio/*.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
                      <th className="py-3 px-4 font-semibold">Utilisateur (masqué)</th>
                      <th className="py-3 px-3 font-semibold text-right">Appels</th>
                      <th className="py-3 px-3 font-semibold text-right">Cache</th>
                      <th className="py-3 px-3 font-semibold text-right">Bloqués</th>
                      <th className="py-3 px-3 font-semibold text-right">Moy / P95</th>
                      <th className="py-3 px-3 font-semibold">Dernière route</th>
                      <th className="py-3 px-4 font-semibold text-right">Plafond individuel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filteredUsageUsers.map((row) => (
                      <tr key={row.userKey} className="hover:bg-slate-800/40">
                        <td className="py-3 px-4">
                          <div className="font-mono text-slate-200">{row.label}</div>
                          <div className="text-[11px] text-slate-500">
                            G:{row.byProvider.gemini} · O:{row.byProvider.openai} · R:{row.byProvider.openrouter} · L:{row.byProvider.local}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100">
                          {row.totalCalls} / {row.dailyLimit}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-300">
                          {row.cacheHits}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-300">
                          {row.quotaBlocked}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300">
                          {row.avgLatencyMs} / {row.p95LatencyMs} ms
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] text-slate-400">
                          {row.lastEndpoint}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              max={5000}
                              placeholder={String(row.dailyLimit)}
                              value={rowLimitDrafts[row.userKey] ?? ''}
                              onChange={(e) =>
                                setRowLimitDrafts((prev) => ({ ...prev, [row.userKey]: e.target.value }))
                              }
                              className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-800 text-xs font-mono tabular-nums text-slate-100"
                            />
                            <button
                              type="button"
                              disabled={savingLimitKey === row.userKey || !rowLimitDrafts[row.userKey]}
                              onClick={() => void handleSaveDailyLimit(row.userKey)}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-cyan-300 cursor-pointer disabled:opacity-40"
                            >
                              OK
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================
          SUB-TAB 2: CONVERTISSEUR DE LIVRE -> SKILL
      ================================================================ */}
      {subTab === 'books_to_skills' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left Column: Import & Search */}
          <div className="xl:col-span-5 space-y-5">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-100">Convertir un livre ou cours en Skill</h3>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Importer (.txt/.md/.docx)
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.docx"
                  onChange={handleFileSelected}
                  className="hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  placeholder="Titre du livre ou module"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <input
                  type="text"
                  value={bookAuthor}
                  onChange={(e) => setBookAuthor(e.target.value)}
                  placeholder="Auteur (optionnel)"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <textarea
                rows={6}
                value={bookText}
                onChange={(e) => {
                  setBookDocxBase64('');
                  setBookText(e.target.value);
                }}
                placeholder={
                  bookDocxBase64
                    ? `Fichier Word prêt (${bookSourceName}). Cliquez sur « Convertir en Skill ».`
                    : 'Collez le texte du chapitre, les définitions (« Terme : définition »), ou importez un fichier…'
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setBookMode('local')}
                    className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                      bookMode === 'local'
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    Local (0 appel IA)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookMode('ai_enriched')}
                    className={`px-3 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 cursor-pointer ${
                      bookMode === 'ai_enriched'
                        ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" /> Enrichi IA
                  </button>
                </div>

                <button
                  type="button"
                  disabled={convertingBook}
                  onClick={() => void handleConvertBook()}
                  className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {convertingBook ? 'Conversion…' : 'Convertir en Skill'}
                </button>
              </div>
              <div className="text-[11px] text-slate-500">
                Source : <span className="font-mono">{bookSourceName}</span> ·{' '}
                <span className="font-mono tabular-nums">{bookText.length}</span> car. (le texte intégral reste uniquement sur cet appareil).
              </div>
            </div>

            {/* Instant Local Search Index */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-100">Bibliothèque de Skills (recherche locale)</h3>
                <span className="text-[11px] font-mono text-slate-400">{skills.length}/20</span>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={skillSearchQuery}
                  onChange={(e) => setSkillSearchQuery(e.target.value)}
                  placeholder="Rechercher un concept, terme ou chapitre (0 appel IA)…"
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {skillSearchResults.length === 0 ? (
                  <div className="text-xs text-slate-500 py-4 text-center">
                    {skills.length === 0
                      ? 'Aucun livre converti pour l’instant.'
                      : 'Aucun résultat local pour cette recherche.'}
                  </div>
                ) : (
                  skillSearchResults.map(({ skill, matches }) => (
                    <div
                      key={skill.id}
                      onClick={() => {
                        setSelectedSkillId(skill.id);
                        setQuizAnswers({});
                      }}
                      className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                        activeSkill?.id === skill.id
                          ? 'bg-slate-800 border-cyan-500/50'
                          : 'bg-slate-950/70 border-slate-800 hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-slate-100">{skill.title}</div>
                          <div className="text-[11px] text-slate-400">
                            {skill.author} · {skill.chapterCount} ch. · {skill.glossary.length} déf. · {skill.modeUsed === 'ai_enriched' ? 'IA' : 'Local'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteSkill(skill.id);
                          }}
                          className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                          title="Supprimer ce skill"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {matches.length > 0 && (
                        <div className="mt-1.5 text-[11px] text-cyan-300 truncate">
                          {matches[0]}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Selected Skill Viewer */}
          <div className="xl:col-span-7">
            {!activeSkill ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center space-y-2">
                <BookOpen className="w-8 h-8 text-slate-600 mx-auto" />
                <div className="text-sm font-semibold text-slate-300">Sélectionnez ou convertissez un livre</div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Chaque document est découpé en chapitres, résumé, glossaire de définitions et QCM d’auto-évaluation réutilisables sans rappeler l’API IA.
                </p>
              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-100">{activeSkill.title}</h3>
                    <div className="text-xs text-slate-400">
                      {activeSkill.author} · Source : <span className="font-mono">{activeSkill.sourceName}</span> ·{' '}
                      <span className="font-mono tabular-nums">{activeSkill.charCount}</span> car.
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleTogglePublishSkill(activeSkill)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        activeSkill.status === 'valide'
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                          : 'bg-cyan-500 text-slate-950 border-cyan-400 hover:bg-cyan-400'
                      }`}
                    >
                      {activeSkill.status === 'valide' ? 'Retirer de la Bibliothèque' : 'Publier vers la Bibliothèque'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOrchTitle(`Audit du skill : ${activeSkill.title}`);
                        setOrchText(`${activeSkill.summary}\n\n${activeSkill.glossary.map((g) => `${g.term} : ${g.definition}`).join('\n')}`.slice(0, 6000));
                        setSubTab('orchestration');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-cyan-300 cursor-pointer"
                    >
                      Envoyer à l’Orchestration
                    </button>
                  </div>
                </div>

                {activeSkill.securityFlagged && (
                  <div className="px-3 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>Motifs d’injection isolés automatiquement : {activeSkill.securityPatterns.join(', ')}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide">Résumé structuré</h4>
                  <p className="text-xs text-slate-200 leading-relaxed bg-slate-950 border border-slate-800 rounded-xl p-3.5">
                    {activeSkill.summary}
                  </p>
                </div>

                {activeSkill.keyConcepts.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide">Concepts clés</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {activeSkill.keyConcepts.map((c) => (
                        <span
                          key={c}
                          className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-xs text-slate-200"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {activeSkill.glossary.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide">
                      Glossaire extrait ({activeSkill.glossary.length})
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {activeSkill.glossary.map((g, idx) => (
                        <div key={`${g.term}-${idx}`} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1">
                          <div className="font-bold text-cyan-300">{g.term}</div>
                          <div className="text-slate-300">{g.definition}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeSkill.quiz.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide">
                      Auto-évaluation QCM ({activeSkill.quiz.length})
                    </h4>
                    <div className="space-y-3">
                      {activeSkill.quiz.map((q) => {
                        const chosen = quizAnswers[q.id];
                        const answered = typeof chosen === 'number';
                        return (
                          <div key={q.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                            <div className="text-xs font-semibold text-slate-100">{q.prompt}</div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {q.options.map((opt, idx) => {
                                const isRight = idx === q.correctIndex;
                                const isChosen = chosen === idx;
                                let cls = 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800';
                                if (answered && isRight) cls = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200';
                                else if (answered && isChosen && !isRight) cls = 'bg-rose-500/15 border-rose-500/40 text-rose-200';
                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                                    className={`text-left px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${cls}`}
                                  >
                                    {String.fromCharCode(65 + idx)}. {opt}
                                  </button>
                                );
                              })}
                            </div>
                            {answered && (
                              <div className="text-[11px] text-slate-400 pt-1">
                                Explication : {q.explanation}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================
          SUB-TAB 3: ORCHESTRATION D'AGENTS & JOURNAL TRANSPARENT
      ================================================================ */}
      {subTab === 'orchestration' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-5 space-y-5">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-100">Exécuter un pipeline contrôlé (4 agents)</h3>
              <p className="text-xs text-slate-400">
                Chaîne séquentielle vérifiable : Analyseur → Vérificateur de règles → Rédacteur → Auditeur. Chaque étape enregistre sa durée, sa source et son contrôle.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={orchTaskType}
                  onChange={(e) => setOrchTaskType(e.target.value as AgentOrchestrationTaskType)}
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100"
                >
                  <option value="course_audit">Audit de cours</option>
                  <option value="ohada_check">Vérification OHADA</option>
                  <option value="quiz_design">Contrôle de QCM</option>
                  <option value="summary_check">Revue de synthèse</option>
                </select>
                <input
                  type="text"
                  value={orchTitle}
                  onChange={(e) => setOrchTitle(e.target.value)}
                  placeholder="Titre de la tâche"
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100"
                />
              </div>

              <textarea
                rows={5}
                value={orchText}
                onChange={(e) => setOrchText(e.target.value)}
                placeholder="Collez un extrait de cours, un énoncé ou chargez un Skill depuis l’onglet précédent…"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500"
              />

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-300">Règles actives à vérifier</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {AEHS_WORKING_RULES.slice(0, 6).map((r) => {
                    const checked = orchRules.includes(r.id);
                    return (
                      <label
                        key={r.id}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center gap-2 cursor-pointer ${
                          checked
                            ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRuleForOrch(r.id)}
                          className="rounded border-slate-700"
                        />
                        <span className="truncate">{r.id}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={orchUseAi}
                    onChange={(e) => setOrchUseAi(e.target.checked)}
                    className="rounded border-slate-700"
                  />
                  <span>Enrichir le Rédacteur via Gemini</span>
                </label>
                <button
                  type="button"
                  disabled={orchBusy}
                  onClick={() => void handleRunOrchestration()}
                  className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Play className="w-3.5 h-3.5" /> {orchBusy ? 'Exécution…' : 'Lancer'}
                </button>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <span>Historique des traces</span>
                <span className="font-mono text-slate-500">{traces.length}/25</span>
              </div>
              <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                {traces.length === 0 ? (
                  <div className="text-xs text-slate-500 py-4 text-center">Aucune trace enregistrée.</div>
                ) : (
                  traces.map((tr) => (
                    <div
                      key={tr.id}
                      onClick={() => setSelectedTraceId(tr.id)}
                      className={`p-2.5 rounded-lg border cursor-pointer flex items-center justify-between gap-2 ${
                        activeTrace?.id === tr.id
                          ? 'bg-slate-800 border-cyan-500/50'
                          : 'bg-slate-950 border-slate-800 hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-200 truncate">{tr.taskTitle}</div>
                        <div className="text-[11px] text-slate-500">
                          {new Date(tr.createdAtIso).toLocaleString('fr-FR')} · {tr.modeUsed === 'ai_enriched' ? 'IA' : 'Local'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeleteTrace(tr.id);
                        }}
                        className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="xl:col-span-7">
            {!activeTrace ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center space-y-2">
                <GitBranch className="w-8 h-8 text-slate-600 mx-auto" />
                <div className="text-sm font-semibold text-slate-300">Journal d’exécution transparent</div>
                <p className="text-xs text-slate-500">
                  Lancez une exécution pour inspecter chaque agent, ses règles vérifiées, ses citations et sa durée réelle.
                </p>
              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-100">{activeTrace.taskTitle}</h3>
                    <div className="text-xs text-slate-400">
                      Type : {activeTrace.taskType} · Mode : {activeTrace.modeUsed === 'ai_enriched' ? 'Enrichi Gemini' : 'Local (0 appel IA)'} · Auteur : {activeTrace.author}
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">
                    {new Date(activeTrace.createdAtIso).toLocaleTimeString('fr-FR')}
                  </div>
                </div>

                <div className="space-y-3">
                  {activeTrace.steps.map((step, idx) => (
                    <div key={`${step.agentRole}-${idx}`} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-100">
                          {step.passed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-400" />
                          )}
                          <span>{idx + 1}. {step.agentRole}</span>
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-400">
                          {step.durationMs} ms · {step.providerOrCache}
                        </div>
                      </div>
                      <div className="text-xs text-slate-300">{step.summary}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        Source citée : « {step.sourceCited} »
                      </div>
                      {step.ruleChecks && step.ruleChecks.length > 0 && (
                        <div className="pt-1 space-y-1">
                          {step.ruleChecks.map((rc) => (
                            <div key={rc.ruleId} className="text-[11px] flex items-start gap-2 text-slate-300">
                              <span className={`font-mono font-bold ${rc.passed ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {rc.passed ? 'OK' : 'KO'}
                              </span>
                              <span>
                                <strong>{rc.ruleId}</strong> : {rc.detail}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide">Sortie finale nettoyée</h4>
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {activeTrace.finalOutput}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================
          SUB-TAB 4: REVUE DE CODE & RÈGLES DE TRAVAIL
      ================================================================ */}
      {subTab === 'code_review_rules' && (
        <div className="space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-100">Audit réel du dépôt &amp; des règles de travail</h3>
              <p className="text-xs text-slate-400">
                Inspecte directement les fichiers du projet (bundles `dist/assets`, Workbox, workflows CI, règles Firestore, isolation 3D, reprise SafeLazyBoundary).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={repoLoading}
                onClick={() => void runRepoReview()}
                className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${repoLoading ? 'animate-spin' : ''}`} />
                Re-vérifier le dépôt
              </button>
              {repoReview && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleSaveReport(repoReview.report)}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    Sauvegarder
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerDownload(
                        `aehs-revue-code-${new Date().toISOString().slice(0, 10)}.md`,
                        reportToMarkdown(repoReview.report),
                        'text/markdown;charset=utf-8'
                      )
                    }
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Markdown
                  </button>
                </>
              )}
            </div>
          </div>

          {repoError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
              {repoError}
            </div>
          )}

          {/* Findings List */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-200">
                {repoReview ? repoReview.report.summary : 'Aucun audit exécuté.'}
              </div>
              <div className="flex items-center gap-1.5">
                {(['all', 'critical', 'warning', 'nominal'] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setFindingSeverityFilter(sev)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                      findingSeverityFilter === sev
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {sev === 'all' ? 'Tous' : SEVERITY_STYLES[sev].label}
                  </button>
                ))}
              </div>
            </div>

            {repoLoading && !repoReview ? (
              <div className="py-6 text-center text-xs text-slate-400">Lecture des fichiers du dépôt…</div>
            ) : (
              <div className="space-y-2.5">
                {filteredRepoFindings.map((f, idx) => {
                  const st = SEVERITY_STYLES[f.severity];
                  return (
                    <div key={`${f.target}-${idx}`} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${st.bg} ${st.border} ${st.text}`}>
                            {st.label}
                          </span>
                          <span className="text-xs font-bold text-slate-100">{f.target}</span>
                        </div>
                        <div className="text-xs text-slate-300">{f.detail}</div>
                        <div className="text-[11px] text-slate-400">Recommandation : {f.recommendation}</div>
                      </div>
                      {f.metric && (
                        <div className="text-xs font-mono tabular-nums text-cyan-300 shrink-0">{f.metric}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Working Rules Registry */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-100">
                Règles de travail versionnées ({AEHS_STUDIO_RULES_VERSION})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setRuleCategoryFilter('all')}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    ruleCategoryFilter === 'all'
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Toutes
                </button>
                {ruleCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setRuleCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                      ruleCategoryFilter === cat
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredWorkingRules.map((r) => (
                <div key={r.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-100">{r.title}</span>
                    <span className="text-[11px] font-mono text-cyan-400">{r.id}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">{r.category}</div>
                  <div className="text-xs text-slate-300">{r.rule}</div>
                  <div className="text-[11px] text-slate-500">Vérification : {r.verification}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          SUB-TAB 5: DÉTECTEUR DE RALENTISSEMENTS & ANALYSEUR DE PAGES
      ================================================================ */}
      {subTab === 'perf_pages' && (
        <div className="space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-100">Mesures réelles du navigateur &amp; inventaire des pages</h3>
              <p className="text-xs text-slate-400">
                Relevé via Performance API sur cet appareil ({new Date(perfSnap.collectedAtIso).toLocaleTimeString('fr-FR')}).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPerfSnap(collectLiveBrowserPerf())}
                className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Re-mesurer
              </button>
              <button
                type="button"
                onClick={() => void handleSaveReport(buildPerfReport())}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Sauvegarder
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerDownload(
                    `aehs-perf-pages-${new Date().toISOString().slice(0, 10)}.md`,
                    reportToMarkdown(buildPerfReport()),
                    'text/markdown;charset=utf-8'
                  )
                }
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Exporter
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: 'TTFB', value: `${perfSnap.navigation.ttfbMs} ms`, sub: 'Réponse initiale' },
              { label: 'DOM Interactif', value: `${perfSnap.navigation.domInteractiveMs} ms`, sub: 'Interface prête' },
              { label: 'Load complet', value: `${perfSnap.navigation.loadEventMs} ms`, sub: 'Fin du chargement' },
              { label: 'JS chargé', value: `${perfSnap.totalLoadedJsKb} Ko`, sub: `${perfSnap.loadedJsChunks.length} chunk(s)` },
              { label: 'Mémoire JS', value: perfSnap.memoryUsedMb !== null ? `${perfSnap.memoryUsedMb} Mo` : 'N/A', sub: `${perfSnap.slowResources.length} ressource(s) ≥ 250 ms` },
            ].map((k) => (
              <div key={k.label} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1">
                <div className="text-[11px] font-medium text-slate-400">{k.label}</div>
                <div className="text-lg font-bold text-slate-100 font-mono tabular-nums">{k.value}</div>
                <div className="text-[11px] text-slate-500">{k.sub}</div>
              </div>
            ))}
          </div>

          {/* Slow resources detected */}
          {perfSnap.slowResources.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <AlertTriangle className="w-4 h-4" />
                <span>Ressources lentes détectées (≥ 250 ms)</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2 pr-3">Ressource</th>
                      <th className="py-2 px-3">Type</th>
                      <th className="py-2 px-3 text-right">Poids</th>
                      <th className="py-2 pl-3 text-right">Durée</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {perfSnap.slowResources.map((r, i) => (
                      <tr key={`${r.name}-${i}`}>
                        <td className="py-2 pr-3 font-mono text-slate-200">{r.name}</td>
                        <td className="py-2 px-3 text-slate-400">{r.initiatorType}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-300">{r.transferKb} Ko</td>
                        <td className="py-2 pl-3 text-right font-mono tabular-nums text-amber-300">{r.durationMs} ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Complete 26-page inventory */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-100">
                Inventaire des {AEHS_PAGE_INVENTORY.length} écrans, hubs &amp; modales AEHS
              </div>
              <div className="flex items-center gap-1.5">
                {(['all', 'warning', 'nominal'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setPageFilter(f)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                      pageFilter === f
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {f === 'all' ? 'Toutes' : f === 'warning' ? 'À surveiller' : 'Nominal'}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
                    <th className="py-2.5 px-4 font-semibold">Écran / Module</th>
                    <th className="py-2.5 px-3 font-semibold">Catégorie</th>
                    <th className="py-2.5 px-3 font-semibold">Mode</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Budget</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Mesuré (session)</th>
                    <th className="py-2.5 px-4 font-semibold text-right">État</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {pageRows.map(({ page, matched, status }) => {
                    const st = SEVERITY_STYLES[status];
                    return (
                      <tr key={page.id} className="hover:bg-slate-800/40">
                        <td className="py-2.5 px-4 font-medium text-slate-200">{page.label}</td>
                        <td className="py-2.5 px-3 text-slate-400">{page.category}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-cyan-300">{page.loadingMode}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">
                          {page.expectedChunkBudgetKb} Ko
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-200">
                          {matched ? `${matched.transferKb} Ko · ${matched.durationMs} ms` : 'Non chargé'}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${st.bg} ${st.border} ${st.text}`}>
                            {matched ? st.label : 'Différé'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Saved Reports History */}
          {reports.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-xs font-bold text-slate-300">
                Rapports sauvegardés ({reports.length}/25)
              </div>
              <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
                {reports.map((rep) => (
                  <div key={rep.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-mono text-cyan-400 mr-2">{rep.kind}</span>
                      <span className="text-slate-200">{rep.summary}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 shrink-0">
                      {new Date(rep.createdAtIso).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'integrity_evidence' && <AdminStudioIntegrityTab />}
    </div>
  );
};
