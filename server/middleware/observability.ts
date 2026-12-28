import type express from "express";

export const aiObservability = {
  startedAtIso: new Date().toISOString(),
  totalCalls: 0,
  totalErrors: 0,
  totalLatencyMs: 0,
  byEndpoint: {} as Record<string, { calls: number; errors: number; avgLatencyMs: number }>,
  contestations: [] as Array<{
    id: string;
    targetType: string;
    referenceId: string;
    rubricCriterion?: string;
    reason: string;
    originalDecision?: string;
    independentReview?: string;
    finalVerdict?: "confirmee" | "ajustee" | "escaladee_humain";
    createdAtIso: string;
    status: string;
  }>,
  rejectedTutorItemsCount: 0,
  recentRejectedReasons: [] as Array<{ timestampIso: string; levelId: string; reasons: string[] }>,
};

export function recordRejectedTutorItems(
  levelId: string,
  rejected: Array<{ raw: unknown; reasons: string[] }>
) {
  if (!rejected.length) return;
  aiObservability.rejectedTutorItemsCount += rejected.length;
  const entries = rejected.map((r) => ({
    timestampIso: new Date().toISOString(),
    levelId,
    reasons: r.reasons.slice(0, 4),
  }));
  aiObservability.recentRejectedReasons = [
    ...entries,
    ...aiObservability.recentRejectedReasons,
  ].slice(0, 50);
}

export function recordObservabilityMetric(endpoint: string, latencyMs: number, hadError: boolean) {
  aiObservability.totalCalls += 1;
  aiObservability.totalLatencyMs += Math.max(0, latencyMs);
  if (hadError) aiObservability.totalErrors += 1;
  const cur = aiObservability.byEndpoint[endpoint] || { calls: 0, errors: 0, avgLatencyMs: 0 };
  const nextCalls = cur.calls + 1;
  const nextErrors = cur.errors + (hadError ? 1 : 0);
  const nextAvg = Math.round((cur.avgLatencyMs * cur.calls + Math.max(0, latencyMs)) / nextCalls);
  aiObservability.byEndpoint[endpoint] = {
    calls: nextCalls,
    errors: nextErrors,
    avgLatencyMs: nextAvg,
  };
}

export function apiObservabilityMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  if (
    req.path === "/observability-summary" ||
    req.path === "/health" ||
    req.path === "/metrics"
  ) {
    return next();
  }
  const startedAt = Date.now();
  res.on("finish", () => {
    recordObservabilityMetric(`/api${req.path}`, Date.now() - startedAt, res.statusCode >= 400);
  });
  return next();
}
