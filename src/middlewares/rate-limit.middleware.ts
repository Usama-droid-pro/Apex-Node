/* eslint-disable @typescript-eslint/no-explicit-any */
import rateLimit, { RateLimitRequestHandler, Options } from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { Request, Response } from 'express';
import { config } from '@/config';
import { getRedisClient } from '@/loaders/redis.loader';
import { ApiError } from '@/common/responses';
import { RESPONSE_MESSAGES, HTTP_STATUS } from '@/constants';
import { log } from '@/logger';

/**
 * Rate Limiter Configuration
 */
interface RateLimiterConfig {
    windowMs?: number;
    max?: number;
    message?: string;
    keyGenerator?: (req: Request) => string;
    skipSuccessfulRequests?: boolean;
    skipFailedRequests?: boolean;
}

/**
 * Create a rate limiter middleware
 */
const createRateLimiter = (customConfig: RateLimiterConfig = {}): RateLimitRequestHandler => {
    const redisClient = getRedisClient();

    const options: Partial<Options> = {
        windowMs: customConfig.windowMs || config.rateLimit.windowMs,
        max: customConfig.max || config.rateLimit.maxRequests,
        standardHeaders: true,
        legacyHeaders: false,
        skipSuccessfulRequests: customConfig.skipSuccessfulRequests || false,
        skipFailedRequests: customConfig.skipFailedRequests || false,

        keyGenerator: customConfig.keyGenerator || ((req: Request): string => {
            const forwarded = req.headers['x-forwarded-for'];
            const ip = forwarded
                ? (forwarded as string).split(',')[0].trim()
                : req.ip || 'unknown';
            return ip;
        }),

        handler: (_req: Request, res: Response) => {
            res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json(
                ApiError.tooManyRequests(customConfig.message || RESPONSE_MESSAGES.TOO_MANY_REQUESTS).toJSON()
            );
        },

        skip: (_req: Request): boolean => {
            return false;
        },
    };

    // Use Redis store if available
    if (redisClient) {
        try {
            options.store = new RedisStore({
                sendCommand: async (...args: string[]) => {
                    return redisClient.call(args[0], ...args.slice(1)) as any;
                },
                prefix: 'rl:',
            });
            log.debug('Rate limiter using Redis store');
        } catch (error) {
            log.warn('Failed to create Redis rate limit store, using memory store', {
                error: error instanceof Error ? error.message : 'Unknown error',
            });
        }
    } else {
        log.debug('Rate limiter using memory store (Redis not available)');
    }

    return rateLimit(options);
};

/**
 * General API rate limiter
 */
export const apiLimiter = createRateLimiter();

/**
 * Strict rate limiter for sensitive endpoints
 */
export const strictLimiter = createRateLimiter({
    max: 20,
    message: 'Too many requests from this IP. Please try again later.',
});

/**
 * Auth rate limiter (for login/register)
 */
export const authLimiter = createRateLimiter({
    windowMs: config.rateLimit.login.windowMs,
    max: config.rateLimit.login.maxAttempts,
    message: 'Too many authentication attempts. Please try again later.',
    skipSuccessfulRequests: true,
});

/**
 * Password reset rate limiter
 */
export const passwordResetLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 3,
    message: 'Too many password reset attempts. Please try again later.',
});

/**
 * Email verification rate limiter
 */
export const emailVerificationLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: 'Too many email verification attempts. Please try again later.',
});

/**
 * Create custom rate limiter
 */
export const customLimiter = createRateLimiter;

export default apiLimiter;
