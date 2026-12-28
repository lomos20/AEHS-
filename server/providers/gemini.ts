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
import { AI_MODEL, readSanitizedSecret } from '../services/sharedUtils.ts';
import {
  classifyAiDiagnosticError,
  notifyMotherAiAsync,
  type InteractionJsonSchema,
} from './shared.ts';

export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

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

  const requestBody: Record<string, unknown> = {
    model: AI_MODEL,
    input: params.input,
    store: false,
  };
  if (params.systemInstruction) {
    requestBody.system_instruction = params.systemInstruction;
  }
  if (params.thinkingLevel) {
    requestBody.generation_config = { thinking_level: params.thinkingLevel };
  }
  if (params.jsonSchema) {
    requestBody.response_format = {
      type: 'text',
      mime_type: 'application/json',
      schema: params.jsonSchema,
    };
  }

  const effectiveTimeoutMs =
    params.timeoutMs ||
    (params.thinkingLevel === 'high' ? 45_000 : params.thinkingLevel === 'medium' ? 30_000 : 22_000);

  let lastError: unknown;
  const overallStart = Date.now();
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const interaction = await Promise.race([
        ai.interactions.create(requestBody as Parameters<typeof ai.interactions.create>[0]),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('AI_TIMEOUT')), effectiveTimeoutMs);
        }),
      ]);
      const outputText = (interaction as { output_text?: string }).output_text?.trim() || '';
      if (!outputText) {
        throw new Error('EMPTY_AI_RESPONSE');
      }
      const latencyMs = Date.now() - overallStart;
      recordProviderSuccess({
        provider: 'gemini',
        configured: true,
        model: AI_MODEL,
        resolvedModel: AI_MODEL,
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
          fallbackUsed: false,
          latencyMs,
        });
      }
      return {
        text: redactSecretsFromAiText(outputText),
        thoughtSummary: extractThoughtSummary(interaction),
        provider: 'gemini',
        model: AI_MODEL,
        centralSynthesized: true,
      };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isDailyQuota = /per day|daily|free tier/i.test(msg);
      const retryable = !isDailyQuota && /429|500|502|503|504|temporar|overloaded|fetch failed/i.test(msg);
      if (attempt === 0 && retryable && !params.skipFallback) {
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }
      break;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  const classified = classifyAiDiagnosticError(lastError);
  notifyMotherAiAsync(
    recordProviderFailure({
      provider: 'gemini',
      configured: true,
      model: AI_MODEL,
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
