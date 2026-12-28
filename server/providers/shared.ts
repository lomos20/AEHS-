import crypto from 'node:crypto';
import {
  AI_ROLE_MATRIX,
  recordQuotaSaverEvent,
  resetProviderCooldown,
  type AdminAiAlert,
  type AiProviderId,
} from '../aiOrchestrator.ts';
import { AI_MODEL, isAllowedGeminiTextModel, readSanitizedSecret } from '../services/sharedUtils.ts';
import { storeManager } from '../services/storeInstance.ts';

export interface InteractionJsonSchema {
  type: 'object';
  properties: Record<string, unknown>;
  required?: string[];
}

export interface AiProviderDiagnostic {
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

export interface ProviderModelOption {
  id: string;
  label: string;
  tier: string;
}

export const OPENAI_CHAT_COMPLETIONS_URL = 'https://api.openai.com/v1/chat/completions';
export const OPENAI_MODELS_URL = 'https://api.openai.com/v1/models';
export const OPENAI_DEFAULT_MODEL = process.env.OPENAI_MODEL?.trim() || 'gpt-4.1-mini';

export const DEEPSEEK_BASE_URL = 'https://api.deepseek.com/chat/completions';
export const DEEPSEEK_MODELS_URL = 'https://api.deepseek.com/models';
export const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL?.trim() || 'deepseek-chat';

export const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';
export const OPENROUTER_JURY_MODEL =
  process.env.OPENROUTER_JUDGE_MODEL?.trim() ||
  process.env.OPENROUTER_JURY_MODEL?.trim() ||
  'openai/gpt-4o-mini';
export const OPENROUTER_EVAL_BENEVOLENT_MODEL =
  process.env.OPENROUTER_EVAL_MODEL?.trim() ||
  process.env.OPENROUTER_EVAL_BENEVOLENT_MODEL?.trim() ||
  'meta-llama/llama-3.3-70b-instruct';
export const OPENROUTER_EVAL_STRICT_MODEL =
  process.env.OPENROUTER_EVAL_STRICT_MODEL?.trim() ||
  process.env.OPENROUTER_EVAL_MODEL?.trim() ||
  'openai/gpt-4o-mini';

export const GROQ_BASE_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';
export const GROQ_MODEL = process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile';

export const DEEPINFRA_BASE_URL = 'https://api.deepinfra.com/v1/openai/chat/completions';
export const DEEPINFRA_MODELS_URL = 'https://api.deepinfra.com/v1/openai/models';
export const DEEPINFRA_MODEL =
  process.env.DEEPINFRA_MODEL?.trim() || 'meta-llama/Llama-3.3-70B-Instruct-Turbo';

export const discoveredProviderModel: Partial<Record<AiProviderId, string>> = {};
export const discoveredProviderModels: Partial<Record<AiProviderId, string[]>> = {};
const discoveredProviderModelsAtMs: Partial<Record<AiProviderId, number>> = {};
const DISCOVERY_CACHE_TTL_MS = 15 * 60_000;

// Universal per-model cooldown: `${provider}::${model}` -> epochMs
const modelCooldownUntil = new Map<string, number>();

export function markModelCooldown(provider: AiProviderId, model: string, durationMs: number): void {
  modelCooldownUntil.set(`${provider}::${model}`, Date.now() + Math.max(15_000, durationMs));
}

export function clearModelCooldown(provider: AiProviderId, model?: string): void {
  if (model) {
    modelCooldownUntil.delete(`${provider}::${model}`);
    return;
  }
  const prefix = `${provider}::`;
  for (const key of Array.from(modelCooldownUntil.keys())) {
    if (key.startsWith(prefix)) modelCooldownUntil.delete(key);
  }
}

export function isModelCoolingDown(provider: AiProviderId, model: string): boolean {
  const until = modelCooldownUntil.get(`${provider}::${model}`) || 0;
  return until > Date.now();
}

export function getCoolingModelsForProvider(provider: AiProviderId): string[] {
  const now = Date.now();
  const prefix = `${provider}::`;
  const result: string[] = [];
  for (const [key, until] of modelCooldownUntil.entries()) {
    if (key.startsWith(prefix) && until > now) {
      result.push(key.slice(prefix.length));
    }
  }
  return result;
}

export const PREFERRED_CHAT_MODELS: Record<AiProviderId, string[]> = {
  gemini: [
    'gemini-3.5-flash-lite',
    'gemini-helium',
    'gemini-4-hydrogen',
  ],
  openai: [
    'gpt-4.1-mini',
    'gpt-4o-mini',
    'gpt-4.1',
    'gpt-4o',
    'gpt-4.1-nano',
    'o4-mini',
    'o3-mini',
  ],
  deepseek: [
    'deepseek-chat',
    'deepseek-reasoner',
  ],
  openrouter: [
    'openai/gpt-4o-mini',
    'meta-llama/llama-3.3-70b-instruct',
    'meta-llama/llama-3.3-70b-instruct:free',
    'google/gemma-3-27b-it:free',
    'qwen/qwen-2.5-72b-instruct',
    'mistralai/mistral-small-3.1-24b-instruct',
    'deepseek/deepseek-chat',
  ],
  groq: [
    'llama-3.3-70b-versatile',
    'llama-3.1-8b-instant',
    'meta-llama/llama-4-scout-17b-16e-instruct',
    'meta-llama/llama-4-maverick-17b-128e-instruct',
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'qwen/qwen3-32b',
    'mixtral-8x7b-32768',
    'gemma2-9b-it',
  ],
  deepinfra: [
    'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    'meta-llama/Llama-3.3-70B-Instruct',
    'Qwen/Qwen2.5-72B-Instruct',
    'Qwen/Qwen3-32B',
    'mistralai/Mistral-Small-24B-Instruct-2501',
    'deepseek-ai/DeepSeek-V3',
  ],
};

export function getProviderModelOverride(provider: AiProviderId): string | null {
  try {
    const gov = storeManager.getState()?.adminGovernance;
    const mapOverride = gov?.providerModelOverrides?.[provider]?.trim();
    if (mapOverride && mapOverride !== 'auto') {
      if (provider === 'gemini' && !isAllowedGeminiTextModel(mapOverride)) return null;
      return mapOverride;
    }
    if (mapOverride === 'auto') return 'auto';
    if (provider === 'gemini' && gov?.geminiModelOverride?.trim()) {
      const legacy = gov.geminiModelOverride.trim();
      return legacy === 'auto' || isAllowedGeminiTextModel(legacy) ? legacy : null;
    }
  } catch {
    // Store not ready
  }
  return null;
}

export function setProviderModelOverride(provider: AiProviderId, model: string): string {
  const trimmed = model.trim();
  if (!trimmed) {
    throw new Error('INVALID_MODEL_ID');
  }
  if (trimmed !== 'auto' && provider === 'gemini' && !isAllowedGeminiTextModel(trimmed)) {
    throw new Error('INVALID_GEMINI_MODEL');
  }
  const store = storeManager.getState();
  if (!store.adminGovernance.providerModelOverrides) {
    store.adminGovernance.providerModelOverrides = {};
  }
  store.adminGovernance.providerModelOverrides[provider] = trimmed;
  if (provider === 'gemini') {
    store.adminGovernance.geminiModelOverride = trimmed;
  }
  if (trimmed === 'auto') {
    clearModelCooldown(provider);
    delete discoveredProviderModel[provider];
  } else {
    clearModelCooldown(provider, trimmed);
    discoveredProviderModel[provider] = trimmed;
  }
  resetProviderCooldown(provider, trimmed === 'auto' ? undefined : trimmed);
  return trimmed;
}

export function getProviderAvailableModels(provider: AiProviderId): ProviderModelOption[] {
  const seed = PREFERRED_CHAT_MODELS[provider] || [];
  const discovered = discoveredProviderModels[provider] || [];
  const active = getAiProviderConfig(provider).model;
  const rawList = Array.from(new Set([active, ...seed, ...discovered].filter(Boolean)));
  const filtered =
    provider === 'gemini' ? rawList.filter((id) => isAllowedGeminiTextModel(id)) : rawList;

  const opts: ProviderModelOption[] = [
    { id: 'auto', label: 'Auto (tous les modèles disponibles)', tier: 'Bascule automatique' },
  ];
  for (const id of filtered) {
    let tier = discovered.includes(id) ? 'Détecté en direct' : 'Recommandé';
    if (provider === 'gemini') {
      if (id === 'gemini-3.5-flash-lite') tier = 'Ultra-rapide · Recommandé';
      else if (id === 'gemini-helium') tier = 'Équilibré';
      else if (id === 'gemini-4-hydrogen') tier = 'Raisonnement avancé';
      else if (discovered.includes(id)) tier = 'Détecté sur votre clé';
    } else if (id === active && discovered.includes(id)) {
      tier = 'Actif · Détecté';
    }
    opts.push({ id, label: id, tier });
  }
  return opts;
}

export function isLikelyChatModelId(provider: AiProviderId, id: string): boolean {
  const lower = id.toLowerCase();
  if (!lower) return false;
  if (provider === 'gemini') {
    return isAllowedGeminiTextModel(id);
  }
  if (
    /(whisper|tts|audio|speech|playai|orpheus|embed|rerank|moderation|safeguard|guard|compound|sdxl|flux|stable-diffusion|image|video|bark|kokoro|chatterbox|transcrib|dall-e|sora|realtime|babbage|davinci|ada-002|curie|omni-moderation|gpt-image)/i.test(
      lower
    )
  ) {
    return false;
  }
  if (provider === 'openai') {
    // Keep standard OpenAI chat/reasoning families (avoid legacy instruct/completion snapshots)
    return /^(gpt-4|gpt-5|o1|o3|o4|chatgpt)/i.test(lower) && !/(instruct|audio|realtime|search-preview|transcribe)/i.test(lower);
  }
  return true;
}

function sortDiscoveredModels(provider: AiProviderId, ids: string[]): string[] {
  const preferred = PREFERRED_CHAT_MODELS[provider] || [];
  const preferredRank = new Map<string, number>();
  preferred.forEach((p, idx) => preferredRank.set(p.toLowerCase(), idx));

  return [...ids].sort((a, b) => {
    const ra = preferredRank.has(a.toLowerCase()) ? (preferredRank.get(a.toLowerCase()) as number) : 999;
    const rb = preferredRank.has(b.toLowerCase()) ? (preferredRank.get(b.toLowerCase()) as number) : 999;
    if (ra !== rb) return ra - rb;
    // Prefer free/fast/mini/chat/instruct models ahead of obscure variants on OpenRouter/others
    const aFree = /:free$/i.test(a) ? 0 : 1;
    const bFree = /:free$/i.test(b) ? 0 : 1;
    if (provider === 'openrouter' && aFree !== bFree) return aFree - bFree;
    const aCore = /(mini|flash|instant|turbo|chat|70b|32b|27b|24b)/i.test(a) ? 0 : 1;
    const bCore = /(mini|flash|instant|turbo|chat|70b|32b|27b|24b)/i.test(b) ? 0 : 1;
    if (aCore !== bCore) return aCore - bCore;
    return a.localeCompare(b);
  });
}

export function buildProviderModelCandidates(
  provider: AiProviderId,
  preferredModel?: string,
  extraSeeds: string[] = []
): string[] {
  const override = getProviderModelOverride(provider);
  const effectivePreferred =
    preferredModel && preferredModel !== 'auto'
      ? preferredModel
      : override && override !== 'auto'
      ? override
      : undefined;

  const baseOrder = [
    ...(effectivePreferred ? [effectivePreferred] : []),
    ...(discoveredProviderModel[provider] ? [discoveredProviderModel[provider] as string] : []),
    ...extraSeeds,
    ...(PREFERRED_CHAT_MODELS[provider] || []),
    ...(discoveredProviderModels[provider] || []),
  ];

  const unique = Array.from(
    new Set(
      baseOrder
        .map((m) => (typeof m === 'string' ? m.trim() : ''))
        .filter((m) => m && m !== 'auto' && (provider !== 'gemini' || isAllowedGeminiTextModel(m)))
    )
  );

  const now = Date.now();
  const healthy = unique.filter((id) => (modelCooldownUntil.get(`${provider}::${id}`) || 0) <= now);
  const cooling = unique.filter((id) => (modelCooldownUntil.get(`${provider}::${id}`) || 0) > now);
  return healthy.length > 0 ? [...healthy, ...cooling] : unique;
}

export async function discoverAllOpenAICompatibleChatModels(
  provider: Exclude<AiProviderId, 'gemini'>,
  modelsUrl: string,
  apiKey: string,
  timeoutMs = 8_000,
  forceRefresh = false
): Promise<string[]> {
  const cached = discoveredProviderModels[provider];
  const cachedAt = discoveredProviderModelsAtMs[provider] || 0;
  if (!forceRefresh && cached && cached.length > 0 && Date.now() - cachedAt < DISCOVERY_CACHE_TTL_MS) {
    return cached;
  }
  try {
    const resp = await fetch(modelsUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!resp.ok) return cached || [];
    const data = (await resp.json()) as { data?: Array<{ id?: string; active?: boolean }> };
    if (!Array.isArray(data.data)) return cached || [];
    const ids = Array.from(
      new Set(
        data.data
          .filter((m) => typeof m?.id === 'string' && m.active !== false)
          .map((m) => (m.id as string).trim())
          .filter((id) => isLikelyChatModelId(provider, id))
      )
    );
    if (ids.length === 0) return cached || [];
    const sorted = sortDiscoveredModels(provider, ids);
    discoveredProviderModels[provider] = sorted;
    discoveredProviderModelsAtMs[provider] = Date.now();
    return sorted;
  } catch {
    return cached || [];
  }
}

export async function discoverOpenAICompatibleChatModel(
  provider: Exclude<AiProviderId, 'gemini'>,
  modelsUrl: string,
  apiKey: string,
  timeoutMs = 8_000
): Promise<string | null> {
  const all = await discoverAllOpenAICompatibleChatModels(provider, modelsUrl, apiKey, timeoutMs, true);
  return all[0] || null;
}

export function isReasoningNoTempModel(model: string): boolean {
  return /(reasoner|deepseek-r1|thinking|^o1|^o3|^o4)/i.test(model);
}

export function classifyModelCooldownMs(code: string, httpStatus: number | null): number {
  if (code === 'TIMEOUT') return 90_000;
  if (code === 'RATE_LIMIT_OR_QUOTA' || httpStatus === 429) return 3 * 60_000;
  if (code === 'MODEL_NOT_FOUND' || httpStatus === 404) return 30 * 60_000;
  return 60_000;
}

export async function runOpenAICompatibleChatWithFailover<
  P extends Exclude<AiProviderId, 'gemini'>
>(params: {
  provider: P;
  chatUrl: string;
  modelsUrl: string;
  apiKey: string;
  preferredModel?: string;
  defaultModel: string;
  prompt: string;
  systemInstruction?: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
  extraHeaders?: Record<string, string>;
  maxModelAttempts?: number;
}): Promise<{ text: string; model: string; provider: P }> {
  const messages: Array<{ role: 'system' | 'user'; content: string }> = [];
  if (params.systemInstruction) {
    messages.push({ role: 'system', content: params.systemInstruction });
  }
  messages.push({ role: 'user', content: params.prompt });

  let candidates = buildProviderModelCandidates(params.provider, params.preferredModel, [params.defaultModel]);
  const maxAttempts = params.maxModelAttempts || 6;
  const perModelTimeoutMs = Math.min(params.timeoutMs || 16_000, 18_000);
  let didRefreshCatalog = false;
  let lastError: unknown;
  const tried = new Set<string>();

  let attempt = 0;
  while (attempt < maxAttempts) {
    let chosenModel = candidates.find((m) => !tried.has(m));
    if (!chosenModel && !didRefreshCatalog) {
      didRefreshCatalog = true;
      await discoverAllOpenAICompatibleChatModels(params.provider, params.modelsUrl, params.apiKey, 6_000, true);
      candidates = buildProviderModelCandidates(params.provider, params.preferredModel, [params.defaultModel]);
      chosenModel = candidates.find((m) => !tried.has(m));
    }
    if (!chosenModel) break;

    tried.add(chosenModel);
    attempt += 1;

    const noTemp = isReasoningNoTempModel(chosenModel);
    const makeBody = (includeJsonFormat: boolean): Record<string, unknown> => {
      const body: Record<string, unknown> = {
        model: chosenModel,
        messages,
        max_tokens: params.maxTokens || 1800,
      };
      if (!noTemp) {
        body.temperature = typeof params.temperature === 'number' ? params.temperature : 0.2;
      }
      if (includeJsonFormat && params.jsonMode) {
        body.response_format = { type: 'json_object' };
      }
      return body;
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), perModelTimeoutMs);
    try {
      let response = await fetch(params.chatUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${params.apiKey}`,
          'Content-Type': 'application/json',
          ...(params.extraHeaders || {}),
        },
        body: JSON.stringify(makeBody(true)),
        signal: controller.signal,
      });

      // Some fallback models reject response_format json_object with HTTP 400 — retry cleanly without it
      if (response.status === 400 && params.jsonMode) {
        response = await fetch(params.chatUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${params.apiKey}`,
            'Content-Type': 'application/json',
            ...(params.extraHeaders || {}),
          },
          body: JSON.stringify(makeBody(false)),
          signal: controller.signal,
        });
      }

      if (!response.ok) {
        const errPayload = await response.json().catch(() => null);
        const detail = extractSafeUpstreamErrorDetail(errPayload);
        const err = new Error(`${params.provider.toUpperCase()}_HTTP_${response.status}`) as Error & {
          httpStatus?: number;
          detail?: string;
        };
        err.httpStatus = response.status;
        err.detail = detail;
        lastError = err;

        // Account-level auth/billing errors won't improve by switching models on the same key
        if (response.status === 401 || response.status === 402 || response.status === 403) {
          throw err;
        }
        const classified = classifyAiDiagnosticError(err, response.status, detail);
        markModelCooldown(params.provider, chosenModel, classifyModelCooldownMs(classified.code, response.status));

        // On 404 refresh the live model catalog once so every active model is discovered
        if (response.status === 404 && !didRefreshCatalog) {
          didRefreshCatalog = true;
          await discoverAllOpenAICompatibleChatModels(params.provider, params.modelsUrl, params.apiKey, 6_000, true);
          candidates = buildProviderModelCandidates(params.provider, params.preferredModel, [params.defaultModel]);
        }
        continue;
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        model?: string;
      };
      const text = data.choices?.[0]?.message?.content?.trim() || '';
      if (!text) {
        lastError = new Error(`${params.provider.toUpperCase()}_EMPTY_RESPONSE`);
        markModelCooldown(params.provider, chosenModel, 60_000);
        continue;
      }
      const resolved = data.model || chosenModel;
      clearModelCooldown(params.provider, chosenModel);
      clearModelCooldown(params.provider, resolved);
      if (getProviderModelOverride(params.provider) !== 'auto' || !discoveredProviderModel[params.provider]) {
        discoveredProviderModel[params.provider] = resolved;
      }
      return { text, model: resolved, provider: params.provider };
    } catch (err) {
      lastError = err;
      const typedErr = err as Error & { httpStatus?: number; detail?: string };
      const classified = classifyAiDiagnosticError(err, typedErr.httpStatus, typedErr.detail);
      if (
        classified.code === 'AUTHENTICATION' ||
        classified.code === 'CREDIT_OR_BILLING' ||
        classified.code === 'MISSING_KEY'
      ) {
        throw err;
      }
      markModelCooldown(params.provider, chosenModel, classifyModelCooldownMs(classified.code, classified.httpStatus));
      if (!didRefreshCatalog) {
        didRefreshCatalog = true;
        await discoverAllOpenAICompatibleChatModels(params.provider, params.modelsUrl, params.apiKey, 6_000, true);
        candidates = buildProviderModelCandidates(params.provider, params.preferredModel, [params.defaultModel]);
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`${params.provider.toUpperCase()}_ALL_MODELS_FAILED`);
}

export const AI_PROVIDER_META: Record<AiProviderId, { displayName: string; envVar: string }> = {
  gemini: { displayName: AI_ROLE_MATRIX.gemini.displayName, envVar: AI_ROLE_MATRIX.gemini.envVar },
  openrouter: { displayName: AI_ROLE_MATRIX.openrouter.displayName, envVar: AI_ROLE_MATRIX.openrouter.envVar },
  deepseek: { displayName: AI_ROLE_MATRIX.deepseek.displayName, envVar: AI_ROLE_MATRIX.deepseek.envVar },
  openai: { displayName: AI_ROLE_MATRIX.openai.displayName, envVar: AI_ROLE_MATRIX.openai.envVar },
  groq: { displayName: AI_ROLE_MATRIX.groq.displayName, envVar: AI_ROLE_MATRIX.groq.envVar },
  deepinfra: { displayName: AI_ROLE_MATRIX.deepinfra.displayName, envVar: AI_ROLE_MATRIX.deepinfra.envVar },
};

export function getAiProviderConfig(provider: AiProviderId): { configured: boolean; model: string } {
  const override = getProviderModelOverride(provider);
  const explicit = override && override !== 'auto' ? override : null;

  if (provider === 'openai') {
    return {
      configured: Boolean(readSanitizedSecret('OPENAI_API_KEY')),
      model: explicit || discoveredProviderModel.openai || OPENAI_DEFAULT_MODEL,
    };
  }
  if (provider === 'deepseek') {
    return {
      configured: Boolean(readSanitizedSecret('DEEPSEEK_API_KEY')),
      model: explicit || discoveredProviderModel.deepseek || DEEPSEEK_MODEL,
    };
  }
  if (provider === 'openrouter') {
    return {
      configured: Boolean(readSanitizedSecret('OPENROUTER_API_KEY')),
      model: explicit || discoveredProviderModel.openrouter || OPENROUTER_JURY_MODEL,
    };
  }
  if (provider === 'groq') {
    return {
      configured: Boolean(readSanitizedSecret('GROQ_API_KEY')),
      model: explicit || discoveredProviderModel.groq || GROQ_MODEL,
    };
  }
  if (provider === 'deepinfra') {
    return {
      configured: Boolean(readSanitizedSecret('DEEPINFRA_API_KEY')),
      model: explicit || discoveredProviderModel.deepinfra || DEEPINFRA_MODEL,
    };
  }
  return {
    configured: Boolean(readSanitizedSecret('GEMINI_API_KEY')),
    model: explicit || AI_MODEL,
  };
}

export function classifyAiDiagnosticError(
  err: unknown,
  httpStatusHint?: number | null,
  detailHint?: string
): { code: string; message: string; httpStatus: number | null } {
  const raw = err instanceof Error ? err.message : String(err || 'UNKNOWN_ERROR');
  const combined = `${raw} ${detailHint || ''}`;
  const statusMatch = raw.match(/(?:HTTP_|status\s*:?\s*|^|\s)(\d{3})(?:\s|:|$)/i)?.[1];
  const httpStatus = httpStatusHint ?? (statusMatch ? Number(statusMatch) : null);

  if (/MISSING_.*API_KEY/.test(raw)) {
    return { code: 'MISSING_KEY', message: "Clé API absente dans l'environnement serveur.", httpStatus: null };
  }
  if (
    httpStatus === 401 ||
    httpStatus === 403 ||
    /invalid_api_key|api_key_invalid|authentication fails|permission_denied|unauthorized/i.test(combined)
  ) {
    return { code: 'AUTHENTICATION', message: 'Clé API refusée ou accès non autorisé par le fournisseur.', httpStatus };
  }
  if (
    httpStatus === 402 ||
    /insufficient_quota|insufficient balance|insufficient credits|requires more credits|billing|payment required/i.test(
      combined
    )
  ) {
    return {
      code: 'CREDIT_OR_BILLING',
      message: 'Crédit, facturation ou solde du fournisseur insuffisant.',
      httpStatus,
    };
  }
  if (httpStatus === 429 || /rate limit|resource_exhausted|quota exceeded|too many requests/i.test(combined)) {
    const isDailyFreeTier = /free tier|per day|daily/i.test(combined);
    return {
      code: 'RATE_LIMIT_OR_QUOTA',
      message: isDailyFreeTier
        ? 'Quota quotidien du niveau gratuit atteint chez ce fournisseur.'
        : 'Limite de débit ou quota temporairement atteint.',
      httpStatus: 429,
    };
  }
  if (httpStatus === 404 || /model_not_found|does not exist|not found|unknown model/i.test(combined)) {
    return { code: 'MODEL_NOT_FOUND', message: 'Modèle introuvable ou inaccessible avec cette clé.', httpStatus: 404 };
  }
  if (/timeout|aborted|AI_TIMEOUT/i.test(raw)) {
    return { code: 'TIMEOUT', message: "Le fournisseur n'a pas répondu dans le délai imparti.", httpStatus: null };
  }
  if (/EMPTY_RESPONSE/.test(raw)) {
    return { code: 'EMPTY_RESPONSE', message: 'Réponse reçue sans contenu exploitable.', httpStatus };
  }
  return {
    code: httpStatus ? `UPSTREAM_${httpStatus}` : 'UPSTREAM_ERROR',
    message: 'Échec de communication avec le fournisseur IA.',
    httpStatus,
  };
}

export function extractSafeUpstreamErrorDetail(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const p = payload as Record<string, unknown>;
  const errObj = p.error && typeof p.error === 'object' ? (p.error as Record<string, unknown>) : null;
  const code = typeof errObj?.code === 'string' ? errObj.code : '';
  const type = typeof errObj?.type === 'string' ? errObj.type : '';
  const message =
    typeof errObj?.message === 'string' ? errObj.message : typeof p.message === 'string' ? p.message : '';
  return `${code} ${type} ${message}`.replace(/(?:sk|gsk_|AIza|or-v1)[A-Za-z0-9_-]{8,}/g, '[REDACTED]').slice(0, 260);
}

export async function checkOpenAICompatibleModelAccessible(
  provider: Exclude<AiProviderId, 'gemini'>,
  modelsUrl: string,
  apiKey: string,
  targetModel: string,
  timeoutMs = 8_000
): Promise<{ accessible: boolean | null; httpStatus: number | null; detail: string; discoveredModels: string[] }> {
  try {
    const resp = await fetch(modelsUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!resp.ok) {
      const errBody = await resp.json().catch(() => null);
      return {
        accessible: null,
        httpStatus: resp.status,
        detail: extractSafeUpstreamErrorDetail(errBody),
        discoveredModels: discoveredProviderModels[provider] || [],
      };
    }
    const data = (await resp.json()) as { data?: Array<{ id?: string; active?: boolean }> };
    if (!Array.isArray(data.data)) {
      return {
        accessible: null,
        httpStatus: resp.status,
        detail: '',
        discoveredModels: discoveredProviderModels[provider] || [],
      };
    }
    const allIds = Array.from(
      new Set(
        data.data
          .filter((m) => typeof m?.id === 'string' && m.active !== false)
          .map((m) => (m.id as string).trim())
      )
    );
    const chatIds = sortDiscoveredModels(
      provider,
      allIds.filter((id) => isLikelyChatModelId(provider, id))
    );
    if (chatIds.length > 0) {
      discoveredProviderModels[provider] = chatIds;
      discoveredProviderModelsAtMs[provider] = Date.now();
    }
    const found = allIds.includes(targetModel);
    return { accessible: found, httpStatus: resp.status, detail: '', discoveredModels: chatIds };
  } catch {
    return {
      accessible: null,
      httpStatus: null,
      detail: '',
      discoveredModels: discoveredProviderModels[provider] || [],
    };
  }
}

export async function testOpenAICompatibleProvider(params: {
  provider: Exclude<AiProviderId, 'gemini'>;
  chatUrl: string;
  modelsUrl: string;
  apiKey: string;
  model: string;
  extraHeaders?: Record<string, string>;
}): Promise<{ resolvedModel: string; httpStatus: number; modelAccessible: boolean }> {
  const result = await runOpenAICompatibleChatWithFailover({
    provider: params.provider,
    chatUrl: params.chatUrl,
    modelsUrl: params.modelsUrl,
    apiKey: params.apiKey,
    preferredModel: params.model,
    defaultModel: params.model,
    prompt: 'Réponds uniquement : AEHS_OK',
    maxTokens: 16,
    timeoutMs: 12_000,
    extraHeaders: params.extraHeaders,
    maxModelAttempts: 6,
  });
  return {
    resolvedModel: result.model,
    httpStatus: 200,
    modelAccessible: true,
  };
}

export function notifyMotherAiAsync(alert: AdminAiAlert | null): void {
  if (!alert) return;
  const store = storeManager.getState();
  store.adminGovernance.auditLogs.unshift({
    id: crypto.randomUUID(),
    actorEmail: 'gemini-mother-ai@aehs.internal',
    actorRole: 'super_admin',
    action: 'ai_mother_alert',
    target: alert.provider,
    nextValue: `${alert.errorCode}${alert.httpStatus ? ` (HTTP ${alert.httpStatus})` : ''}: ${alert.message}`,
    reason: alert.motherAiAdvisory,
    result: 'denied',
    createdAtIso: alert.createdAtIso,
  });
  store.adminGovernance.auditLogs = store.adminGovernance.auditLogs.slice(0, 500);
  void storeManager.enqueueSave();
  recordQuotaSaverEvent('mother_ai_skipped');
}
