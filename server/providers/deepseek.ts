import { readSanitizedSecret } from '../services/sharedUtils.ts';
import {
  DEEPSEEK_BASE_URL,
  DEEPSEEK_MODEL,
  DEEPSEEK_MODELS_URL,
  runOpenAICompatibleChatWithFailover,
} from './shared.ts';

export async function runDeepSeekChat(params: {
  prompt: string;
  systemInstruction?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}): Promise<{ text: string; model: string; provider: 'deepseek' }> {
  const apiKey = readSanitizedSecret('DEEPSEEK_API_KEY');
  if (!apiKey) throw new Error('MISSING_DEEPSEEK_API_KEY');
  return runOpenAICompatibleChatWithFailover({
    provider: 'deepseek',
    chatUrl: DEEPSEEK_BASE_URL,
    modelsUrl: DEEPSEEK_MODELS_URL,
    apiKey,
    preferredModel: params.model,
    defaultModel: DEEPSEEK_MODEL,
    prompt: params.prompt,
    systemInstruction: params.systemInstruction,
    temperature: params.temperature,
    maxTokens: params.maxTokens,
    jsonMode: params.jsonMode,
    timeoutMs: params.timeoutMs || 18_000,
    maxModelAttempts: 6,
  });
}
