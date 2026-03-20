import 'module-alias/register';
import http from 'http';

import { config } from '@/config';
import { createApp } from '@/app';
import { initLoaders, shutdownLoaders } from '@/loaders';
import { initializeQueues, shutdownQueues } from '@/queues';
import { log } from '@/logger';

/**
 * Start the server
 */
const startServer = async (): Promise<void> => {
    try {
        log.info('🚀 Starting server...');
        log.info(`Environment: ${config.env}`);

        // Initialize loaders (database, redis, rbac)
        await initLoaders();

        // Initialize queues
        try {
            await initializeQueues();
        } catch (error) {
            log.warn('Queue initialization failed - continuing without queues', {
                error: error instanceof Error ? error.message : 'Unknown error',
            });
        }

        // Create Express app
        const app = createApp();

        // Create HTTP server
        const server = http.createServer(app);

        // Start listening
        server.listen(config.port, () => {
            log.info(`✅ Server running on http://localhost:${config.port}`);
            log.info(`📚 API available at http://localhost:${config.port}${config.apiPath}`);
            log.info(`❤️  Health check at http://localhost:${config.port}/health`);
        });

        // ==========================================================================
        // GRACEFUL SHUTDOWN
        // ==========================================================================
        const gracefulShutdown = async (signal: string): Promise<void> => {
            log.info(`${signal} received. Starting graceful shutdown...`);

            // Stop accepting new connections
            server.close(async () => {
                log.info('HTTP server closed');

                try {
                    // Shutdown queues
                    await shutdownQueues();

                    // Shutdown loaders (database connections)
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

            // Force shutdown after 30 seconds
            setTimeout(() => {
                log.error('Forced shutdown after timeout');
                process.exit(1);
            }, 30000);
        };

        // Handle shutdown signals
        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));

        // Handle uncaught exceptions
        process.on('uncaughtException', (error) => {
            log.error('Uncaught Exception', { error: error.message, stack: error.stack });
            gracefulShutdown('uncaughtException');
        });

        // Handle unhandled promise rejections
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

// Start the server
startServer();
