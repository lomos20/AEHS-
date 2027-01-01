import type express from "express";
import { checkUserDailyQuota, recordAiUsageEvent } from "../services/aiUsageTracker.ts";

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = Math.max(30, Number(process.env.AI_RATE_MAX_PER_10MIN) || 80);
const BURST_WINDOW_MS = 60 * 1000;
const BURST_MAX_REQUESTS = Math.max(10, Number(process.env.AI_BURST_MAX_PER_MIN) || 18);
const GLOBAL_WINDOW_MS = 60 * 60 * 1000;
const GLOBAL_MAX_REQUESTS = Math.max(500, Number(process.env.AI_GLOBAL_MAX_PER_HOUR) || 5000);

const rateBuckets = new Map<string, number[]>();
let globalAiTimestamps: number[] = [];

export function checkAiRateLimit(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const ip = (req.ip || req.socket?.remoteAddress || "unknown").slice(0, 64);
  const rawClientId =
    typeof req.headers["x-aehs-client"] === "string" ? req.headers["x-aehs-client"] : "";
  const safeClientId = rawClientId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
  const bucketKey = safeClientId ? `c:${safeClientId}` : `ip:${ip}`;
  const endpoint = `/api${req.path || "/ai"}`;
  const startedAt = Date.now();
  const now = startedAt;
  const windowStart = now - RATE_WINDOW_MS;
  const burstStart = now - BURST_WINDOW_MS;
  const globalStart = now - GLOBAL_WINDOW_MS;

  globalAiTimestamps = globalAiTimestamps.filter((t) => t > globalStart);
  if (globalAiTimestamps.length >= GLOBAL_MAX_REQUESTS) {
    recordAiUsageEvent({ userKey: bucketKey, endpoint, blocked: true });
    return res.status(429).json({
      success: false,
      error:
        "Forte affluence temporaire sur les services IA. Les exercices et cours restent disponibles hors IA ; réessayez dans quelques minutes.",
    });
  }

  // Per-user daily quota protection
  const quota = checkUserDailyQuota(bucketKey);
  if (!quota.allowed) {
    recordAiUsageEvent({ userKey: bucketKey, endpoint, blocked: true });
    return res.status(429).json({
      success: false,
      error: `Quota journalier IA atteint (${quota.used}/${quota.limit}). Les cours, exercices et skills locaux restent accessibles sans limite.`,
    });
  }

  if (rateBuckets.size > 5000) {
    for (const [key, timestamps] of rateBuckets.entries()) {
      const fresh = timestamps.filter((t) => t > windowStart);
      if (fresh.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, fresh);
    }
  }

  const timestamps = (rateBuckets.get(bucketKey) || []).filter((t) => t > windowStart);
  const burstCount = timestamps.filter((t) => t > burstStart).length;
  if (burstCount >= BURST_MAX_REQUESTS) {
    recordAiUsageEvent({ userKey: bucketKey, endpoint, blocked: true });
    return res.status(429).json({
      success: false,
      error: `Trop d’appels IA en moins d’une minute (${BURST_MAX_REQUESTS}/min). Patientez quelques secondes avant de continuer.`,
    });
  }
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    recordAiUsageEvent({ userKey: bucketKey, endpoint, blocked: true });
    return res.status(429).json({
      success: false,
      error: `Limite temporaire de sollicitations IA atteinte (${RATE_MAX_REQUESTS} par 10 min). Patientez quelques instants avant de réessayer.`,
    });
  }

  timestamps.push(now);
  globalAiTimestamps.push(now);
  rateBuckets.set(bucketKey, timestamps);

  res.on("finish", () => {
    recordAiUsageEvent({
      userKey: bucketKey,
      endpoint,
      provider: "gemini",
      latencyMs: Date.now() - startedAt,
      error: res.statusCode >= 400,
    });
  });

  return next();
}

export function createStrictIpRateLimit(opts: {
  windowMs: number;
  maxRequests: number;
  errorMessage: string;
}): express.RequestHandler {
  const buckets = new Map<string, number[]>();
  return (req, res, next) => {
    const ip = (req.ip || req.socket?.remoteAddress || "unknown").slice(0, 64);
    const now = Date.now();
    const start = now - opts.windowMs;
    if (buckets.size > 4000) {
      for (const [k, list] of buckets.entries()) {
        const fresh = list.filter((t) => t > start);
        if (fresh.length === 0) buckets.delete(k);
        else buckets.set(k, fresh);
      }
    }
    const entries = (buckets.get(ip) || []).filter((t) => t > start);
    if (entries.length >= opts.maxRequests) {
      return res.status(429).json({ success: false, error: opts.errorMessage });
    }
    entries.push(now);
    buckets.set(ip, entries);
    return next();
  };
}
