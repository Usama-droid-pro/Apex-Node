import http from 'http';

import { config } from '@/config';
import { createApp } from '@/app';
import { initLoaders, shutdownLoaders } from '@/loaders';
import { log } from '@/logger';

const startServer = async (): Promise<void> => {
    try {
        log.info('🚀 Starting server...');
        log.info(`Environment: ${config.env}`);

        await initLoaders();

        const app = createApp();
        const server = http.createServer(app);

        server.listen(config.port, () => {
            log.info(`✅ Server running on http://localhost:${config.port}`);
            log.info(`📚 API available at http://localhost:${config.port}${config.apiPath}`);
            log.info(`❤️  Health check at http://localhost:${config.port}/health`);
        });

        const gracefulShutdown = async (signal: string): Promise<void> => {
            log.info(`${signal} received. Starting graceful shutdown...`);

            server.close(async () => {
                log.info('HTTP server closed');

                try {
                    await shutdownLoaders();
                    log.info('👋 Graceful shutdown completed');
                    process.exit(0);
                } catch (error) {
                    log.error('Error during graceful shutdown', {
                        error: error instanceof Error ? error.message : 'Unknown error',
                    });
                    process.exit(1);
                }
            });

            setTimeout(() => {
                log.error('Forced shutdown after timeout');
                process.exit(1);
            }, 30000);
        };

        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));

        process.on('uncaughtException', (error) => {
            log.error('Uncaught Exception', { error: error.message, stack: error.stack });
            gracefulShutdown('uncaughtException');
        });

        process.on('unhandledRejection', (reason, promise) => {
            log.error('Unhandled Rejection', { reason, promise: promise.toString() });
        });

    } catch (error) {
        log.error('Failed to start server', {
            error: error instanceof Error ? error.message : 'Unknown error',
            stack: error instanceof Error ? error.stack : undefined,
        });
        process.exit(1);
    }
};

startServer();
