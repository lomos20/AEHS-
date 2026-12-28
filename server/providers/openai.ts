import { readSanitizedSecret } from '../services/sharedUtils.ts';
import {
  OPENAI_CHAT_COMPLETIONS_URL,
  OPENAI_DEFAULT_MODEL,
  OPENAI_MODELS_URL,
  runOpenAICompatibleChatWithFailover,
} from './shared.ts';

export async function runOpenAIChat(params: {
  prompt: string;
  systemInstruction?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}): Promise<{ text: string; model: string; provider: 'openai' }> {
  const apiKey = readSanitizedSecret('OPENAI_API_KEY');
  if (!apiKey) throw new Error('MISSING_OPENAI_API_KEY');
  return runOpenAICompatibleChatWithFailover({
    provider: 'openai',
    chatUrl: OPENAI_CHAT_COMPLETIONS_URL,
    modelsUrl: OPENAI_MODELS_URL,
    apiKey,
    preferredModel: params.model,
    defaultModel: OPENAI_DEFAULT_MODEL,
    prompt: params.prompt,
    systemInstruction: params.systemInstruction,
    temperature: params.temperature,
    maxTokens: params.maxTokens,
    jsonMode: params.jsonMode,
    timeoutMs: params.timeoutMs || 18_000,
    maxModelAttempts: 6,
  });
}
