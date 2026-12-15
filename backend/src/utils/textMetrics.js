/**
 * Counts words using Unicode-aware token matching.
 * @param {string} text
 * @returns {number}
 */
export function countWords(text) {
  if (typeof text !== 'string') return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const matches = trimmed.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu);
  return matches ? matches.length : 0;
}

/**
 * Counts total characters (including spaces/punctuation after trimming outer whitespace).
 * @param {string} text
 * @returns {number}
 */
export function countCharacters(text) {
  if (typeof text !== 'string') return 0;
  return text.length;
}

const ABBREVIATIONS = new Set([
  'mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st', 'vs', 'etc',
  'e.g', 'i.e', 'fig', 'inc', 'ltd', 'co', 'corp', 'jan', 'feb',
  'mar', 'apr', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec', 'u.s', 'u.s.a'
]);

/**
 * Splits input text into clean sentences while respecting common abbreviations,
 * decimal numbers, and newline-separated paragraphs.
 * @param {string} text
 * @returns {string[]}
 */
export function splitSentences(text) {
  if (typeof text !== 'string') return [];
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const paragraphs = normalized
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const sentences = [];

  for (const paragraph of paragraphs) {
    // Protect decimal numbers and URLs from premature sentence breaks
    let current = '';
    const tokens = paragraph.split(/\s+/);

    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i];
      current = current ? `${current} ${token}` : token;

      const endsWithPunctuation = /[.!?]+["'”’)\]]*$/.test(token);
      if (!endsWithPunctuation) {
        continue;
      }

      const stripped = token.replace(/[.!?]+["'”’)\]]*$/, '').toLowerCase();
      const isDecimal = /^\d+\.\d+$/.test(token.replace(/["'”’)\]]+$/, ''));
      const isInitialism = /^([a-z]\.){2,}$/i.test(token.replace(/["'”’)\]]+$/, ''));
      const nextToken = tokens[i + 1];
      const isMidSentenceEllipsis =
        /(\.{3}|…)$/.test(token.replace(/["'”’)\]]+$/, '')) &&
        typeof nextToken === 'string' &&
        /^[a-z]/.test(nextToken);

      if (ABBREVIATIONS.has(stripped) || isDecimal || isInitialism || isMidSentenceEllipsis) {
        continue;
      }

      sentences.push(current.trim());
      current = '';
    }

    if (current.trim()) {
      sentences.push(current.trim());
    }
  }

  return sentences.filter((s) => /[\p{L}\p{N}]/u.test(s));
}
