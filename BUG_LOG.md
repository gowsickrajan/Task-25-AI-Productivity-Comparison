# Bug Log

All bugs recorded below were genuinely encountered and resolved during testing, code review, and browser verification of **Task 25**.

| Bug ID | Description | Severity | Feature Affected | How Discovered | Resolution | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-001** | `splitSentences` split mid-sentence ellipses (`Wait... let us check`) into two fragments, returning 5 sentences instead of 4. | Medium | Feature A (Traditional Summarizer / `textMetrics.js`) | Automated unit test failure in `tests/traditionalSummarizer.test.js` (`handles special characters, Unicode, emojis, URLs, and abbreviations`). | Updated `splitSentences` to skip boundary splitting on `...` or `…` when followed by a lowercase continuation word. | Verified fixed; unit test passes (`7/7` in suite). |
| **BUG-002** | `extractSummaryFromApiPayload` checked `typeof payload !== 'object'`, allowing JSON arrays (`[...]`) to pass object validation before failing deeper checks. | Low | Feature B (AI Summarizer / `aiSummarizer.js`) | Edge-case code review after initial unit test pass. | Added `!Array.isArray(payload)` check in `extractSummaryFromApiPayload`. | Verified fixed; automated test suite passes. |
| **BUG-003** | Passing `{ requireLiveApi: true, forceDemoFallback: true }` silently fell back to demo mode instead of rejecting conflicting options. | Medium | Feature B (AI Summarizer / `aiSummarizer.js`) | Edge-case review of flag precedence in `summarizeWithAI`. | Added explicit `CONFLICTING_OPTIONS` validation (`HTTP 400`) when both flags are true. | Verified fixed by new integration test in `tests/api.integration.test.js`. |
| **BUG-004** | `/api/health` read `config.hasApiKey` from `getConfig()`, ignoring `deps.configOverride.aiApiKey` during dependency injection. | Low | Shared Backend (`backend/src/app.js`) | Code inspection during backend integration setup. | Recomputed `hasValidKey` via `isValidConfiguredApiKey(config.aiApiKey)` inside `/api/health`. | Verified fixed by `GET /api/health` integration test. |
| **BUG-005** | `handleCompareBoth()` checked `!state.lastTraditional` on error, which could hide Panel A validation errors after a previously successful run. | Medium | Frontend UI (`frontend/js/app.js`) | Code review of error-display logic in `handleCompareBoth`. | Replaced `!state.lastTraditional` check with a per-invocation `tradSucceededThisRun` boolean. | Verified fixed during browser UI verification. |
| **BUG-006** | `renderGroupedBarChart()` used a fixed `560px` SVG viewBox width even for 6+ categories, risking tight X-axis label spacing on the Code Quality chart. | Low | Frontend Charts (`frontend/js/charts.js`) | Visual layout review of 6-category quality chart. | Scaled SVG viewBox width dynamically to `760px` when `categories.length > 4`. | Verified fixed in captured `desktop-productivity-dashboard.png` screenshot. |
| **BUG-007** | `requestJson()` in `frontend/js/api.js` returned `payload.data`, which was `undefined` for `/api/health` (since `/api/health` returns top-level fields), causing the header pill to display `"Backend status unavailable"` and hiding the Demo Fallback warning banner. | High | Frontend API Client (`frontend/js/api.js`) & Status Banner | Live browser verification in headless Microsoft Edge InPrivate mode (`INITIAL_CHECK` logged `"Backend status unavailable"`). | Updated `requestJson()` to return `payload.data !== undefined ? payload.data : payload`. | Verified fixed in live Edge browser rerun (`"AI API Key Not Set (Demo Fallback Mode)"` and Demo Banner visible). |

---

## Summary by Feature

- **Feature A (Traditional Summarizer):** 0 bugs during initial coding, **1 bug** discovered during testing (`BUG-001`), **1 fixed & verified**.
- **Feature B (AI-Powered Summarizer):** 0 bugs during initial coding, **2 bugs** discovered during testing/review (`BUG-002`, `BUG-003`), **2 fixed & verified**.
- **Shared Platform & Frontend UI:** **4 bugs** discovered during integration/browser verification (`BUG-004` through `BUG-007`), **4 fixed & verified**.
