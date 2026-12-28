import { readSanitizedSecret } from '../services/sharedUtils.ts';
import { OPENAI_CHAT_COMPLETIONS_URL, OPENAI_DEFAULT_MODEL } from './shared.ts';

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
  const chosenModel = params.model || OPENAI_DEFAULT_MODEL;
  const messages: Array<{ role: 'system' | 'user'; content: string }> = [];
  if (params.systemInstruction) messages.push({ role: 'system', content: params.systemInstruction });
  messages.push({ role: 'user', content: params.prompt });
  const body: Record<string, unknown> = {
    model: chosenModel,
    messages,
    temperature: typeof params.temperature === 'number' ? params.temperature : 0.2,
    max_tokens: params.maxTokens || 1800,
  };
  if (params.jsonMode) body.response_format = { type: 'json_object' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs || 30_000);
  try {
    const response = await fetch(OPENAI_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`OPENAI_HTTP_${response.status}`);
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      model?: string;
    };
    const text = data.choices?.[0]?.message?.content?.trim() || '';
    if (!text) throw new Error('OPENAI_EMPTY_RESPONSE');
    return { text, model: data.model || chosenModel, provider: 'openai' };
  } finally {
    clearTimeout(timer);
  }
}
