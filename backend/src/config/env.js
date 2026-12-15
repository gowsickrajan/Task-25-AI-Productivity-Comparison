import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..', '..', '..');

dotenv.config({ path: path.join(projectRoot, '.env') });

const PLACEHOLDER_KEYS = new Set([
  '',
  'your_api_key_here',
  'your-api-key',
  'sk-your-key',
  'replace_me'
]);

/**
 * Checks whether a configured API key looks non-empty and non-placeholder.
 * Never logs or returns the secret value.
 * @param {string | undefined} rawKey
 * @returns {boolean}
 */
export function isValidConfiguredApiKey(rawKey) {
  if (typeof rawKey !== 'string') return false;
  const trimmed = rawKey.trim();
  if (!trimmed) return false;
  return !PLACEHOLDER_KEYS.has(trimmed.toLowerCase());
}

/**
 * Loads sanitized runtime configuration from environment variables.
 */
export function getConfig() {
  const rawTimeout = Number.parseInt(process.env.AI_TIMEOUT_MS || '10000', 10);
  const aiTimeoutMs = Number.isFinite(rawTimeout) && rawTimeout >= 500 ? rawTimeout : 10000;
  const aiApiKey = (process.env.AI_API_KEY || '').trim();

  return {
    port: Number.parseInt(process.env.PORT || '3000', 10) || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
    aiApiKey,
    hasApiKey: isValidConfiguredApiKey(aiApiKey),
    aiApiBaseUrl: (process.env.AI_API_BASE_URL || 'https://api.openai.com/v1/chat/completions').trim(),
    aiModel: (process.env.AI_MODEL || 'gpt-4o-mini').trim(),
    aiTimeoutMs
  };
}
