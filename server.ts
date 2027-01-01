import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { envValidationReport } from './server/config/env.ts';
import { applySecurityHeaders } from './server/middleware/securityHeaders.ts';
import { apiObservabilityMiddleware } from './server/middleware/observability.ts';
import { checkAiRateLimit } from './server/middleware/rateLimit.ts';
import { mountProductionStatic, mountViteOrStaticFallback } from './server/middleware/staticAssets.ts';
import { aehsResponseCache } from './server/services/aiCache.ts';
import { cleanString } from './server/services/sharedUtils.ts';
import { storeManager } from './server/services/storeInstance.ts';
import {
  appendAuditLog,
  FOUNDER_ALLOWLIST,
  SUPER_ADMIN_ALLOWLIST,
  verifyFirebaseIdToken,
} from './server/services/firebaseAuth.ts';
import { runGeminiInteraction } from './server/providers/gemini.ts';
import { runMultiProviderChat, startAiHealthMonitor } from './server/providers/orchestrator.ts';
import { type InteractionJsonSchema } from './server/providers/shared.ts';
import { createHealthRouter } from './server/routes/health.ts';
import { createAiDiagnosticsRouter } from './server/routes/aiDiagnostics.ts';
import { createAiLearningRouter } from './server/routes/aiLearningRoutes.ts';
import { createEconomyAdminRouter } from './server/routes/economyAdminRoutes.ts';
import { createExamsAndOpsRouter } from './server/routes/examsAndOpsRoutes.ts';
import { createMasterRouter } from './server/masterRoutes.ts';
import { createIntegrationsRouter } from './server/integrationsRoutes.ts';
import { createBusinessAcademyRouter } from './server/businessAcademyRoutes.ts';
import { createIntegratedLearningRouter } from './server/routes/integratedLearningRoutes.ts';
import { createSocialRouter } from './server/routes/socialRoutes.ts';
import { createStudioGovernanceRouter } from './server/routes/studioGovernanceRoutes.ts';

dotenv.config({ override: false });
void envValidationReport;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));
applySecurityHeaders(app);
app.use(express.static(path.resolve(__dirname, 'public')));

app.get(['/AEHS_Guide_Deploiement_Complet.pdf', '/api/download-guide-pdf'], (_req, res) => {
  const pdfPath = path.resolve(__dirname, 'public', 'AEHS_Guide_Deploiement_Complet.pdf');
  if (fs.existsSync(pdfPath)) {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="AEHS_Guide_Deploiement_Complet.pdf"');
    return res.sendFile(pdfPath);
  }
  return res.status(404).json({ success: false, error: 'Fichier PDF non trouvé sur le serveur.' });
});

app.use('/api', apiObservabilityMiddleware);

app.use(createHealthRouter());
app.use(createAiDiagnosticsRouter());
app.use(createAiLearningRouter());
app.use(createEconomyAdminRouter());
app.use(createExamsAndOpsRouter());
app.use(createIntegratedLearningRouter());
app.use(createSocialRouter());
app.use(createStudioGovernanceRouter());

app.use(
  createMasterRouter({
    storeManager,
    superAdminAllowlist: SUPER_ADMIN_ALLOWLIST,
    founderAllowlist: FOUNDER_ALLOWLIST,
    verifyFirebaseIdToken,
    cleanString: (val: unknown, maxLen = 200, fallback = '') => cleanString(val, maxLen, fallback),
    checkAiRateLimit,
    runGeminiInteraction: (opts) =>
      runGeminiInteraction({
        input: opts.input as string | Record<string, unknown>[],
        systemInstruction: opts.systemInstruction,
        thinkingLevel: opts.thinkingLevel,
        jsonSchema: opts.jsonSchema as InteractionJsonSchema | undefined,
      }),
    appendAuditLog,
  })
);
app.use(
  createIntegrationsRouter({
    checkAiRateLimit,
    cleanString: (val: unknown, maxLen = 200, fallback = '') => cleanString(val, maxLen, fallback),
  })
);
app.use(
  createBusinessAcademyRouter({
    checkAiRateLimit,
    cleanString: (val: unknown, maxLen = 200, fallback = '') => cleanString(val, maxLen, fallback),
    runGeminiInteraction: async (opts) => {
      const r = await runMultiProviderChat({
        prompt: opts.input,
        systemInstruction: opts.systemInstruction,
        thinkingLevel: opts.thinkingLevel,
        role: opts.role || 'deep_reasoning',
        feature: opts.feature || 'business_academy',
        centralGeminiAlign: false,
      });
      return { text: r.text, provider: r.provider, model: r.model, singleSurvivorMode: Boolean(r.singleSurvivorMode) };
    },
    getCachedOrCompute: (opts) => aehsResponseCache.getOrCompute(opts),
  })
);

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';
  const port = process.env.PORT || 3000;
  const distIndex = path.resolve(__dirname, 'dist', 'index.html');
  const hasDist = fs.existsSync(distIndex);
  const httpServer = http.createServer(app);

  app.use('/api', (_req, res) => {
    res.status(404).json({ success: false, error: 'Route API introuvable sur le serveur AEHS.' });
  });

  if (!isProduction || !hasDist) {
    await mountViteOrStaticFallback(app, httpServer, __dirname, distIndex, hasDist);
  } else {
    mountProductionStatic(app, __dirname, distIndex);
  }

  httpServer.listen(Number(port), '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${port}`);
    startAiHealthMonitor();
  });
}

startServer();
