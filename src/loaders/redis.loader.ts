import Redis from 'ioredis';
import { redisConfig } from '@/config/redis.config';
import { log } from '@/logger';

let redisClient: Redis | null = null;

/**
 * Redis Loader
 *
 * Initializes the Redis connection for queues and rate limiting.
 * Fails fast and disconnects cleanly if Redis is not running.
 */
export const redisLoader = async (): Promise<Redis> => {
    log.debug('Initializing Redis connection...');

    if (redisClient && redisClient.status === 'ready') {
        return redisClient;
    }

    return new Promise((resolve, reject) => {
        let settled = false;

        const client = new Redis({
            ...redisConfig.connection,
            // Override retry — don't retry during initial connection
            retryStrategy: (times: number) => {
                if (!settled) {
                    // During initial connection, don't retry
                    return null;
                }
                // After connected, allow limited retries
                if (times > 3) return null;
                return Math.min(times * 200, 2000);
            },
            lazyConnect: true, // Don't connect immediately
        });

        client.on('ready', () => {
            if (!settled) {
                settled = true;
                redisClient = client;
                log.debug('Redis client ready');
                resolve(client);
            }
        });

        client.on('error', (error) => {
            if (!settled) {
                settled = true;
                // Disconnect to prevent reconnection spam
                client.disconnect(false);
                reject(error);
            }
            // After initial connection, log errors but don't spam
        });

        // Manually connect
        client.connect().catch(() => {
            // Error is handled by the 'error' event
        });

        // Timeout for connection
        setTimeout(() => {
            if (!settled) {
                settled = true;
                client.disconnect(false);
                reject(new Error('Redis connection timeout (5s)'));
            }
        }, 5000);
    });
};

/**
 * Get Redis client instance
 */
export const getRedisClient = (): Redis | null => {
    return redisClient;
};

/**
 * Close Redis connection
 */
export const closeRedisConnection = async (): Promise<void> => {
    if (redisClient) {
        await redisClient.quit();
        redisClient = null;
        log.info('Redis connection closed');
    }
};

export default redisLoader;
