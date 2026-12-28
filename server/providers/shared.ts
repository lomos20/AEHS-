import crypto from 'node:crypto';
import {
  AI_ROLE_MATRIX,
  recordQuotaSaverEvent,
  type AdminAiAlert,
  type AiProviderId,
} from '../aiOrchestrator.ts';
import { AI_MODEL, readSanitizedSecret } from '../services/sharedUtils.ts';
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

export const OPENAI_CHAT_COMPLETIONS_URL = 'https://api.openai.com/v1/chat/completions';
export const OPENAI_DEFAULT_MODEL = process.env.OPENAI_MODEL?.trim() || 'gpt-4.1-mini';

export const DEEPSEEK_BASE_URL = 'https://api.deepseek.com/chat/completions';
export const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL?.trim() || 'deepseek-chat';

export const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1/chat/completions';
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

const PREFERRED_CHAT_MODELS: Record<string, string[]> = {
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
  ],
};

function isLikelyChatModelId(id: string): boolean {
  const lower = id.toLowerCase();
  if (!lower) return false;
  return !/(whisper|tts|audio|speech|playai|orpheus|embed|rerank|moderation|safeguard|guard|compound|sdxl|flux|stable-diffusion|image|video|bark|kokoro|chatterbox|transcrib)/.test(
    lower
  );
}

export async function discoverOpenAICompatibleChatModel(
  provider: AiProviderId,
  modelsUrl: string,
  apiKey: string,
  timeoutMs = 8_000
): Promise<string | null> {
  try {
    const resp = await fetch(modelsUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as { data?: Array<{ id?: string; active?: boolean }> };
    if (!Array.isArray(data.data)) return null;
    const ids = data.data
      .filter((m) => typeof m?.id === 'string' && m.active !== false)
      .map((m) => m.id as string)
      .filter(isLikelyChatModelId);
    if (ids.length === 0) return null;
    const preferred = PREFERRED_CHAT_MODELS[provider] || [];
    for (const cand of preferred) {
      const exact = ids.find((x) => x.toLowerCase() === cand.toLowerCase());
      if (exact) return exact;
    }
    const llamaOrQwen = ids.find((x) => /(llama|qwen|mistral|gpt|deepseek|gemma)/i.test(x));
    return llamaOrQwen || ids[0];
  } catch {
    return null;
  }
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
  if (provider === 'openai') {
    return {
      configured: Boolean(readSanitizedSecret('OPENAI_API_KEY')),
      model: discoveredProviderModel.openai || OPENAI_DEFAULT_MODEL,
    };
  }
  if (provider === 'deepseek') {
    return {
      configured: Boolean(readSanitizedSecret('DEEPSEEK_API_KEY')),
      model: discoveredProviderModel.deepseek || DEEPSEEK_MODEL,
    };
  }
  if (provider === 'openrouter') {
    return {
      configured: Boolean(readSanitizedSecret('OPENROUTER_API_KEY')),
      model: discoveredProviderModel.openrouter || OPENROUTER_JURY_MODEL,
    };
  }
  if (provider === 'groq') {
    return {
      configured: Boolean(readSanitizedSecret('GROQ_API_KEY')),
      model: discoveredProviderModel.groq || GROQ_MODEL,
    };
  }
  if (provider === 'deepinfra') {
    return {
      configured: Boolean(readSanitizedSecret('DEEPINFRA_API_KEY')),
      model: discoveredProviderModel.deepinfra || DEEPINFRA_MODEL,
    };
  }
  return {
    configured: Boolean(readSanitizedSecret('GEMINI_API_KEY')),
    model: AI_MODEL,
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
  modelsUrl: string,
  apiKey: string,
  targetModel: string,
  timeoutMs = 8_000
): Promise<{ accessible: boolean | null; httpStatus: number | null; detail: string }> {
  try {
    const resp = await fetch(modelsUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!resp.ok) {
      const errBody = await resp.json().catch(() => null);
      return { accessible: null, httpStatus: resp.status, detail: extractSafeUpstreamErrorDetail(errBody) };
    }
    const data = (await resp.json()) as { data?: Array<{ id?: string }> };
    if (!Array.isArray(data.data)) {
      return { accessible: null, httpStatus: resp.status, detail: '' };
    }
    const found = data.data.some((m) => m.id === targetModel);
    return { accessible: found, httpStatus: resp.status, detail: '' };
  } catch {
    return { accessible: null, httpStatus: null, detail: '' };
  }
}

export async function testOpenAICompatibleProvider(params: {
  provider: 'openai' | 'deepseek' | 'openrouter' | 'groq' | 'deepinfra';
  chatUrl: string;
  modelsUrl: string;
  apiKey: string;
  model: string;
  extraHeaders?: Record<string, string>;
  allowModelRetry?: boolean;
}): Promise<{ resolvedModel: string; httpStatus: number; modelAccessible: boolean }> {
  const response = await fetch(params.chatUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
      ...(params.extraHeaders || {}),
    },
    body: JSON.stringify({
      model: params.model,
      messages: [{ role: 'user', content: 'Réponds uniquement : AEHS_OK' }],
      max_tokens: 16,
      temperature: 0,
    }),
    signal: AbortSignal.timeout(25_000),
  });

  if (!response.ok) {
    if (response.status === 404 && params.allowModelRetry !== false) {
      const discovered = await discoverOpenAICompatibleChatModel(
        params.provider,
        params.modelsUrl,
        params.apiKey
      );
      if (discovered && discovered !== params.model) {
        discoveredProviderModel[params.provider] = discovered;
        return testOpenAICompatibleProvider({
          ...params,
          model: discovered,
          allowModelRetry: false,
        });
      }
    }
    const errPayload = await response.json().catch(() => null);
    const detail = extractSafeUpstreamErrorDetail(errPayload);
    const err = new Error(`${params.provider.toUpperCase()}_HTTP_${response.status}`) as Error & {
      httpStatus?: number;
      detail?: string;
    };
    err.httpStatus = response.status;
    err.detail = detail;
    throw err;
  }

  const payload = (await response.json()) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content?.trim() || '';
  if (!content) {
    throw new Error(`${params.provider.toUpperCase()}_EMPTY_RESPONSE`);
  }
  const resolved = payload.model || params.model;
  discoveredProviderModel[params.provider] = resolved;
  return {
    resolvedModel: resolved,
    httpStatus: response.status,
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
