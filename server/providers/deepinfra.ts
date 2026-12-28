import { readSanitizedSecret } from '../services/sharedUtils.ts';
import {
  DEEPINFRA_BASE_URL,
  DEEPINFRA_MODEL,
  DEEPINFRA_MODELS_URL,
  discoveredProviderModel,
  discoverOpenAICompatibleChatModel,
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
  if (!apiKey) {
    throw new Error('MISSING_DEEPINFRA_API_KEY');
  }
  const chosenModel = params.model || discoveredProviderModel.deepinfra || DEEPINFRA_MODEL;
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
  const timer = setTimeout(() => controller.abort(), params.timeoutMs || 30_000);
  try {
    const response = await fetch(DEEPINFRA_BASE_URL, {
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
        const discovered = await discoverOpenAICompatibleChatModel('deepinfra', DEEPINFRA_MODELS_URL, apiKey);
        if (discovered && discovered !== chosenModel) {
          discoveredProviderModel.deepinfra = discovered;
          return runDeepInfraChat({ ...params, model: discovered });
        }
      }
      throw new Error(`DEEPINFRA_HTTP_${response.status}`);
    }
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      model?: string;
    };
    const text = data.choices?.[0]?.message?.content?.trim() || '';
    if (!text) throw new Error('DEEPINFRA_EMPTY_RESPONSE');
    return { text, model: data.model || chosenModel, provider: 'deepinfra' };
  } finally {
    clearTimeout(timer);
  }
}
