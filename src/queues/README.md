# Queue System (Optional)

This folder contains the **BullMQ queue system** for background job processing. It requires **Redis** to be running.

## What It Does

- **Email Queue**: Emails (verification, password reset) are sent asynchronously via a job queue
- **Retry Logic**: Failed emails are automatically retried 3 times with exponential backoff
- **Scalable**: Multiple server instances share the same Redis-backed queue

## Requirements

- Redis server running (locally or via Docker)
- `bullmq` and `ioredis` npm packages (already in `package.json`)

## How to Remove (If You Don't Need Queues)

If your app doesn't need background job processing, you can safely remove this:

### Steps:

1. **Delete these folders:**
   ```bash
   rm -rf src/queues/
   rm -rf src/jobs/
   ```

2. **Remove queue imports from `src/server.ts`:**
   ```typescript
   // DELETE these lines:
   import { initializeQueues, shutdownQueues } from '@/queues';

   // DELETE the queue initialization block in startServer()
   // DELETE the shutdownQueues() call in gracefulShutdown()
   ```

3. **Optionally remove packages** (if you don't use Redis for anything else):
   ```bash
   npm uninstall bullmq ioredis rate-limit-redis
   ```

4. **Optionally remove Redis loader** (`src/loaders/redis.loader.ts`) and its import in `src/loaders/index.ts`

### What Happens After Removal:

- ✅ Emails are sent **directly** via Nodemailer (synchronous)
- ✅ Rate limiting falls back to **in-memory** store
- ✅ Auth, user management, and all other features work normally
- ❌ No retry on failed emails (they fail silently)
- ❌ No job monitoring dashboard

## Files

| File | Description |
|------|-------------|
| `index.ts` | Queue initialization, shutdown, and availability check |
| `email.queue.ts` | BullMQ queue definition for email jobs |
| `email.processor.ts` | BullMQ worker that processes email jobs |
