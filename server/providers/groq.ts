import { readSanitizedSecret } from '../services/sharedUtils.ts';
import {
  GROQ_BASE_URL,
  GROQ_MODEL,
  GROQ_MODELS_URL,
  runOpenAICompatibleChatWithFailover,
} from './shared.ts';

export async function runGroqChat(params: {
  prompt: string;
  systemInstruction?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}): Promise<{ text: string; model: string; provider: 'groq' }> {
  const apiKey = readSanitizedSecret('GROQ_API_KEY');
  if (!apiKey) throw new Error('MISSING_GROQ_API_KEY');
  return runOpenAICompatibleChatWithFailover({
    provider: 'groq',
    chatUrl: GROQ_BASE_URL,
    modelsUrl: GROQ_MODELS_URL,
    apiKey,
    preferredModel: params.model,
    defaultModel: GROQ_MODEL,
    prompt: params.prompt,
    systemInstruction: params.systemInstruction,
    temperature: params.temperature,
    maxTokens: params.maxTokens,
    jsonMode: params.jsonMode,
    timeoutMs: params.timeoutMs || 16_000,
    maxModelAttempts: 6,
  });
}
