/**
 * Email Module (Core)
 *
 * This module handles all email sending. It works in two modes:
 * - WITH queues (src/queues/ exists + Redis running): Emails are queued via BullMQ
 * - WITHOUT queues: Emails are sent directly via Nodemailer
 *
 * To remove queue support, simply delete the `src/queues/` folder.
 * No changes needed in this module.
 */

export { emailService } from './email.service';
export { emailDispatcher, dispatchEmail } from './email.dispatcher';
export type { EmailPayload } from './email.dispatcher';
