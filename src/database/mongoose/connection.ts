import mongoose, { ConnectOptions } from 'mongoose';
import { databaseConfig } from '@/config/database.config';
import { log } from '@/logger';

/**
 * MongoDB Connection Manager
 */

let isConnected: boolean = false;

/**
 * Connect to MongoDB
 */
export const connect = async (): Promise<void> => {
    if (isConnected) {
        log.info('MongoDB already connected');
        return;
    }

    const { uri, options } = databaseConfig.mongodb;

    try {
        // Set mongoose options
        mongoose.set('strictQuery', true);

        // Connection event handlers
        mongoose.connection.on('connected', () => {
            log.info('MongoDB connected successfully');
            isConnected = true;
        });

        mongoose.connection.on('error', (error) => {
            log.error('MongoDB connection error', { error: error.message });
            isConnected = false;
        });

        mongoose.connection.on('disconnected', () => {
            log.warn('MongoDB disconnected');
            isConnected = false;
        });

        mongoose.connection.on('reconnected', () => {
            log.info('MongoDB reconnected');
            isConnected = true;
        });

        // Handle process termination
        process.on('SIGINT', async () => {
            await disconnect();
            process.exit(0);
        });

        // Connect to MongoDB
        await mongoose.connect(uri, options as ConnectOptions);

    } catch (error) {
        log.error('Failed to connect to MongoDB', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
    }
};

/**
 * Disconnect from MongoDB
 */
export const disconnect = async (): Promise<void> => {
    if (!isConnected) {
        return;
    }

    try {
        await mongoose.connection.close();
        isConnected = false;
        log.info('MongoDB disconnected gracefully');
    } catch (error) {
        log.error('Error disconnecting from MongoDB', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
    }
};

/**
 * Get connection status
 */
export const getConnectionStatus = (): boolean => {
    return isConnected && mongoose.connection.readyState === 1;
};

/**
 * Get mongoose connection
 */
export const getConnection = (): mongoose.Connection => {
    return mongoose.connection;
};

/**
 * Drop database (for testing)
 */
export const dropDatabase = async (): Promise<void> => {
    if (process.env.NODE_ENV !== 'test') {
        throw new Error('Database drop is only allowed in test environment');
    }
    await mongoose.connection.dropDatabase();
};

export const mongooseConnection = {
    connect,
    disconnect,
    getConnectionStatus,
    getConnection,
    dropDatabase,
};

export default mongooseConnection;
