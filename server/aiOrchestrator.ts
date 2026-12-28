export type AiProviderId = "gemini" | "openai" | "deepseek" | "openrouter" | "groq" | "deepinfra";

export type AiTaskRole =
  | "central_orchestration"
  | "pedagogy_synthesis"
  | "deep_reasoning"
  | "independent_jury"
  | "live_oral_jury"
  | "document_analysis";

export interface AiRoleDefinition {
  provider: AiProviderId;
  displayName: string;
  envVar: string;
  isCentral: boolean;
  roleTitle: string;
  roleDescription: string;
  assignedFeatures: string[];
  primaryTaskRoles: AiTaskRole[];
}

export const AI_PROVIDER_IDS: AiProviderId[] = [
  "gemini",
  "openai",
  "deepseek",
  "openrouter",
  "groq",
  "deepinfra",
];

/**
 * Architecture officielle AEHS :
 * Gemini reste l'API CENTRALE qui orchestre, valide et aligne l'objectif pédagogique global.
 * Les moteurs spécialisés assurent des rôles complémentaires en temps réel
 * et prennent automatiquement le relais en cas de quota atteint ou d'indisponibilité.
 */
export const AI_ROLE_MATRIX: Record<AiProviderId, AiRoleDefinition> = {
  gemini: {
    provider: "gemini",
    displayName: "Gemini (Google)",
    envVar: "GEMINI_API_KEY",
    isCentral: true,
    roleTitle: "Cerveau Central & Orchestrateur AEHS",
    roleDescription:
      "Reçoit et harmonise l'ensemble des flux académiques, valide l'alignement avec le programme officiel AEHS, pilote les jurys oraux/multimodaux et synthétise les avis des moteurs spécialisés.",
    assignedFeatures: [
      "Orchestration & synthèse finale AEHS",
      "Jury oral en direct (/api/jury-live)",
      "Éloquence en direct (/api/eloquence-live)",
      "Analyse multimodale & documents (/api/analyze-document)",
      "Inspection vidéo Clarisse (/api/clarisse-video-inspect)",
      "Groupes de travail IA (/api/group-work-ai)",
    ],
    primaryTaskRoles: ["central_orchestration", "live_oral_jury", "document_analysis"],
  },
  openai: {
    provider: "openai",
    displayName: "OpenAI (ChatGPT)",
    envVar: "OPENAI_API_KEY",
    isCentral: false,
    roleTitle: "Spécialiste Pédagogie, Rédaction & Coaching",
    roleDescription:
      "Produit les explications claires, le coaching personnalisé, les retours d'atelier et l'accompagnement carrière, puis transmet sa synthèse à l'orchestrateur central Gemini lorsqu'il est disponible.",
    assignedFeatures: [
      "Tuteur adaptatif (/api/tutor)",
      "Professeur IA (/api/professor-chat)",
      "Feedback ateliers & stages (/api/workshop-feedback)",
      "Direction pédagogique (/api/director-ai)",
      "Analyse écarts d'emploi (/api/job-gap-analyze)",
    ],
    primaryTaskRoles: ["pedagogy_synthesis"],
  },
  deepseek: {
    provider: "deepseek",
    displayName: "DeepSeek AI",
    envVar: "DEEPSEEK_API_KEY",
    isCentral: false,
    roleTitle: "Spécialiste Raisonnement, Finance & Audit",
    roleDescription:
      "Assure le raisonnement analytique profond (mathématiques, finance, OHADA/SYSCOHADA, logique stratégique et délibération multi-experts) avant consolidation par Gemini.",
    assignedFeatures: [
      "Délibération multi-experts (/api/ai-deliberate)",
      "Laboratoires sciences & logique (/api/lab-interact)",
      "Simulation républicaine & stratégie (/api/republic-sim)",
      "Évaluation analytique Ex. 7 (/api/evaluate-exercise-7)",
    ],
    primaryTaskRoles: ["deep_reasoning"],
  },
  openrouter: {
    provider: "openrouter",
    displayName: "OpenRouter",
    envVar: "OPENROUTER_API_KEY",
    isCentral: false,
    roleTitle: "Jury Indépendant & Contre-Évaluation Croisée",
    roleDescription:
      "Garantit un regard externe indépendant pour les contestations académiques, la double évaluation bienveillante/exigeante et les audits de longs documents.",
    assignedFeatures: [
      "Recours & justice académique (/api/ai-contest)",
      "Double évaluation croisée (/api/dual-evaluate)",
      "Audit par sections de longs documents (/api/long-doc/evaluate)",
      "Relais haute disponibilité pour jurys & examens",
    ],
    primaryTaskRoles: ["independent_jury"],
  },
  groq: {
    provider: "groq",
    displayName: "Groq (Ultra-Rapide)",
    envVar: "GROQ_API_KEY",
    isCentral: false,
    roleTitle: "Accélérateur Tutorat & Réponses Temps Réel",
    roleDescription:
      "Assure les réponses très faible latence pour le tutorat, les exercices rapides et le relais instantané lorsqu'un autre moteur est en quota ou en panne (ex. HTTP 402/429).",
    assignedFeatures: [
      "Relais ultra-rapide tuteur & professeurs IA",
      "Exercices interactifs & feedback immédiat",
      "Continuité de service multi-fournisseur",
    ],
    primaryTaskRoles: ["pedagogy_synthesis"],
  },
  deepinfra: {
    provider: "deepinfra",
    displayName: "DeepInfra (Open Source)",
    envVar: "DEEPINFRA_API_KEY",
    isCentral: false,
    roleTitle: "Moteur Open-Source & Relais Analytique",
    roleDescription:
      "Donne accès aux modèles open-source (Llama, Qwen, Mistral) pour diversifier les perspectives pédagogiques et prendre le relais sur le raisonnement et l'audit.",
    assignedFeatures: [
      "Relais analytique & raisonnement (DeepSeek fallback)",
      "Double évaluation indépendante diversifiée",
      "Analyse documentaire & synthèse alternative",
    ],
    primaryTaskRoles: ["deep_reasoning", "independent_jury"],
  },
};

export const ROLE_ROUTING_PRIORITIES: Record<AiTaskRole, AiProviderId[]> = {
  central_orchestration: ["gemini", "groq", "openai", "deepinfra", "deepseek", "openrouter"],
  live_oral_jury: ["gemini", "groq", "openrouter", "openai", "deepinfra", "deepseek"],
  document_analysis: ["gemini", "deepinfra", "deepseek", "openai", "groq", "openrouter"],
  pedagogy_synthesis: ["openai", "groq", "gemini", "deepinfra", "deepseek", "openrouter"],
  deep_reasoning: ["deepseek", "deepinfra", "gemini", "groq", "openai", "openrouter"],
  independent_jury: ["openrouter", "deepinfra", "deepseek", "openai", "groq", "gemini"],
};

export const ROLE_LABELS_FR: Record<AiTaskRole, string> = {
  central_orchestration: "Orchestration centrale Gemini",
  live_oral_jury: "Jury oral & Éloquence en direct",
  document_analysis: "Analyse de documents",
  pedagogy_synthesis: "Pédagogie & Rédaction (spécialiste OpenAI)",
  deep_reasoning: "Raisonnement & Audit (spécialiste DeepSeek)",
  independent_jury: "Jury indépendant (spécialiste OpenRouter)",
};

export type RuntimeProviderStatus =
  | "operational"
  | "rate_limited"
  | "error"
  | "not_configured"
  | "unknown";

export interface ProviderRuntimeHealth {
  provider: AiProviderId;
  configured: boolean;
  status: RuntimeProviderStatus;
  model: string;
  resolvedModel: string | null;
  modelAccessible: boolean | null;
  totalCalls: number;
  successCalls: number;
  errorCalls: number;
  lastLatencyMs: number | null;
  avgLatencyMs: number | null;
  p50LatencyMs: number | null;
  p95LatencyMs: number | null;
  latencySamplesSum: number;
  latencySamplesCount: number;
  latencySamples: number[];
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  fallbackServes: number;
  httpStatus: number | null;
  errorCode: string | null;
  errorMessage: string | null;
  lastUsedAtIso: string | null;
  lastSuccessAtIso: string | null;
  lastTestedAtIso: string | null;
  cooldownUntilMs: number | null;
  cooldownReason: string | null;
  lastProbeSource: "live_call" | "metadata_probe" | "manual_test" | null;
}

export interface ContinuitySummary {
  totalProviders: number;
  configuredCount: number;
  disabledCount: number;
  healthyCount: number;
  coolingCount: number;
  mode: "full" | "degraded" | "single_survivor" | "none";
  survivingProviders: AiProviderId[];
  message: string;
}

export interface QuotaProtectionMetrics {
  motherAiCallsSkipped: number;
  centralAlignCallsSkipped: number;
  backgroundProbesSkipped: number;
  totalFallbacks: number;
  singleSurvivorTakeovers: number;
}

export interface RoutingTraceEntry {
  id: string;
  atIso: string;
  feature: string;
  role: AiTaskRole;
  specialistProvider: AiProviderId | null;
  centralProvider: "gemini" | null;
  finalProvider: AiProviderId;
  centralSynthesized: boolean;
  fallbackUsed: boolean;
  latencyMs: number;
  note?: string;
}

export interface AdminAiAlert {
  id: string;
  provider: AiProviderId;
  severity: "critical" | "warning";
  errorCode: string;
  httpStatus: number | null;
  message: string;
  motherAiAdvisory: string;
  source: "live_call" | "metadata_probe" | "manual_test";
  createdAtIso: string;
  acknowledged: boolean;
}

const runtimeHealthMap = new Map<AiProviderId, ProviderRuntimeHealth>();
const recentRoutes: RoutingTraceEntry[] = [];
const disabledProviders = new Set<AiProviderId>();
const adminAlerts: AdminAiAlert[] = [];
const lastAlertThrottleMap = new Map<string, number>();
const MAX_ROUTE_TRACE = 40;
const MAX_ADMIN_ALERTS = 40;
const MAX_LATENCY_SAMPLES = 50;
const ALERT_THROTTLE_MS = 15 * 60_000;

const quotaMetrics: QuotaProtectionMetrics = {
  motherAiCallsSkipped: 0,
  centralAlignCallsSkipped: 0,
  backgroundProbesSkipped: 0,
  totalFallbacks: 0,
  singleSurvivorTakeovers: 0,
};

export function recordQuotaSaverEvent(
  event: "mother_ai_skipped" | "central_align_skipped" | "probe_skipped" | "fallback" | "single_survivor"
): void {
  if (event === "mother_ai_skipped") quotaMetrics.motherAiCallsSkipped += 1;
  else if (event === "central_align_skipped") quotaMetrics.centralAlignCallsSkipped += 1;
  else if (event === "probe_skipped") quotaMetrics.backgroundProbesSkipped += 1;
  else if (event === "fallback") quotaMetrics.totalFallbacks += 1;
  else if (event === "single_survivor") quotaMetrics.singleSurvivorTakeovers += 1;
}

export function getQuotaProtectionMetrics(): QuotaProtectionMetrics {
  return { ...quotaMetrics };
}

function computePercentile(samples: number[], pct: number): number | null {
  if (samples.length === 0) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((pct / 100) * sorted.length) - 1));
  return sorted[idx];
}

export function isPermanentFailureCode(errorCode: string | null, httpStatus: number | null): boolean {
  return (
    errorCode === "CREDIT_OR_BILLING" ||
    errorCode === "AUTHENTICATION" ||
    httpStatus === 401 ||
    httpStatus === 402 ||
    httpStatus === 403
  );
}

function buildDefaultMotherAdvisory(provider: AiProviderId, errorCode: string, httpStatus: number | null): string {
  const label = AI_ROLE_MATRIX[provider].displayName;
  if (errorCode === "CREDIT_OR_BILLING" || httpStatus === 402) {
    return `${label} est temporairement mis en quarantaine (solde insuffisant HTTP 402). Gemini et les autres moteurs sains assurent le relais automatiquement. Rechargez le crédit ou écartez ce moteur du routage.`;
  }
  if (errorCode === "AUTHENTICATION" || httpStatus === 401 || httpStatus === 403) {
    return `La clé API de ${label} a été refusée (${httpStatus || 401}). Vérifiez ou régénérez ${AI_ROLE_MATRIX[provider].envVar} dans Settings > Secrets. Le relais automatique reste actif.`;
  }
  if (errorCode === "RATE_LIMIT_OR_QUOTA" || httpStatus === 429) {
    return `Quota ou limite de débit atteint sur ${label}. Le routage bascule automatiquement vers un moteur disponible jusqu'à la réinitialisation du quota.`;
  }
  if (errorCode === "MODEL_NOT_FOUND" || httpStatus === 404) {
    return `Le modèle configuré pour ${label} est introuvable ou inaccessible. Corrigez la variable de modèle ou écartez ce moteur.`;
  }
  return `Incident détecté sur ${label} (${errorCode}${httpStatus ? ` · HTTP ${httpStatus}` : ""}). Les requêtes sont redirigées automatiquement vers un moteur opérationnel.`;
}

export function isProviderDisabled(provider: AiProviderId): boolean {
  return disabledProviders.has(provider);
}

export function setProviderDisabled(provider: AiProviderId, disabled: boolean): void {
  if (disabled) {
    disabledProviders.add(provider);
  } else {
    disabledProviders.delete(provider);
  }
}

export function getAdminAiAlerts(): AdminAiAlert[] {
  return adminAlerts.map((a) => ({ ...a }));
}

export function acknowledgeAdminAiAlert(alertId: string | "all"): number {
  let updated = 0;
  for (const a of adminAlerts) {
    if (!a.acknowledged && (alertId === "all" || a.id === alertId)) {
      a.acknowledged = true;
      updated += 1;
    }
  }
  return updated;
}

export function attachMotherAiAdvisory(alertId: string, advisory: string): void {
  const target = adminAlerts.find((a) => a.id === alertId);
  if (target && advisory.trim()) {
    target.motherAiAdvisory = advisory.trim().slice(0, 420);
  }
}

function ensureHealthEntry(provider: AiProviderId, configured: boolean, model: string): ProviderRuntimeHealth {
  let entry = runtimeHealthMap.get(provider);
  if (!entry) {
    entry = {
      provider,
      configured,
      status: configured ? "unknown" : "not_configured",
      model,
      resolvedModel: null,
      modelAccessible: null,
      totalCalls: 0,
      successCalls: 0,
      errorCalls: 0,
      lastLatencyMs: null,
      avgLatencyMs: null,
      p50LatencyMs: null,
      p95LatencyMs: null,
      latencySamplesSum: 0,
      latencySamplesCount: 0,
      latencySamples: [],
      consecutiveFailures: 0,
      consecutiveSuccesses: 0,
      fallbackServes: 0,
      httpStatus: null,
      errorCode: configured ? null : "MISSING_KEY",
      errorMessage: configured ? null : `Clé ${AI_ROLE_MATRIX[provider].envVar} absente côté serveur.`,
      lastUsedAtIso: null,
      lastSuccessAtIso: null,
      lastTestedAtIso: null,
      cooldownUntilMs: null,
      cooldownReason: null,
      lastProbeSource: null,
    };
    runtimeHealthMap.set(provider, entry);
  } else {
    entry.configured = configured;
    entry.model = model;
    if (!configured) {
      entry.status = "not_configured";
      entry.errorCode = "MISSING_KEY";
      entry.errorMessage = `Clé ${AI_ROLE_MATRIX[provider].envVar} absente côté serveur.`;
      entry.cooldownUntilMs = null;
      entry.cooldownReason = null;
    } else if (entry.status === "not_configured") {
      entry.status = "unknown";
      entry.errorCode = null;
      entry.errorMessage = null;
    }
  }
  return entry;
}

export function isProviderInCooldown(provider: AiProviderId): boolean {
  const entry = runtimeHealthMap.get(provider);
  if (!entry || !entry.cooldownUntilMs) return false;
  if (Date.now() >= entry.cooldownUntilMs) {
    entry.cooldownUntilMs = null;
    entry.cooldownReason = null;
    return false;
  }
  return true;
}

export function resetProviderCooldown(provider: AiProviderId, nextModel?: string): void {
  const entry = runtimeHealthMap.get(provider);
  if (!entry) return;
  entry.cooldownUntilMs = null;
  entry.cooldownReason = null;
  entry.consecutiveFailures = 0;
  if (nextModel) {
    entry.model = nextModel;
    entry.resolvedModel = null;
  }
  if (entry.configured && entry.status !== 'operational') {
    entry.status = 'unknown';
    entry.errorCode = null;
    entry.errorMessage = null;
  }
}

export function recordProviderSuccess(params: {
  provider: AiProviderId;
  configured: boolean;
  model: string;
  resolvedModel?: string | null;
  latencyMs: number;
  source: "live_call" | "metadata_probe" | "manual_test";
  modelAccessible?: boolean | null;
  httpStatus?: number | null;
}): void {
  const entry = ensureHealthEntry(params.provider, params.configured, params.model);
  const nowIso = new Date().toISOString();
  const wasPermanentError = isPermanentFailureCode(entry.errorCode, entry.httpStatus);
  entry.consecutiveSuccesses += 1;
  entry.consecutiveFailures = 0;

  // Never silently claim a permanent 401/402 provider is recovered from a passive metadata check alone
  // unless it was explicitly tested manually or served a real live call, OR passed 2 consecutive probes.
  const canClearQuarantine =
    params.source === "live_call" ||
    params.source === "manual_test" ||
    (!wasPermanentError && entry.consecutiveSuccesses >= 1) ||
    entry.consecutiveSuccesses >= 2;

  if (canClearQuarantine) {
    entry.status = "operational";
    entry.errorCode = null;
    entry.errorMessage = null;
    entry.cooldownUntilMs = null;
    entry.cooldownReason = null;
  }

  entry.resolvedModel = params.resolvedModel || params.model;
  entry.modelAccessible = params.modelAccessible ?? true;
  entry.httpStatus = params.httpStatus ?? 200;
  entry.lastLatencyMs = Math.max(0, Math.round(params.latencyMs));
  entry.lastProbeSource = params.source;
  entry.lastSuccessAtIso = nowIso;
  if (params.source !== "metadata_probe") {
    entry.totalCalls += 1;
    entry.successCalls += 1;
    entry.lastUsedAtIso = nowIso;
    entry.latencySamplesSum += entry.lastLatencyMs;
    entry.latencySamplesCount += 1;
    entry.avgLatencyMs = Math.round(entry.latencySamplesSum / entry.latencySamplesCount);
    entry.latencySamples.push(entry.lastLatencyMs);
    if (entry.latencySamples.length > MAX_LATENCY_SAMPLES) {
      entry.latencySamples.shift();
    }
    entry.p50LatencyMs = computePercentile(entry.latencySamples, 50);
    entry.p95LatencyMs = computePercentile(entry.latencySamples, 95);
  }
  if (params.source === "manual_test" || params.source === "metadata_probe") {
    entry.lastTestedAtIso = nowIso;
  }
}

export function recordProviderFailure(params: {
  provider: AiProviderId;
  configured: boolean;
  model: string;
  latencyMs: number;
  errorCode: string;
  errorMessage: string;
  httpStatus: number | null;
  modelAccessible?: boolean | null;
  source: "live_call" | "metadata_probe" | "manual_test";
  retryAfterSec?: number | null;
}): AdminAiAlert | null {
  const entry = ensureHealthEntry(params.provider, params.configured, params.model);
  const nowIso = new Date().toISOString();
  const isRateLimit = params.errorCode === "RATE_LIMIT_OR_QUOTA" || params.httpStatus === 429;
  const isDailyFree = /quotidien|per day|daily|free tier/i.test(params.errorMessage);
  entry.status = isRateLimit ? "rate_limited" : "error";
  entry.errorCode = params.errorCode;
  entry.errorMessage = params.errorMessage;
  entry.httpStatus = params.httpStatus;
  entry.consecutiveFailures += 1;
  entry.consecutiveSuccesses = 0;
  if (params.modelAccessible !== undefined) {
    entry.modelAccessible = params.modelAccessible;
  }
  entry.lastLatencyMs = Math.max(0, Math.round(params.latencyMs));
  entry.lastProbeSource = params.source;
  if (params.source !== "metadata_probe") {
    entry.totalCalls += 1;
    entry.errorCalls += 1;
    entry.lastUsedAtIso = nowIso;
  }
  if (params.source === "manual_test" || params.source === "metadata_probe") {
    entry.lastTestedAtIso = nowIso;
  }

  // Exponential backoff with jitter so failing providers are never hammered needlessly
  const jitterMs = Math.floor(Math.random() * 5_000);
  const streakFactor = Math.min(4, Math.max(1, entry.consecutiveFailures));
  let cooldownMs = 0;
  if (params.errorCode === "RATE_LIMIT_OR_QUOTA" || params.httpStatus === 429) {
    if (params.retryAfterSec && params.retryAfterSec > 0) {
      cooldownMs = Math.min(60 * 60_000, params.retryAfterSec * 1000) + jitterMs;
    } else {
      cooldownMs = (isDailyFree ? 30 * 60_000 : 60_000 * Math.pow(2, streakFactor - 1)) + jitterMs;
    }
  } else if (params.errorCode === "CREDIT_OR_BILLING" || params.httpStatus === 402) {
    cooldownMs = 24 * 60 * 60 * 1000; // 24h quarantine — zero wasted requests until resolved/retested
  } else if (params.errorCode === "AUTHENTICATION" || params.httpStatus === 401 || params.httpStatus === 403) {
    cooldownMs = 6 * 60 * 60 * 1000; // 6h quarantine — auth errors won't self-heal without updating the secret
  } else if (params.errorCode === "MODEL_NOT_FOUND" || params.httpStatus === 404) {
    cooldownMs = 30 * 60_000;
  } else if (params.errorCode === "TIMEOUT") {
    cooldownMs = Math.min(5 * 60_000, 45_000 * streakFactor) + jitterMs;
  } else if (params.httpStatus && params.httpStatus >= 500) {
    cooldownMs = Math.min(10 * 60_000, 30_000 * Math.pow(2, streakFactor - 1)) + jitterMs;
  }

  if (cooldownMs > 0) {
    entry.cooldownUntilMs = Date.now() + cooldownMs;
    entry.cooldownReason = params.errorMessage;
  }

  // Record a deduplicated admin incident alert for the mother AI (Gemini) notification center
  const throttleKey = `${params.provider}:${params.errorCode}`;
  const lastAt = lastAlertThrottleMap.get(throttleKey) || 0;
  const shouldCreate = params.source === "manual_test" || Date.now() - lastAt >= ALERT_THROTTLE_MS;
  if (!shouldCreate) return null;

  lastAlertThrottleMap.set(throttleKey, Date.now());
  const isCritical =
    params.errorCode === "CREDIT_OR_BILLING" ||
    params.errorCode === "AUTHENTICATION" ||
    params.errorCode === "MODEL_NOT_FOUND" ||
    params.httpStatus === 401 ||
    params.httpStatus === 402 ||
    params.httpStatus === 403 ||
    params.httpStatus === 404;

  const alert: AdminAiAlert = {
    id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    provider: params.provider,
    severity: isCritical ? "critical" : "warning",
    errorCode: params.errorCode,
    httpStatus: params.httpStatus,
    message: params.errorMessage,
    motherAiAdvisory: buildDefaultMotherAdvisory(params.provider, params.errorCode, params.httpStatus),
    source: params.source,
    createdAtIso: nowIso,
    acknowledged: false,
  };
  adminAlerts.unshift(alert);
  if (adminAlerts.length > MAX_ADMIN_ALERTS) {
    adminAlerts.length = MAX_ADMIN_ALERTS;
  }
  if (isCritical) {
    void dispatchWebhookAlert({
      title: `AEHS Critical AI Alert · ${params.provider}`,
      severity: "critical",
      code: params.errorCode,
      message: params.errorMessage,
      httpStatus: params.httpStatus,
    });
  }
  return alert;
}

let lastWebhookSentAtMs = 0;

export async function dispatchWebhookAlert(event: {
  title: string;
  severity: "warning" | "critical";
  code: string;
  message: string;
  httpStatus?: number | null;
}): Promise<boolean> {
  const url = process.env.ALERT_WEBHOOK_URL?.trim();
  if (!url || !/^https:\/\/.+/i.test(url)) return false;
  const now = Date.now();
  if (now - lastWebhookSentAtMs < 60_000) return false;
  lastWebhookSentAtMs = now;
  try {
    const summaryText = `[${event.severity.toUpperCase()}] ${event.title} (${event.code}${
      event.httpStatus ? ` · HTTP ${event.httpStatus}` : ""
    }): ${event.message.slice(0, 300)}`;
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: summaryText,
        text: summaryText,
        service: "academie-aehs-api",
        timestamp: new Date().toISOString(),
      }),
    });
    return true;
  } catch {
    return false;
  }
}

export function recordRoutingTrace(entry: Omit<RoutingTraceEntry, "id" | "atIso">): void {
  if (entry.fallbackUsed) {
    quotaMetrics.totalFallbacks += 1;
    const h = runtimeHealthMap.get(entry.finalProvider);
    if (h) h.fallbackServes += 1;
  }
  recentRoutes.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    atIso: new Date().toISOString(),
    ...entry,
  });
  if (recentRoutes.length > MAX_ROUTE_TRACE) {
    recentRoutes.length = MAX_ROUTE_TRACE;
  }
}

export function computeContinuitySummary(
  getConfig: (provider: AiProviderId) => { configured: boolean; model: string }
): ContinuitySummary {
  let configuredCount = 0;
  let disabledCount = 0;
  let coolingCount = 0;
  const survivingProviders: AiProviderId[] = [];

  for (const p of AI_PROVIDER_IDS) {
    const cfg = getConfig(p);
    if (!cfg.configured) continue;
    configuredCount += 1;
    if (isProviderDisabled(p)) {
      disabledCount += 1;
      continue;
    }
    const entry = runtimeHealthMap.get(p);
    const inCool = isProviderInCooldown(p);
    const permFail = entry ? isPermanentFailureCode(entry.errorCode, entry.httpStatus) : false;
    if (inCool || permFail) {
      coolingCount += 1;
      continue;
    }
    survivingProviders.push(p);
  }

  const healthyCount = survivingProviders.length;
  let mode: ContinuitySummary["mode"] = "none";
  let message = "Aucun moteur IA opérationnel actuellement — le mode de référence local assure la continuité.";

  if (healthyCount >= 4) {
    mode = "full";
    message = `${healthyCount}/6 moteurs disponibles : routage spécialisé complet et relais instantané actifs.`;
  } else if (healthyCount >= 2) {
    mode = "degraded";
    message = `${healthyCount}/6 moteurs disponibles : continuité multi-IA assurée automatiquement (${survivingProviders.join(", ")}).`;
  } else if (healthyCount === 1) {
    mode = "single_survivor";
    message = `Mode Continuité 1-sur-6 actif : ${AI_ROLE_MATRIX[survivingProviders[0]].displayName} assure seul l'ensemble des rôles texte en attendant le retour des autres moteurs.`;
  }

  return {
    totalProviders: AI_PROVIDER_IDS.length,
    configuredCount,
    disabledCount,
    healthyCount,
    coolingCount,
    mode,
    survivingProviders,
    message,
  };
}

export function getProviderRuntimeSnapshot(
  getConfig: (provider: AiProviderId) => { configured: boolean; model: string }
): {
  providers: Array<ProviderRuntimeHealth & { roleMeta: AiRoleDefinition; disabled: boolean }>;
  recentRoutes: RoutingTraceEntry[];
  alerts: AdminAiAlert[];
  centralProvider: "gemini";
  continuity: ContinuitySummary;
  quotaProtection: QuotaProtectionMetrics;
  roleRoutingTable: Array<{
    role: AiTaskRole;
    label: string;
    priority: AiProviderId[];
  }>;
} {
  const providers = AI_PROVIDER_IDS.map((provider) => {
    const cfg = getConfig(provider);
    const entry = ensureHealthEntry(provider, cfg.configured, cfg.model);
    if (entry.cooldownUntilMs && Date.now() >= entry.cooldownUntilMs) {
      entry.cooldownUntilMs = null;
      entry.cooldownReason = null;
    }
    return {
      ...entry,
      latencySamples: [], // Omit raw array from API payload to keep JSON compact
      disabled: isProviderDisabled(provider),
      roleMeta: AI_ROLE_MATRIX[provider],
    };
  });

  const roleRoutingTable = (Object.keys(ROLE_ROUTING_PRIORITIES) as AiTaskRole[]).map((role) => ({
    role,
    label: ROLE_LABELS_FR[role],
    priority: ROLE_ROUTING_PRIORITIES[role],
  }));

  return {
    providers,
    recentRoutes: [...recentRoutes],
    alerts: getAdminAiAlerts(),
    centralProvider: "gemini",
    continuity: computeContinuitySummary(getConfig),
    quotaProtection: getQuotaProtectionMetrics(),
    roleRoutingTable,
  };
}

/**
 * Guarantees 1-of-6 survival continuity:
 * 1) Healthy (non-disabled, non-cooling) providers ordered by role priority.
 * 2) Temporary-cooling providers (NOT permanent 401/402 failures) ONLY if zero healthy exist.
 * Permanent 401/402 providers are strictly skipped to avoid wasting time & triggering alert spam.
 */
export function buildOrderedProviders(
  role: AiTaskRole,
  getConfig: (provider: AiProviderId) => { configured: boolean; model: string }
): AiProviderId[] {
  const baseOrder = ROLE_ROUTING_PRIORITIES[role] || ROLE_ROUTING_PRIORITIES.central_orchestration;
  const active = baseOrder.filter((p) => getConfig(p).configured && !isProviderDisabled(p));
  const healthy = active.filter((p) => {
    const entry = runtimeHealthMap.get(p);
    if (isProviderInCooldown(p)) return false;
    if (entry && isPermanentFailureCode(entry.errorCode, entry.httpStatus)) return false;
    return true;
  });
  if (healthy.length > 0) {
    return healthy;
  }
  // Zero healthy providers: retry temporary-cooling providers (never permanent 401/402)
  const retryableCooling = active.filter((p) => {
    const entry = runtimeHealthMap.get(p);
    return !(entry && isPermanentFailureCode(entry.errorCode, entry.httpStatus));
  });
  return retryableCooling;
}
