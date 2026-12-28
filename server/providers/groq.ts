import { readSanitizedSecret } from '../services/sharedUtils.ts';
import {
  discoveredProviderModel,
  discoverOpenAICompatibleChatModel,
  GROQ_BASE_URL,
  GROQ_MODEL,
  GROQ_MODELS_URL,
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
  if (!apiKey) {
    throw new Error('MISSING_GROQ_API_KEY');
  }
  const chosenModel = params.model || discoveredProviderModel.groq || GROQ_MODEL;
  const messages: Array<{ role: 'system' | 'user'; content: string }> = [];
  if (params.systemInstruction) {
    messages.push({ role: 'system', content: params.systemInstruction });
  }
  messages.push({ role: 'user', content: params.prompt });

  const body: Record<string, unknown> = {
    model: chosenModel,
    messages,
    temperature: typeof params.temperature === 'number' ? params.temperature : 0.2,
    max_tokens: params.maxTokens || 1800,
  };
  if (params.jsonMode) body.response_format = { type: 'json_object' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs || 25_000);
  try {
    const response = await fetch(GROQ_BASE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 404) {
        const discovered = await discoverOpenAICompatibleChatModel('groq', GROQ_MODELS_URL, apiKey);
        if (discovered && discovered !== chosenModel) {
          discoveredProviderModel.groq = discovered;
          return runGroqChat({ ...params, model: discovered });
        }
      }
      throw new Error(`GROQ_HTTP_${response.status}`);
    }
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      model?: string;
    };
    const text = data.choices?.[0]?.message?.content?.trim() || '';
    if (!text) throw new Error('GROQ_EMPTY_RESPONSE');
    return { text, model: data.model || chosenModel, provider: 'groq' };
  } finally {
    clearTimeout(timer);
  }
}
