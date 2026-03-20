import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import { Express, Request, Response, NextFunction } from 'express';
import { config } from '@/config';
import { log } from '@/logger';

/**
 * XSS Clean Middleware
 *
 * Sanitizes user input to prevent XSS attacks.
 * Note: xss-clean package is deprecated, using custom implementation.
 */
export const xssClean = () => {
    return (req: Request, _res: Response, next: NextFunction): void => {
        if (req.body) {
            req.body = sanitizeObject(req.body);
        }
        if (req.query) {
            req.query = sanitizeObject(req.query as Record<string, any>);
        }
        if (req.params) {
            req.params = sanitizeObject(req.params);
        }
        next();
    };
};

/**
 * Recursively sanitize an object
 */
const sanitizeObject = (obj: Record<string, any>): Record<string, any> => {
    if (typeof obj !== 'object' || obj === null) {
        return obj;
    }

    if (Array.isArray(obj)) {
        return obj.map((item) => {
            if (typeof item === 'string') {
                return sanitizeString(item);
            }
            if (typeof item === 'object') {
                return sanitizeObject(item);
            }
            return item;
        });
    }

    const sanitized: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
        if (typeof value === 'string') {
            sanitized[key] = sanitizeString(value);
        } else if (typeof value === 'object') {
            sanitized[key] = sanitizeObject(value);
        } else {
            sanitized[key] = value;
        }
    }
    return sanitized;
};

/**
 * Sanitize a string to prevent XSS
 */
const sanitizeString = (str: string): string => {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;')
        .replace(/`/g, '&#96;');
};

/**
 * Apply all security middleware to the Express app
 */
export const applySecurityMiddleware = (app: Express): void => {
    // Helmet - Sets various HTTP headers for security
    app.use(
        helmet({
            // Content Security Policy
            contentSecurityPolicy: config.isProduction
                ? undefined // Use default CSP in production
                : false, // Disable in development for easier debugging

            // Cross-Origin settings
            crossOriginEmbedderPolicy: false,
            crossOriginResourcePolicy: { policy: 'cross-origin' },

            // DNS Prefetch Control
            dnsPrefetchControl: { allow: false },

            // Frameguard - Prevent clickjacking
            frameguard: { action: 'deny' },

            // Hide X-Powered-By header
            hidePoweredBy: true,

            // HSTS - HTTP Strict Transport Security
            hsts: config.isProduction
                ? {
                    maxAge: 31536000, // 1 year
                    includeSubDomains: true,
                    preload: true,
                }
                : false,

            // IE No Open
            ieNoOpen: true,

            // No Sniff - Prevent MIME type sniffing
            noSniff: true,

            // Origin Agent Cluster
            originAgentCluster: true,

            // Permitted Cross-Domain Policies
            permittedCrossDomainPolicies: { permittedPolicies: 'none' },

            // Referrer Policy
            referrerPolicy: { policy: 'strict-origin-when-cross-origin' },

            // XSS Filter (deprecated but still useful for older browsers)
            xssFilter: true,
        })
    );

    // MongoDB Injection Sanitization
    app.use(
        mongoSanitize({
            replaceWith: '_',
            onSanitize: ({ key, req }) => {
                log.warn('MongoDB injection attempt blocked', {
                    key,
                    path: req.path,
                    ip: req.ip,
                });
            },
        })
    );

    // HPP - HTTP Parameter Pollution prevention
    app.use(
        hpp({
            // Whitelist parameters that can have multiple values
            whitelist: ['sort', 'fields', 'page', 'limit', 'filter'],
        })
    );

    // Custom XSS Clean
    app.use(xssClean());

    log.debug('Security middleware applied');
};

export { helmet, mongoSanitize, hpp };
export default applySecurityMiddleware;
