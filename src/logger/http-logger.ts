/* eslint-disable @typescript-eslint/no-unused-vars */
import morgan, { StreamOptions } from 'morgan';
import { Request } from 'express';
import { logger } from './winston';
import { config } from '@/config';

/**
 * Stream for Morgan to use Winston
 */
const stream: StreamOptions = {
    write: (message: string) => {
        logger.log('http', message.trim());
    },
};

/**
 * Skip logging in test environment
 */
const skip = () => {
    return config.isTest;
};

/**
 * Custom tokens for Morgan
 */
morgan.token('user-id', (req: Request) => {
    const user = (req as any).user;
    return user?.id || 'anonymous';
});

morgan.token('body', (req: Request) => {
    const sensitiveFields = ['password', 'token', 'secret', 'authorization'];
    const sanitizedBody = { ...req.body };

    sensitiveFields.forEach((field) => {
        if (sanitizedBody[field]) {
            sanitizedBody[field] = '[REDACTED]';
        }
    });

    return Object.keys(sanitizedBody).length > 0 ? JSON.stringify(sanitizedBody) : '-';
});

/**
 * Custom Morgan formats
 */
const formats = {
    development: ':method :url :status :response-time ms - :res[content-length]',
    production: JSON.stringify({
        method: ':method',
        url: ':url',
        status: ':status',
        responseTime: ':response-time ms',
        contentLength: ':res[content-length]',
        userAgent: ':user-agent',
        ip: ':remote-addr',
        userId: ':user-id',
    }),
    detailed:
        ':remote-addr - :user-id [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" :response-time ms',
};

/**
 * HTTP Logger middleware using Morgan with Winston
 */
export const httpLogger = morgan(
    config.isProduction ? formats.production : formats.development,
    { stream, skip }
);

/**
 * Create custom HTTP logger with specified format
 */
export const createHttpLogger = (format: keyof typeof formats = 'development') => {
    return morgan(formats[format], { stream, skip });
};

export default httpLogger;
