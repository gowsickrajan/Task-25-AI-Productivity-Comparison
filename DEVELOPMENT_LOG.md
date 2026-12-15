# Development Log

This log records actual wall-clock timestamps observed during the implementation, debugging, and testing of **Task 25 – AI vs Traditional Development Productivity Benchmark**.

All timestamps are in local time (`IST, +05:30`) on **2026-12-15**.

---

## Session Overview

- **Session Start:** `2026-12-15T18:59:10+05:30`
- **Verification & Final Test Completion:** `2026-12-15T19:21:34+05:30`
- **Measurement Context:** Both features were built within the same structured engineering session using Node.js v26.13.0. Timings reflect actual recorded start/end windows for coding, testing, and bug fixing.

---

## Phase 1: Project Setup & Dependencies

- **18:59:10** — Created `Task 25/` folder, `.gitignore`, `.env.example`, `package.json`; installed `express` and `dotenv`; initialized Git repository (`main` branch).

---

## Phase 2: Feature A — Traditional / Non-AI Summarizer

- **Start Time:** `2026-12-15T18:59:26+05:30`
- **Initial Implementation & Test Creation End:** `2026-12-15T19:00:13+05:30` (**47s** active coding)
  - Implemented `backend/src/config/env.js`
  - Implemented `backend/src/utils/validation.js`
  - Implemented `backend/src/utils/textMetrics.js`
  - Implemented `backend/src/services/traditionalSummarizer.js` (TF + Position + Cue-Word + MMR redundancy penalty)
  - Implemented `tests/traditionalSummarizer.test.js` (7 unit tests)
- **First Test Run:** `2026-12-15T19:00:19+05:30` to `19:00:20+05:30`
  - Result: 6 passed, 1 failed (`BUG-001` in `splitSentences`: mid-sentence ellipsis `Wait... let` split prematurely).
- **Debugging, Fix & Verification:** `2026-12-15T19:00:20+05:30` to `19:00:34+05:30` (**14s** debugging/fixing, **7s** test verification)
  - Fixed `splitSentences` ellipsis boundary rule and replaced spread `Math.max(...values)` with a loop.
  - Re-ran tests: **7/7 passing**.
- **Feature A Totals:**
  - Active coding: `47s`
  - Debugging: `14s`
  - Testing: `7s`
  - Total Feature A time: `68s`

---

## Phase 3: Feature B — AI-Powered Summarizer

- **Start Time:** `2026-12-15T19:00:41+05:30`
- **Initial Implementation & Test Creation End:** `2026-12-15T19:02:39+05:30` (**118s** active coding)
  - Implemented `backend/src/services/aiSummarizer.js` (OpenAI-compatible API call, `AbortController` timeout, HTTP status error mapping, JSON payload validation, and clearly-labelled Demo Fallback mode)
  - Implemented `tests/aiSummarizer.test.js` (7 unit tests covering demo fallback, missing key, live mock, 401/429/500 errors, timeout, network error, malformed JSON, unexpected response)
- **First Test Run:** `2026-12-15T19:02:39+05:30` to `19:02:40+05:30` (**1s**)
  - Result: **14/14 passing** across Feature A and Feature B suites.
- **Code Review & Edge-Case Hardening:** `2026-12-15T19:02:40+05:30` to `19:03:22+05:30` (**25s** debugging, **17s** additional verification)
  - Identified and fixed `BUG-002` (array payload passing `typeof payload === 'object'` check) and `BUG-003` (conflicting `requireLiveApi` + `forceDemoFallback` flags).
  - Bounded `aiTimeoutMs` against invalid/negative overrides.
- **Feature B Totals:**
  - Active coding: `118s`
  - Debugging: `25s`
  - Testing: `18s`
  - Total Feature B time: `161s`

---

## Phase 4: Shared Backend API, Frontend Dashboard & Browser Verification

- **Backend Integration Start:** `2026-12-15T19:03:22+05:30`
  - Built `summarizeRoutes.js`, `metricsRoutes.js`, `app.js`, `server.js`, `tests/api.integration.test.js`, `tests/comparison.test.js`.
  - Discovered and fixed `BUG-004` (`deps.configOverride` ignored by `/api/health` `hasApiKey` check).
- **Frontend Dashboard Start:** `2026-12-15T19:18:10+05:30` to `19:19:22+05:30`
  - Built `frontend/index.html`, `frontend/css/styles.css`, `frontend/js/api.js`, `frontend/js/charts.js`, `frontend/js/app.js`.
  - Discovered and fixed `BUG-005` (comparison error visibility flag) and `BUG-006` (SVG chart width scaling for 6+ categories).
- **Live Browser Verification (Microsoft Edge Headless InPrivate):** `19:20:05+05:30` to `19:21:34+05:30`
  - Discovered and fixed `BUG-007` (`/api/health` response unwrapping in `frontend/js/api.js` causing status pill to show `"Backend status unavailable"`).
  - Adjusted bug count chart Y-axis scaling to whole integers.
  - Re-verified UI in Edge InPrivate desktop (`1440x920`) and mobile (`390x844`) with 0 console exceptions, 0 unexpected 4xx/5xx responses, and `23/23` automated tests passing (`96.38%` line coverage).
