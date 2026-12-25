export type AiProviderId = "gemini" | "openai" | "deepseek" | "openrouter";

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
];

/**
 * Architecture officielle AEHS :
 * Gemini reste l'API CENTRALE qui orchestre, valide et aligne l'objectif pédagogique global.
 * Les trois autres fournisseurs assurent des rôles spécialisés complémentaires en temps réel
 * et prennent automatiquement le relais en cas de quota atteint ou d'indisponibilité de Gemini.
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
};

export const ROLE_ROUTING_PRIORITIES: Record<AiTaskRole, AiProviderId[]> = {
  central_orchestration: ["gemini", "openai", "deepseek", "openrouter"],
  live_oral_jury: ["gemini", "openrouter", "openai", "deepseek"],
  document_analysis: ["gemini", "deepseek", "openai", "openrouter"],
  pedagogy_synthesis: ["openai", "gemini", "deepseek", "openrouter"],
  deep_reasoning: ["deepseek", "gemini", "openai", "openrouter"],
  independent_jury: ["openrouter", "deepseek", "openai", "gemini"],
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
  latencySamplesSum: number;
  latencySamplesCount: number;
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

const runtimeHealthMap = new Map<AiProviderId, ProviderRuntimeHealth>();
const recentRoutes: RoutingTraceEntry[] = [];
const MAX_ROUTE_TRACE = 30;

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
      latencySamplesSum: 0,
      latencySamplesCount: 0,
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
  entry.status = "operational";
  entry.resolvedModel = params.resolvedModel || params.model;
  entry.modelAccessible = params.modelAccessible ?? true;
  entry.httpStatus = params.httpStatus ?? 200;
  entry.errorCode = null;
  entry.errorMessage = null;
  entry.cooldownUntilMs = null;
  entry.cooldownReason = null;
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
}): void {
  const entry = ensureHealthEntry(params.provider, params.configured, params.model);
  const nowIso = new Date().toISOString();
  const isRateLimit = params.errorCode === "RATE_LIMIT_OR_QUOTA" || params.httpStatus === 429;
  const isDailyFree = /quotidien|per day|daily|free tier/i.test(params.errorMessage);
  entry.status = isRateLimit ? "rate_limited" : "error";
  entry.errorCode = params.errorCode;
  entry.errorMessage = params.errorMessage;
  entry.httpStatus = params.httpStatus;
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

  // Automatic circuit breaker cooldown to prevent blocking user requests on exhausted/auth-failed providers
  let cooldownMs = 0;
  if (params.errorCode === "RATE_LIMIT_OR_QUOTA" || params.httpStatus === 429) {
    cooldownMs = isDailyFree ? 30 * 60_000 : 2 * 60_000;
  } else if (params.errorCode === "CREDIT_OR_BILLING" || params.httpStatus === 402) {
    cooldownMs = 15 * 60_000;
  } else if (params.errorCode === "AUTHENTICATION" || params.httpStatus === 401 || params.httpStatus === 403) {
    cooldownMs = 10 * 60_000;
  } else if (params.errorCode === "MODEL_NOT_FOUND" || params.httpStatus === 404) {
    cooldownMs = 10 * 60_000;
  } else if (params.errorCode === "TIMEOUT") {
    cooldownMs = 45_000;
  }

  if (cooldownMs > 0) {
    entry.cooldownUntilMs = Date.now() + cooldownMs;
    entry.cooldownReason = params.errorMessage;
  }
}

export function recordRoutingTrace(entry: Omit<RoutingTraceEntry, "id" | "atIso">): void {
  recentRoutes.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    atIso: new Date().toISOString(),
    ...entry,
  });
  if (recentRoutes.length > MAX_ROUTE_TRACE) {
    recentRoutes.length = MAX_ROUTE_TRACE;
  }
}

export function getProviderRuntimeSnapshot(
  getConfig: (provider: AiProviderId) => { configured: boolean; model: string }
): {
  providers: Array<ProviderRuntimeHealth & { roleMeta: AiRoleDefinition }>;
  recentRoutes: RoutingTraceEntry[];
  centralProvider: "gemini";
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
    centralProvider: "gemini",
    roleRoutingTable,
  };
}

export function buildOrderedProviders(
  role: AiTaskRole,
  getConfig: (provider: AiProviderId) => { configured: boolean; model: string }
): AiProviderId[] {
  const baseOrder = ROLE_ROUTING_PRIORITIES[role] || ROLE_ROUTING_PRIORITIES.central_orchestration;
  const configured = baseOrder.filter((p) => getConfig(p).configured);
  const healthy = configured.filter((p) => !isProviderInCooldown(p));
  const cooling = configured.filter((p) => isProviderInCooldown(p));
  return [...healthy, ...cooling];
}
