/**
 * Queue System (Optional Module)
 *
 * This entire folder is OPTIONAL and can be safely deleted if you don't
 * need background job processing (BullMQ + Redis).
 *
 * REQUIRES: Redis running + `bullmq` and `ioredis` npm packages
 *
 * TO REMOVE:
 * 1. Delete this `src/queues/` folder
 * 2. Delete `src/jobs/` folder (job definitions)
 * 3. Remove the queue imports from `src/server.ts`
 * 4. Optionally remove `bullmq`, `ioredis`, `rate-limit-redis` from package.json
 * 5. Emails will automatically fall back to direct sending via Nodemailer
 *
 * WHAT HAPPENS WITHOUT QUEUES:
 * - Emails are sent directly (synchronously) instead of being queued
 * - Rate limiting falls back to in-memory store instead of Redis
 * - Everything else works normally
 */

import { emailQueue } from './email.queue';
import { emailProcessor } from './email.processor';
import { getRedisClient } from '@/loaders/redis.loader';
import { log } from '@/logger';

let queuesInitialized = false;

/**
 * Initialize all queues (requires Redis)
 */
export const initializeQueues = async (): Promise<void> => {
    log.info('Initializing queues...');

    const redisClient = getRedisClient();
    if (!redisClient || redisClient.status !== 'ready') {
        log.warn('⚠️  Queues skipped — Redis is not available. Emails will be sent directly.');
        return;
    }

    try {
        emailQueue.getQueue();
        emailQueue.getQueueEvents();
        emailProcessor.start();

        queuesInitialized = true;
        log.info('✅ Queues initialized successfully');
    } catch (error) {
        log.error('Failed to initialize queues', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
    }
};

/**
 * Shutdown all queues
 */
export const shutdownQueues = async (): Promise<void> => {
    if (!queuesInitialized) return;

    log.info('Shutting down queues...');

    try {
        await emailProcessor.stop();
        await emailQueue.close();
        log.info('Queues shut down successfully');
    } catch (error) {
        log.error('Error shutting down queues', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};

/**
 * Check if queues are available and running
 */
export const areQueuesAvailable = (): boolean => queuesInitialized;

/**
 * Get queue statistics
 */
export const getQueueStats = async () => {
    if (!queuesInitialized) {
        return { email: { waiting: 0, active: 0, completed: 0, failed: 0 } };
    }

    return {
        email: await emailQueue.getStats(),
    };
};

export { emailQueue } from './email.queue';
export { emailProcessor } from './email.processor';
export type { EmailJobData } from './email.queue';
