import {
  AI_ROLE_MATRIX,
  buildOrderedProviders,
  getProviderRuntimeSnapshot,
  isPermanentFailureCode,
  isProviderDisabled,
  isProviderInCooldown,
  recordProviderFailure,
  recordProviderSuccess,
  recordQuotaSaverEvent,
  recordRoutingTrace,
  type AiProviderId,
  type AiTaskRole,
} from '../aiOrchestrator.ts';
import { redactSecretsFromAiText } from '../services/aiCache.ts';
import { AI_MODEL, readSanitizedSecret } from '../services/sharedUtils.ts';
import { runOpenAIChat } from './openai.ts';
import { runDeepSeekChat } from './deepseek.ts';
import { runOpenRouterChat } from './openrouter.ts';
import { runGroqChat } from './groq.ts';
import { runDeepInfraChat } from './deepinfra.ts';
import {
  checkGeminiModelAccessibleZeroCost,
  getActiveGeminiModel,
  registerGeminiFallbackRunner,
  runGeminiInteraction,
} from './gemini.ts';
import {
  AI_PROVIDER_META,
  checkOpenAICompatibleModelAccessible,
  classifyAiDiagnosticError,
  DEEPINFRA_BASE_URL,
  DEEPINFRA_MODELS_URL,
  DEEPSEEK_BASE_URL,
  discoveredProviderModel,
  discoverOpenAICompatibleChatModel,
  getAiProviderConfig,
  GROQ_BASE_URL,
  GROQ_MODELS_URL,
  notifyMotherAiAsync,
  OPENAI_CHAT_COMPLETIONS_URL,
  OPENROUTER_BASE_URL,
  testOpenAICompatibleProvider,
  type AiProviderDiagnostic,
  type InteractionJsonSchema,
} from './shared.ts';

export async function runSingleProviderChat(
  provider: AiProviderId,
  params: {
    prompt: string;
    systemInstruction?: string;
    preferredModel?: string;
    temperature?: number;
    jsonMode?: boolean;
    thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
    jsonSchema?: InteractionJsonSchema;
    timeoutMs?: number;
  }
): Promise<{ text: string; provider: AiProviderId; model: string; latencyMs: number }> {
  const startedAt = Date.now();
  const cfg = getAiProviderConfig(provider);
  try {
    if (provider === 'openai') {
      const r = await runOpenAIChat({
        prompt: params.prompt,
        systemInstruction: params.systemInstruction,
        temperature: params.temperature,
        jsonMode: params.jsonMode,
        timeoutMs: params.timeoutMs,
      });
      const latencyMs = Date.now() - startedAt;
      recordProviderSuccess({
        provider: 'openai',
        configured: true,
        model: cfg.model,
        resolvedModel: r.model,
        latencyMs,
        source: 'live_call',
      });
      return { ...r, text: redactSecretsFromAiText(r.text), latencyMs };
    }
    if (provider === 'deepseek') {
      const r = await runDeepSeekChat({
        prompt: params.prompt,
        systemInstruction: params.systemInstruction,
        temperature: params.temperature,
        jsonMode: params.jsonMode,
        timeoutMs: params.timeoutMs,
      });
      const latencyMs = Date.now() - startedAt;
      recordProviderSuccess({
        provider: 'deepseek',
        configured: true,
        model: cfg.model,
        resolvedModel: r.model,
        latencyMs,
        source: 'live_call',
      });
      return { ...r, text: redactSecretsFromAiText(r.text), latencyMs };
    }
    if (provider === 'openrouter') {
      const r = await runOpenRouterChat({
        prompt: params.prompt,
        systemInstruction: params.systemInstruction,
        model: params.preferredModel,
        temperature: params.temperature,
        jsonMode: params.jsonMode,
        timeoutMs: params.timeoutMs,
      });
      const latencyMs = Date.now() - startedAt;
      recordProviderSuccess({
        provider: 'openrouter',
        configured: true,
        model: params.preferredModel || cfg.model,
        resolvedModel: r.model,
        latencyMs,
        source: 'live_call',
      });
      return { ...r, text: redactSecretsFromAiText(r.text), latencyMs };
    }
    if (provider === 'groq') {
      const r = await runGroqChat({
        prompt: params.prompt,
        systemInstruction: params.systemInstruction,
        model: params.preferredModel,
        temperature: params.temperature,
        jsonMode: params.jsonMode,
        timeoutMs: params.timeoutMs,
      });
      const latencyMs = Date.now() - startedAt;
      recordProviderSuccess({
        provider: 'groq',
        configured: true,
        model: params.preferredModel || cfg.model,
        resolvedModel: r.model,
        latencyMs,
        source: 'live_call',
      });
      return { ...r, text: redactSecretsFromAiText(r.text), latencyMs };
    }
    if (provider === 'deepinfra') {
      const r = await runDeepInfraChat({
        prompt: params.prompt,
        systemInstruction: params.systemInstruction,
        model: params.preferredModel,
        temperature: params.temperature,
        jsonMode: params.jsonMode,
        timeoutMs: params.timeoutMs,
      });
      const latencyMs = Date.now() - startedAt;
      recordProviderSuccess({
        provider: 'deepinfra',
        configured: true,
        model: params.preferredModel || cfg.model,
        resolvedModel: r.model,
        latencyMs,
        source: 'live_call',
      });
      return { ...r, text: redactSecretsFromAiText(r.text), latencyMs };
    }
    const gem = await runGeminiInteraction({
      input: params.prompt,
      systemInstruction: params.systemInstruction,
      thinkingLevel: params.thinkingLevel || 'medium',
      jsonSchema: params.jsonSchema,
      timeoutMs: params.timeoutMs,
      skipFallback: true,
    });
    const latencyMs = Date.now() - startedAt;
    return { text: gem.text, provider: 'gemini', model: gem.model || getActiveGeminiModel(), latencyMs };
  } catch (err) {
    const classified = classifyAiDiagnosticError(err);
    notifyMotherAiAsync(
      recordProviderFailure({
        provider,
        configured: cfg.configured,
        model: cfg.model,
        latencyMs: Date.now() - startedAt,
        errorCode: classified.code,
        errorMessage: classified.message,
        httpStatus: classified.httpStatus,
        source: 'live_call',
      })
    );
    throw err;
  }
}

export async function runMultiProviderChat(params: {
  prompt: string;
  systemInstruction?: string;
  preferredModel?: string;
  temperature?: number;
  jsonMode?: boolean;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
  jsonSchema?: InteractionJsonSchema;
  role?: AiTaskRole;
  feature?: string;
  centralGeminiAlign?: boolean;
  forceCentralGeminiAlign?: boolean;
  skipGemini?: boolean;
  fallbackNote?: string;
}): Promise<{
  text: string;
  provider: AiProviderId;
  model: string;
  specialistProvider?: AiProviderId | null;
  centralSynthesized?: boolean;
  singleSurvivorMode?: boolean;
}> {
  const role: AiTaskRole = params.role || 'central_orchestration';
  const feature = params.feature || role;
  const totalStart = Date.now();

  let ordered = buildOrderedProviders(role, getAiProviderConfig);
  if (params.skipGemini) {
    ordered = ordered.filter((p) => p !== 'gemini');
  }
  if (ordered.length === 0) {
    throw new Error('NO_AI_PROVIDER_CONFIGURED');
  }

  let primaryResult: { text: string; provider: AiProviderId; model: string; latencyMs: number } | null = null;
  let lastError: unknown = null;
  let attemptedIndex = 0;

  for (let i = 0; i < ordered.length; i += 1) {
    const provider = ordered[i];
    try {
      primaryResult = await runSingleProviderChat(provider, params);
      attemptedIndex = i;
      break;
    } catch (err) {
      lastError = err;
    }
  }

  if (!primaryResult) {
    throw lastError instanceof Error ? lastError : new Error('ALL_AI_PROVIDERS_FAILED');
  }

  const specialistProvider = primaryResult.provider !== 'gemini' ? primaryResult.provider : null;
  const fallbackUsed = Boolean(params.fallbackNote) || attemptedIndex > 0;

  const singleSurvivorMode = ordered.length === 1;
  if (singleSurvivorMode && fallbackUsed) {
    recordQuotaSaverEvent('single_survivor');
  }

  if (params.centralGeminiAlign && !params.forceCentralGeminiAlign && primaryResult.provider !== 'gemini') {
    recordQuotaSaverEvent('central_align_skipped');
  }

  if (
    params.forceCentralGeminiAlign &&
    primaryResult.provider !== 'gemini' &&
    !params.skipGemini &&
    getAiProviderConfig('gemini').configured &&
    !isProviderInCooldown('gemini') &&
    !params.jsonMode &&
    !params.jsonSchema
  ) {
    try {
      const synthesis = await runGeminiInteraction({
        input: `Tu es l'orchestrateur CENTRAL de l'Académie AEHS.
Un moteur spécialisé (${AI_ROLE_MATRIX[primaryResult.provider].roleTitle} — ${primaryResult.provider}) a préparé cette analyse :
"""
${primaryResult.text.slice(0, 8000)}
"""
Consigne initiale de la fonctionnalité (${feature}) :
${params.prompt.slice(0, 3000)}

Consolide et affine la réponse finale en français clair, fidèle à l'objectif pédagogique AEHS, sans inventer de faits ni mentionner les moteurs internes.`,
        systemInstruction: params.systemInstruction,
        thinkingLevel: 'low',
        timeoutMs: 18_000,
        skipFallback: true,
      });
      recordRoutingTrace({
        feature,
        role,
        specialistProvider,
        centralProvider: 'gemini',
        finalProvider: 'gemini',
        centralSynthesized: true,
        fallbackUsed,
        latencyMs: Date.now() - totalStart,
        note: params.fallbackNote,
      });
      return {
        text: synthesis.text,
        provider: 'gemini',
        model: synthesis.model || getActiveGeminiModel(),
        specialistProvider,
        centralSynthesized: true,
        singleSurvivorMode,
      };
    } catch {
      // Keep the verified specialist answer if Gemini synthesis fails transiently
    }
  }

  recordRoutingTrace({
    feature,
    role,
    specialistProvider,
    centralProvider: primaryResult.provider === 'gemini' ? 'gemini' : null,
    finalProvider: primaryResult.provider,
    centralSynthesized: primaryResult.provider === 'gemini',
    fallbackUsed,
    latencyMs: Date.now() - totalStart,
    note: singleSurvivorMode ? params.fallbackNote || 'continuité_1_sur_6' : params.fallbackNote,
  });

  return {
    text: primaryResult.text,
    provider: primaryResult.provider,
    model: primaryResult.model,
    specialistProvider,
    centralSynthesized: primaryResult.provider === 'gemini',
    singleSurvivorMode,
  };
}

registerGeminiFallbackRunner(runMultiProviderChat);

export async function testAiProvider(provider: AiProviderId): Promise<AiProviderDiagnostic> {
  const testedAtIso = new Date().toISOString();
  const startedAt = Date.now();
  const meta = AI_PROVIDER_META[provider];
  const config = getAiProviderConfig(provider);

  if (!config.configured) {
    return {
      provider,
      displayName: meta.displayName,
      envVar: meta.envVar,
      configured: false,
      status: 'not_configured',
      model: config.model,
      resolvedModel: null,
      modelAccessible: null,
      latencyMs: null,
      httpStatus: null,
      testedAtIso,
      errorCode: 'MISSING_KEY',
      errorMessage: `Clé ${meta.envVar} absente dans l'environnement serveur.`,
    };
  }

  try {
    let resolvedModel = config.model;
    let httpStatus = 200;
    let modelAccessible = true;

    if (provider === 'openai') {
      const result = await testOpenAICompatibleProvider({
        provider: 'openai',
        chatUrl: OPENAI_CHAT_COMPLETIONS_URL,
        modelsUrl: 'https://api.openai.com/v1/models',
        apiKey: readSanitizedSecret('OPENAI_API_KEY'),
        model: config.model,
      });
      resolvedModel = result.resolvedModel;
      httpStatus = result.httpStatus;
      modelAccessible = result.modelAccessible;
    } else if (provider === 'deepseek') {
      const result = await testOpenAICompatibleProvider({
        provider: 'deepseek',
        chatUrl: DEEPSEEK_BASE_URL,
        modelsUrl: 'https://api.deepseek.com/models',
        apiKey: readSanitizedSecret('DEEPSEEK_API_KEY'),
        model: config.model,
      });
      resolvedModel = result.resolvedModel;
      httpStatus = result.httpStatus;
      modelAccessible = result.modelAccessible;
    } else if (provider === 'openrouter') {
      const result = await testOpenAICompatibleProvider({
        provider: 'openrouter',
        chatUrl: OPENROUTER_BASE_URL,
        modelsUrl: 'https://openrouter.ai/api/v1/models',
        apiKey: readSanitizedSecret('OPENROUTER_API_KEY'),
        model: config.model,
        extraHeaders: { 'X-Title': 'Academie AEHS' },
      });
      resolvedModel = result.resolvedModel;
      httpStatus = result.httpStatus;
      modelAccessible = result.modelAccessible;
    } else if (provider === 'groq') {
      const result = await testOpenAICompatibleProvider({
        provider: 'groq',
        chatUrl: GROQ_BASE_URL,
        modelsUrl: GROQ_MODELS_URL,
        apiKey: readSanitizedSecret('GROQ_API_KEY'),
        model: config.model,
      });
      resolvedModel = result.resolvedModel;
      httpStatus = result.httpStatus;
      modelAccessible = result.modelAccessible;
    } else if (provider === 'deepinfra') {
      const result = await testOpenAICompatibleProvider({
        provider: 'deepinfra',
        chatUrl: DEEPINFRA_BASE_URL,
        modelsUrl: DEEPINFRA_MODELS_URL,
        apiKey: readSanitizedSecret('DEEPINFRA_API_KEY'),
        model: config.model,
      });
      resolvedModel = result.resolvedModel;
      httpStatus = result.httpStatus;
      modelAccessible = result.modelAccessible;
    } else {
      const gemRes = await runGeminiInteraction({
        input: 'Réponds uniquement : AEHS_OK',
        thinkingLevel: 'minimal',
        timeoutMs: 12_000,
        skipFallback: true,
      });
      resolvedModel = gemRes.model || getActiveGeminiModel() || AI_MODEL;
      httpStatus = 200;
      modelAccessible = true;
    }

    return {
      provider,
      displayName: meta.displayName,
      envVar: meta.envVar,
      configured: true,
      status: 'operational',
      model: config.model,
      resolvedModel,
      modelAccessible,
      latencyMs: Date.now() - startedAt,
      httpStatus,
      testedAtIso,
    };
  } catch (err) {
    const typedErr = err as Error & { httpStatus?: number; detail?: string };
    const classified = classifyAiDiagnosticError(err, typedErr.httpStatus, typedErr.detail);

    let modelAccessible: boolean | null = classified.code === 'MODEL_NOT_FOUND' ? false : null;
    if (
      modelAccessible === null &&
      provider !== 'gemini' &&
      classified.code !== 'AUTHENTICATION' &&
      classified.code !== 'MISSING_KEY'
    ) {
      const modelCheck =
        provider === 'openai'
          ? await checkOpenAICompatibleModelAccessible(
              'openai',
              'https://api.openai.com/v1/models',
              readSanitizedSecret('OPENAI_API_KEY'),
              config.model
            )
          : provider === 'deepseek'
          ? await checkOpenAICompatibleModelAccessible(
              'deepseek',
              'https://api.deepseek.com/models',
              readSanitizedSecret('DEEPSEEK_API_KEY'),
              config.model
            )
          : provider === 'groq'
          ? await checkOpenAICompatibleModelAccessible(
              'groq',
              GROQ_MODELS_URL,
              readSanitizedSecret('GROQ_API_KEY'),
              config.model
            )
          : provider === 'deepinfra'
          ? await checkOpenAICompatibleModelAccessible(
              'deepinfra',
              DEEPINFRA_MODELS_URL,
              readSanitizedSecret('DEEPINFRA_API_KEY'),
              config.model
            )
          : await checkOpenAICompatibleModelAccessible(
              'openrouter',
              'https://openrouter.ai/api/v1/models',
              readSanitizedSecret('OPENROUTER_API_KEY'),
              config.model
            );
      if (modelCheck.accessible !== null) {
        modelAccessible = modelCheck.accessible;
      }
    }

    return {
      provider,
      displayName: meta.displayName,
      envVar: meta.envVar,
      configured: true,
      status: 'error',
      model: config.model,
      resolvedModel: null,
      modelAccessible,
      latencyMs: Date.now() - startedAt,
      httpStatus: classified.httpStatus,
      testedAtIso,
      errorCode: classified.code,
      errorMessage: classified.message,
    };
  }
}

export async function runZeroCostAiHealthProbe(): Promise<void> {
  const targets: Array<{
    provider: 'openai' | 'deepseek' | 'openrouter' | 'groq' | 'deepinfra';
    modelsUrl: string;
    envKey: string;
  }> = [
    { provider: 'openai', modelsUrl: 'https://api.openai.com/v1/models', envKey: 'OPENAI_API_KEY' },
    { provider: 'deepseek', modelsUrl: 'https://api.deepseek.com/models', envKey: 'DEEPSEEK_API_KEY' },
    { provider: 'openrouter', modelsUrl: 'https://openrouter.ai/api/v1/models', envKey: 'OPENROUTER_API_KEY' },
    { provider: 'groq', modelsUrl: GROQ_MODELS_URL, envKey: 'GROQ_API_KEY' },
    { provider: 'deepinfra', modelsUrl: DEEPINFRA_MODELS_URL, envKey: 'DEEPINFRA_API_KEY' },
  ];

  const geminiTask = (async () => {
    const apiKey = readSanitizedSecret('GEMINI_API_KEY');
    if (!apiKey) return;
    const activeModel = getActiveGeminiModel();
    const startedAt = Date.now();
    const check = await checkGeminiModelAccessibleZeroCost(activeModel, 8_000);
    const latencyMs = Date.now() - startedAt;
    if (check.httpStatus && check.httpStatus >= 200 && check.httpStatus < 300) {
      if (check.accessible === false) {
        notifyMotherAiAsync(
          recordProviderFailure({
            provider: 'gemini',
            configured: true,
            model: activeModel,
            latencyMs,
            errorCode: 'MODEL_NOT_FOUND',
            errorMessage: `Clé valide mais modèle '${activeModel}' absent de la liste Gemini retournée.`,
            httpStatus: 404,
            modelAccessible: false,
            source: 'metadata_probe',
          })
        );
      } else {
        recordProviderSuccess({
          provider: 'gemini',
          configured: true,
          model: activeModel,
          resolvedModel: activeModel,
          latencyMs,
          httpStatus: check.httpStatus,
          modelAccessible: check.accessible,
          source: 'metadata_probe',
        });
      }
    } else if (check.httpStatus) {
      const classified = classifyAiDiagnosticError(
        new Error(`GEMINI_HTTP_${check.httpStatus}`),
        check.httpStatus,
        check.detail
      );
      notifyMotherAiAsync(
        recordProviderFailure({
          provider: 'gemini',
          configured: true,
          model: activeModel,
          latencyMs,
          errorCode: classified.code,
          errorMessage: classified.message,
          httpStatus: classified.httpStatus,
          modelAccessible: null,
          source: 'metadata_probe',
        })
      );
    }
  })();

  await Promise.allSettled([
    geminiTask,
    ...targets.map(async (t) => {
      const apiKey = readSanitizedSecret(t.envKey);
      const cfg = getAiProviderConfig(t.provider);
      if (!apiKey) return;
      if (isProviderDisabled(t.provider)) {
        recordQuotaSaverEvent('probe_skipped');
        return;
      }
      const existingSnap = getProviderRuntimeSnapshot(getAiProviderConfig).providers.find(
        (p) => p.provider === t.provider
      );
      if (
        existingSnap &&
        isProviderInCooldown(t.provider) &&
        isPermanentFailureCode(existingSnap.errorCode, existingSnap.httpStatus)
      ) {
        recordQuotaSaverEvent('probe_skipped');
        return;
      }
      const startedAt = Date.now();
      const check = await checkOpenAICompatibleModelAccessible(
        t.provider,
        t.modelsUrl,
        apiKey,
        cfg.model,
        8_000
      );
      const latencyMs = Date.now() - startedAt;
      if (check.httpStatus && check.httpStatus >= 200 && check.httpStatus < 300) {
        if (check.accessible === false) {
          const discovered = await discoverOpenAICompatibleChatModel(t.provider, t.modelsUrl, apiKey, 8_000);
          if (discovered) {
            discoveredProviderModel[t.provider] = discovered;
            recordProviderSuccess({
              provider: t.provider,
              configured: true,
              model: cfg.model,
              resolvedModel: discovered,
              latencyMs,
              httpStatus: check.httpStatus,
              modelAccessible: true,
              source: 'metadata_probe',
            });
          } else {
            notifyMotherAiAsync(
              recordProviderFailure({
                provider: t.provider,
                configured: true,
                model: cfg.model,
                latencyMs,
                errorCode: 'MODEL_NOT_FOUND',
                errorMessage: `Clé valide mais modèle '${cfg.model}' absent de la liste retournée par ${t.provider}.`,
                httpStatus: 404,
                modelAccessible: false,
                source: 'metadata_probe',
              })
            );
          }
        } else {
          recordProviderSuccess({
            provider: t.provider,
            configured: true,
            model: cfg.model,
            resolvedModel: cfg.model,
            latencyMs,
            httpStatus: check.httpStatus,
            modelAccessible: check.accessible,
            source: 'metadata_probe',
          });
        }
      } else if (check.httpStatus) {
        const classified = classifyAiDiagnosticError(
          new Error(`${t.provider.toUpperCase()}_HTTP_${check.httpStatus}`),
          check.httpStatus,
          check.detail
        );
        notifyMotherAiAsync(
          recordProviderFailure({
            provider: t.provider,
            configured: true,
            model: cfg.model,
            latencyMs,
            errorCode: classified.code,
            errorMessage: classified.message,
            httpStatus: classified.httpStatus,
            modelAccessible: null,
            source: 'metadata_probe',
          })
        );
      }
    }),
  ]);
}

let aiHealthMonitorStarted = false;
export function startAiHealthMonitor(): void {
  if (aiHealthMonitorStarted) return;
  aiHealthMonitorStarted = true;
  const bootTimer = setTimeout(() => {
    void runZeroCostAiHealthProbe();
  }, 6_000);
  bootTimer.unref?.();
  const intervalTimer = setInterval(() => {
    void runZeroCostAiHealthProbe();
  }, 10 * 60_000);
  intervalTimer.unref?.();
}
