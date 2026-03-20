import { config } from './index';
import { TransportOptions } from 'nodemailer';

/**
 * Mail Configuration
 * Provides email service configuration options
 */
export const mailConfig = {
    /**
     * SMTP transport configuration
     */
    transport: {
        host: config.email.smtp.host,
        port: config.email.smtp.port,
        secure: config.email.smtp.secure,
        auth: {
            user: config.email.smtp.auth.user,
            pass: config.email.smtp.auth.pass,
        },
        // Additional transport options
        pool: true,
        maxConnections: 5,
        maxMessages: 100,
        rateDelta: 1000,
        rateLimit: 10, // emails per second
    } as TransportOptions,

    /**
     * Default email options
     */
    defaults: {
        from: `"${config.email.fromName}" <${config.email.from}>`,
    },

    /**
     * Email templates configuration
     */
    templates: {
        dir: 'src/emails/templates',
        options: {
            extension: '.html',
        },
    },

    /**
     * Queue configuration for emails
     */
    queue: {
        name: 'email-queue',
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: false,
    },

    /**
     * Email verification settings
     */
    verification: {
        tokenExpiration: '24h',
        get expirationMs(): number {
            return 24 * 60 * 60 * 1000; // 24 hours
        },
    },

    /**
     * Password reset settings
     */
    passwordReset: {
        tokenExpiration: '1h',
        get expirationMs(): number {
            return 60 * 60 * 1000; // 1 hour
        },
    },
};

export default mailConfig;
