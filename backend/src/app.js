import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getConfig, isValidConfiguredApiKey } from './config/env.js';
import { createSummarizeRouter } from './routes/summarizeRoutes.js';
import { createMetricsRouter } from './routes/metricsRoutes.js';
import { ValidationError } from './utils/validation.js';
import { AiServiceError } from './services/aiSummarizer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDir = path.resolve(__dirname, '..', '..', 'frontend');

export function createApp(deps = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req, res) => {
    const config = deps.configOverride ? { ...getConfig(), ...deps.configOverride } : getConfig();
    const hasValidKey = isValidConfiguredApiKey(config.aiApiKey);
    res.json({
      ok: true,
      status: 'healthy',
      aiConfigured: hasValidKey,
      aiMode: hasValidKey ? 'live_ai_api' : 'demo_fallback',
      aiModel: hasValidKey ? config.aiModel : 'demo-fallback-local',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/summarize', createSummarizeRouter(deps));
  app.use('/api/metrics', createMetricsRouter(deps.metricsFilePath));

  // Explicit JSON 404 for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({
      ok: false,
      error: {
        code: 'API_ROUTE_NOT_FOUND',
        message: 'Requested API endpoint does not exist.'
      }
    });
  });

  // Serve static frontend assets
  app.use(express.static(frontendDir));

  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendDir, 'index.html'));
  });

  // Centralized error handler (never leaks secrets or raw stack traces)
  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({
        ok: false,
        error: {
          code: 'INVALID_JSON_BODY',
          message: 'Request body must be valid JSON.'
        }
      });
    }

    if (err instanceof ValidationError || err instanceof AiServiceError) {
      return res.status(err.statusCode).json({
        ok: false,
        error: {
          code: err.code,
          message: err.message
        }
      });
    }

    return res.status(500).json({
      ok: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected server error occurred.'
      }
    });
  });

  return app;
}
