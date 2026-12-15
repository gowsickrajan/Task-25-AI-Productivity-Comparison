# AI vs Traditional Development Productivity Benchmark (Task 25)

A full-stack web application and honest engineering benchmark comparing a **Traditional Rule-Based Text Summarizer** against an **AI-Powered Text Summarizer** across development time, defects discovered, code quality, automated test coverage, and runtime behavior.

---

## Project Overview

This project implements two equivalent text summarization features behind a unified Node.js/Express API and a responsive comparison dashboard:

1. **Feature A — Traditional / Non-AI Summarizer:** Deterministic extractive summarization using Term Frequency (TF), sentence position, cue-word heuristics, and Maximal Marginal Relevance (MMR) redundancy reduction. Works 100% offline with zero external APIs.
2. **Feature B — AI-Powered Summarizer:** Integrates with OpenAI-compatible AI APIs when `AI_API_KEY` is configured in `.env`, with `AbortController` timeout enforcement, structured HTTP/JSON error handling, and a **clearly-labelled local Demo Fallback mode** when no API key is present (never pretending fallback text is AI-generated).

---

## Task Objective

- Measure development time, debugging time, testing time, bugs discovered later, and code quality objectively.
- Distinguish **development productivity** from **runtime processing speed** and **output quality**.
- Publish reproducible tests, verified bug logs, and an honest comparison report without fabricated metrics.

---

## Features

- Two independent summarization panels with word count, character count, target sentence count (`2–5`), error alerts, and clear/reset controls.
- One-click **Compare Both Side-by-Side** workflow showing runtime latency (`ms`), word/char deltas, compression ratio, and lexical overlap percentage.
- **Strict Live API toggle** in the AI panel to test missing-API-key error handling directly in the UI.
- **Productivity Metrics Dashboard** with custom SVG charts (Development Time Breakdown, Bugs Discovered & Fixed, Code Quality Criteria).
- **Testing & Methodology** section documenting test coverage and honest limitations.

---

## Technology Stack

- **Backend:** Node.js (`>=20`, verified on `v26.13.0`), Express `4.21.2`, `dotenv` `16.4.7`
- **Frontend:** HTML5, CSS3 (responsive desktop & mobile grid), Vanilla ES6 Modules, zero-dependency SVG charts
- **Testing:** `node --test` & `node --test --experimental-test-coverage`

---

## Folder Structure

```text
Task 25/
├── backend/
│   └── src/
│       ├── app.js
│       ├── server.js
│       ├── config/env.js
│       ├── routes/
│       │   ├── metricsRoutes.js
│       │   └── summarizeRoutes.js
│       ├── services/
│       │   ├── aiSummarizer.js
│       │   └── traditionalSummarizer.js
│       └── utils/
│           ├── textMetrics.js
│           └── validation.js
├── frontend/
│   ├── index.html
│   ├── css/styles.css
│   └── js/
│       ├── api.js
│       ├── app.js
│       └── charts.js
├── tests/
│   ├── aiSummarizer.test.js
│   ├── api.integration.test.js
│   ├── comparison.test.js
│   └── traditionalSummarizer.test.js
├── data/
│   └── benchmark-metrics.json
├── docs/
│   └── ARCHITECTURE.md
├── screenshots/
│   ├── desktop-summarizer.png
│   ├── desktop-comparison-charts.png
│   ├── desktop-productivity-dashboard.png
│   └── mobile-responsive.png
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── PRODUCTIVITY_COMPARISON_REPORT.md
├── BUG_LOG.md
├── TEST_RESULTS.md
├── DEVELOPMENT_LOG.md
└── LINKEDIN_POST.md
```

---

## Installation & Setup

1. **Navigate into the project folder:**
   ```bash
   cd "Task 25"
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
   *(Dependencies: `express`, `dotenv`. Uses Node.js built-in test runner and native `fetch`.)*

3. **Configure Environment Variables (Optional for Demo Fallback):**
   ```bash
   cp .env.example .env
   ```
   Edit `.env`:
   - Leave `AI_API_KEY=` blank to run safely in **Demo Fallback Mode**.
   - Or provide a valid OpenAI-compatible `AI_API_KEY`, `AI_API_BASE_URL`, `AI_MODEL`, and `AI_TIMEOUT_MS`.
   - **Security:** Never commit `.env` or expose API keys in frontend code or logs.

---

## How to Run the Application

```bash
npm start
```
Then open `http://localhost:3000` in your browser.

---

## How to Execute Tests

Run all unit, integration, and comparison tests:
```bash
npm test
```

Run tests with V8 code coverage:
```bash
npm run test:coverage
```

---

## How to Use Both Features

1. Click **Load Sample Article** (or paste your own text into either panel).
2. Choose target summary length (`2` to `5` sentences).
3. Click **Summarize (Traditional)** for offline extractive summarization with keyword & sentence score transparency.
4. Click **Summarize (AI)** for Live AI summarization (if `AI_API_KEY` is configured) or clearly-labelled Demo Fallback mode.
5. Click **Compare Both Side-by-Side** to run both engines on identical text and inspect runtime metrics and lexical overlap.

---

## Screenshots

### Desktop — Two-Panel Summarizer Workspace
![Desktop Summarizer Workspace](screenshots/desktop-summarizer.png)

### Desktop — Side-by-Side Comparison & Charts
![Side-by-Side Comparison and Charts](screenshots/desktop-comparison-charts.png)

### Desktop — Productivity Metrics Dashboard
![Productivity Metrics Dashboard](screenshots/desktop-productivity-dashboard.png)

### Mobile Responsive View (`390x844`)
![Mobile Responsive View](screenshots/mobile-responsive.png)

---

## Measurement Methodology & Results Summary

- **Feature A (Traditional):** `68s` total (`47s` coding, `14s` debugging, `7s` testing) · `1` bug discovered in later testing (`BUG-001`, fixed) · `100.00%` line coverage.
- **Feature B (AI-Powered):** `161s` total (`118s` coding, `25s` debugging, `18s` testing) · `2` bugs discovered during testing/review (`BUG-002`, `BUG-003`, fixed) · `92.86%` line coverage.
- **Shared Platform & UI:** `172s` total · `4` bugs caught & fixed (`BUG-004`–`BUG-007`), including `BUG-007` caught during live Edge InPrivate browser verification.
- **Automated Test Suite:** `23 / 23` tests passing (`96.38%` overall backend line coverage).

See [PRODUCTIVITY_COMPARISON_REPORT.md](PRODUCTIVITY_COMPARISON_REPORT.md) for the complete 17-section evaluation.

---

## Limitations

- Both features were timed within a single controlled engineering session rather than across separate human-only vs AI-assisted teams.
- Because no live paid `AI_API_KEY` was configured in the test environment, external AI API responses (`200`, `401`, `429`, `500`, timeout, malformed JSON) were verified using deterministic HTTP mocks while the live UI ran in Demo Fallback mode.
- Live cloud deployment remains pending until a hosting provider is configured (runs locally via `npm start`).

---

## What I Learned

- Integrating external AI APIs introduces substantial defensive coding overhead (timeouts, error mapping, payload validation, fallback UX, secret hygiene) that can outweigh the time required to write a clean deterministic algorithm.
- Automated unit tests (`BUG-001`), code review (`BUG-002`–`BUG-006`), and live browser verification (`BUG-007`) each catch distinct defect classes—skipping any layer leaves real bugs behind.
- Honest engineering benchmarks must separate **developer effort**, **runtime latency**, and **output quality** instead of mixing them into misleading claims.
