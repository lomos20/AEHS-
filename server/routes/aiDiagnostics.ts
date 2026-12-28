import crypto from 'node:crypto';
import express from 'express';
import {
  acknowledgeAdminAiAlert,
  getAdminAiAlerts,
  getProviderRuntimeSnapshot,
  isProviderDisabled,
  recordProviderFailure,
  recordProviderSuccess,
  setProviderDisabled,
  type AiProviderId,
} from '../aiOrchestrator.ts';
import { aehsResponseCache } from '../services/aiCache.ts';
import { testAiProvider } from '../providers/orchestrator.ts';
import {
  getAiProviderConfig,
  getCoolingModelsForProvider,
  getProviderAvailableModels,
  getProviderModelOverride,
  notifyMotherAiAsync,
  setProviderModelOverride,
  type AiProviderDiagnostic,
} from '../providers/shared.ts';
import { hasAdminPermission, resolveAdminRole, verifyFirebaseIdToken } from '../services/firebaseAuth.ts';
import { cleanString, isAllowedGeminiTextModel } from '../services/sharedUtils.ts';
import { storeManager } from '../services/storeInstance.ts';

function parseDiagnosticHistoryEntry(nextValue: string | undefined): AiProviderDiagnostic[] {
  if (!nextValue) return [];
  try {
    const parsed = JSON.parse(nextValue);
    return Array.isArray(parsed) ? (parsed as AiProviderDiagnostic[]) : [];
  } catch {
    return [];
  }
}

export function createAiDiagnosticsRouter(): express.Router {
  const router = express.Router();

  router.get('/api/admin/ai-diagnostics', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !hasAdminPermission(claims, 'manage_security')) {
      return res.status(403).json({
        success: false,
        error: "Accès réservé au Super Administrateur ou à l'équipe Sécurité & IT autorisée.",
      });
    }

    const snapshot = getProviderRuntimeSnapshot(getAiProviderConfig);
    const providers = snapshot.providers.map((p) => ({
      provider: p.provider,
      displayName: p.roleMeta.displayName,
      envVar: p.roleMeta.envVar,
      configured: p.configured,
      model: p.model,
      roleTitle: p.roleMeta.roleTitle,
      roleDescription: p.roleMeta.roleDescription,
      assignedFeatures: p.roleMeta.assignedFeatures,
      isCentral: p.roleMeta.isCentral,
      disabled: p.disabled,
      modelOverride: getProviderModelOverride(p.provider) || 'auto',
      availableModels: getProviderAvailableModels(p.provider),
      coolingModels: getCoolingModelsForProvider(p.provider),
      runtime: {
        status: p.status,
        resolvedModel: p.resolvedModel,
        modelAccessible: p.modelAccessible,
        totalCalls: p.totalCalls,
        successCalls: p.successCalls,
        errorCalls: p.errorCalls,
        lastLatencyMs: p.lastLatencyMs,
        avgLatencyMs: p.avgLatencyMs,
        p50LatencyMs: p.p50LatencyMs,
        p95LatencyMs: p.p95LatencyMs,
        consecutiveFailures: p.consecutiveFailures,
        consecutiveSuccesses: p.consecutiveSuccesses,
        fallbackServes: p.fallbackServes,
        httpStatus: p.httpStatus,
        errorCode: p.errorCode,
        errorMessage: p.errorMessage,
        lastUsedAtIso: p.lastUsedAtIso,
        lastSuccessAtIso: p.lastSuccessAtIso,
        lastTestedAtIso: p.lastTestedAtIso,
        cooldownUntilIso: p.cooldownUntilMs ? new Date(p.cooldownUntilMs).toISOString() : null,
        cooldownReason: p.cooldownReason,
        lastProbeSource: p.lastProbeSource,
      },
    }));

    const history = storeManager
      .getState()
      .adminGovernance.auditLogs.filter((entry) => entry.action === 'ai_provider_diagnostic')
      .slice(0, 30)
      .map((entry) => ({
        id: entry.id,
        createdAtIso: entry.createdAtIso,
        actorEmail: entry.actorEmail,
        results: parseDiagnosticHistoryEntry(entry.nextValue),
      }));

    const latestByProvider: Partial<Record<AiProviderId, AiProviderDiagnostic>> = {};
    for (const h of history) {
      for (const r of h.results) {
        if (r && r.provider && !latestByProvider[r.provider]) {
          latestByProvider[r.provider] = r;
        }
      }
    }

    const alerts = getAdminAiAlerts();
    return res.json({
      success: true,
      providers,
      latestByProvider,
      history,
      alerts,
      unreadAlertsCount: alerts.filter((a) => !a.acknowledged).length,
      continuity: snapshot.continuity,
      quotaProtection: snapshot.quotaProtection,
      cacheStats: aehsResponseCache.getStats(),
      orchestration: {
        centralProvider: snapshot.centralProvider,
        autoFallbackEnabled: true,
        roleRoutingTable: snapshot.roleRoutingTable,
        recentRoutes: snapshot.recentRoutes,
      },
      note: "Protection des quotas active : aucun appel IA automatique en arrière-plan. Si jusqu'à 5 moteurs tombent en panne, l'unique moteur sain restant assure la continuité de tous les rôles texte.",
    });
  });

  router.post('/api/admin/ai-diagnostics/alerts/ack', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !hasAdminPermission(claims, 'manage_security')) {
      return res.status(403).json({ success: false, error: "Accès réservé à l'administration sécurité." });
    }
    const alertId = cleanString(req.body?.alertId, 80, 'all') || 'all';
    const count = acknowledgeAdminAiAlert(alertId === 'all' ? 'all' : alertId);
    return res.json({
      success: true,
      acknowledgedCount: count,
      unreadAlertsCount: getAdminAiAlerts().filter((a) => !a.acknowledged).length,
    });
  });

  router.post('/api/admin/ai-diagnostics/toggle-provider', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !hasAdminPermission(claims, 'manage_security')) {
      return res.status(403).json({ success: false, error: 'Accès réservé au Super Administrateur.' });
    }
    const provider = cleanString(req.body?.provider, 32, '') as AiProviderId;
    const allowed = new Set<AiProviderId>(['gemini', 'openrouter', 'deepseek', 'openai', 'groq', 'deepinfra']);
    if (!allowed.has(provider)) {
      return res.status(400).json({ success: false, error: 'Fournisseur IA inconnu.' });
    }
    if (provider === 'gemini') {
      return res.status(400).json({
        success: false,
        error: "Gemini est l'orchestrateur central et ne peut pas être écarté du routage.",
      });
    }
    const disabled = Boolean(req.body?.disabled);
    setProviderDisabled(provider, disabled);
    const store = storeManager.getState();
    store.adminGovernance.auditLogs.unshift({
      id: crypto.randomUUID(),
      actorEmail: claims.email,
      actorRole: resolveAdminRole(claims) || 'super_admin',
      action: disabled ? 'ai_provider_excluded' : 'ai_provider_restored',
      target: provider,
      nextValue: disabled ? 'disabled' : 'active',
      reason: disabled
        ? "Moteur écarté du routage automatique par l'administrateur."
        : 'Moteur réintégré dans le routage automatique.',
      result: 'success',
      createdAtIso: new Date().toISOString(),
    });
    store.adminGovernance.auditLogs = store.adminGovernance.auditLogs.slice(0, 500);
    await storeManager.enqueueSave();
    return res.json({ success: true, provider, disabled: isProviderDisabled(provider) });
  });

  router.post('/api/admin/ai-diagnostics/set-model', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !hasAdminPermission(claims, 'manage_security')) {
      return res.status(403).json({ success: false, error: 'Accès réservé au Super Administrateur.' });
    }
    const allowedProviders = new Set<AiProviderId>([
      'gemini',
      'openrouter',
      'deepseek',
      'openai',
      'groq',
      'deepinfra',
    ]);
    const provider = cleanString(req.body?.provider, 32, '') as AiProviderId;
    const model = cleanString(req.body?.model, 160, '');
    if (!allowedProviders.has(provider)) {
      return res.status(400).json({ success: false, error: 'Fournisseur IA inconnu.' });
    }
    if (!model || !/^[a-zA-Z0-9._:/-]+$/.test(model)) {
      return res.status(400).json({ success: false, error: 'Identifiant de modèle invalide.' });
    }
    if (provider === 'gemini' && model !== 'auto' && !isAllowedGeminiTextModel(model)) {
      return res.status(400).json({
        success: false,
        error: 'Modèle Gemini obsolète ou incompatible texte (utilisez auto ou un modèle Gemini actif).',
      });
    }
    const previousModel = getProviderModelOverride(provider) || getAiProviderConfig(provider).model;
    const updatedModel = setProviderModelOverride(provider, model);
    const store = storeManager.getState();
    store.adminGovernance.auditLogs.unshift({
      id: crypto.randomUUID(),
      actorEmail: claims.email,
      actorRole: resolveAdminRole(claims) || 'super_admin',
      action: 'ai_provider_model_changed',
      target: provider,
      previousValue: previousModel,
      nextValue: updatedModel,
      reason: `Changement manuel du modèle (${provider}) depuis le panneau d'administration.`,
      result: 'success',
      createdAtIso: new Date().toISOString(),
    });
    store.adminGovernance.auditLogs = store.adminGovernance.auditLogs.slice(0, 500);
    await storeManager.enqueueSave();
    return res.json({
      success: true,
      provider,
      previousModel,
      model: updatedModel,
      availableModels: getProviderAvailableModels(provider),
    });
  });

  router.post('/api/admin/ai-diagnostics/test', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !hasAdminPermission(claims, 'manage_security')) {
      return res.status(403).json({
        success: false,
        error: "Accès réservé au Super Administrateur ou à l'équipe Sécurité & IT autorisée.",
      });
    }

    const allProviders: AiProviderId[] = ['gemini', 'openrouter', 'deepseek', 'openai', 'groq', 'deepinfra'];
    const requested = Array.isArray(req.body?.providers) ? req.body.providers : allProviders;
    const allowed = new Set<AiProviderId>(allProviders);
    const selected: AiProviderId[] = Array.from(
      new Set(
        requested.filter((p: unknown): p is AiProviderId => typeof p === 'string' && allowed.has(p as AiProviderId))
      )
    );
    if (selected.length === 0) {
      return res.status(400).json({ success: false, error: 'Aucun fournisseur valide sélectionné.' });
    }

    const results = await Promise.all(selected.map((provider) => testAiProvider(provider)));
    for (const r of results) {
      if (r.status === 'operational') {
        recordProviderSuccess({
          provider: r.provider,
          configured: r.configured,
          model: r.model,
          resolvedModel: r.resolvedModel,
          latencyMs: r.latencyMs ?? 0,
          httpStatus: r.httpStatus,
          modelAccessible: r.modelAccessible,
          source: 'manual_test',
        });
      } else if (r.configured) {
        notifyMotherAiAsync(
          recordProviderFailure({
            provider: r.provider,
            configured: r.configured,
            model: r.model,
            latencyMs: r.latencyMs ?? 0,
            errorCode: r.errorCode || 'UPSTREAM_ERROR',
            errorMessage: r.errorMessage || 'Échec du test fournisseur.',
            httpStatus: r.httpStatus,
            modelAccessible: r.modelAccessible,
            source: 'manual_test',
          })
        );
      }
    }
    const store = storeManager.getState();
    store.adminGovernance.auditLogs.unshift({
      id: crypto.randomUUID(),
      actorEmail: claims.email,
      actorRole: resolveAdminRole(claims) || 'super_admin',
      action: 'ai_provider_diagnostic',
      target: selected.length === 6 ? 'all_ai_providers' : selected.join(','),
      nextValue: JSON.stringify(results),
      reason: 'Test de connectivité réel des fournisseurs IA AEHS.',
      result: results.every((r) => r.status === 'operational') ? 'success' : 'denied',
      createdAtIso: new Date().toISOString(),
    });
    store.adminGovernance.auditLogs = store.adminGovernance.auditLogs.slice(0, 500);
    await storeManager.enqueueSave();

    return res.json({
      success: true,
      results,
      testedCount: results.length,
      operationalCount: results.filter((r) => r.status === 'operational').length,
    });
  });

  return router;
}
