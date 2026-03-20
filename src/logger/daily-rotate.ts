import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';
import { config } from '@/config';

const logDir = path.resolve(process.cwd(), config.logging.dir);

/**
 * Daily Rotate File Transport for Error Logs
 */
export const errorRotateTransport = new DailyRotateFile({
    filename: path.join(logDir, 'error-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    level: 'error',
    maxSize: '20m',
    maxFiles: '30d',
    format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    zippedArchive: true,
});

/**
 * Daily Rotate File Transport for Info Logs
 */
export const infoRotateTransport = new DailyRotateFile({
    filename: path.join(logDir, 'info-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    level: 'info',
    maxSize: '20m',
    maxFiles: '14d',
    format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.json()
    ),
    zippedArchive: true,
});

/**
 * Daily Rotate File Transport for Combined Logs
 */
export const combinedRotateTransport = new DailyRotateFile({
    filename: path.join(logDir, 'combined-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    maxSize: '20m',
    maxFiles: '7d',
    format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.json()
    ),
    zippedArchive: true,
});

/**
 * Add event listeners for rotation
 */
errorRotateTransport.on('rotate', (oldFilename, newFilename) => {
    // Can add custom logic when log file rotates
    console.log(`Error log rotated: ${oldFilename} -> ${newFilename}`);
});

infoRotateTransport.on('rotate', (oldFilename, newFilename) => {
    console.log(`Info log rotated: ${oldFilename} -> ${newFilename}`);
});

combinedRotateTransport.on('rotate', (oldFilename, newFilename) => {
    console.log(`Combined log rotated: ${oldFilename} -> ${newFilename}`);
});

/**
 * Create logger with daily rotating files
 */
export const createDailyRotateLogger = (): winston.Logger => {
    const logger = winston.createLogger({
        level: config.logging.level,
        defaultMeta: { service: 'nodejs-template' },
        transports: [
            // Console transport
            new winston.transports.Console({
                format: winston.format.combine(
                    winston.format.colorize({ all: true }),
                    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
                    winston.format.printf(({ level, message, timestamp }) => {
                        return `${timestamp} [${level}]: ${message}`;
                    })
                ),
                silent: config.isTest,
            }),
        ],
        exitOnError: false,
    });

    // Add daily rotating file transports in non-test environment
    if (!config.isTest) {
        logger.add(errorRotateTransport);
        logger.add(infoRotateTransport);
        logger.add(combinedRotateTransport);
    }

    return logger;
};

export default {
    errorRotateTransport,
    infoRotateTransport,
    combinedRotateTransport,
    createDailyRotateLogger,
};
