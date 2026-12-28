export { aehsResponseCache, redactSecretsFromAiText } from "../aiResponseCache.ts";

const AI_CORRECT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const aiCorrectCache = new Map<string, { expiresAt: number; payload: Record<string, unknown> }>();

export function getAiCorrectCache(key: string): Record<string, unknown> | null {
  const hit = aiCorrectCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    aiCorrectCache.delete(key);
    return null;
  }
  return hit.payload;
}

export function setAiCorrectCache(key: string, payload: Record<string, unknown>) {
  if (aiCorrectCache.size > 1500) {
    const oldestKey = aiCorrectCache.keys().next().value;
    if (oldestKey) aiCorrectCache.delete(oldestKey);
  }
  aiCorrectCache.set(key, { expiresAt: Date.now() + AI_CORRECT_CACHE_TTL_MS, payload });
}

const TUTOR_CACHE_TTL_MS = 30 * 60 * 1000;
const tutorResponseCache = new Map<string, { expiresAt: number; payload: unknown }>();

export function getTutorCache(key: string): unknown | null {
  const hit = tutorResponseCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    tutorResponseCache.delete(key);
    return null;
  }
  return hit.payload;
}

export function setTutorCache(key: string, payload: unknown) {
  if (tutorResponseCache.size > 400) {
    const oldestKey = tutorResponseCache.keys().next().value;
    if (oldestKey) tutorResponseCache.delete(oldestKey);
  }
  tutorResponseCache.set(key, { expiresAt: Date.now() + TUTOR_CACHE_TTL_MS, payload });
}
