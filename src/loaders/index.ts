import { log } from '@/logger';
import { mongooseLoader } from './mongoose.loader';
import { redisLoader } from './redis.loader';
import { rbacLoader } from './rbac.loader';

/**
 * Application Loaders
 *
 * Initializes all application dependencies in the correct order.
 * Each loader is independent and can fail gracefully.
 */

interface LoaderResult {
    name: string;
    success: boolean;
    error?: Error;
}

/**
 * Run all loaders
 */
export const initLoaders = async (): Promise<LoaderResult[]> => {
    const results: LoaderResult[] = [];

    log.info('🚀 Starting application loaders...');

    // 1. Database connection (required)
    try {
        await mongooseLoader();
        results.push({ name: 'mongoose', success: true });
        log.info('✅ MongoDB connected');
    } catch (error) {
        results.push({ name: 'mongoose', success: false, error: error as Error });
        log.error('❌ MongoDB connection failed', { error: (error as Error).message });
        throw error; // Database is required, stop initialization
    }

    // 2. Redis connection (required for queues)
    try {
        await redisLoader();
        results.push({ name: 'redis', success: true });
        log.info('✅ Redis connected');
    } catch (error) {
        results.push({ name: 'redis', success: false, error: error as Error });
        log.warn('⚠️ Redis connection failed - queues will not work', {
            error: (error as Error).message,
        });
        // Continue without Redis for basic functionality
    }

    // 3. RBAC Seeding (auto-create roles and permissions)
    try {
        await rbacLoader();
        results.push({ name: 'rbac', success: true });
        log.info('✅ RBAC system initialized');
    } catch (error) {
        results.push({ name: 'rbac', success: false, error: error as Error });
        log.warn('⚠️ RBAC initialization failed', { error: (error as Error).message });
        // Continue without RBAC seeding
    }

    log.info('🎉 All loaders completed');

    return results;
};

/**
 * Graceful shutdown
 */
export const shutdownLoaders = async (): Promise<void> => {
    log.info('🛑 Shutting down loaders...');

    // Disconnect in reverse order
    const { mongooseConnection } = await import('@/database/mongoose');
    await mongooseConnection.disconnect();

    log.info('👋 All loaders shut down gracefully');
};

export { mongooseLoader } from './mongoose.loader';
export { redisLoader } from './redis.loader';
export { rbacLoader } from './rbac.loader';
