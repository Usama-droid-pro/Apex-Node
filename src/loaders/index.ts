import { log } from '@/logger';
import { mongooseLoader } from './mongoose.loader';
import { rbacLoader } from './rbac.loader';

interface LoaderResult {
    name: string;
    success: boolean;
    error?: Error;
}

export const initLoaders = async (): Promise<LoaderResult[]> => {
    const results: LoaderResult[] = [];

    log.info('🚀 Starting application loaders...');

    try {
        await mongooseLoader();
        results.push({ name: 'mongoose', success: true });
        log.info('✅ MongoDB connected');
    } catch (error) {
        results.push({ name: 'mongoose', success: false, error: error as Error });
        log.error('❌ MongoDB connection failed', { error: (error as Error).message });
        throw error;
    }

    try {
        await rbacLoader();
        results.push({ name: 'rbac', success: true });
        log.info('✅ RBAC system initialized');
    } catch (error) {
        results.push({ name: 'rbac', success: false, error: error as Error });
        log.warn('⚠️ RBAC initialization failed', { error: (error as Error).message });
    }

    log.info('🎉 All loaders completed');

    return results;
};

export const shutdownLoaders = async (): Promise<void> => {
    log.info('🛑 Shutting down loaders...');
    const { mongooseConnection } = await import('@/database/mongoose');
    await mongooseConnection.disconnect();
    log.info('👋 All loaders shut down gracefully');
};

export { mongooseLoader } from './mongoose.loader';
export { rbacLoader } from './rbac.loader';
