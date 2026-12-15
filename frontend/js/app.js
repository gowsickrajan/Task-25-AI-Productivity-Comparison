import {
  fetchHealth,
  fetchBenchmarkMetrics,
  runTraditionalSummary,
  runAiSummary,
  runCompareBoth
} from './api.js';
import { renderGroupedBarChart } from './charts.js';

const SAMPLE_ARTICLE = [
  'Software engineering teams increasingly adopt AI coding assistants to speed up initial feature development.',
  'However, honest productivity measurement requires looking beyond initial code generation speed.',
  'Teams must also measure debugging effort, defects discovered during later testing, and long-term code maintainability.',
  'In contrast, traditional rule-based implementations execute deterministically with zero external API latency or billing cost.',
  'External AI APIs can produce fluent abstractive summaries when configured, yet introduce network timeouts, rate limits, and response validation risks.',
  'Therefore, combining objective test coverage, bug logs, and side-by-side runtime checks provides the clearest engineering evaluation.'
].join(' ');

const state = {
  lastTraditional: null,
  lastAi: null
};

const el = {
  apiStatusPill: document.getElementById('api-status-pill'),
  apiStatusText: document.getElementById('api-status-text'),
  aiModeBadge: document.getElementById('ai-mode-badge'),
  aiDemoBanner: document.getElementById('ai-demo-banner'),
  maxSentences: document.getElementById('shared-max-sentences'),
  btnLoadSample: document.getElementById('btn-load-sample'),
  btnSyncInputs: document.getElementById('btn-sync-inputs'),
  btnCompareBoth: document.getElementById('btn-compare-both'),
  btnResetAll: document.getElementById('btn-reset-all'),

  tradInput: document.getElementById('trad-input'),
  tradInputWords: document.getElementById('trad-input-words'),
  tradInputChars: document.getElementById('trad-input-chars'),
  btnTradSummarize: document.getElementById('btn-trad-summarize'),
  btnTradClear: document.getElementById('btn-trad-clear'),
  tradError: document.getElementById('trad-error'),
  tradOutput: document.getElementById('trad-output'),
  tradTime: document.getElementById('trad-time'),
  tradOutWords: document.getElementById('trad-out-words'),
  tradOutChars: document.getElementById('trad-out-chars'),
  tradMeta: document.getElementById('trad-meta'),

  aiInput: document.getElementById('ai-input'),
  aiInputWords: document.getElementById('ai-input-words'),
  aiInputChars: document.getElementById('ai-input-chars'),
  aiRequireLive: document.getElementById('ai-require-live'),
  btnAiSummarize: document.getElementById('btn-ai-summarize'),
  btnAiClear: document.getElementById('btn-ai-clear'),
  aiError: document.getElementById('ai-error'),
  aiOutput: document.getElementById('ai-output'),
  aiTime: document.getElementById('ai-time'),
  aiOutWords: document.getElementById('ai-out-words'),
  aiOutChars: document.getElementById('ai-out-chars'),
  aiMeta: document.getElementById('ai-meta'),

  comparisonEmpty: document.getElementById('comparison-empty'),
  comparisonResults: document.getElementById('comparison-results'),
  cmpTradTime: document.getElementById('cmp-trad-time'),
  cmpAiTime: document.getElementById('cmp-ai-time'),
  cmpOverlap: document.getElementById('cmp-overlap'),
  cmpAiMode: document.getElementById('cmp-ai-mode'),
  cmpTableBody: document.getElementById('cmp-table-body'),

  metricsSessionDate: document.getElementById('metrics-session-date'),
  devKpiGrid: document.getElementById('dev-kpi-grid'),
  chartDevTime: document.getElementById('chart-dev-time'),
  chartBugs: document.getElementById('chart-bugs'),
  chartQuality: document.getElementById('chart-quality'),
  methodologyLimitations: document.getElementById('methodology-limitations')
};

function countWordsClient(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function updateInputCounters(textarea, wordsEl, charsEl) {
  const val = textarea.value;
  wordsEl.textContent = `${countWordsClient(val)} words`;
  charsEl.textContent = `${val.length} chars`;
}

function showError(container, message) {
  container.textContent = message;
  container.classList.remove('hidden');
}

function clearError(container) {
  container.textContent = '';
  container.classList.add('hidden');
}

function renderTraditionalResult(data) {
  state.lastTraditional = data;
  clearError(el.tradError);
  el.tradOutput.classList.remove('placeholder-text');
  el.tradOutput.textContent = data.summary;
  el.tradTime.textContent = `Time: ${data.metrics.processingTimeMs} ms`;
  el.tradOutWords.textContent = `${data.metrics.summaryWordCount} words`;
  el.tradOutChars.textContent = `${data.metrics.summaryCharCount} chars`;

  const keywords = (data.transparency?.topKeywords || [])
    .map((k) => `${k.word} (${k.count})`)
    .join(', ');

  el.tradMeta.innerHTML = '';
  const line1 = document.createElement('div');
  line1.textContent = `Algorithm: ${data.algorithm} · Compression: ${(data.metrics.compressionRatio * 100).toFixed(1)}% (${data.metrics.selectedSentenceCount}/${data.metrics.totalSentences} sentences)`;
  const line2 = document.createElement('div');
  line2.textContent = `Top Keywords: ${keywords || 'N/A'}`;
  el.tradMeta.append(line1, line2);
  el.tradMeta.classList.remove('hidden');
}

function renderAiResult(data) {
  state.lastAi = data;
  clearError(el.aiError);
  el.aiOutput.classList.remove('placeholder-text');
  el.aiOutput.textContent = data.summary;
  el.aiTime.textContent = `Time: ${data.metrics.processingTimeMs} ms`;
  el.aiOutWords.textContent = `${data.metrics.summaryWordCount} words`;
  el.aiOutChars.textContent = `${data.metrics.summaryCharCount} chars`;

  el.aiMeta.innerHTML = '';
  const line1 = document.createElement('div');
  line1.textContent = `Mode: ${data.isDemoFallback ? 'Demo Fallback (Local)' : 'Live AI API'} · Model: ${data.model} · Compression: ${(data.metrics.compressionRatio * 100).toFixed(1)}%`;
  const line2 = document.createElement('div');
  line2.textContent = data.notice;
  el.aiMeta.append(line1, line2);
  el.aiMeta.classList.remove('hidden');
}

function computeClientOverlap(a, b) {
  const wordsA = new Set((a.toLowerCase().match(/[a-z0-9]+/g) || []));
  const wordsB = new Set((b.toLowerCase().match(/[a-z0-9]+/g) || []));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let intersection = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) intersection += 1;
  }
  const union = wordsA.size + wordsB.size - intersection;
  return union === 0 ? 0 : Number(((intersection / union) * 100).toFixed(1));
}

function renderComparison(comparisonPayload = null) {
  const trad = comparisonPayload?.traditional || state.lastTraditional;
  const ai = comparisonPayload?.ai || state.lastAi;

  if (!trad || !ai) {
    el.comparisonEmpty.classList.remove('hidden');
    el.comparisonResults.classList.add('hidden');
    return;
  }

  const overlap = comparisonPayload?.comparison?.lexicalOverlapPercent ?? computeClientOverlap(trad.summary, ai.summary);
  const timeDiff = Number((ai.metrics.processingTimeMs - trad.metrics.processingTimeMs).toFixed(3));
  const wordDiff = ai.metrics.summaryWordCount - trad.metrics.summaryWordCount;

  el.cmpTradTime.textContent = `${trad.metrics.processingTimeMs} ms`;
  el.cmpAiTime.textContent = `${ai.metrics.processingTimeMs} ms`;
  el.cmpOverlap.textContent = `${overlap}%`;
  el.cmpAiMode.textContent = ai.isDemoFallback ? 'Demo Fallback' : `Live (${ai.model})`;

  const rows = [
    [
      'Execution Mode',
      'Rule-Based Extractive (Offline)',
      ai.isDemoFallback ? 'Demo Fallback (No API Key)' : `Live AI API (${ai.model})`,
      ai.isDemoFallback ? 'Not an AI model' : 'External LLM call'
    ],
    [
      'Runtime Processing Time',
      `${trad.metrics.processingTimeMs} ms`,
      `${ai.metrics.processingTimeMs} ms`,
      `${timeDiff >= 0 ? '+' : ''}${timeDiff} ms (AI vs Traditional)`
    ],
    [
      'Summary Word Count',
      `${trad.metrics.summaryWordCount} words`,
      `${ai.metrics.summaryWordCount} words`,
      `${wordDiff >= 0 ? '+' : ''}${wordDiff} words`
    ],
    [
      'Summary Character Count',
      `${trad.metrics.summaryCharCount} chars`,
      `${ai.metrics.summaryCharCount} chars`,
      `${ai.metrics.summaryCharCount - trad.metrics.summaryCharCount} chars`
    ],
    [
      'Compression Ratio',
      `${(trad.metrics.compressionRatio * 100).toFixed(1)}%`,
      `${(ai.metrics.compressionRatio * 100).toFixed(1)}%`,
      `${((ai.metrics.compressionRatio - trad.metrics.compressionRatio) * 100).toFixed(1)} pp`
    ]
  ];

  el.cmpTableBody.innerHTML = '';
  for (const row of rows) {
    const tr = document.createElement('tr');
    row.forEach((cell) => {
      const td = document.createElement('td');
      td.textContent = cell;
      tr.appendChild(td);
    });
    el.cmpTableBody.appendChild(tr);
  }

  el.comparisonEmpty.classList.add('hidden');
  el.comparisonResults.classList.remove('hidden');
}

function resetTraditionalPanel() {
  state.lastTraditional = null;
  el.tradInput.value = '';
  updateInputCounters(el.tradInput, el.tradInputWords, el.tradInputChars);
  clearError(el.tradError);
  el.tradOutput.textContent = 'No summary generated yet. Enter text above and click "Summarize (Traditional)".';
  el.tradOutput.classList.add('placeholder-text');
  el.tradTime.textContent = 'Time: —';
  el.tradOutWords.textContent = '0 words';
  el.tradOutChars.textContent = '0 chars';
  el.tradMeta.classList.add('hidden');
  renderComparison();
}

function resetAiPanel() {
  state.lastAi = null;
  el.aiInput.value = '';
  updateInputCounters(el.aiInput, el.aiInputWords, el.aiInputChars);
  clearError(el.aiError);
  el.aiOutput.textContent = 'No summary generated yet. Enter text above and click "Summarize (AI)".';
  el.aiOutput.classList.add('placeholder-text');
  el.aiTime.textContent = 'Time: —';
  el.aiOutWords.textContent = '0 words';
  el.aiOutChars.textContent = '0 chars';
  el.aiMeta.classList.add('hidden');
  renderComparison();
}

async function handleTraditionalSummarize() {
  clearError(el.tradError);
  el.btnTradSummarize.disabled = true;
  el.btnTradSummarize.textContent = 'Summarizing...';
  try {
    const data = await runTraditionalSummary(el.tradInput.value, Number(el.maxSentences.value));
    renderTraditionalResult(data);
    renderComparison();
  } catch (err) {
    showError(el.tradError, err.message);
  } finally {
    el.btnTradSummarize.disabled = false;
    el.btnTradSummarize.textContent = 'Summarize (Traditional)';
  }
}

async function handleAiSummarize() {
  clearError(el.aiError);
  el.btnAiSummarize.disabled = true;
  el.btnAiSummarize.textContent = 'Summarizing...';
  try {
    const data = await runAiSummary(
      el.aiInput.value,
      Number(el.maxSentences.value),
      el.aiRequireLive.checked
    );
    renderAiResult(data);
    renderComparison();
  } catch (err) {
    showError(el.aiError, err.message);
  } finally {
    el.btnAiSummarize.disabled = false;
    el.btnAiSummarize.textContent = 'Summarize (AI)';
  }
}

async function handleCompareBoth() {
  const sourceText = el.tradInput.value.trim() ? el.tradInput.value : el.aiInput.value;
  el.tradInput.value = sourceText;
  el.aiInput.value = sourceText;
  updateInputCounters(el.tradInput, el.tradInputWords, el.tradInputChars);
  updateInputCounters(el.aiInput, el.aiInputWords, el.aiInputChars);

  clearError(el.tradError);
  clearError(el.aiError);

  el.btnCompareBoth.disabled = true;
  el.btnCompareBoth.textContent = 'Comparing...';
  let tradSucceededThisRun = false;
  try {
    if (el.aiRequireLive.checked) {
      const trad = await runTraditionalSummary(sourceText, Number(el.maxSentences.value));
      renderTraditionalResult(trad);
      tradSucceededThisRun = true;
      const ai = await runAiSummary(sourceText, Number(el.maxSentences.value), true);
      renderAiResult(ai);
      renderComparison();
    } else {
      const payload = await runCompareBoth(sourceText, Number(el.maxSentences.value));
      renderTraditionalResult(payload.traditional);
      tradSucceededThisRun = true;
      renderAiResult(payload.ai);
      renderComparison(payload);
    }
  } catch (err) {
    showError(el.aiError, err.message);
    if (!tradSucceededThisRun) {
      showError(el.tradError, err.message);
    }
  } finally {
    el.btnCompareBoth.disabled = false;
    el.btnCompareBoth.textContent = 'Compare Both Side-by-Side';
  }
}

function renderProductivityDashboard(metrics) {
  el.metricsSessionDate.textContent = `Measured Session: ${metrics.measurementDate}`;

  const trad = metrics.features.traditional;
  const ai = metrics.features.ai;

  const kpis = [
    { label: 'Traditional Total Dev Time', value: `${trad.totalTimeSeconds}s` },
    { label: 'AI Feature Total Dev Time', value: `${ai.totalTimeSeconds}s` },
    { label: 'Bugs Discovered (Trad / AI)', value: `${trad.bugsDiscoveredLater} / ${ai.bugsDiscoveredLater}` },
    { label: 'Automated Tests Passing', value: `${metrics.testing.passedTests} / ${metrics.testing.totalTests}` }
  ];

  el.devKpiGrid.innerHTML = '';
  for (const item of kpis) {
    const card = document.createElement('div');
    card.className = 'kpi-card';
    const label = document.createElement('span');
    label.className = 'kpi-label';
    label.textContent = item.label;
    const val = document.createElement('strong');
    val.className = 'kpi-value';
    val.textContent = item.value;
    card.append(label, val);
    el.devKpiGrid.appendChild(card);
  }

  renderGroupedBarChart(el.chartDevTime, {
    categories: ['Active Coding', 'Debugging', 'Testing', 'Total'],
    unit: 's',
    series: [
      {
        name: 'Traditional (Rule-Based)',
        color: '#0f766e',
        values: [
          trad.activeCodingSeconds,
          trad.debuggingSeconds,
          trad.testingSeconds,
          trad.totalTimeSeconds
        ]
      },
      {
        name: 'AI-Powered Feature',
        color: '#2563eb',
        values: [
          ai.activeCodingSeconds,
          ai.debuggingSeconds,
          ai.testingSeconds,
          ai.totalTimeSeconds
        ]
      }
    ]
  });

  renderGroupedBarChart(el.chartBugs, {
    categories: ['During Dev', 'Later Testing', 'Total Fixed'],
    maxValue: Math.max(4, trad.bugsFixed + 2, ai.bugsFixed + 2),
    series: [
      {
        name: 'Traditional (Rule-Based)',
        color: '#0f766e',
        values: [trad.bugsDuringDevelopment, trad.bugsDiscoveredLater, trad.bugsFixed]
      },
      {
        name: 'AI-Powered Feature',
        color: '#2563eb',
        values: [ai.bugsDuringDevelopment, ai.bugsDiscoveredLater, ai.bugsFixed]
      }
    ]
  });

  const qualityCriteria = metrics.codeQuality.criteria.map((c) => c.label);
  renderGroupedBarChart(el.chartQuality, {
    categories: qualityCriteria,
    maxValue: 10,
    series: [
      {
        name: 'Traditional (Rule-Based)',
        color: '#0f766e',
        values: metrics.codeQuality.criteria.map((c) => c.traditionalScore)
      },
      {
        name: 'AI-Powered Feature',
        color: '#2563eb',
        values: metrics.codeQuality.criteria.map((c) => c.aiScore)
      }
    ]
  });

  el.methodologyLimitations.textContent = metrics.limitations;
}

async function init() {
  el.tradInput.addEventListener('input', () =>
    updateInputCounters(el.tradInput, el.tradInputWords, el.tradInputChars)
  );
  el.aiInput.addEventListener('input', () =>
    updateInputCounters(el.aiInput, el.aiInputWords, el.aiInputChars)
  );

  el.btnLoadSample.addEventListener('click', () => {
    el.tradInput.value = SAMPLE_ARTICLE;
    el.aiInput.value = SAMPLE_ARTICLE;
    updateInputCounters(el.tradInput, el.tradInputWords, el.tradInputChars);
    updateInputCounters(el.aiInput, el.aiInputWords, el.aiInputChars);
    clearError(el.tradError);
    clearError(el.aiError);
  });

  el.btnSyncInputs.addEventListener('click', () => {
    el.aiInput.value = el.tradInput.value;
    updateInputCounters(el.aiInput, el.aiInputWords, el.aiInputChars);
  });

  el.btnTradSummarize.addEventListener('click', handleTraditionalSummarize);
  el.btnAiSummarize.addEventListener('click', handleAiSummarize);
  el.btnCompareBoth.addEventListener('click', handleCompareBoth);
  el.btnTradClear.addEventListener('click', resetTraditionalPanel);
  el.btnAiClear.addEventListener('click', resetAiPanel);
  el.btnResetAll.addEventListener('click', () => {
    resetTraditionalPanel();
    resetAiPanel();
  });

  try {
    const health = await fetchHealth();
    if (health.aiConfigured) {
      el.apiStatusPill.classList.add('live');
      el.apiStatusText.textContent = `Live AI API Ready (${health.aiModel})`;
      el.aiModeBadge.textContent = `Feature B · Live AI (${health.aiModel})`;
      el.aiDemoBanner.classList.add('hidden');
    } else {
      el.apiStatusText.textContent = 'AI API Key Not Set (Demo Fallback Mode)';
      el.aiModeBadge.textContent = 'Feature B · Demo Fallback';
      el.aiModeBadge.classList.remove('badge-ai');
      el.aiModeBadge.classList.add('badge-demo');
      el.aiDemoBanner.classList.remove('hidden');
    }
  } catch {
    el.apiStatusText.textContent = 'Backend status unavailable';
  }

  try {
    const metrics = await fetchBenchmarkMetrics();
    renderProductivityDashboard(metrics);
  } catch (err) {
    el.metricsSessionDate.textContent = 'Metrics unavailable';
    el.methodologyLimitations.textContent = `Could not load benchmark metrics: ${err.message}`;
  }
}

init();
