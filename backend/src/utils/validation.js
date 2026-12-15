export const MAX_INPUT_CHARS = 50000;
export const MIN_SENTENCES = 1;
export const MAX_SENTENCES = 10;
export const DEFAULT_SENTENCES = 3;

export class ValidationError extends Error {
  /**
   * @param {string} message
   * @param {string} code
   * @param {number} [statusCode=400]
   */
  constructor(message, code = 'INVALID_INPUT', statusCode = 400) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Validates summarization request input consistently for both summarizers.
 * @param {unknown} text
 * @param {{ maxSentences?: unknown }} [options]
 * @returns {{ text: string, maxSentences: number }}
 */
export function validateSummarizationInput(text, options = {}) {
  if (typeof text !== 'string') {
    throw new ValidationError(
      'Input text must be a valid string.',
      'INVALID_TEXT_TYPE',
      400
    );
  }

  const trimmed = text.trim();
  if (trimmed.length === 0) {
    throw new ValidationError(
      'Input text cannot be empty or whitespace only.',
      'EMPTY_INPUT',
      400
    );
  }

  if (trimmed.length > MAX_INPUT_CHARS) {
    throw new ValidationError(
      `Input text exceeds maximum allowed length of ${MAX_INPUT_CHARS} characters.`,
      'INPUT_TOO_LONG',
      400
    );
  }

  // Ensure text contains at least some alphanumeric or Unicode letter/digit content
  if (!/[\p{L}\p{N}]/u.test(trimmed)) {
    throw new ValidationError(
      'Input text must contain readable words or alphanumeric characters, not only punctuation or symbols.',
      'NO_READABLE_CONTENT',
      400
    );
  }

  let maxSentences = DEFAULT_SENTENCES;
  if (options && options.maxSentences !== undefined && options.maxSentences !== null && options.maxSentences !== '') {
    const parsed = Number(options.maxSentences);
    if (!Number.isInteger(parsed) || parsed < MIN_SENTENCES || parsed > MAX_SENTENCES) {
      throw new ValidationError(
        `maxSentences must be an integer between ${MIN_SENTENCES} and ${MAX_SENTENCES}.`,
        'INVALID_MAX_SENTENCES',
        400
      );
    }
    maxSentences = parsed;
  }

  return {
    text: trimmed,
    maxSentences
  };
}
