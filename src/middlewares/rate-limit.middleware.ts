import rateLimit, { RateLimitRequestHandler, Options } from 'express-rate-limit';
import { Request, Response } from 'express';
import { config } from '@/config';
import { ApiError } from '@/common/responses';
import { RESPONSE_MESSAGES, HTTP_STATUS } from '@/constants';

interface RateLimiterConfig {
    windowMs?: number;
    max?: number;
    message?: string;
    keyGenerator?: (req: Request) => string;
    skipSuccessfulRequests?: boolean;
    skipFailedRequests?: boolean;
}

const createRateLimiter = (customConfig: RateLimiterConfig = {}): RateLimitRequestHandler => {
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

    return rateLimit(options);
};

export const apiLimiter = createRateLimiter();

export const strictLimiter = createRateLimiter({
    max: 20,
    message: 'Too many requests from this IP. Please try again later.',
});

export const authLimiter = createRateLimiter({
    windowMs: config.rateLimit.login.windowMs,
    max: config.rateLimit.login.maxAttempts,
    message: 'Too many authentication attempts. Please try again later.',
    skipSuccessfulRequests: true,
});

export const passwordResetLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 3,
    message: 'Too many password reset attempts. Please try again later.',
});

export const emailVerificationLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: 'Too many email verification attempts. Please try again later.',
});

export const customLimiter = createRateLimiter;

export default apiLimiter;
