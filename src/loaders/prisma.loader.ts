import { prismaConnection } from '@/database/prisma';
import { log } from '@/logger';

/**
 * Prisma Loader
 *
 * Initializes the Prisma client connection.
 * This loader is optional and only needed if using Prisma instead of Mongoose.
 */
export const prismaLoader = async (): Promise<void> => {
    log.debug('Initializing Prisma connection...');

    try {
        await prismaConnection.connect();
    } catch (error) {
        log.error('Prisma loader failed', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
    }
};

export default prismaLoader;
