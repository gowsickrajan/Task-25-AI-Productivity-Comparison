import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { summarizeTraditional } from '../backend/src/services/traditionalSummarizer.js';
import { ValidationError } from '../backend/src/utils/validation.js';
import { splitSentences } from '../backend/src/utils/textMetrics.js';

const SAMPLE_ARTICLE = [
  'Artificial intelligence tools are transforming how software teams write, review, and maintain production applications.',
  'Proponents argue that AI code assistants accelerate boilerplate generation and reduce repetitive syntax errors.',
  'However, empirical studies show that generated code can introduce subtle edge-case bugs and security flaws if left unreviewed.',
  'Dr. Elena Vance noted that engineering productivity depends on debugging time, testing rigor, and long-term maintainability.',
  'In a 2025 benchmark of 40 teams, initial coding speed improved by 22%, while code review overhead increased by 14%.',
  'Therefore, measuring software productivity honestly requires tracking defects discovered during testing alongside raw coding hours.'
].join(' ');

describe('Traditional / Rule-Based Summarizer', () => {
  it('summarizes normal multi-sentence text and returns transparent metrics', () => {
    const result = summarizeTraditional(SAMPLE_ARTICLE, { maxSentences: 3 });
    assert.equal(result.method, 'traditional');
    assert.equal(result.mode, 'rule_based_extractive');
    assert.ok(result.summary.length > 0);
    assert.equal(result.selectedSentences.length, 3);
    assert.ok(result.metrics.processingTimeMs >= 0);
    assert.ok(result.metrics.inputWordCount > result.metrics.summaryWordCount);
    assert.ok(result.transparency.topKeywords.length > 0);
    assert.equal(result.transparency.sentenceScores.length, 6);
  });

  it('rejects empty string and whitespace-only input with ValidationError', () => {
    assert.throws(() => summarizeTraditional(''), (err) => err instanceof ValidationError && err.code === 'EMPTY_INPUT');
    assert.throws(() => summarizeTraditional('   \n\t  '), (err) => err instanceof ValidationError && err.code === 'EMPTY_INPUT');
  });

  it('rejects non-string or symbol-only invalid input', () => {
    assert.throws(() => summarizeTraditional(null), (err) => err instanceof ValidationError && err.code === 'INVALID_TEXT_TYPE');
    assert.throws(() => summarizeTraditional(12345), (err) => err instanceof ValidationError && err.code === 'INVALID_TEXT_TYPE');
    assert.throws(() => summarizeTraditional('!!! ??? --- ...'), (err) => err instanceof ValidationError && err.code === 'NO_READABLE_CONTENT');
  });

  it('rejects invalid maxSentences values', () => {
    assert.throws(() => summarizeTraditional(SAMPLE_ARTICLE, { maxSentences: 0 }), (err) => err instanceof ValidationError && err.code === 'INVALID_MAX_SENTENCES');
    assert.throws(() => summarizeTraditional(SAMPLE_ARTICLE, { maxSentences: 25 }), (err) => err instanceof ValidationError && err.code === 'INVALID_MAX_SENTENCES');
    assert.throws(() => summarizeTraditional(SAMPLE_ARTICLE, { maxSentences: 'abc' }), (err) => err instanceof ValidationError && err.code === 'INVALID_MAX_SENTENCES');
  });

  it('handles very short single-word and single-sentence input gracefully', () => {
    const oneWord = summarizeTraditional('Hello', { maxSentences: 3 });
    assert.equal(oneWord.summary, 'Hello');
    assert.equal(oneWord.metrics.inputWordCount, 1);
    assert.equal(oneWord.metrics.totalSentences, 1);

    const oneSentence = summarizeTraditional('Short test sentence.');
    assert.equal(oneSentence.summary, 'Short test sentence.');
    assert.equal(oneSentence.metrics.selectedSentenceCount, 1);
  });

  it('handles long text input efficiently and rejects oversized input (>50,000 chars)', () => {
    const sentence = 'Software engineering requires careful testing, documentation, and verification across modules. ';
    const longText = sentence.repeat(120); // ~11,000 chars
    const result = summarizeTraditional(longText, { maxSentences: 3 });
    assert.ok(result.summary.length > 0);
    assert.equal(result.metrics.selectedSentenceCount, 3);
    assert.ok(result.metrics.processingTimeMs < 1000);

    const oversized = 'a '.repeat(30000);
    assert.throws(() => summarizeTraditional(oversized), (err) => err instanceof ValidationError && err.code === 'INPUT_TOO_LONG');
  });

  it('handles special characters, Unicode, emojis, URLs, and abbreviations', () => {
    const specialText = [
      'Dr. Smith visited https://example.com/v1.2?test=1&ok=true to inspect the 99.5% uptime report!',
      'Café metrics & résumé parsing worked cleanly 🚀 despite weird symbols (#1 @dev $100).',
      'What happens next? Wait... let us check the final result in U.S.A. logs.'
    ].join(' ');
    const sentences = splitSentences(specialText);
    assert.equal(sentences.length, 4);
    const result = summarizeTraditional(specialText, { maxSentences: 2 });
    assert.equal(result.selectedSentences.length, 2);
    assert.ok(result.summary.includes('Dr. Smith') || result.summary.includes('Café') || result.summary.includes('U.S.A.'));
  });
});
