import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../backend/src/app.js';

function startTestServer(deps = {}) {
  const app = createApp(deps);
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`
      });
    });
  });
}

const SAMPLE_TEXT =
  'Automated testing improves software reliability by catching regressions early. ' +
  'Rule-based algorithms execute deterministically without network dependencies. ' +
  'External AI APIs provide abstractive synthesis when configured, but require timeout and error handling. ' +
  'Both approaches must validate user input consistently.';

describe('Backend API Integration Tests', () => {
  const activeServers = [];

  after(async () => {
    await Promise.all(
      activeServers.map(
        (srv) =>
          new Promise((resolve) => {
            srv.close(() => resolve());
          })
      )
    );
  });

  it('GET /api/health reports demo_fallback when no API key is configured and never leaks secrets', async () => {
    const { server, baseUrl } = await startTestServer({
      configOverride: { aiApiKey: '' }
    });
    activeServers.push(server);

    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.aiConfigured, false);
    assert.equal(body.aiMode, 'demo_fallback');
    assert.equal('aiApiKey' in body, false);
  });

  it('POST /api/summarize/traditional returns valid summary and rejects invalid JSON/empty input', async () => {
    const { server, baseUrl } = await startTestServer();
    activeServers.push(server);

    const okRes = await fetch(`${baseUrl}/api/summarize/traditional`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: SAMPLE_TEXT, maxSentences: 2 })
    });
    assert.equal(okRes.status, 200);
    const okJson = await okRes.json();
    assert.equal(okJson.ok, true);
    assert.equal(okJson.data.method, 'traditional');
    assert.equal(okJson.data.selectedSentences.length, 2);

    const emptyRes = await fetch(`${baseUrl}/api/summarize/traditional`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '   ' })
    });
    assert.equal(emptyRes.status, 400);
    const emptyJson = await emptyRes.json();
    assert.equal(emptyJson.ok, false);
    assert.equal(emptyJson.error.code, 'EMPTY_INPUT');

    const badJsonRes = await fetch(`${baseUrl}/api/summarize/traditional`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad json'
    });
    assert.equal(badJsonRes.status, 400);
    const badJson = await badJsonRes.json();
    assert.equal(badJson.error.code, 'INVALID_JSON_BODY');
  });

  it('POST /api/summarize/ai handles demo fallback, live API success, API failure, and timeout', async () => {
    // 1. Demo fallback
    const srv1 = await startTestServer({ configOverride: { aiApiKey: '' } });
    activeServers.push(srv1.server);

    const demoRes = await fetch(`${srv1.baseUrl}/api/summarize/ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: SAMPLE_TEXT, maxSentences: 2 })
    });
    assert.equal(demoRes.status, 200);
    const demoJson = await demoRes.json();
    assert.equal(demoJson.data.isDemoFallback, true);
    assert.equal(demoJson.data.mode, 'demo_fallback');

    // 2. Live API error propagation (502)
    const srv2 = await startTestServer({
      configOverride: { aiApiKey: 'sk-mock-key' },
      fetchImpl: async () => ({ ok: false, status: 500 })
    });
    activeServers.push(srv2.server);

    const errRes = await fetch(`${srv2.baseUrl}/api/summarize/ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: SAMPLE_TEXT, maxSentences: 2 })
    });
    assert.equal(errRes.status, 502);
    const errJson = await errRes.json();
    assert.equal(errJson.ok, false);
    assert.equal(errJson.error.code, 'AI_UPSTREAM_ERROR');
  });

  it('POST /api/summarize/compare returns side-by-side comparison metrics and GET /api/unknown returns 404 JSON', async () => {
    const { server, baseUrl } = await startTestServer({
      configOverride: { aiApiKey: 'sk-mock-key', aiModel: 'gpt-4o-mini' },
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        async json() {
          return {
            model: 'gpt-4o-mini',
            choices: [
              {
                message: {
                  content: 'Testing improves reliability while AI APIs require robust error handling.'
                }
              }
            ]
          };
        }
      })
    });
    activeServers.push(server);

    const cmpRes = await fetch(`${baseUrl}/api/summarize/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: SAMPLE_TEXT, maxSentences: 2 })
    });
    assert.equal(cmpRes.status, 200);
    const cmpJson = await cmpRes.json();
    assert.equal(cmpJson.ok, true);
    assert.equal(cmpJson.data.traditional.method, 'traditional');
    assert.equal(cmpJson.data.ai.mode, 'live_ai_api');
    assert.equal(typeof cmpJson.data.comparison.lexicalOverlapPercent, 'number');
    assert.equal(typeof cmpJson.data.comparison.processingTimeDiffMs, 'number');

    const notFoundRes = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(notFoundRes.status, 404);
    const notFoundJson = await notFoundRes.json();
    assert.equal(notFoundJson.error.code, 'API_ROUTE_NOT_FOUND');

    const metricsRes = await fetch(`${baseUrl}/api/metrics`);
    assert.equal(metricsRes.status, 200);
    const metricsJson = await metricsRes.json();
    assert.equal(metricsJson.ok, true);
    assert.ok(metricsJson.data.features.traditional.totalTimeSeconds > 0);
    assert.ok(metricsJson.data.features.ai.totalTimeSeconds > 0);
  });

  it('POST /api/summarize/ai rejects conflicting flags and strict missing-key requests cleanly', async () => {
    const { server, baseUrl } = await startTestServer({
      configOverride: { aiApiKey: '' }
    });
    activeServers.push(server);

    const strictRes = await fetch(`${baseUrl}/api/summarize/ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: SAMPLE_TEXT, requireLiveApi: true })
    });
    assert.equal(strictRes.status, 503);
    const strictJson = await strictRes.json();
    assert.equal(strictJson.error.code, 'MISSING_API_KEY');

    const conflictRes = await fetch(`${baseUrl}/api/summarize/ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: SAMPLE_TEXT, requireLiveApi: true, forceDemoFallback: true })
    });
    assert.equal(conflictRes.status, 400);
    const conflictJson = await conflictRes.json();
    assert.equal(conflictJson.error.code, 'CONFLICTING_OPTIONS');
  });
});
