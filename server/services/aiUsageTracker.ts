import fs from 'node:fs';
import path from 'node:path';
import { storeManager } from './storeInstance.ts';

/**
 * Real per-user, per-day AI usage tracker & quota manager with debounced atomic disk persistence.
 * Avoids writing a Firestore document on every single AI request while surviving server restarts
 * with accurate counts, cache hits, blocked quota hits, errors, latency, and daily caps.
 */

export type TrackedAiProvider = 'gemini' | 'openai' | 'openrouter' | 'local' | 'cache';

export interface UserAiUsageBucket {
  userKey: string;
  label: string;
  dateKey: string;
  totalCalls: number;
  byProvider: {
    gemini: number;
    openai: number;
    openrouter: number;
    local: number;
  };
  cacheHits: number;
  quotaBlocked: number;
  errorCalls: number;
  latenciesMs: number[];
  lastEndpoint: string;
  lastUpdatedIso: string;
}

export interface UserAiUsagePublicRow {
  userKey: string;
  label: string;
  dateKey: string;
  totalCalls: number;
  byProvider: {
    gemini: number;
    openai: number;
    openrouter: number;
    local: number;
  };
  cacheHits: number;
  quotaBlocked: number;
  errorCalls: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  dailyLimit: number;
  remainingQuota: number;
  lastEndpoint: string;
  lastUpdatedIso: string;
}

const MAX_TRACKED_USERS = 1000;
const MAX_LATENCY_SAMPLES = 40;
let defaultDailyLimit = Math.max(20, Number(process.env.AI_DEFAULT_DAILY_LIMIT_PER_USER) || 120);

const usageMap = new Map<string, UserAiUsageBucket>();
const userLimitOverrides = new Map<string, number>();

const usageStateFile = path.join(storeManager.dataDir, 'ai-usage-state.json');
let persistTimer: ReturnType<typeof setTimeout> | null = null;

interface PersistedAiUsageState {
  version: number;
  dateKey: string;
  defaultDailyLimit: number;
  userLimitOverrides: Record<string, number>;
  users: UserAiUsageBucket[];
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function writeUsageStateNow(): void {
  try {
    fs.mkdirSync(path.dirname(usageStateFile), { recursive: true });
    const dk = todayKey();
    const payload: PersistedAiUsageState = {
      version: 1,
      dateKey: dk,
      defaultDailyLimit,
      userLimitOverrides: Object.fromEntries(userLimitOverrides.entries()),
      users: Array.from(usageMap.values())
        .filter((b) => b.dateKey === dk)
        .slice(0, MAX_TRACKED_USERS),
    };
    const tmp = `${usageStateFile}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload), 'utf8');
    fs.renameSync(tmp, usageStateFile);
  } catch {
    // Graceful under read-only container layers
  }
}

function schedulePersist(immediate = false): void {
  if (immediate) {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    writeUsageStateNow();
    return;
  }
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    writeUsageStateNow();
  }, 1500);
  if (typeof persistTimer.unref === 'function') {
    persistTimer.unref();
  }
}

// Hydrate from disk once on module startup
(() => {
  try {
    if (!fs.existsSync(usageStateFile)) return;
    const raw = JSON.parse(fs.readFileSync(usageStateFile, 'utf8')) as Partial<PersistedAiUsageState>;
    if (typeof raw.defaultDailyLimit === 'number' && Number.isFinite(raw.defaultDailyLimit)) {
      defaultDailyLimit = Math.max(5, Math.min(5000, Math.round(raw.defaultDailyLimit)));
    }
    if (raw.userLimitOverrides && typeof raw.userLimitOverrides === 'object') {
      for (const [k, v] of Object.entries(raw.userLimitOverrides)) {
        if (typeof v === 'number' && Number.isFinite(v)) {
          userLimitOverrides.set(String(k).slice(0, 80), Math.max(0, Math.min(5000, Math.round(v))));
        }
      }
    }
    const dk = todayKey();
    if (Array.isArray(raw.users)) {
      for (const b of raw.users.slice(0, MAX_TRACKED_USERS)) {
        if (b && typeof b.userKey === 'string' && b.dateKey === dk) {
          usageMap.set(b.userKey.slice(0, 80), {
            ...b,
            latenciesMs: Array.isArray(b.latenciesMs) ? b.latenciesMs.slice(-MAX_LATENCY_SAMPLES) : [],
          });
        }
      }
    }
  } catch {
    // Corrupt or unreadable state file falls back cleanly to empty counters
  }
})();

function maskEmailOrKey(raw: string): string {
  const s = String(raw || 'anonyme').trim().slice(0, 80);
  if (s.includes('@')) {
    const [local, domain] = s.split('@');
    return `${local.slice(0, 2)}***@${domain}`;
  }
  if (s.startsWith('ip:')) {
    const parts = s.slice(3).split('.');
    return parts.length === 4 ? `ip:${parts[0]}.${parts[1]}.*.*` : `ip:${s.slice(3, 10)}…`;
  }
  return s.slice(0, 24);
}

function getOrCreateBucket(userKey: string, label?: string): UserAiUsageBucket {
  const dateKey = todayKey();
  const safeKey = String(userKey || 'anonymous').slice(0, 80);
  const existing = usageMap.get(safeKey);
  if (existing && existing.dateKey === dateKey) {
    if (label && existing.label === maskEmailOrKey(safeKey)) {
      existing.label = maskEmailOrKey(label);
    }
    return existing;
  }

  if (usageMap.size >= MAX_TRACKED_USERS) {
    const oldest = usageMap.keys().next().value;
    if (oldest) usageMap.delete(oldest);
  }

  const bucket: UserAiUsageBucket = {
    userKey: safeKey,
    label: maskEmailOrKey(label || safeKey),
    dateKey,
    totalCalls: 0,
    byProvider: { gemini: 0, openai: 0, openrouter: 0, local: 0 },
    cacheHits: 0,
    quotaBlocked: 0,
    errorCalls: 0,
    latenciesMs: [],
    lastEndpoint: '/api/ai',
    lastUpdatedIso: new Date().toISOString(),
  };
  usageMap.set(safeKey, bucket);
  return bucket;
}

export function getEffectiveDailyLimit(userKey: string): number {
  return userLimitOverrides.get(userKey) ?? defaultDailyLimit;
}

export function setDefaultDailyLimit(limit: number): number {
  defaultDailyLimit = Math.max(5, Math.min(5000, Math.round(limit)));
  schedulePersist(true);
  return defaultDailyLimit;
}

export function setUserDailyLimitOverride(userKey: string, limit: number): number {
  const cleanKey = String(userKey || '').trim().slice(0, 80);
  const cleanLimit = Math.max(0, Math.min(5000, Math.round(limit)));
  userLimitOverrides.set(cleanKey, cleanLimit);
  schedulePersist(true);
  return cleanLimit;
}

export function checkUserDailyQuota(userKey: string): {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
} {
  const bucket = getOrCreateBucket(userKey);
  const limit = getEffectiveDailyLimit(userKey);
  const used = bucket.totalCalls;
  const remaining = Math.max(0, limit - used);
  return {
    allowed: used < limit,
    used,
    limit,
    remaining,
  };
}

export function recordAiUsageEvent(params: {
  userKey: string;
  label?: string;
  provider?: TrackedAiProvider;
  endpoint: string;
  latencyMs?: number;
  cacheHit?: boolean;
  blocked?: boolean;
  error?: boolean;
}): void {
  const bucket = getOrCreateBucket(params.userKey, params.label);
  bucket.lastEndpoint = String(params.endpoint || '/api/ai').slice(0, 80);
  bucket.lastUpdatedIso = new Date().toISOString();

  if (params.blocked) {
    bucket.quotaBlocked += 1;
    schedulePersist();
    return;
  }
  if (params.cacheHit || params.provider === 'cache') {
    bucket.cacheHits += 1;
    schedulePersist();
    return;
  }

  bucket.totalCalls += 1;
  if (params.provider === 'gemini') bucket.byProvider.gemini += 1;
  else if (params.provider === 'openai') bucket.byProvider.openai += 1;
  else if (params.provider === 'openrouter') bucket.byProvider.openrouter += 1;
  else bucket.byProvider.local += 1;

  if (params.error) bucket.errorCalls += 1;
  if (typeof params.latencyMs === 'number' && Number.isFinite(params.latencyMs) && params.latencyMs >= 0) {
    bucket.latenciesMs.push(Math.round(params.latencyMs));
    if (bucket.latenciesMs.length > MAX_LATENCY_SAMPLES) {
      bucket.latenciesMs.shift();
    }
  }
  schedulePersist();
}

function computePercentile(values: number[], pct: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((pct / 100) * sorted.length) - 1));
  return sorted[idx];
}

export function getAiUsageSnapshot(): {
  dateKey: string;
  defaultDailyLimit: number;
  totals: {
    activeUsers: number;
    totalCalls: number;
    cacheHits: number;
    quotaBlocked: number;
    errorCalls: number;
    avgLatencyMs: number;
  };
  users: UserAiUsagePublicRow[];
} {
  const dk = todayKey();
  const rows: UserAiUsagePublicRow[] = [];
  let sumCalls = 0;
  let sumCache = 0;
  let sumBlocked = 0;
  let sumErrors = 0;
  const allLatencies: number[] = [];

  for (const b of usageMap.values()) {
    if (b.dateKey !== dk) continue;
    const avgLatencyMs =
      b.latenciesMs.length > 0
        ? Math.round(b.latenciesMs.reduce((s, v) => s + v, 0) / b.latenciesMs.length)
        : 0;
    const p95LatencyMs = computePercentile(b.latenciesMs, 95);
    const limit = getEffectiveDailyLimit(b.userKey);
    rows.push({
      userKey: b.userKey,
      label: b.label,
      dateKey: b.dateKey,
      totalCalls: b.totalCalls,
      byProvider: { ...b.byProvider },
      cacheHits: b.cacheHits,
      quotaBlocked: b.quotaBlocked,
      errorCalls: b.errorCalls,
      avgLatencyMs,
      p95LatencyMs,
      dailyLimit: limit,
      remainingQuota: Math.max(0, limit - b.totalCalls),
      lastEndpoint: b.lastEndpoint,
      lastUpdatedIso: b.lastUpdatedIso,
    });
    sumCalls += b.totalCalls;
    sumCache += b.cacheHits;
    sumBlocked += b.quotaBlocked;
    sumErrors += b.errorCalls;
    allLatencies.push(...b.latenciesMs);
  }

  rows.sort((a, b) => b.totalCalls - a.totalCalls);
  const avgLatencyMs =
    allLatencies.length > 0
      ? Math.round(allLatencies.reduce((s, v) => s + v, 0) / allLatencies.length)
      : 0;

  return {
    dateKey: dk,
    defaultDailyLimit,
    totals: {
      activeUsers: rows.length,
      totalCalls: sumCalls,
      cacheHits: sumCache,
      quotaBlocked: sumBlocked,
      errorCalls: sumErrors,
      avgLatencyMs,
    },
    users: rows.slice(0, 100),
  };
}
