import winston from 'winston';
import path from 'path';
import { config } from '@/config';

/**
 * Custom log format
 */
const customFormat = winston.format.printf(({ level, message, timestamp, stack, ...meta }) => {
    let log = `${timestamp} [${level.toUpperCase()}]: ${message}`;

    // Add metadata if present
    if (Object.keys(meta).length > 0) {
        log += ` ${JSON.stringify(meta)}`;
    }

    // Add stack trace for errors
    if (stack) {
        log += `\n${stack}`;
    }

    return log;
});

/**
 * Console format with colors
 */
const consoleFormat = winston.format.combine(
    winston.format.colorize({ all: true }),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    customFormat
);

/**
 * File format (without colors)
 */
const fileFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    customFormat
);

/**
 * JSON format for structured logging
 */
const jsonFormat = winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
);

/**
 * Create Winston logger instance
 */
const logger = winston.createLogger({
    level: config.logging.level,
    defaultMeta: { service: 'nodejs-template' },
    transports: [
        // Console transport for development
        new winston.transports.Console({
            format: consoleFormat,
            silent: config.isTest, // Silent during tests
        }),
    ],
    // Don't exit on uncaught exceptions
    exitOnError: false,
});

// Add file transports in production
if (config.isProduction || config.isDevelopment) {
    const logDir = path.resolve(process.cwd(), config.logging.dir);

    // Error log file
    logger.add(
        new winston.transports.File({
            filename: path.join(logDir, 'error.log'),
            level: 'error',
            format: fileFormat,
            maxsize: 10 * 1024 * 1024, // 10MB
            maxFiles: 5,
        })
    );

    // Combined log file
    logger.add(
        new winston.transports.File({
            filename: path.join(logDir, 'combined.log'),
            format: fileFormat,
            maxsize: 10 * 1024 * 1024, // 10MB
            maxFiles: 5,
        })
    );
}

/**
 * Logger interface for type safety
 */
export interface Logger {
    error: (message: string, meta?: object) => void;
    warn: (message: string, meta?: object) => void;
    info: (message: string, meta?: object) => void;
    http: (message: string, meta?: object) => void;
    debug: (message: string, meta?: object) => void;
}

/**
 * Export logger with proper typing
 */
export const log: Logger = {
    error: (message: string, meta?: object) => logger.error(message, meta),
    warn: (message: string, meta?: object) => logger.warn(message, meta),
    info: (message: string, meta?: object) => logger.info(message, meta),
    http: (message: string, meta?: object) => logger.log('http', message, meta),
    debug: (message: string, meta?: object) => logger.debug(message, meta),
};

export { logger, jsonFormat, fileFormat, consoleFormat };
export default logger;
