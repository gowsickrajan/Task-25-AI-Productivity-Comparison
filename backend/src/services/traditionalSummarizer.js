import { performance } from 'node:perf_hooks';
import { validateSummarizationInput } from '../utils/validation.js';
import { countCharacters, countWords, splitSentences } from '../utils/textMetrics.js';

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
  'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below',
  'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing',
  'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have',
  'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just', 'me', 'more',
  'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once',
  'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same',
  'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs',
  'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
  'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when',
  'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'would', 'you',
  'your', 'yours', 'yourself', 'yourselves'
]);

const CUE_WORDS = new Set([
  'important', 'importantly', 'significant', 'significantly', 'conclusion', 'conclude',
  'summary', 'summarize', 'result', 'results', 'therefore', 'however', 'key',
  'primary', 'essential', 'critical', 'finding', 'findings', 'overall', 'evidence',
  'demonstrate', 'demonstrates', 'shows', 'recommend', 'objective', 'impact'
]);

/**
 * Extracts normalized content words from text, removing stopwords.
 * @param {string} text
 * @returns {string[]}
 */
function tokenizeContentWords(text) {
  const matches = text.toLowerCase().match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || [];
  return matches.filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

/**
 * Computes Jaccard similarity between two word sets to reduce redundant sentence selection.
 * @param {Set<string>} setA
 * @param {Set<string>} setB
 * @returns {number}
 */
function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Summarizes text using a transparent, deterministic rule-based extractive algorithm
 * (Term Frequency + Position + Cue-Word + Length Normalization + Redundancy Penalty).
 * Works completely offline without any external AI APIs.
 *
 * @param {unknown} rawText
 * @param {{ maxSentences?: unknown }} [options]
 */
export function summarizeTraditional(rawText, options = {}) {
  const startMs = performance.now();
  const { text, maxSentences } = validateSummarizationInput(rawText, options);

  const sentences = splitSentences(text);
  const inputWordCount = countWords(text);
  const inputCharCount = countCharacters(text);

  // Build global normalized term-frequency map across the document
  const docTokens = tokenizeContentWords(text);
  const freqMap = new Map();
  for (const token of docTokens) {
    freqMap.set(token, (freqMap.get(token) || 0) + 1);
  }

  let maxFreq = 1;
  for (const count of freqMap.values()) {
    if (count > maxFreq) maxFreq = count;
  }
  const normalizedFreq = new Map();
  for (const [word, count] of freqMap.entries()) {
    normalizedFreq.set(word, count / maxFreq);
  }

  const topKeywords = [...freqMap.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([word, count]) => ({ word, count }));

  // Handle single-sentence or very short text gracefully
  if (sentences.length <= maxSentences) {
    const summary = sentences.join(' ');
    const processingTimeMs = Number((performance.now() - startMs).toFixed(3));
    const summaryWordCount = countWords(summary);
    const summaryCharCount = countCharacters(summary);

    return {
      method: 'traditional',
      mode: 'rule_based_extractive',
      algorithm: 'TF + Position + Cue-Word + Length Normalization',
      summary,
      selectedSentences: sentences,
      metrics: {
        processingTimeMs,
        inputWordCount,
        inputCharCount,
        summaryWordCount,
        summaryCharCount,
        compressionRatio: inputWordCount > 0 ? Number((summaryWordCount / inputWordCount).toFixed(3)) : 1,
        totalSentences: sentences.length,
        selectedSentenceCount: sentences.length
      },
      transparency: {
        topKeywords,
        sentenceScores: sentences.map((sentence, index) => ({
          index,
          score: 1,
          selected: true,
          preview: sentence.slice(0, 90)
        }))
      }
    };
  }

  // Score each sentence transparently
  const scored = sentences.map((sentence, index) => {
    const tokens = tokenizeContentWords(sentence);
    const uniqueTokens = new Set(tokens);

    // 1. Term-frequency density score
    const tfSum = tokens.reduce((acc, token) => acc + (normalizedFreq.get(token) || 0), 0);
    const tfScore = tokens.length > 0 ? tfSum / Math.sqrt(tokens.length) : 0;

    // 2. Positional score (lead and closing sentences carry higher structural importance)
    let positionScore = 0;
    if (index === 0) {
      positionScore = 0.35;
    } else if (index === sentences.length - 1) {
      positionScore = 0.2;
    } else if (index < Math.ceil(sentences.length * 0.25)) {
      positionScore = 0.15;
    }

    // 3. Cue-word & numeric evidence heuristic
    let cueCount = 0;
    for (const token of uniqueTokens) {
      if (CUE_WORDS.has(token)) cueCount += 1;
    }
    const hasNumericFact = /\b\d+(?:\.\d+)?%?\b/.test(sentence) ? 0.1 : 0;
    const cueScore = Math.min(0.3, cueCount * 0.1) + hasNumericFact;

    // 4. Length sanity factor (avoid selecting tiny fragments like "Yes." or "See below.")
    const wordCount = countWords(sentence);
    const lengthFactor = wordCount < 5 ? 0.45 : wordCount > 45 ? 0.85 : 1.0;

    const totalScore = Number(((tfScore + positionScore + cueScore) * lengthFactor).toFixed(4));

    return {
      index,
      sentence,
      uniqueTokens,
      baseScore: totalScore
    };
  });

  // Greedy MMR-style selection to pick high-scoring yet non-redundant sentences
  const selected = [];
  const remaining = [...scored];

  while (selected.length < maxSentences && remaining.length > 0) {
    let bestIdx = 0;
    let bestAdjustedScore = -Infinity;

    for (let i = 0; i < remaining.length; i += 1) {
      const candidate = remaining[i];
      let maxSim = 0;
      for (const picked of selected) {
        const sim = jaccardSimilarity(candidate.uniqueTokens, picked.uniqueTokens);
        if (sim > maxSim) maxSim = sim;
      }
      const adjustedScore = candidate.baseScore - maxSim * 0.45;
      if (adjustedScore > bestAdjustedScore) {
        bestAdjustedScore = adjustedScore;
        bestIdx = i;
      }
    }

    selected.push(remaining[bestIdx]);
    remaining.splice(bestIdx, 1);
  }

  // Preserve original narrative order in final summary
  selected.sort((a, b) => a.index - b.index);
  const selectedIndices = new Set(selected.map((s) => s.index));
  const selectedSentences = selected.map((s) => s.sentence);
  const summary = selectedSentences.join(' ');

  const processingTimeMs = Number((performance.now() - startMs).toFixed(3));
  const summaryWordCount = countWords(summary);
  const summaryCharCount = countCharacters(summary);

  return {
    method: 'traditional',
    mode: 'rule_based_extractive',
    algorithm: 'TF + Position + Cue-Word + MMR Redundancy Penalty',
    summary,
    selectedSentences,
    metrics: {
      processingTimeMs,
      inputWordCount,
      inputCharCount,
      summaryWordCount,
      summaryCharCount,
      compressionRatio: inputWordCount > 0 ? Number((summaryWordCount / inputWordCount).toFixed(3)) : 1,
      totalSentences: sentences.length,
      selectedSentenceCount: selected.length
    },
    transparency: {
      topKeywords,
      sentenceScores: scored.map((item) => ({
        index: item.index,
        score: item.baseScore,
        selected: selectedIndices.has(item.index),
        preview: item.sentence.length > 90 ? `${item.sentence.slice(0, 87)}...` : item.sentence
      }))
    }
  };
}
