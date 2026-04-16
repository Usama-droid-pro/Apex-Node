import { getClient } from '@/LLM-Services/geminiClient';
import { getOllamaClient } from '@/LLM-Services/ollamaClient';
import { logger } from '@logger/index';
import { GEMINI_LLM_MODEL } from '../reddit-engine.constants';

const MAX_RETRIES = 4;
const BASE_BACKOFF_MS = 25_000;



const errorToString = (error: unknown): string => {
    if (error instanceof Error) {
        return `${error.name}: ${error.message}\n${error.stack || ''}`;
    }
    try { return JSON.stringify(error); } catch { return String(error); }
};

const isRetryableError = (error: unknown): boolean => {
    const str = errorToString(error);
    return (
        str.includes('RESOURCE_EXHAUSTED') ||
        str.includes('UNAVAILABLE') ||
        str.includes('\"code\":429') ||
        str.includes('\"code\": 429') ||
        str.includes('\"code\":503') ||
        str.includes('\"code\": 503')
    );
};

const getRetryDelayMs = (error: unknown, attempt: number): number => {
    try {
        const str = errorToString(error);
        const match = str.match(/"retryDelay"\s*:\s*"([\d.]+)s"/);
        if (match) {
            const seconds = parseFloat(match[1]);
            if (!isNaN(seconds) && seconds > 0) {
                return Math.ceil(seconds * 1000) + 500; // +0.5 s buffer
            }
        }
    } catch { /* ignore */ }
    return BASE_BACKOFF_MS * Math.pow(2, attempt); // Exponential fallback
};

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));


async function withRetry<T>(label: string, fn: () => Promise<T>): Promise<T> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;

            if (isRetryableError(error) && attempt < MAX_RETRIES) {
                const delayMs = getRetryDelayMs(error, attempt);
                const delaySec = (delayMs / 1000).toFixed(1);
                logger.warn(
                    `[GeminiClient] ${label} — retryable error (attempt ${attempt + 1}/${MAX_RETRIES}). ` +
                    `Waiting ${delaySec}s before retry...`
                );
                await sleep(delayMs);
                continue;
            }

            // Not a rate limit error, or retries exhausted — rethrow
            throw error;
        }
    }

    throw lastError;
}

let nextAvailableCallTime = 0;
const RATE_LIMIT_DELAY_MS = 15000; // 15 seconds per request (max 4 per minute, safely below 5 RPM limit)

const enforceRateLimit = async () => {
    const now = Date.now();
    if (now < nextAvailableCallTime) {
        const delay = nextAvailableCallTime - now;
        nextAvailableCallTime += RATE_LIMIT_DELAY_MS;
        await sleep(delay);
    } else {
        nextAvailableCallTime = now + RATE_LIMIT_DELAY_MS;
    }
};

export const generateLLMResponse = async (systemPrompt: string, userContent: string): Promise<string> => {
    const client = getClient();

    const text = await withRetry('generateContent', async () => {
        await enforceRateLimit();
        const model = client.getGenerativeModel({ model: GEMINI_LLM_MODEL });
        const response = await model.generateContent({
            contents: [
                {
                    role: 'user',
                    parts: [{ text: systemPrompt.split('{{POST_JSON}}').join(userContent) }],
                },
            ],

        });

        const raw = response.response.text();
        if (!raw) throw new Error('Gemini returned an empty response');
        return raw.trim();
    });

    return text;
};

export const generateEmbedding = async (text: string): Promise<number[]> => {
    const client = getOllamaClient();

    const embedding = await withRetry('embedContent', async () => {
        await enforceRateLimit();

        const response = await client.post<{ embedding: number[] }>('/embeddings', {
            model: 'bge-m3',
            prompt: text
        });

        const values = response.data?.embedding;
        if (!values || values.length === 0) {
            throw new Error(`Ollama returned empty embedding for: "${text.slice(0, 50)}..."`);
        }
        return values;
    });

    logger.debug(`[OllamaClient] Embedding (dim=${embedding.length}) for: "${text.slice(0, 40)}..."`);
    return embedding;
};
