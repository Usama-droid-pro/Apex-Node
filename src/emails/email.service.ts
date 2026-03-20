import nodemailer, { Transporter, SendMailOptions } from 'nodemailer';
import fs from 'fs/promises';
import path from 'path';
import { mailConfig } from '@/config/mail.config';
import { log } from '@/logger';

/**
 * Email Service
 *
 * Handles email sending using Nodemailer.
 */


let transporter: Transporter | null = null;

/**
 * Get or create transporter
 */
const getTransporter = (): Transporter => {
    if (!transporter) {
        transporter = nodemailer.createTransport(mailConfig.transport as any);

        // Verify connection
        transporter.verify((error) => {
            if (error) {
                log.error('Email transporter verification failed', { error: error.message });
            } else {
                log.info('Email transporter ready');
            }
        });
    }

    return transporter;
};

/**
 * Load email template
 */
const loadTemplate = async (
    templateName: string,
    type: 'html' | 'text'
): Promise<string | null> => {
    const extension = type === 'html' ? '.html' : '.txt';
    const templatePath = path.join(
        process.cwd(),
        'src/emails/templates',
        type,
        `${templateName}${extension}`
    );

    try {
        return await fs.readFile(templatePath, 'utf-8');
    } catch {
        log.warn(`Template not found: ${templatePath}`);
        return null;
    }
};

/**
 * Replace template variables
 */
const replaceVariables = (template: string, context: Record<string, string>): string => {
    let result = template;

    Object.entries(context).forEach(([key, value]) => {
        const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
        result = result.replace(regex, value);
    });

    return result;
};

/**
 * Send email
 */
export const sendEmail = async (options: {
    to: string | string[];
    subject: string;
    template?: string;
    context?: Record<string, string>;
    html?: string;
    text?: string;
    attachments?: SendMailOptions['attachments'];
}): Promise<void> => {
    const { to, subject, template, context = {}, html, text, attachments } = options;

    try {
        let htmlContent = html;
        let textContent = text;

        // Load template if specified
        if (template) {
            const htmlTemplate = await loadTemplate(template, 'html');
            const textTemplate = await loadTemplate(template, 'text');

            if (htmlTemplate) {
                htmlContent = replaceVariables(htmlTemplate, context);
            }

            if (textTemplate) {
                textContent = replaceVariables(textTemplate, context);
            }
        }

        const mailOptions: SendMailOptions = {
            from: mailConfig.defaults.from,
            to: Array.isArray(to) ? to.join(', ') : to,
            subject,
            html: htmlContent,
            text: textContent,
            attachments,
        };

        const emailTransporter = getTransporter();
        const info = await emailTransporter.sendMail(mailOptions);

        log.info('Email sent', {
            messageId: info.messageId,
            to,
            subject,
        });
    } catch (error) {
        log.error('Failed to send email', {
            error: error instanceof Error ? error.message : 'Unknown error',
            to,
            subject,
        });
        throw error;
    }
};

/**
 * Send verification email
 */
export const sendVerificationEmail = async (to: string, verificationUrl: string): Promise<void> => {
    await sendEmail({
        to,
        subject: 'Verify your email address',
        template: 'account-verification',
        context: {
            verificationUrl,
            expiresIn: '24 hours',
        },
    });
};

/**
 * Send password reset email
 */
export const sendPasswordResetEmail = async (to: string, resetUrl: string): Promise<void> => {
    await sendEmail({
        to,
        subject: 'Reset your password',
        template: 'password-reset',
        context: {
            resetUrl,
            expiresIn: '1 hour',
        },
    });
};

/**
 * Send OTP email
 */
export const sendOtpEmail = async (to: string, otp: string): Promise<void> => {
    await sendEmail({
        to,
        subject: 'Your verification code',
        template: 'otp',
        context: {
            otp,
            expiresIn: '10 minutes',
        },
    });
};

/**
 * Close transporter
 */
export const close = (): void => {
    if (transporter) {
        transporter.close();
        transporter = null;
    }
};

export const emailService = {
    sendEmail,
    sendVerificationEmail,
    sendPasswordResetEmail,
    sendOtpEmail,
    close,
};

export default emailService;
