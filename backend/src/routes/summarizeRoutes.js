import { Router } from 'express';
import { summarizeTraditional } from '../services/traditionalSummarizer.js';
import { summarizeWithAI } from '../services/aiSummarizer.js';

/**
 * Computes lexical overlap (Jaccard %) between two summary strings for side-by-side comparison.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function computeLexicalOverlapPercent(a, b) {
  const wordsA = new Set((a.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []));
  const wordsB = new Set((b.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let intersection = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) intersection += 1;
  }
  const union = wordsA.size + wordsB.size - intersection;
  return union === 0 ? 0 : Number(((intersection / union) * 100).toFixed(1));
}

export function createSummarizeRouter(deps = {}) {
  const router = Router();
  const runTraditional = deps.summarizeTraditional || summarizeTraditional;
  const runAI = deps.summarizeWithAI || summarizeWithAI;

  router.post('/traditional', (req, res, next) => {
    try {
      const { text, maxSentences } = req.body || {};
      const result = runTraditional(text, { maxSentences });
      res.json({ ok: true, data: result });
    } catch (error) {
      next(error);
    }
  });

  router.post('/ai', async (req, res, next) => {
    try {
      const { text, maxSentences, requireLiveApi, forceDemoFallback } = req.body || {};
      const result = await runAI(text, {
        maxSentences,
        requireLiveApi: Boolean(requireLiveApi),
        forceDemoFallback: Boolean(forceDemoFallback),
        fetchImpl: deps.fetchImpl,
        configOverride: deps.configOverride
      });
      res.json({ ok: true, data: result });
    } catch (error) {
      next(error);
    }
  });

  router.post('/compare', async (req, res, next) => {
    try {
      const { text, maxSentences, forceDemoFallback } = req.body || {};
      const traditional = runTraditional(text, { maxSentences });
      const ai = await runAI(text, {
        maxSentences,
        forceDemoFallback: Boolean(forceDemoFallback),
        fetchImpl: deps.fetchImpl,
        configOverride: deps.configOverride
      });

      const lexicalOverlapPercent = computeLexicalOverlapPercent(traditional.summary, ai.summary);
      const processingTimeDiffMs = Number(
        (ai.metrics.processingTimeMs - traditional.metrics.processingTimeMs).toFixed(3)
      );
      const wordCountDiff = ai.metrics.summaryWordCount - traditional.metrics.summaryWordCount;

      res.json({
        ok: true,
        data: {
          traditional,
          ai,
          comparison: {
            lexicalOverlapPercent,
            processingTimeDiffMs,
            wordCountDiff,
            fasterMethod:
              traditional.metrics.processingTimeMs <= ai.metrics.processingTimeMs
                ? 'traditional'
                : 'ai',
            aiIsDemoFallback: ai.isDemoFallback
          }
        }
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
