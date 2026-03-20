import { emailService } from './email.service';
import { log } from '@/logger';

/**
 * Email Payload Interface
 */
export interface EmailPayload {
    to: string | string[];
    subject: string;
    template?: string;
    context?: Record<string, string>;
    html?: string;
    text?: string;
}

/**
 * Email Dispatcher
 *
 * Smart email routing — automatically uses BullMQ queues if available,
 * otherwise falls back to direct Nodemailer sending.
 *
 * HOW IT WORKS:
 * - If `src/queues/` exists and Redis is connected → emails go through BullMQ
 *   (async, retryable, scalable across multiple server instances)
 * - If `src/queues/` is deleted or Redis is down → emails are sent directly
 *   via Nodemailer (synchronous, good for simple setups)
 *
 * TO REMOVE QUEUE SUPPORT:
 * Simply delete the `src/queues/` folder. This dispatcher will automatically
 * fall back to direct sending. No code changes needed here.
 */
export const dispatchEmail = async (data: EmailPayload): Promise<void> => {
    // Try queue-based sending first
    try {
        const queues = await import('@/queues');

        if (queues.areQueuesAvailable()) {
            await queues.emailQueue.add('send-email', data);
            log.debug('Email dispatched via queue', { to: data.to, subject: data.subject });
            return;
        }
    } catch {
        // Queues module not available (folder deleted or import failed)
        // This is expected when queues are removed — fall through to direct send
    }

    // Fallback: send directly via Nodemailer
    log.debug('Sending email directly (queues not available)', { to: data.to, subject: data.subject });

    try {
        await emailService.sendEmail({
            to: data.to,
            subject: data.subject,
            template: data.template,
            context: data.context,
            html: data.html,
            text: data.text,
        });
    } catch (error) {
        log.error('Direct email send failed', {
            error: error instanceof Error ? error.message : 'Unknown error',
            to: data.to,
            subject: data.subject,
        });
        // Don't throw — email failure shouldn't break the main auth flow
    }
};

export const emailDispatcher = {
    send: dispatchEmail,
};

export default emailDispatcher;
