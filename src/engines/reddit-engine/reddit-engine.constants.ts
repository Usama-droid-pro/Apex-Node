// ─────────────────────────────────────────────────────────────────────────────
// Reddit Engine — Constants
// ─────────────────────────────────────────────────────────────────────────────

/** Reddit's public JSON API base URL (no auth required for public subreddits) */
export const REDDIT_BASE_URL = 'https://www.reddit.com';

/** User-Agent header required by Reddit API — must be descriptive */
export const REDDIT_USER_AGENT = 'SAAS-Finder-Bot/1.0 (by /u/saas_finder_bot)';

/** Cosine similarity threshold for matching an LLM-generated text
 *  to an existing Category or Tag in MongoDB.
 *  Above this value → reuse existing. Below → create new. */
export const SIMILARITY_THRESHOLD = 0.85;

/** Gemini embedding model used for generating vector representations */
export const GEMINI_EMBEDDING_MODEL = 'gemini-embedding-001';

/** Gemini LLM model used for quick validation and detailed analysis */
export const GEMINI_LLM_MODEL = 'gemini-2.5-flash';

/** DeepSeek LLM model used as an alternative */
export const DEEPSEEK_LLM_MODEL = 'deepseek-chat';

/** Delay (in ms) between Reddit API requests to be a good citizen */
export const REDDIT_REQUEST_DELAY_MS = 1500;

/** Post statuses used in the pipeline */
export const POST_STATUS = {
    RAW: 'raw',
    PROCESSED: 'processed',
    REJECTED: 'rejected',
    ARCHIVED: 'archived',
} as const;

/** Stage 1 decisions */
export const STAGE1_DECISION = {
    YES: 'YES',
    MAYBE: 'MAYBE',
    NO: 'NO',
} as const;

/** Pipeline version — bump when the analysis logic changes significantly */
export const PIPELINE_VERSION = '1.0.0';
