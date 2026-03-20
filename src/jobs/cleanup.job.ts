import { RefreshToken } from '@/database/mongoose';
import { log } from '@/logger';

/**
 * Cleanup Job
 *
 * Cleans up expired tokens and other stale data.
 */
export const cleanupExpiredTokens = async (): Promise<number> => {
    log.debug('Starting cleanup of expired tokens...');

    try {
        const deleted = await RefreshToken.cleanupExpired();

        log.info(`Cleanup completed: ${deleted} expired tokens removed`);

        return deleted;
    } catch (error) {
        log.error('Cleanup job failed', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
    }
};

export default cleanupExpiredTokens;
