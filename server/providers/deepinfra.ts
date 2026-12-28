import { readSanitizedSecret } from '../services/sharedUtils.ts';
import {
  DEEPINFRA_BASE_URL,
  DEEPINFRA_MODEL,
  DEEPINFRA_MODELS_URL,
  runOpenAICompatibleChatWithFailover,
} from './shared.ts';

export async function runDeepInfraChat(params: {
  prompt: string;
  systemInstruction?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}): Promise<{ text: string; model: string; provider: 'deepinfra' }> {
  const apiKey = readSanitizedSecret('DEEPINFRA_API_KEY');
  if (!apiKey) throw new Error('MISSING_DEEPINFRA_API_KEY');
  return runOpenAICompatibleChatWithFailover({
    provider: 'deepinfra',
    chatUrl: DEEPINFRA_BASE_URL,
    modelsUrl: DEEPINFRA_MODELS_URL,
    apiKey,
    preferredModel: params.model,
    defaultModel: DEEPINFRA_MODEL,
    prompt: params.prompt,
    systemInstruction: params.systemInstruction,
    temperature: params.temperature,
    maxTokens: params.maxTokens,
    jsonMode: params.jsonMode,
    timeoutMs: params.timeoutMs || 18_000,
    maxModelAttempts: 6,
  });
}
