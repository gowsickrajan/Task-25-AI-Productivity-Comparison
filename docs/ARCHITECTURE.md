# System Architecture

## Overview

The **AI vs Traditional Development Productivity Benchmark** is a full-stack Node.js + Express web application with a dependency-free responsive frontend (`HTML`, `CSS`, `ES Modules`, `SVG` charts).

```
Task 25/
├── backend/src/
│   ├── app.js                    # Express app factory, /api/health, static hosting, error handler
│   ├── server.js                 # HTTP server entrypoint
│   ├── config/env.js             # Safe .env loading & API key placeholder detection
│   ├── routes/
│   │   ├── summarizeRoutes.js    # /api/summarize/{traditional,ai,compare}
│   │   └── metricsRoutes.js      # /api/metrics (serves data/benchmark-metrics.json)
│   ├── services/
│   │   ├── traditionalSummarizer.js # Offline rule-based extractive algorithm
│   │   └── aiSummarizer.js          # External AI API client + honest Demo Fallback
│   └── utils/
│       ├── textMetrics.js        # Word/char counts & abbreviation/ellipsis-aware sentence splitter
│       └── validation.js         # Shared input validation (ValidationError)
└── frontend/
    ├── index.html                # Two-panel workspace, comparison table, charts, methodology
    ├── css/styles.css            # Responsive desktop/mobile layout
    └── js/
        ├── api.js                # Fetch client wrapper
        ├── charts.js             # Custom SVG grouped bar chart renderer
        └── app.js                # UI state, counters, error banners, dashboard rendering
```

## Security Design

- API keys are read exclusively on the server via `process.env.AI_API_KEY`.
- Client requests cannot override server API keys or upstream URLs.
- `/api/health` exposes only a boolean `aiConfigured` flag and model label—never the key itself.
- Error responses normalize internal exceptions (`SyntaxError`, upstream errors, timeouts) without leaking stack traces or secrets.
