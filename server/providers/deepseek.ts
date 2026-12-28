import { readSanitizedSecret } from '../services/sharedUtils.ts';
import { DEEPSEEK_BASE_URL, DEEPSEEK_MODEL } from './shared.ts';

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
  if (!apiKey) {
    throw new Error('MISSING_DEEPSEEK_API_KEY');
  }
  const chosenModel = params.model || DEEPSEEK_MODEL;
  const messages: Array<{ role: 'system' | 'user'; content: string }> = [];
  if (params.systemInstruction) {
    messages.push({ role: 'system', content: params.systemInstruction });
  }
  messages.push({ role: 'user', content: params.prompt });

  const isReasoningModel = /reasoner|r1|thinking/i.test(chosenModel);
  const body: Record<string, unknown> = {
    model: chosenModel,
    messages,
    max_tokens: params.maxTokens || 1800,
  };
  if (!isReasoningModel) {
    body.temperature = typeof params.temperature === 'number' ? params.temperature : 0.2;
  }
  if (params.jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs || 30_000);
  try {
    const response = await fetch(DEEPSEEK_BASE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`DEEPSEEK_HTTP_${response.status}`);
    }
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      model?: string;
    };
    const text = data.choices?.[0]?.message?.content?.trim() || '';
    if (!text) {
      throw new Error('DEEPSEEK_EMPTY_RESPONSE');
    }
    return { text, model: data.model || chosenModel, provider: 'deepseek' };
  } finally {
    clearTimeout(timer);
  }
}
