import { Job } from 'bullmq';
import { emailService } from '@/emails';
import { EmailJobData } from '@/queues/email.queue';
import { log } from '@/logger';

/**
 * Email Job Handler
 *
 * Processes email jobs from the queue.
 */
export const processEmailJob = async (job: Job<EmailJobData>): Promise<void> => {
    const { to, subject, template, context, html, text } = job.data;

    log.debug(`Processing email job ${job.id}`, { to, subject });

    try {
        await emailService.sendEmail({
            to,
            subject,
            template,
            context,
            html,
            text,
        });

        log.info(`Email job ${job.id} completed`, { to, subject });
    } catch (error) {
        log.error(`Email job ${job.id} failed`, {
            error: error instanceof Error ? error.message : 'Unknown error',
            to,
            subject,
        });
        throw error;
    }
};

export default processEmailJob;
