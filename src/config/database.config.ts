import { config } from './index';

/**
 * Database Configuration
 * Provides database connection options for both MongoDB and Prisma
 */
export const databaseConfig = {
    /**
     * MongoDB configuration options
     */
    mongodb: {
        uri: config.database.mongodb.uri,
        options: {
            // Connection options
            maxPoolSize: 10,
            minPoolSize: 2,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
            // Retry options
            retryWrites: true,
            retryReads: true,
        },
    },

    /**
     * Prisma configuration
     * Only used when DATABASE_URL is provided
     */
    prisma: {
        url: config.database.prisma.url,
        options: {
            log: config.isDevelopment ? ['query', 'info', 'warn', 'error'] : ['error'],
        },
    },

    /**
     * Check which database adapter is configured
     */
    get activeAdapter(): 'mongoose' | 'prisma' | 'none' {
        if (config.database.mongodb.uri) return 'mongoose';
        if (config.database.prisma.url) return 'prisma';
        return 'none';
    },
};

export default databaseConfig;
