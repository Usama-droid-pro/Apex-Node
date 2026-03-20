import { config } from './index';
import { RedisOptions } from 'ioredis';

/**
 * Redis Configuration
 * Provides Redis connection options for queues and rate limiting
 */
export const redisConfig = {
    /**
     * Connection options for ioredis
     */
    connection: {
        host: config.redis.host,
        port: config.redis.port,
        password: config.redis.password || undefined,
        db: config.redis.db,
        maxRetriesPerRequest: null, // Required for BullMQ
        enableReadyCheck: false,
        retryStrategy: (times: number) => {
            if (times > 3) {
                return null; // Stop retrying
            }
            return Math.min(times * 200, 2000);
        },
    } as RedisOptions,

    /**
     * Get connection URL
     */
    get url(): string {
        return config.redis.url;
    },

    /**
     * BullMQ queue options
     */
    bullmq: {
        defaultJobOptions: {
            attempts: 3,
            backoff: {
                type: 'exponential',
                delay: 1000,
            },
            removeOnComplete: {
                count: 100,
                age: 24 * 60 * 60, // 24 hours
            },
            removeOnFail: {
                count: 1000,
                age: 7 * 24 * 60 * 60, // 7 days
            },
        },
    },

    /**
     * Rate limiter store options
     */
    rateLimiter: {
        prefix: 'rl:',
        sendCommand: true,
    },
};

export default redisConfig;
