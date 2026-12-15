import { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultMetricsPath = path.resolve(__dirname, '..', '..', '..', 'data', 'benchmark-metrics.json');

export function createMetricsRouter(metricsFilePath = defaultMetricsPath) {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const raw = await fs.readFile(metricsFilePath, 'utf8');
      const parsed = JSON.parse(raw);
      res.json({ ok: true, data: parsed });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
