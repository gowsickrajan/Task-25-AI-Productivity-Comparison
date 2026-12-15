async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Server returned an invalid non-JSON response (HTTP ${response.status}).`);
  }

  if (!response.ok || !payload.ok) {
    const message = payload?.error?.message || `Request failed with HTTP ${response.status}.`;
    const code = payload?.error?.code || 'REQUEST_FAILED';
    const err = new Error(message);
    err.code = code;
    err.status = response.status;
    throw err;
  }

  return payload.data !== undefined ? payload.data : payload;
}

export function fetchHealth() {
  return requestJson('/api/health', { method: 'GET' });
}

export function fetchBenchmarkMetrics() {
  return requestJson('/api/metrics', { method: 'GET' });
}

export function runTraditionalSummary(text, maxSentences) {
  return requestJson('/api/summarize/traditional', {
    method: 'POST',
    body: JSON.stringify({ text, maxSentences })
  });
}

export function runAiSummary(text, maxSentences, requireLiveApi = false) {
  return requestJson('/api/summarize/ai', {
    method: 'POST',
    body: JSON.stringify({ text, maxSentences, requireLiveApi })
  });
}

export function runCompareBoth(text, maxSentences) {
  return requestJson('/api/summarize/compare', {
    method: 'POST',
    body: JSON.stringify({ text, maxSentences })
  });
}
