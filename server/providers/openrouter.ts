import { readSanitizedSecret } from '../services/sharedUtils.ts';
import {
  OPENROUTER_BASE_URL,
  OPENROUTER_JURY_MODEL,
  OPENROUTER_MODELS_URL,
  runOpenAICompatibleChatWithFailover,
} from './shared.ts';

export async function runOpenRouterChat(params: {
  prompt: string;
  systemInstruction?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}): Promise<{ text: string; model: string; provider: 'openrouter' }> {
  const apiKey = readSanitizedSecret('OPENROUTER_API_KEY');
  if (!apiKey) throw new Error('MISSING_OPENROUTER_API_KEY');
  return runOpenAICompatibleChatWithFailover({
    provider: 'openrouter',
    chatUrl: OPENROUTER_BASE_URL,
    modelsUrl: OPENROUTER_MODELS_URL,
    apiKey,
    preferredModel: params.model,
    defaultModel: OPENROUTER_JURY_MODEL,
    prompt: params.prompt,
    systemInstruction: params.systemInstruction,
    temperature: params.temperature,
    maxTokens: params.maxTokens || 1400,
    jsonMode: params.jsonMode,
    timeoutMs: params.timeoutMs || 15_000,
    extraHeaders: { 'X-Title': 'Academie AEHS' },
    maxModelAttempts: 6,
  });
}
