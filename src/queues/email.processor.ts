import { Worker, Job } from 'bullmq';
import { redisConfig } from '@/config/redis.config';
import { emailService } from '@/emails';
import { EmailJobData } from './email.queue';
import { log } from '@/logger';

/**
 * Email Processor
 *
 * BullMQ worker that processes email jobs from the queue.
 * Requires Redis to be connected.
 *
 * This file lives in `src/queues/` — to remove queue support,
 * delete this entire folder.
 */

let worker: Worker<EmailJobData> | null = null;

/**
 * Start the email processor
 */
export const start = (): Worker<EmailJobData> => {
    if (worker) {
        return worker;
    }

    worker = new Worker<EmailJobData>(
        'email-queue',
        async (job: Job<EmailJobData>) => {
            log.debug(`Processing email job ${job.id}`, {
                to: job.data.to,
                subject: job.data.subject,
            });

            try {
                await emailService.sendEmail({
                    to: job.data.to,
                    subject: job.data.subject,
                    template: job.data.template,
                    context: job.data.context,
                    html: job.data.html,
                    text: job.data.text,
                });

                log.info(`Email job ${job.id} completed successfully`);
            } catch (error) {
                log.error(`Email job ${job.id} failed`, {
                    error: error instanceof Error ? error.message : 'Unknown error',
                });
                throw error;
            }
        },
        {
            connection: redisConfig.connection,
            concurrency: 5,
            limiter: {
                max: 10,
                duration: 1000,
            },
        }
    );

    worker.on('completed', (job) => {
        log.debug(`Email job ${job.id} completed`);
    });

    worker.on('failed', (job, err) => {
        log.error(`Email job ${job?.id} failed`, {
            error: err.message,
            attempts: job?.attemptsMade,
        });
    });

    worker.on('error', (err) => {
        log.error('Email worker error', { error: err.message });
    });

    log.info('Email processor started');

    return worker;
};

/**
 * Stop the email processor
 */
export const stop = async (): Promise<void> => {
    if (worker) {
        await worker.close();
        worker = null;
        log.info('Email processor stopped');
    }
};

/**
 * Check if processor is running
 */
export const isRunning = (): boolean => {
    return worker !== null && !worker.closing;
};

export const emailProcessor = {
    start,
    stop,
    isRunning,
};

export default emailProcessor;
