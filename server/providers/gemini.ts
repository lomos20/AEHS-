import { GoogleGenAI } from '@google/genai';
import {
  isProviderDisabled,
  isProviderInCooldown,
  recordProviderFailure,
  recordProviderSuccess,
  recordRoutingTrace,
  type AiProviderId,
  type AiTaskRole,
} from '../aiOrchestrator.ts';
import { redactSecretsFromAiText } from '../services/aiCache.ts';
import {
  AI_MODEL,
  isAllowedGeminiTextModel,
  readSanitizedSecret,
  sanitizeGeminiThinkingLevel,
} from '../services/sharedUtils.ts';
import {
  buildProviderModelCandidates,
  classifyAiDiagnosticError,
  classifyModelCooldownMs,
  clearModelCooldown,
  discoveredProviderModel,
  discoveredProviderModels,
  getProviderModelOverride,
  markModelCooldown,
  notifyMotherAiAsync,
  setProviderModelOverride,
  type InteractionJsonSchema,
} from './shared.ts';

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = '';
let lastGeminiDiscoveryAtMs = 0;
const GEMINI_DISCOVERY_TTL_MS = 15 * 60_000;

export function getGeminiClient(): GoogleGenAI {
  const key = readSanitizedSecret('GEMINI_API_KEY');
  if (!cachedClient || cachedApiKey !== key) {
    cachedApiKey = key;
    cachedClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

// Backward-compatible export for legacy imports
export const ai = new GoogleGenAI({
  apiKey: readSanitizedSecret('GEMINI_API_KEY'),
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export function getActiveGeminiModel(): string {
  const override = getProviderModelOverride('gemini');
  if (override && override !== 'auto' && isAllowedGeminiTextModel(override)) {
    return override;
  }
  return discoveredProviderModel.gemini || AI_MODEL;
}

export function setActiveGeminiModel(model: string): string {
  return setProviderModelOverride('gemini', model);
}

export async function discoverAllGeminiTextModels(
  timeoutMs = 8_000,
  forceRefresh = false
): Promise<string[]> {
  const cached = discoveredProviderModels.gemini;
  if (!forceRefresh && cached && cached.length > 0 && Date.now() - lastGeminiDiscoveryAtMs < GEMINI_DISCOVERY_TTL_MS) {
    return cached;
  }
  const apiKey = readSanitizedSecret('GEMINI_API_KEY');
  if (!apiKey) return cached || [];
  try {
    const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {
      method: 'GET',
      headers: {
        'x-goog-api-key': apiKey,
        'User-Agent': 'aistudio-build',
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!resp.ok) return cached || [];
    const payload = (await resp.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
    };
    const ids = Array.from(
      new Set(
        (Array.isArray(payload.models) ? payload.models : [])
          .filter((m) => {
            const methods = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
            return methods.length === 0 || methods.includes('generateContent');
          })
          .map((m) => (typeof m?.name === 'string' ? m.name.replace(/^models\//, '').trim() : ''))
          .filter((id) => isAllowedGeminiTextModel(id))
      )
    );
    if (ids.length === 0) return cached || [];
    discoveredProviderModels.gemini = ids;
    lastGeminiDiscoveryAtMs = Date.now();
    return ids;
  } catch {
    return cached || [];
  }
}

export function getGeminiModelChain(preferredPrimary?: string): string[] {
  return buildProviderModelCandidates('gemini', preferredPrimary, [AI_MODEL]);
}

export function markGeminiModelCooldown(model: string, durationMs: number): void {
  markModelCooldown('gemini', model, durationMs);
}

export function extractThoughtSummary(interaction: unknown): string {
  const steps = (interaction as { steps?: Array<{ type?: string; summary?: Array<{ type?: string; text?: string }> }> })
    ?.steps;
  if (!Array.isArray(steps)) return '';
  return steps
    .filter((s) => s?.type === 'thought' && Array.isArray(s.summary))
    .flatMap((s) => s.summary || [])
    .filter((c) => c?.type === 'text' && typeof c.text === 'string')
    .map((c) => c.text as string)
    .join(' ')
    .trim()
    .slice(0, 600);
}

type FallbackRunner = (params: {
  prompt: string;
  systemInstruction?: string;
  jsonMode?: boolean;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
  jsonSchema?: InteractionJsonSchema;
  role?: AiTaskRole;
  feature?: string;
  skipGemini?: boolean;
  centralGeminiAlign?: boolean;
  fallbackNote?: string;
}) => Promise<{ text: string; provider: AiProviderId; model: string }>;

let registeredFallbackRunner: FallbackRunner | null = null;

export function registerGeminiFallbackRunner(runner: FallbackRunner): void {
  registeredFallbackRunner = runner;
}

export function hasAnySpecialistConfigured(): boolean {
  return Boolean(
    (readSanitizedSecret('OPENAI_API_KEY') && !isProviderDisabled('openai')) ||
      (readSanitizedSecret('DEEPSEEK_API_KEY') && !isProviderDisabled('deepseek')) ||
      (readSanitizedSecret('OPENROUTER_API_KEY') && !isProviderDisabled('openrouter')) ||
      (readSanitizedSecret('GROQ_API_KEY') && !isProviderDisabled('groq')) ||
      (readSanitizedSecret('DEEPINFRA_API_KEY') && !isProviderDisabled('deepinfra'))
  );
}

export async function runGeminiInteraction(params: {
  input: string | Array<Record<string, unknown>>;
  systemInstruction?: string;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
  jsonSchema?: InteractionJsonSchema;
  timeoutMs?: number;
  role?: AiTaskRole;
  feature?: string;
  skipFallback?: boolean;
  preferredModel?: string;
}): Promise<{
  text: string;
  thoughtSummary: string;
  provider?: AiProviderId;
  model?: string;
  centralSynthesized?: boolean;
}> {
  const isTextOnly = typeof params.input === 'string';
  const hasGeminiKey = Boolean(readSanitizedSecret('GEMINI_API_KEY'));
  const role: AiTaskRole = params.role || 'central_orchestration';
  const feature = params.feature || role;

  const tryFallbackIfAllowed = async (reason: string) => {
    if (!isTextOnly || params.skipFallback || !hasAnySpecialistConfigured() || !registeredFallbackRunner) {
      return null;
    }
    try {
      const fb = await registeredFallbackRunner({
        prompt: params.input as string,
        systemInstruction: params.systemInstruction,
        jsonMode: Boolean(params.jsonSchema),
        thinkingLevel: params.thinkingLevel || 'medium',
        jsonSchema: params.jsonSchema,
        role,
        feature,
        skipGemini: true,
        centralGeminiAlign: false,
        fallbackNote: reason,
      });
      return {
        text: fb.text,
        thoughtSummary: '',
        provider: fb.provider,
        model: fb.model,
        centralSynthesized: false,
      };
    } catch {
      return null;
    }
  };

  if (!hasGeminiKey) {
    const fb = await tryFallbackIfAllowed('gemini_missing_key');
    if (fb) return fb;
    throw new Error('MISSING_GEMINI_API_KEY');
  }

  if (isTextOnly && !params.skipFallback && isProviderInCooldown('gemini')) {
    const fb = await tryFallbackIfAllowed('gemini_cooldown');
    if (fb) return fb;
  }

  const configuredPrimary = params.preferredModel || getActiveGeminiModel();
  let candidateModels = getGeminiModelChain(configuredPrimary);
  const client = getGeminiClient();
  const maxAttempts = 8;
  let didRefreshCatalog = false;
  const tried = new Set<string>();

  const perModelTimeoutMs = params.skipFallback
    ? Math.min(params.timeoutMs || 10_000, 12_000)
    : params.timeoutMs
    ? Math.min(params.timeoutMs, 18_000)
    : params.thinkingLevel === 'high'
    ? 20_000
    : params.thinkingLevel === 'medium'
    ? 15_000
    : 12_000;

  let lastError: unknown;
  const overallStart = Date.now();
  let attempt = 0;

  while (attempt < maxAttempts) {
    let candidateModel = candidateModels.find((m) => !tried.has(m));
    if (!candidateModel && !didRefreshCatalog) {
      didRefreshCatalog = true;
      await discoverAllGeminiTextModels(6_000, true);
      candidateModels = getGeminiModelChain(configuredPrimary);
      candidateModel = candidateModels.find((m) => !tried.has(m));
    }
    if (!candidateModel) break;

    tried.add(candidateModel);
    attempt += 1;

    const invokeOnce = async (includeThinkingConfig: boolean) => {
      const requestBody: Record<string, unknown> = {
        model: candidateModel,
        input: params.input,
        store: false,
      };
      if (includeThinkingConfig) {
        const safeLevel = sanitizeGeminiThinkingLevel(candidateModel, params.thinkingLevel);
        if (safeLevel) {
          requestBody.generation_config = { thinking_level: safeLevel };
        }
      }
      if (params.systemInstruction) {
        requestBody.system_instruction = params.systemInstruction;
      }
      if (params.jsonSchema) {
        requestBody.response_format = {
          type: 'text',
          mime_type: 'application/json',
          schema: params.jsonSchema,
        };
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([
          client.interactions.create(requestBody as Parameters<typeof client.interactions.create>[0]),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error('AI_TIMEOUT')), perModelTimeoutMs);
          }),
        ]);
      } finally {
        if (timer) clearTimeout(timer);
      }
    };

    try {
      let interaction: unknown;
      try {
        interaction = await invokeOnce(true);
      } catch (innerErr) {
        const innerMsg = innerErr instanceof Error ? innerErr.message : String(innerErr);
        // Unknown or newer Gemini model rejected thinking_level — retry once without generation_config
        if (/400|INVALID_ARGUMENT|thinking/i.test(innerMsg)) {
          interaction = await invokeOnce(false);
        } else {
          throw innerErr;
        }
      }

      const outputText = (interaction as { output_text?: string }).output_text?.trim() || '';
      if (!outputText) {
        throw new Error('EMPTY_AI_RESPONSE');
      }
      const latencyMs = Date.now() - overallStart;
      clearModelCooldown('gemini', candidateModel);
      if (getProviderModelOverride('gemini') !== 'auto' || !discoveredProviderModel.gemini) {
        discoveredProviderModel.gemini = candidateModel;
      }
      recordProviderSuccess({
        provider: 'gemini',
        configured: true,
        model: configuredPrimary,
        resolvedModel: candidateModel,
        latencyMs,
        source: params.skipFallback ? 'manual_test' : 'live_call',
      });
      if (!params.skipFallback) {
        recordRoutingTrace({
          feature,
          role,
          specialistProvider: null,
          centralProvider: 'gemini',
          finalProvider: 'gemini',
          centralSynthesized: true,
          fallbackUsed: candidateModel !== configuredPrimary,
          latencyMs,
          note: candidateModel !== configuredPrimary ? `gemini_relais:${candidateModel}` : undefined,
        });
      }
      return {
        text: redactSecretsFromAiText(outputText),
        thoughtSummary: extractThoughtSummary(interaction),
        provider: 'gemini',
        model: candidateModel,
        centralSynthesized: true,
      };
    } catch (err) {
      lastError = err;
      const classified = classifyAiDiagnosticError(err);
      // Auth/billing errors affect the entire Gemini API key — fail fast
      if (
        classified.code === 'AUTHENTICATION' ||
        classified.code === 'CREDIT_OR_BILLING' ||
        classified.code === 'MISSING_KEY'
      ) {
        break;
      }
      markModelCooldown('gemini', candidateModel, classifyModelCooldownMs(classified.code, classified.httpStatus));
      if (!didRefreshCatalog) {
        didRefreshCatalog = true;
        await discoverAllGeminiTextModels(6_000, true);
        candidateModels = getGeminiModelChain(configuredPrimary);
      }
    }
  }

  const classified = classifyAiDiagnosticError(lastError);
  notifyMotherAiAsync(
    recordProviderFailure({
      provider: 'gemini',
      configured: true,
      model: configuredPrimary,
      latencyMs: Date.now() - overallStart,
      errorCode: classified.code,
      errorMessage: classified.message,
      httpStatus: classified.httpStatus,
      source: params.skipFallback ? 'manual_test' : 'live_call',
    })
  );

  const fb = await tryFallbackIfAllowed(`gemini_${classified.code.toLowerCase()}`);
  if (fb) return fb;
  throw lastError instanceof Error ? lastError : new Error('AI_UPSTREAM_ERROR');
}

export async function checkGeminiModelAccessibleZeroCost(
  modelId: string,
  timeoutMs = 8_000
): Promise<{ accessible: boolean | null; httpStatus: number | null; detail?: string; discoveredModels: string[] }> {
  const apiKey = readSanitizedSecret('GEMINI_API_KEY');
  if (!apiKey) {
    return { accessible: false, httpStatus: null, detail: 'GEMINI_API_KEY absente', discoveredModels: [] };
  }
  try {
    const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {
      method: 'GET',
      headers: {
        'x-goog-api-key': apiKey,
        'User-Agent': 'aistudio-build',
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!resp.ok) {
      return {
        accessible: resp.status === 404 ? false : null,
        httpStatus: resp.status,
        detail: `GEMINI_HTTP_${resp.status}`,
        discoveredModels: discoveredProviderModels.gemini || [],
      };
    }
    const payload = (await resp.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
    };
    const allNames = Array.isArray(payload.models)
      ? payload.models.map((m) => (typeof m?.name === 'string' ? m.name.replace(/^models\//, '').trim() : ''))
      : [];
    const textIds = Array.from(
      new Set(
        (Array.isArray(payload.models) ? payload.models : [])
          .filter((m) => {
            const methods = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
            return methods.length === 0 || methods.includes('generateContent');
          })
          .map((m) => (typeof m?.name === 'string' ? m.name.replace(/^models\//, '').trim() : ''))
          .filter((id) => isAllowedGeminiTextModel(id))
      )
    );
    if (textIds.length > 0) {
      discoveredProviderModels.gemini = textIds;
      lastGeminiDiscoveryAtMs = Date.now();
    }
    if (allNames.length === 0) {
      return { accessible: null, httpStatus: resp.status, discoveredModels: textIds };
    }
    const accessible = allNames.includes(modelId) || textIds.length > 0;
    return { accessible, httpStatus: resp.status, discoveredModels: textIds };
  } catch (err) {
    return {
      accessible: null,
      httpStatus: null,
      detail: err instanceof Error ? err.message : 'NETWORK_ERROR',
      discoveredModels: discoveredProviderModels.gemini || [],
    };
  }
}
