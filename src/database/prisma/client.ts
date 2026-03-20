import { PrismaClient } from '@prisma/client';
import { config } from '@/config';
import { log } from '@/logger';

/**
 * Prisma Client Instance
 *
 * This adapter is completely independent and can be removed if not needed.
 * To remove: Delete this folder and remove Prisma from package.json dependencies.
 */

export const prisma = new PrismaClient({
    log: config.isDevelopment
        ? ['query', 'info', 'warn', 'error']
        : ['error'],
    errorFormat: config.isDevelopment ? 'pretty' : 'minimal',
});

// Add middleware for logging
prisma.$use(async (params, next) => {
    const before = Date.now();
    const result = await next(params);
    const after = Date.now();

    log.debug(`Prisma Query: ${params.model}.${params.action}`, {
        duration: `${after - before}ms`,
    });

    return result;
});

/**
 * Connect to database
 */
export const connect = async (): Promise<void> => {
    try {
        await prisma.$connect();
        log.info('Prisma connected to database');
    } catch (error) {
        log.error('Failed to connect Prisma', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
    }
};

/**
 * Disconnect from database
 */
export const disconnect = async (): Promise<void> => {
    await prisma.$disconnect();
    log.info('Prisma disconnected from database');
};

/**
 * Check connection health
 */
export const healthCheck = async (): Promise<boolean> => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        return true;
    } catch {
        return false;
    }
};

// Backward compatibility object
export const prismaConnection = {
    connect,
    disconnect,
    healthCheck,
    getClient: () => prisma,
};

export default prisma;
