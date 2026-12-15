import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { summarizeTraditional } from '../backend/src/services/traditionalSummarizer.js';
import { summarizeWithAI } from '../backend/src/services/aiSummarizer.js';

const TEST_CASES = [
  {
    name: 'Normal technical paragraph',
    text:
      'Productivity metrics in software engineering must measure quality alongside speed. ' +
      'Writing code rapidly does not help if reviewers spend hours fixing hidden regressions. ' +
      'Rule-based algorithms provide predictable behavior without external dependencies. ' +
      'AI assistants accelerate initial scaffolding but still require rigorous verification.',
    maxSentences: 2
  },
  {
    name: 'Very short input',
    text: 'Brief status update.',
    maxSentences: 3
  },
  {
    name: 'Special characters and numbers',
    text:
      'Release v2.4.1 achieved 99.95% uptime across 120 nodes! ' +
      'Special tokens like @team, #benchmark, and €45.50 parsed properly. ' +
      'However, timeout thresholds (500ms) remain critical under heavy load.',
    maxSentences: 2
  },
  {
    name: 'Long text input',
    text:
      'Benchmarking requires consistent datasets, reproducible environments, and objective scoring criteria. ' +
      'Every implementation should be tested on identical boundary cases before drawing conclusions. '.repeat(25),
    maxSentences: 3
  }
];

describe('Traditional vs AI Summarizer Side-by-Side Comparison Suite', () => {
  for (const tc of TEST_CASES) {
    it(`produces comparable output schema for: ${tc.name}`, async () => {
      const trad = summarizeTraditional(tc.text, { maxSentences: tc.maxSentences });
      const aiDemo = await summarizeWithAI(tc.text, {
        maxSentences: tc.maxSentences,
        configOverride: { aiApiKey: '' }
      });

      assert.equal(trad.metrics.inputWordCount, aiDemo.metrics.inputWordCount);
      assert.equal(trad.metrics.inputCharCount, aiDemo.metrics.inputCharCount);
      assert.ok(trad.summary.length > 0);
      assert.ok(aiDemo.summary.length > 0);
      assert.equal(typeof trad.metrics.compressionRatio, 'number');
      assert.equal(typeof aiDemo.metrics.compressionRatio, 'number');
    });
  }
});
