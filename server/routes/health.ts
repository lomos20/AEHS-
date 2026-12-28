import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { getProviderRuntimeSnapshot } from '../aiOrchestrator.ts';
import { COMPETENCY_REGISTRY_VERSION } from '../../src/data/competencyRegistry.ts';
import { OFFICIAL_RDC_OHADA_REGISTRY } from '../../src/data/rdcOhadaRegistry.ts';
import { build10kFinOpsScenarios } from '../securityAndEngines.ts';
import { aiObservability } from '../middleware/observability.ts';
import { getAiProviderConfig } from '../providers/shared.ts';
import { AI_ENGINES, AI_MODEL, cleanString } from '../services/sharedUtils.ts';
import { storeManager } from '../services/storeInstance.ts';

export function createHealthRouter(): express.Router {
  const router = express.Router();

  router.get('/api/health', (_req, res) => {
    const snapshot = getProviderRuntimeSnapshot(getAiProviderConfig);
    res.json({
      ok: true,
      service: 'academie-aehs-api',
      centralProvider: 'gemini',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      openRouterConfigured: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
      deepSeekConfigured: Boolean(process.env.DEEPSEEK_API_KEY?.trim()),
      openAiConfigured: Boolean(process.env.OPENAI_API_KEY?.trim()),
      groqConfigured: Boolean(process.env.GROQ_API_KEY?.trim()),
      deepInfraConfigured: Boolean(process.env.DEEPINFRA_API_KEY?.trim()),
      elevenLabsConfigured: Boolean(process.env.ELEVENLABS_API_KEY?.trim()),
      deepgramConfigured: Boolean(process.env.DEEPGRAM_API_KEY?.trim()),
      operationalProvidersCount: snapshot.providers.filter((p) => p.status === 'operational').length,
      enginesCount: AI_ENGINES.length,
      competencyRegistryVersion: COMPETENCY_REGISTRY_VERSION,
      regulatorySourcesCount: OFFICIAL_RDC_OHADA_REGISTRY.length,
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/api/metrics', (_req, res) => {
    const snapshot = getProviderRuntimeSnapshot(getAiProviderConfig);
    const avgLatencyMs =
      aiObservability.totalCalls > 0
        ? Math.round(aiObservability.totalLatencyMs / aiObservability.totalCalls)
        : 0;
    const operationalProviders = snapshot.providers.filter((p) => p.status === 'operational').length;
    const lines = [
      '# HELP aehs_uptime_seconds Process uptime in seconds',
      '# TYPE aehs_uptime_seconds gauge',
      `aehs_uptime_seconds ${Math.round(process.uptime())}`,
      '# HELP aehs_http_api_requests_total Total tracked API requests',
      '# TYPE aehs_http_api_requests_total counter',
      `aehs_http_api_requests_total ${aiObservability.totalCalls}`,
      '# HELP aehs_http_api_errors_total Total tracked API errors',
      '# TYPE aehs_http_api_errors_total counter',
      `aehs_http_api_errors_total ${aiObservability.totalErrors}`,
      '# HELP aehs_ai_avg_latency_ms Average API response latency in milliseconds',
      '# TYPE aehs_ai_avg_latency_ms gauge',
      `aehs_ai_avg_latency_ms ${avgLatencyMs}`,
      '# HELP aehs_operational_providers_total Currently operational AI providers',
      '# TYPE aehs_operational_providers_total gauge',
      `aehs_operational_providers_total ${operationalProviders}`,
    ];
    res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(lines.join('\n') + '\n');
  });

  router.get('/api/observability-summary', (_req, res) => {
    const avgLatencyMs =
      aiObservability.totalCalls > 0
        ? Math.round(aiObservability.totalLatencyMs / aiObservability.totalCalls)
        : 0;
    const store = storeManager.getState();
    const activeJobs = store.knowledgeCenter.jobs.filter(
      (j) =>
        j.status === 'uploaded' ||
        j.status === 'scanning' ||
        j.status === 'extracting' ||
        j.status === 'analyzing'
    );
    return res.json({
      success: true,
      dataOriginNote:
        'Distinction stricte entre mesures techniques en temps réel, scénarios estimatifs (10k utilisateurs) et historiques archivés. Les factures fournisseurs cloud ne sont pas exposées sans console cloud dédiée.',
      providerBillingApiStatus: 'indisponible_sans_console_cloud',
      freeModelPolicy: `100% Gratuit pour tous les apprenants · Aucun paywall · Modèle ${AI_MODEL}`,
      realtimeMeasured: {
        startedAtIso: aiObservability.startedAtIso,
        uptimeSec: Math.round(process.uptime()),
        totalApiCallsMeasured: aiObservability.totalCalls,
        totalErrorsMeasured: aiObservability.totalErrors,
        avgLatencyMs,
        activeIngestionQueueCount: activeJobs.length,
        quarantinedDocsCount: store.knowledgeCenter.documents.filter((d) => d.quarantined).length,
        byEndpoint: aiObservability.byEndpoint,
      },
      estimatedModels: {
        finOps10kScenarios: build10kFinOpsScenarios(10000),
        disclaimer: 'Estimations théoriques de charge/coûts sans console cloud connectée.',
      },
      historicalArchived: {
        schemaVersion: store.schemaVersion,
        lastSavedAtIso: store.lastSavedAtIso,
        economyLedgerTotalCount: store.economyLedger.length,
        auditLogsTotalCount: store.adminGovernance.auditLogs.length,
        backupsCount: store.backups.length,
        scheduledJobs: store.scheduledJobs,
      },
      metrics: {
        startedAtIso: aiObservability.startedAtIso,
        uptimeSec: Math.round(process.uptime()),
        totalApiCallsMeasured: aiObservability.totalCalls,
        totalErrorsMeasured: aiObservability.totalErrors,
        avgLatencyMs,
        byEndpoint: aiObservability.byEndpoint,
        recentContestationsCount: aiObservability.contestations.length,
        recentContestations: aiObservability.contestations.slice(0, 5),
        economyLedgerCount: store.economyLedger.length,
        auditArchiveCount: store.adminGovernance.auditLogs.length,
        rejectedTutorItemsCount: aiObservability.rejectedTutorItemsCount,
        recentRejectedReasons: aiObservability.recentRejectedReasons.slice(0, 10),
      },
    });
  });

  router.post('/api/feedback', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const category = cleanString(body.category, 40, 'amelioration');
    const message = cleanString(body.message, 1200, '');
    const stageId = cleanString(body.stageId, 40, 'stage_m1');
    const ratingRaw = Number(body.rating);
    const rating = Number.isFinite(ratingRaw) ? Math.max(1, Math.min(5, Math.round(ratingRaw))) : 5;

    if (!message || message.trim().length < 5) {
      return res.status(400).json({
        success: false,
        error: 'Merci d’écrire un message d’au moins 5 caractères pour envoyer votre retour.',
      });
    }

    const record = {
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      category,
      rating,
      stageId,
      message: message.trim(),
      createdAtIso: new Date().toISOString(),
    };

    try {
      const dir = storeManager.dataDir;
      fs.mkdirSync(dir, { recursive: true });
      const fbFile = path.join(dir, 'learner-feedback.json');
      const existing = fs.existsSync(fbFile)
        ? (JSON.parse(fs.readFileSync(fbFile, 'utf8')) as Array<typeof record>)
        : [];
      const next = [record, ...(Array.isArray(existing) ? existing : [])].slice(0, 500);
      fs.writeFileSync(fbFile, JSON.stringify(next, null, 2), 'utf8');
    } catch {
      // Graceful even in read-only filesystem mode
    }

    return res.json({
      success: true,
      feedbackId: record.id,
      receivedAtIso: record.createdAtIso,
    });
  });

  return router;
}
