import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  History,
  KeyRound,
  Layers,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';

type AiProviderId = 'gemini' | 'openrouter' | 'deepseek' | 'openai' | 'groq' | 'deepinfra';

interface IntegrationsStatus {
  voice: { elevenlabsTts: boolean; deepgramStt: boolean; browserFallbackAvailable: boolean };
  research: {
    crossref: boolean;
    semanticScholar: boolean;
    semanticScholarKeyConfigured: boolean;
    googleBooksViewer: boolean;
  };
  math: { mathjs: boolean; wolframConfigured: boolean };
  safety: { deterministicGuardrails: boolean; openaiModeration: boolean; lakeraGuard: boolean };
}

interface ProviderRuntime {
  status: 'operational' | 'rate_limited' | 'error' | 'not_configured' | 'unknown';
  resolvedModel: string | null;
  modelAccessible: boolean | null;
  totalCalls: number;
  successCalls: number;
  errorCalls: number;
  lastLatencyMs: number | null;
  avgLatencyMs: number | null;
  p50LatencyMs?: number | null;
  p95LatencyMs?: number | null;
  consecutiveFailures?: number;
  consecutiveSuccesses?: number;
  fallbackServes?: number;
  httpStatus: number | null;
  errorCode: string | null;
  errorMessage: string | null;
  lastUsedAtIso: string | null;
  lastSuccessAtIso: string | null;
  lastTestedAtIso: string | null;
  cooldownUntilIso: string | null;
  cooldownReason: string | null;
  lastProbeSource: 'live_call' | 'metadata_probe' | 'manual_test' | null;
}

interface ProviderOverview {
  provider: AiProviderId;
  displayName: string;
  envVar: string;
  configured: boolean;
  model: string;
  roleTitle?: string;
  roleDescription?: string;
  assignedFeatures?: string[];
  isCentral?: boolean;
  disabled?: boolean;
  modelOverride?: string;
  availableModels?: Array<{ id: string; label: string; tier: string }>;
  coolingModels?: string[];
  runtime?: ProviderRuntime;
}

interface AdminAiAlertItem {
  id: string;
  provider: AiProviderId;
  severity: 'critical' | 'warning';
  errorCode: string;
  httpStatus: number | null;
  message: string;
  motherAiAdvisory: string;
  source: 'live_call' | 'metadata_probe' | 'manual_test';
  createdAtIso: string;
  acknowledged: boolean;
}

interface ProviderDiagnosticResult {
  provider: AiProviderId;
  displayName: string;
  envVar: string;
  configured: boolean;
  status: 'operational' | 'not_configured' | 'error';
  model: string;
  resolvedModel: string | null;
  modelAccessible: boolean | null;
  latencyMs: number | null;
  httpStatus: number | null;
  testedAtIso: string;
  errorCode?: string;
  errorMessage?: string;
}

interface RoutingTraceItem {
  id: string;
  atIso: string;
  feature: string;
  role: string;
  specialistProvider: AiProviderId | null;
  centralProvider: 'gemini' | null;
  finalProvider: AiProviderId;
  centralSynthesized: boolean;
  fallbackUsed: boolean;
  latencyMs: number;
  note?: string;
}

interface OrchestrationState {
  centralProvider: 'gemini';
  autoFallbackEnabled: boolean;
  roleRoutingTable: Array<{ role: string; label: string; priority: AiProviderId[] }>;
  recentRoutes: RoutingTraceItem[];
}

interface DiagnosticHistoryItem {
  id: string;
  createdAtIso: string;
  actorEmail: string;
  results: ProviderDiagnosticResult[];
}

interface ContinuityInfo {
  totalProviders: number;
  configuredCount: number;
  disabledCount: number;
  healthyCount: number;
  coolingCount: number;
  mode: 'full' | 'degraded' | 'single_survivor' | 'none';
  survivingProviders: AiProviderId[];
  message: string;
}

interface QuotaProtectionInfo {
  motherAiCallsSkipped: number;
  centralAlignCallsSkipped: number;
  backgroundProbesSkipped: number;
  totalFallbacks: number;
  singleSurvivorTakeovers: number;
}

interface CacheStatsInfo {
  entries: number;
  maxEntries: number;
  hits: number;
  misses: number;
  hitRatePct: number;
  estimatedLlmCallsSaved: number;
  inFlightDedupHits: number;
  bypassedPersonalCount: number;
}

interface AiDiagnosticsPanelProps {
  authHeaders: () => Promise<Record<string, string> | null>;
}

const ERROR_CODE_LABELS: Record<string, string> = {
  MISSING_KEY: 'Clé absente',
  AUTHENTICATION: 'Authentification refusée',
  CREDIT_OR_BILLING: 'Crédit / facturation',
  RATE_LIMIT_OR_QUOTA: 'Quota / débit atteint',
  MODEL_NOT_FOUND: 'Modèle introuvable',
  TIMEOUT: 'Délai dépassé',
  EMPTY_RESPONSE: 'Réponse vide',
};

const PROBE_SOURCE_LABELS: Record<string, string> = {
  live_call: 'Appel réel',
  metadata_probe: 'Vérification auto ($0)',
  manual_test: 'Test manuel',
};

export const AiDiagnosticsPanel: React.FC<AiDiagnosticsPanelProps> = ({ authHeaders }) => {
  const [providers, setProviders] = useState<ProviderOverview[]>([]);
  const [latestByProvider, setLatestByProvider] = useState<Partial<Record<AiProviderId, ProviderDiagnosticResult>>>({});
  const [history, setHistory] = useState<DiagnosticHistoryItem[]>([]);
  const [orchestration, setOrchestration] = useState<OrchestrationState | null>(null);
  const [note, setNote] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [testingTarget, setTestingTarget] = useState<'all' | AiProviderId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [integrations, setIntegrations] = useState<IntegrationsStatus | null>(null);
  const [alerts, setAlerts] = useState<AdminAiAlertItem[]>([]);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(0);
  const [togglingProvider, setTogglingProvider] = useState<AiProviderId | null>(null);
  const [switchingModelProvider, setSwitchingModelProvider] = useState<AiProviderId | null>(null);
  const [modelNotices, setModelNotices] = useState<Partial<Record<AiProviderId, string>>>({});
  const [continuity, setContinuity] = useState<ContinuityInfo | null>(null);
  const [quotaProtection, setQuotaProtection] = useState<QuotaProtectionInfo | null>(null);
  const [cacheStats, setCacheStats] = useState<CacheStatsInfo | null>(null);

  const loadDiagnostics = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setErrorMsg(null);
    try {
      const headers = await authHeaders();
      if (!headers) {
        setErrorMsg('Session administrateur requise pour consulter le diagnostic IA.');
        return;
      }
      const resp = await fetch('/api/admin/ai-diagnostics', { headers, cache: 'no-store' });
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setErrorMsg(data?.error || 'Impossible de charger le diagnostic IA.');
        return;
      }
      setProviders(Array.isArray(data.providers) ? data.providers : []);
      setLatestByProvider(
        data.latestByProvider && typeof data.latestByProvider === 'object' ? data.latestByProvider : {}
      );
      setHistory(Array.isArray(data.history) ? data.history : []);
      setAlerts(Array.isArray(data.alerts) ? data.alerts : []);
      setUnreadAlertsCount(typeof data.unreadAlertsCount === 'number' ? data.unreadAlertsCount : 0);
      setOrchestration(data.orchestration && typeof data.orchestration === 'object' ? data.orchestration : null);
      setContinuity(data.continuity && typeof data.continuity === 'object' ? data.continuity : null);
      setQuotaProtection(data.quotaProtection && typeof data.quotaProtection === 'object' ? data.quotaProtection : null);
      setCacheStats(data.cacheStats && typeof data.cacheStats === 'object' ? data.cacheStats : null);
      setNote(typeof data.note === 'string' ? data.note : '');
      try {
        const iResp = await fetch('/api/integrations/status', { cache: 'no-store' });
        if (iResp.ok) {
          const iData = await iResp.json();
          if (iData?.success) {
            setIntegrations({
              voice: iData.voice,
              research: iData.research,
              math: iData.math,
              safety: iData.safety,
            });
          }
        }
      } catch {
        // Non-blocking optional integration status
      }
    } catch {
      if (!silent) {
        setErrorMsg('Erreur réseau lors du chargement du centre de diagnostic IA.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    void loadDiagnostics();
  }, [loadDiagnostics]);

  // Real-time live polling every 15 seconds while the diagnostic tab is open
  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      void loadDiagnostics(true);
    }, 15_000);
    return () => window.clearInterval(id);
  }, [autoRefresh, loadDiagnostics]);

  const runTest = async (target: 'all' | AiProviderId) => {
    setTestingTarget(target);
    setErrorMsg(null);
    try {
      const headers = await authHeaders();
      if (!headers) {
        setErrorMsg('Session administrateur requise pour lancer un test réel.');
        return;
      }
      const body =
        target === 'all'
          ? { providers: ['gemini', 'openrouter', 'deepseek', 'openai', 'groq', 'deepinfra'] }
          : { providers: [target] };
      const resp = await fetch('/api/admin/ai-diagnostics/test', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setErrorMsg(data?.error || 'Le test de connectivité IA a échoué.');
        return;
      }
      await loadDiagnostics();
    } catch {
      setErrorMsg('Erreur réseau pendant le test des moteurs IA.');
    } finally {
      setTestingTarget(null);
    }
  };

  const toggleProvider = async (provider: AiProviderId, disabled: boolean) => {
    setTogglingProvider(provider);
    setErrorMsg(null);
    try {
      const headers = await authHeaders();
      if (!headers) return;
      const resp = await fetch('/api/admin/ai-diagnostics/toggle-provider', {
        method: 'POST',
        headers,
        body: JSON.stringify({ provider, disabled }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setErrorMsg(data?.error || 'Impossible de modifier l’état du moteur.');
        return;
      }
      await loadDiagnostics(true);
    } catch {
      setErrorMsg('Erreur réseau lors de la mise à jour du routage.');
    } finally {
      setTogglingProvider(null);
    }
  };

  const changeProviderModel = async (provider: AiProviderId, nextModel: string) => {
    setSwitchingModelProvider(provider);
    setErrorMsg(null);
    setModelNotices((prev) => ({ ...prev, [provider]: undefined }));
    try {
      const headers = await authHeaders();
      if (!headers) {
        setErrorMsg('Session administrateur requise pour changer le modèle.');
        return;
      }
      const resp = await fetch('/api/admin/ai-diagnostics/set-model', {
        method: 'POST',
        headers,
        body: JSON.stringify({ provider, model: nextModel }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setErrorMsg(data?.error || 'Impossible de modifier le modèle.');
        return;
      }
      setModelNotices((prev) => ({
        ...prev,
        [provider]:
          data.model === 'auto'
            ? 'Mode auto actif : bascule sur tous les modèles disponibles.'
            : `Modèle prioritaire : ${data.model} (relais auto actif).`,
      }));
      await loadDiagnostics(true);
    } catch {
      setErrorMsg('Erreur réseau lors du changement de modèle.');
    } finally {
      setSwitchingModelProvider(null);
    }
  };

  const acknowledgeAlerts = async (alertId: string | 'all') => {
    try {
      const headers = await authHeaders();
      if (!headers) return;
      await fetch('/api/admin/ai-diagnostics/alerts/ack', {
        method: 'POST',
        headers,
        body: JSON.stringify({ alertId }),
      });
      await loadDiagnostics(true);
    } catch {
      // Non-blocking
    }
  };

  const configuredCount = providers.filter((p) => p.configured).length;
  const operationalCount = providers.filter((p) => {
    const rt = p.runtime?.status;
    if (rt && rt !== 'unknown') return rt === 'operational';
    return latestByProvider[p.provider]?.status === 'operational';
  }).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Central Gemini Orchestration Summary */}
      <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-cyan-400" />
              <span>Centre de Diagnostic &amp; Orchestration IA (Temps Réel)</span>
            </h2>
            <p className="text-xs text-slate-400 max-w-2xl">
              {note ||
                'Gemini reste le cerveau central qui orchestre et aligne les objectifs AEHS. Les moteurs spécialisés prennent des rôles dédiés et assurent automatiquement le relais en temps réel.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                autoRefresh
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              <Activity className={`w-3.5 h-3.5 ${autoRefresh ? 'animate-pulse' : ''}`} />
              <span>{autoRefresh ? 'Temps réel actif (15s)' : 'Temps réel en pause'}</span>
            </button>
            <button
              type="button"
              disabled={loading || testingTarget !== null}
              onClick={() => void loadDiagnostics()}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualiser</span>
            </button>
            <button
              type="button"
              disabled={testingTarget !== null}
              onClick={() => void runTest('all')}
              className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg shadow-cyan-500/20 cursor-pointer disabled:opacity-50"
            >
              <Play className={`w-3.5 h-3.5 ${testingTarget === 'all' ? 'animate-pulse' : ''}`} />
              <span>{testingTarget === 'all' ? 'Test en cours...' : `Tester les ${providers.length || 6} moteurs`}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="bg-slate-950/80 border border-cyan-500/30 rounded-2xl p-4">
            <div className="text-[11px] font-bold text-cyan-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> API Centrale
            </div>
            <div className="text-lg font-black text-white mt-0.5">Gemini</div>
            <div className="text-[10px] text-slate-400">Orchestre &amp; synthétise tout</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4">
            <div className="text-[11px] font-bold text-slate-400">Clés détectées</div>
            <div className="text-xl font-black text-white font-mono mt-0.5 tabular-nums">
              {configuredCount} / {providers.length || 6}
            </div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4">
            <div className="text-[11px] font-bold text-slate-400">Opérationnels (temps réel)</div>
            <div
              className={`text-xl font-black font-mono mt-0.5 tabular-nums ${
                operationalCount === (providers.length || 6) && operationalCount > 0
                  ? 'text-emerald-400'
                  : 'text-amber-400'
              }`}
            >
              {operationalCount} / {providers.length || 6}
            </div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4">
            <div className="text-[11px] font-bold text-slate-400">Routages suivis</div>
            <div className="text-xl font-black text-cyan-400 font-mono mt-0.5 tabular-nums">
              {orchestration?.recentRoutes.length || 0}
            </div>
          </div>
        </div>

        {continuity && (
          <div
            className={`rounded-2xl border p-4 text-xs flex flex-wrap items-center justify-between gap-2 ${
              continuity.mode === 'full'
                ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
                : continuity.mode === 'single_survivor'
                ? 'bg-amber-950/45 border-amber-500/50 text-amber-200'
                : continuity.mode === 'degraded'
                ? 'bg-cyan-950/35 border-cyan-500/40 text-cyan-200'
                : 'bg-rose-950/45 border-rose-500/45 text-rose-200'
            }`}
          >
            <div className="space-y-0.5">
              <div className="font-black uppercase tracking-wide text-[10px]">
                Continuité 1-sur-6 :{' '}
                {continuity.mode === 'full'
                  ? 'Optimale'
                  : continuity.mode === 'single_survivor'
                  ? 'Relais unique actif'
                  : continuity.mode === 'degraded'
                  ? 'Dégradée mais continue'
                  : 'Mode local de référence'}
              </div>
              <p className="text-[11px] opacity-90">{continuity.message}</p>
            </div>
            <div className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-xl bg-slate-950/60 border border-white/10">
              {continuity.healthyCount} sain{continuity.healthyCount > 1 ? 's' : ''} · {continuity.coolingCount} quarantaine · {continuity.disabledCount} écarté{continuity.disabledCount > 1 ? 's' : ''}
            </div>
          </div>
        )}

        {(quotaProtection || cacheStats) && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Appels IA économisés</div>
              <div className="text-lg font-black font-mono text-emerald-400 mt-0.5 tabular-nums">
                {(cacheStats?.estimatedLlmCallsSaved || 0) +
                  (quotaProtection?.motherAiCallsSkipped || 0) +
                  (quotaProtection?.centralAlignCallsSkipped || 0)}
              </div>
              <div className="text-[10px] text-slate-500">Cache + Zéro appel parasite</div>
            </div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Cache sémantique</div>
              <div className="text-lg font-black font-mono text-cyan-400 mt-0.5 tabular-nums">
                {cacheStats ? `${cacheStats.hitRatePct}%` : '0%'}
              </div>
              <div className="text-[10px] text-slate-500">
                {cacheStats ? `${cacheStats.entries}/${cacheStats.maxEntries} entrées` : 'Actif'}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Relais automatiques</div>
              <div className="text-lg font-black font-mono text-amber-300 mt-0.5 tabular-nums">
                {quotaProtection?.totalFallbacks || 0}
              </div>
              <div className="text-[10px] text-slate-500">
                {quotaProtection?.singleSurvivorTakeovers || 0} prise{quotaProtection?.singleSurvivorTakeovers === 1 ? '' : 's'} 1-sur-6
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Sondes inutiles évitées</div>
              <div className="text-lg font-black font-mono text-slate-200 mt-0.5 tabular-nums">
                {quotaProtection?.backgroundProbesSkipped || 0}
              </div>
              <div className="text-[10px] text-slate-500">Données perso isolées : {cacheStats?.bypassedPersonalCount || 0}</div>
            </div>
          </div>
        )}

        <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-4 text-xs text-slate-300 flex items-start gap-2.5">
          <KeyRound className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <p className="text-slate-400 leading-relaxed">
            Les clés secrètes (<span className="font-mono text-slate-200">GEMINI_API_KEY</span>,{' '}
            <span className="font-mono text-slate-200">OPENROUTER_API_KEY</span>,{' '}
            <span className="font-mono text-slate-200">DEEPSEEK_API_KEY</span>,{' '}
            <span className="font-mono text-slate-200">OPENAI_API_KEY</span>,{' '}
            <span className="font-mono text-slate-200">GROQ_API_KEY</span>,{' '}
            <span className="font-mono text-slate-200">DEEPINFRA_API_KEY</span>) restent strictement dans les secrets serveur. Aucun jeton payant n’est consommé en arrière-plan : les moteurs écartés ou en quarantaine longue (401/402) ne sont plus sollicités, et si jusqu’à 5 moteurs échouent, le moteur sain restant prend automatiquement tous les rôles texte.
          </p>
        </div>

        {integrations && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1">
              <div className="font-bold text-slate-200">Voix (TTS / STT)</div>
              <div className="text-slate-400">
                ElevenLabs :{' '}
                <span className={integrations.voice.elevenlabsTts ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                  {integrations.voice.elevenlabsTts ? 'Actif' : 'Relais navigateur'}
                </span>
              </div>
              <div className="text-slate-400">
                Deepgram :{' '}
                <span className={integrations.voice.deepgramStt ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                  {integrations.voice.deepgramStt ? 'Actif' : 'Relais navigateur'}
                </span>
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1">
              <div className="font-bold text-slate-200">Recherche &amp; Livres</div>
              <div className="text-slate-400">
                Crossref &amp; Google Books : <span className="text-emerald-400 font-bold">Actifs</span>
              </div>
              <div className="text-slate-400">
                Semantic Scholar :{' '}
                <span className="text-emerald-400 font-bold">
                  {integrations.research.semanticScholarKeyConfigured ? 'Actif (clé dédiée)' : 'Actif (public)'}
                </span>
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1">
              <div className="font-bold text-slate-200">Moteur Mathématique</div>
              <div className="text-slate-400">
                Math.js (local serveur) : <span className="text-emerald-400 font-bold">Actif</span>
              </div>
              <div className="text-slate-400">
                Wolfram Alpha :{' '}
                <span className={integrations.math.wolframConfigured ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                  {integrations.math.wolframConfigured ? 'Clé détectée' : 'Optionnel'}
                </span>
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1">
              <div className="font-bold text-slate-200">Sécurité &amp; Garde-fous</div>
              <div className="text-slate-400">
                Filtre déterministe : <span className="text-emerald-400 font-bold">Actif</span>
              </div>
              <div className="text-slate-400">
                OpenAI Mod. :{' '}
                <span className={integrations.safety.openaiModeration ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                  {integrations.safety.openaiModeration ? 'Actif' : 'Non configuré'}
                </span>
                {' · '}Lakera :{' '}
                <span className={integrations.safety.lakeraGuard ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                  {integrations.safety.lakeraGuard ? 'Actif' : 'Optionnel'}
                </span>
              </div>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-2xl bg-rose-950/60 border border-rose-500/40 px-4 py-3 text-xs text-rose-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Mother AI (Gemini) Admin Incident Alerts */}
      {alerts.length > 0 && (
        <div className="backdrop-blur-2xl bg-slate-900/90 border border-rose-500/40 rounded-3xl p-5 shadow-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <span>Alertes de l’IA mère (Gemini) — Incidents moteurs</span>
              {unreadAlertsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-mono font-bold">
                  {unreadAlertsCount} non lue{unreadAlertsCount > 1 ? 's' : ''}
                </span>
              )}
            </h3>
            {unreadAlertsCount > 0 && (
              <button
                type="button"
                onClick={() => void acknowledgeAlerts('all')}
                className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
              >
                Tout marquer comme lu
              </button>
            )}
          </div>
          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
            {alerts.slice(0, 10).map((a) => (
              <div
                key={a.id}
                className={`rounded-2xl border p-3.5 text-xs space-y-1.5 ${
                  a.acknowledged
                    ? 'bg-slate-950/50 border-slate-800 opacity-70'
                    : a.severity === 'critical'
                    ? 'bg-rose-950/35 border-rose-500/40'
                    : 'bg-amber-950/30 border-amber-500/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-white uppercase">{a.provider}</span>
                    <span className="font-mono text-[10px] text-rose-300">
                      {a.errorCode}
                      {a.httpStatus ? ` (HTTP ${a.httpStatus})` : ''}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(a.createdAtIso).toLocaleTimeString()}
                    </span>
                  </div>
                  {!a.acknowledged && (
                    <button
                      type="button"
                      onClick={() => void acknowledgeAlerts(a.id)}
                      className="text-[10px] font-bold text-cyan-300 hover:underline cursor-pointer"
                    >
                      Marquer lu
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-200 leading-relaxed">{a.motherAiAdvisory}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Independent status + role card per provider */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {providers.map((prov) => {
          const rt = prov.runtime;
          const latest = latestByProvider[prov.provider];
          const isTesting = testingTarget === prov.provider || testingTarget === 'all';
          const effectiveStatus = !prov.configured
            ? 'not_configured'
            : rt && rt.status !== 'unknown'
            ? rt.status
            : latest?.status || 'unknown';
          const latencyMs = rt?.lastLatencyMs ?? latest?.latencyMs ?? null;
          const modelAccessible = rt?.modelAccessible ?? latest?.modelAccessible ?? null;
          const errorCode = rt?.errorCode ?? latest?.errorCode ?? null;
          const errorMessage = rt?.errorMessage ?? latest?.errorMessage ?? null;
          const httpStatus = rt?.httpStatus ?? latest?.httpStatus ?? null;
          const cooldownActive =
            rt?.cooldownUntilIso && new Date(rt.cooldownUntilIso).getTime() > Date.now();

          return (
            <div
              key={prov.provider}
              className={`backdrop-blur-2xl bg-slate-900/90 border rounded-3xl p-5 shadow-xl space-y-4 ${
                prov.isCentral ? 'border-cyan-500/50' : 'border-slate-800/80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-black text-white">{prov.displayName}</h3>
                    {prov.isCentral && (
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-[10px] font-black uppercase">
                        Central
                      </span>
                    )}
                    {prov.disabled && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase">
                        Écarté du routage
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-cyan-300">{prov.roleTitle || 'Moteur IA AEHS'}</div>
                  <div className="text-[11px] font-mono text-slate-500">{prov.envVar}</div>
                </div>
                {effectiveStatus === 'operational' ? (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Opérationnel
                  </span>
                ) : effectiveStatus === 'rate_limited' ? (
                  <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-bold flex items-center gap-1 shrink-0">
                    <AlertTriangle className="w-3.5 h-3.5" /> Quota / Relais actif
                  </span>
                ) : effectiveStatus === 'error' ? (
                  <span className="px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[11px] font-bold flex items-center gap-1 shrink-0">
                    <XCircle className="w-3.5 h-3.5" /> Erreur
                  </span>
                ) : effectiveStatus === 'not_configured' ? (
                  <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-bold flex items-center gap-1 shrink-0">
                    <AlertTriangle className="w-3.5 h-3.5" /> Clé absente
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-bold flex items-center gap-1 shrink-0">
                    <Activity className="w-3.5 h-3.5" /> En attente
                  </span>
                )}
              </div>

              {prov.roleDescription && (
                <p className="text-[11px] text-slate-300 leading-relaxed">{prov.roleDescription}</p>
              )}

              {prov.assignedFeatures && prov.assignedFeatures.length > 0 && (
                <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                    Fonctionnalités assignées
                  </div>
                  <ul className="text-[11px] text-slate-300 space-y-0.5">
                    {prov.assignedFeatures.map((feat) => (
                      <li key={feat} className="flex items-start gap-1.5">
                        <span className="text-cyan-400">•</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <div className="flex items-center justify-between gap-1">
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Modèle / Accès</div>
                    {prov.availableModels && prov.availableModels.length > 1 && (
                      <span className="text-[9px] font-mono text-cyan-400/90">
                        {prov.availableModels.length - 1} mod.
                      </span>
                    )}
                  </div>
                  {prov.availableModels && prov.availableModels.length > 0 ? (
                    <div className="mt-1 space-y-1">
                      <select
                        aria-label={`Sélectionner le modèle pour ${prov.displayName}`}
                        value={prov.modelOverride || 'auto'}
                        disabled={switchingModelProvider === prov.provider}
                        onChange={(e) => void changeProviderModel(prov.provider, e.target.value)}
                        className={`w-full rounded-lg bg-slate-900 border px-2 py-1 text-[11px] font-mono focus:outline-none focus:ring-1 focus:ring-cyan-400 cursor-pointer disabled:opacity-50 ${
                          prov.isCentral
                            ? 'border-cyan-500/40 text-cyan-200'
                            : 'border-slate-700 text-slate-200'
                        }`}
                      >
                        {prov.availableModels.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.id === 'auto' ? opt.label : `${opt.id} — ${opt.tier}`}
                          </option>
                        ))}
                      </select>
                      <div className="text-[10px] font-mono text-slate-400 truncate" title={rt?.resolvedModel || prov.model}>
                        Actif : {rt?.resolvedModel || prov.model}
                      </div>
                      {prov.coolingModels && prov.coolingModels.length > 0 && (
                        <div className="text-[9px] font-mono text-amber-300/90 truncate" title={prov.coolingModels.join(', ')}>
                          En relais : {prov.coolingModels.length}
                        </div>
                      )}
                      {modelNotices[prov.provider] && (
                        <div className="text-[10px] text-emerald-300 leading-tight">
                          {modelNotices[prov.provider]}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="font-mono text-[11px] text-slate-200 mt-0.5 truncate" title={prov.model}>
                      {prov.model}
                    </div>
                  )}
                  <div
                    className={`text-[10px] font-bold mt-0.5 ${
                      modelAccessible === true
                        ? 'text-emerald-400'
                        : modelAccessible === false
                        ? 'text-rose-400'
                        : 'text-slate-500'
                    }`}
                  >
                    {modelAccessible === true
                      ? 'Accessible'
                      : modelAccessible === false
                      ? 'Inaccessible'
                      : 'Non vérifié'}
                  </div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Latence / Appels</div>
                  <div className="font-mono font-bold text-white mt-0.5 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-cyan-400" />
                    {latencyMs != null ? `${latencyMs} ms` : '—'}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                    {rt ? `${rt.successCalls} OK / ${rt.errorCalls} err.` : '0 appel'}
                    {rt?.p50LatencyMs != null ? ` · P50 ${rt.p50LatencyMs}` : ''}
                    {rt?.p95LatencyMs != null ? ` / P95 ${rt.p95LatencyMs}ms` : ''}
                  </div>
                </div>
              </div>

              {cooldownActive && rt?.cooldownUntilIso && (
                <div className="rounded-xl bg-amber-950/40 border border-amber-500/30 p-2.5 text-[11px] text-amber-200">
                  Relais automatique actif jusqu’à{' '}
                  <span className="font-mono font-bold">
                    {new Date(rt.cooldownUntilIso).toLocaleTimeString()}
                  </span>{' '}
                  (les demandes basculent instantanément sur les autres moteurs sains).
                </div>
              )}

              {(effectiveStatus === 'error' || effectiveStatus === 'rate_limited') && errorMessage && (
                <div className="rounded-xl bg-rose-950/40 border border-rose-500/30 p-3 text-xs space-y-1">
                  <div className="font-bold text-rose-300">
                    {ERROR_CODE_LABELS[errorCode || ''] || errorCode || 'Erreur fournisseur'}
                    {httpStatus ? ` (HTTP ${httpStatus})` : ''}
                  </div>
                  <p className="text-rose-200/90 text-[11px] leading-relaxed">{errorMessage}</p>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[10px] text-slate-500 font-mono">
                  {rt?.lastProbeSource
                    ? `${PROBE_SOURCE_LABELS[rt.lastProbeSource] || rt.lastProbeSource} · `
                    : ''}
                  {rt?.lastTestedAtIso || rt?.lastUsedAtIso
                    ? new Date(rt.lastTestedAtIso || rt.lastUsedAtIso!).toLocaleTimeString()
                    : 'Aucun relevé'}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {!prov.isCentral && (
                    <button
                      type="button"
                      disabled={togglingProvider === prov.provider}
                      onClick={() => void toggleProvider(prov.provider, !prov.disabled)}
                      className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                        prov.disabled
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20'
                      }`}
                    >
                      {togglingProvider === prov.provider
                        ? '...'
                        : prov.disabled
                        ? 'Réintégrer'
                        : 'Écarter'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isTesting}
                    onClick={() => void runTest(prov.provider)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-cyan-300 cursor-pointer disabled:opacity-50"
                  >
                    {isTesting ? 'Test...' : 'Tester maintenant'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Role Routing Priority Matrix */}
      {orchestration && (
        <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-4">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            <span>Chaîne de routage automatique par rôle</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {orchestration.roleRoutingTable.map((row) => (
              <div
                key={row.role}
                className="bg-slate-950/75 border border-slate-800 rounded-2xl p-3.5 space-y-2"
              >
                <div className="text-xs font-bold text-white">{row.label}</div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                  {row.priority.map((p, idx) => (
                    <React.Fragment key={p}>
                      <span
                        className={`px-2 py-0.5 rounded-lg border font-bold ${
                          p === 'gemini'
                            ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        {p}
                      </span>
                      {idx < row.priority.length - 1 && (
                        <ArrowRight className="w-3 h-3 text-slate-600" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Routing Feed */}
      {orchestration && (
        <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-4">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>Flux de routage IA en temps réel</span>
          </h3>
          {orchestration.recentRoutes.length === 0 ? (
            <p className="text-xs text-slate-400">
              Les appels réels des apprenants (tuteur, jury, délibération, ateliers) apparaîtront ici automatiquement avec le moteur sollicité et la synthèse centrale Gemini.
            </p>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {orchestration.recentRoutes.map((rt) => (
                <div
                  key={rt.id}
                  className="bg-slate-950/80 border border-slate-800 rounded-2xl px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="font-mono font-bold text-white text-[11px]">{rt.feature}</div>
                    <div className="text-[11px] text-slate-400">
                      {rt.specialistProvider ? `Spécialiste : ${rt.specialistProvider}` : 'Direct Gemini'}{' '}
                      {rt.centralSynthesized ? '→ Synthèse centrale Gemini' : ''}
                      {rt.fallbackUsed ? ' · Relais auto' : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-bold">
                      {rt.finalProvider}
                    </span>
                    <span className="text-slate-400">{rt.latencyMs}ms</span>
                    <span className="text-slate-500">{new Date(rt.atIso).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Persistent manual test history */}
      <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-4">
        <h3 className="text-sm font-black text-white flex items-center gap-2">
          <History className="w-4 h-4 text-cyan-400" />
          <span>Historique persistant des tests manuels</span>
        </h3>
        {history.length === 0 ? (
          <p className="text-xs text-slate-400">
            Aucun test manuel enregistré pour l’instant.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-cyan-400 font-bold">{entry.actorEmail}</span>
                  <span className="text-slate-500">{new Date(entry.createdAtIso).toLocaleString()}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {entry.results.map((r) => (
                    <span
                      key={`${entry.id}-${r.provider}`}
                      className={`px-2.5 py-1 rounded-xl border text-[11px] font-mono font-bold ${
                        r.status === 'operational'
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : r.status === 'not_configured'
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      {r.provider} : {r.status === 'operational' ? `OK (${r.latencyMs ?? 0}ms)` : r.errorCode || r.status}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
