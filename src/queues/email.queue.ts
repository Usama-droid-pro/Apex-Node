import { Queue, QueueEvents } from 'bullmq';
import { redisConfig } from '@/config/redis.config';
import { log } from '@/logger';

/**
 * Email Job Data Interface
 */
export interface EmailJobData {
    to: string | string[];
    subject: string;
    template?: string;
    context?: Record<string, string>;
    html?: string;
    text?: string;
}

/**
 * Email Queue
 *
 * BullMQ queue for handling email sending asynchronously.
 * Requires Redis to be connected.
 *
 * This file lives in `src/queues/` — to remove queue support,
 * delete this entire folder.
 */

let queue: Queue<EmailJobData> | null = null;
let queueEvents: QueueEvents | null = null;

/**
 * Get or create the email queue
 */
export const getQueue = (): Queue<EmailJobData> => {
    if (!queue) {
        queue = new Queue<EmailJobData>('email-queue', {
            connection: redisConfig.connection,
            defaultJobOptions: {
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 1000,
                },
                removeOnComplete: {
                    count: 100,
                    age: 24 * 60 * 60,
                },
                removeOnFail: {
                    count: 1000,
                    age: 7 * 24 * 60 * 60,
                },
            },
        });

        log.debug('Email queue initialized');
    }

    return queue;
};

/**
 * Add email job to the queue
 */
export const add = async (name: string, data: EmailJobData, options = {}): Promise<void> => {
    const q = getQueue();
    await q.add(name, data, { ...options });
    log.debug('Email job queued', { to: data.to, subject: data.subject });
};

/**
 * Get queue events for monitoring
 */
export const getQueueEvents = (): QueueEvents => {
    if (!queueEvents) {
        queueEvents = new QueueEvents('email-queue', {
            connection: redisConfig.connection,
        });

        queueEvents.on('completed', ({ jobId }) => {
            log.debug(`Email job ${jobId} completed`);
        });

        queueEvents.on('failed', ({ jobId, failedReason }) => {
            log.error(`Email job ${jobId} failed`, { reason: failedReason });
        });
    }

    return queueEvents;
};

/**
 * Close queue connections
 */
export const close = async (): Promise<void> => {
    if (queue) {
        await queue.close();
        queue = null;
    }

    if (queueEvents) {
        await queueEvents.close();
        queueEvents = null;
    }

    log.debug('Email queue closed');
};

/**
 * Get queue stats
 */
export const getStats = async (): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
}> => {
    const q = getQueue();

    const [waiting, active, completed, failed] = await Promise.all([
        q.getWaitingCount(),
        q.getActiveCount(),
        q.getCompletedCount(),
        q.getFailedCount(),
    ]);

    return { waiting, active, completed, failed };
};

export const emailQueue = {
    getQueue,
    add,
    getQueueEvents,
    close,
    getStats,
};

export default emailQueue;
