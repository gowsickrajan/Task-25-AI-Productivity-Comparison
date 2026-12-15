import { createApp } from './app.js';
import { getConfig } from './config/env.js';

const config = getConfig();
const app = createApp();

app.listen(config.port, () => {
  const modeLabel = config.hasApiKey ? `Live AI API (${config.aiModel})` : 'Demo Fallback Mode (no AI_API_KEY set)';
  console.log(`Task 25 Productivity Benchmark server running at http://localhost:${config.port}`);
  console.log(`AI Summarizer mode: ${modeLabel}`);
});
