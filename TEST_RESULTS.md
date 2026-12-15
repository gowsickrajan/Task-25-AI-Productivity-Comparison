# Test Results

This document records the actual automated and manual/browser test executions performed on **Task 25 – AI vs Traditional Development Productivity Benchmark**.

---

## 1. Automated Test Suite Summary

- **Command:** `npm run test:coverage` (`node --test --experimental-test-coverage tests/*.test.js`)
- **Runtime:** Node.js `v26.13.0`
- **Final Run Result:** **23 / 23 tests passing** across **4 suites** (`0` failed, `0` skipped)
- **Execution Duration:** `869.49 ms`

### Coverage Summary (Actual `node --test --experimental-test-coverage` Output)

| File | Line % | Branch % | Function % |
| :--- | :---: | :---: | :---: |
| `backend/src/app.js` | 89.53% | 71.43% | 80.00% |
| `backend/src/config/env.js` | 100.00% | 62.50% | 100.00% |
| `backend/src/routes/metricsRoutes.js` | 91.67% | 75.00% | 100.00% |
| `backend/src/routes/summarizeRoutes.js` | 97.87% | 55.00% | 100.00% |
| `backend/src/services/aiSummarizer.js` | 92.86% | 79.31% | 100.00% |
| `backend/src/services/traditionalSummarizer.js` | 100.00% | 87.27% | 100.00% |
| `backend/src/utils/textMetrics.js` | 100.00% | 76.00% | 100.00% |
| `backend/src/utils/validation.js` | 100.00% | 100.00% | 100.00% |
| **Overall Backend Total** | **96.38%** | **79.31%** | **97.56%** |

---

## 2. Detailed Test Matrix

### Suite A: Traditional / Rule-Based Summarizer (`tests/traditionalSummarizer.test.js`) — 7 / 7 Passed

| Test Case | Input Condition | Expected Result | Actual Status |
| :--- | :--- | :--- | :---: |
| Normal multi-sentence text | 6-sentence article (`maxSentences: 3`) | 3-sentence extractive summary + keywords + scores | Pass |
| Empty & whitespace input | `""`, `"   \n\t  "` | Throws `ValidationError` (`EMPTY_INPUT`) | Pass |
| Invalid type / symbol-only | `null`, `12345`, `"!!! ??? --- ..."` | Throws `ValidationError` (`INVALID_TEXT_TYPE` / `NO_READABLE_CONTENT`) | Pass |
| Invalid `maxSentences` | `0`, `25`, `"abc"` | Throws `ValidationError` (`INVALID_MAX_SENTENCES`) | Pass |
| Very short input | `"Hello"`, `"Short test sentence."` | Returns intact input without crashing | Pass |
| Long & oversized input | ~11,000 chars valid; >50,000 chars invalid | Summarizes 11k chars <1s; rejects >50k (`INPUT_TOO_LONG`) | Pass |
| Special chars, Unicode, emojis, URLs, abbreviations | `"Dr. Smith"`, URL, `"Café 🚀"`, `"Wait... let"`, `"U.S.A."` | Splits into 4 sentences and summarizes cleanly (after `BUG-001` fix) | Pass |

### Suite B: AI-Powered Summarizer (`tests/aiSummarizer.test.js`) — 7 / 7 Passed

| Test Case | Condition | Expected Result | Actual Status |
| :--- | :--- | :--- | :---: |
| Missing API key (default mode) | `aiApiKey: ""` | Returns `mode: "demo_fallback"`, `isDemoFallback: true`, honest non-AI notice | Pass |
| Missing API key (`requireLiveApi`) | `aiApiKey: "your_api_key_here"` | Throws `AiServiceError` (`MISSING_API_KEY`, HTTP 503) | Pass |
| Live AI API success (mocked) | Mocked HTTP 200 OpenAI payload | Returns `mode: "live_ai_api"`, model & token usage | Pass |
| HTTP API failures | Mocked 401, 429, 500 responses | Maps to `AI_AUTH_ERROR`, `AI_RATE_LIMIT`, `AI_UPSTREAM_ERROR` | Pass |
| Network timeout | Mocked hung fetch + `50ms` timeout | Aborts via `AbortController` -> `AI_TIMEOUT` (HTTP 504) | Pass |
| Network error / bad JSON / empty content | `ECONNREFUSED`, `SyntaxError`, blank choice | Throws `AI_NETWORK_ERROR`, `AI_INVALID_JSON`, `AI_UNEXPECTED_RESPONSE` | Pass |
| Empty / invalid input consistency | `""`, `null` | Throws `ValidationError` matching Traditional Summarizer | Pass |

### Suite C: Backend API Integration (`tests/api.integration.test.js`) — 5 / 5 Passed

| Endpoint / Flow | Condition | Actual Status |
| :--- | :--- | :---: |
| `GET /api/health` | Reports `demo_fallback` without exposing `aiApiKey` | Pass |
| `POST /api/summarize/traditional` | Valid summary (200), empty input (400), malformed JSON (400) | Pass |
| `POST /api/summarize/ai` | Demo fallback (200), upstream 500 -> 502 error | Pass |
| `POST /api/summarize/compare` & `GET /api/metrics` & 404 | Side-by-side deltas, real metrics JSON, JSON 404 for unknown API routes | Pass |
| `POST /api/summarize/ai` strict/conflicting flags | Missing key (503) and conflicting flags (400) | Pass |

### Suite D: Side-by-Side Comparison (`tests/comparison.test.js`) — 4 / 4 Passed

- Verified identical input word/char counts, non-empty summaries, and comparable metric structures across normal, very short, special-character, and long inputs.

---

## 3. End-to-End Browser Verification (Microsoft Edge Headless InPrivate)

Executed against a live Express server on `127.0.0.1` in InPrivate mode:

- **Homepage & Health Check:** Status pill displayed `"AI API Key Not Set (Demo Fallback Mode)"`; Demo Fallback banner rendered visibly.
- **Charts & Dashboard:** All 3 SVG charts and 4 KPI cards rendered from `/api/metrics`.
- **Interactive Buttons:**
  - `Load Sample Article` populated both panels (`91 words · 733 chars`).
  - `Compare Both Side-by-Side` populated both outputs (`41 words · 337 chars`) and rendered the 5-row comparison table.
  - `Require live API key` checkbox triggered expected `MISSING_API_KEY` error alert on Panel B.
  - `Reset All` + empty submit triggered expected `EMPTY_INPUT` validation alert on Panel A.
- **Responsive Layout (`390x844` Mobile):** `document.documentElement.scrollWidth <= window.innerWidth` (`true` — zero horizontal overflow).
- **Console Exceptions & Unexpected 4xx/5xx Responses:** `0` console exceptions, `0` unexpected failed network requests.

---

## 4. Testing Limitation Note

Because no live external AI provider key (`AI_API_KEY`) was present in the local environment, live external HTTP calls to OpenAI/compatible APIs were verified via deterministic mocked `fetchImpl` tests rather than live network billing calls.
