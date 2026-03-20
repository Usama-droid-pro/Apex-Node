import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { config } from '@/config';
import { ApiError } from '@/common/responses';
import { log } from '@/logger';

/**
 * CSRF Token Storage (in-memory for simplicity)
 * In production, consider using Redis or session storage
 */
const csrfTokens = new Map<string, { token: string; expires: number }>();

/**
 * CSRF Token Configuration
 */
const CSRF_CONFIG = {
    tokenLength: 32,
    cookieName: 'csrf-token',
    headerName: 'x-csrf-token',
    expirationMs: 60 * 60 * 1000, // 1 hour
};

/**
 * Generate a CSRF token
 */
const generateCsrfToken = (): string => {
    return crypto.randomBytes(CSRF_CONFIG.tokenLength).toString('hex');
};

/**
 * CSRF Token Generation Middleware
 *
 * Generates a CSRF token and attaches it to the response.
 * The token is sent as a cookie and can be read by the client.
 */
export const csrfGenerate = (req: Request, res: Response, next: NextFunction): void => {
    try {
        // Generate a session key (use IP + User-Agent as identifier)
        const sessionKey = generateSessionKey(req);

        // Check if a valid token already exists
        const existing = csrfTokens.get(sessionKey);
        if (existing && existing.expires > Date.now()) {
            // Reuse existing token
            setCsrfCookie(res, existing.token);
            (req as any).csrfToken = () => existing.token;
            return next();
        }

        // Generate new token
        const token = generateCsrfToken();
        const expires = Date.now() + CSRF_CONFIG.expirationMs;

        // Store token
        csrfTokens.set(sessionKey, { token, expires });

        // Set cookie
        setCsrfCookie(res, token);

        // Attach token generator to request
        (req as any).csrfToken = () => token;

        next();
    } catch (error) {
        log.error('CSRF token generation failed', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        next(error);
    }
};

/**
 * CSRF Token Validation Middleware
 *
 * Validates the CSRF token sent in the request header or body.
 * Applies to state-changing methods: POST, PUT, PATCH, DELETE
 */
export const csrfProtect = (req: Request, _res: Response, next: NextFunction): void => {
    // Skip for safe methods
    const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
    if (safeMethods.includes(req.method.toUpperCase())) {
        return next();
    }

    try {
        // Get token from request
        const clientToken =
            req.headers[CSRF_CONFIG.headerName] as string ||
            req.body?._csrf ||
            req.query?._csrf;

        if (!clientToken) {
            return next(ApiError.forbidden('CSRF token missing'));
        }

        // Get stored token
        const sessionKey = generateSessionKey(req);
        const stored = csrfTokens.get(sessionKey);

        if (!stored) {
            return next(ApiError.forbidden('CSRF token not found'));
        }

        if (stored.expires < Date.now()) {
            csrfTokens.delete(sessionKey);
            return next(ApiError.forbidden('CSRF token expired'));
        }

        // Constant-time comparison to prevent timing attacks
        if (!crypto.timingSafeEqual(Buffer.from(stored.token), Buffer.from(clientToken))) {
            return next(ApiError.forbidden('CSRF token invalid'));
        }

        next();
    } catch (error) {
        log.error('CSRF validation failed', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        next(ApiError.forbidden('CSRF validation failed'));
    }
};

/**
 * Generate session key for CSRF token storage
 */
const generateSessionKey = (req: Request): string => {
    const ip = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    return crypto.createHash('sha256').update(`${ip}:${userAgent}`).digest('hex');
};

/**
 * Set CSRF token cookie
 */
const setCsrfCookie = (res: Response, token: string): void => {
    res.cookie(CSRF_CONFIG.cookieName, token, {
        httpOnly: false, // Must be readable by client-side JavaScript
        secure: config.isProduction,
        sameSite: 'strict',
        maxAge: CSRF_CONFIG.expirationMs,
    });
};

/**
 * Cleanup expired tokens (call periodically)
 */
export const cleanupExpiredCsrfTokens = (): number => {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, value] of csrfTokens.entries()) {
        if (value.expires < now) {
            csrfTokens.delete(key);
            cleaned++;
        }
    }

    if (cleaned > 0) {
        log.debug(`Cleaned up ${cleaned} expired CSRF tokens`);
    }

    return cleaned;
};

// Cleanup expired tokens every hour
if (!config.isTest) {
    setInterval(cleanupExpiredCsrfTokens, 60 * 60 * 1000);
}

export default { csrfGenerate, csrfProtect };
