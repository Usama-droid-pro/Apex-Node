import { mongooseConnection } from '@/database/mongoose';
import { log } from '@/logger';

/**
 * MongoDB/Mongoose Loader
 *
 * Initializes the MongoDB connection using Mongoose.
 */
export const mongooseLoader = async (): Promise<void> => {
    log.debug('Initializing MongoDB connection...');

    try {
        await mongooseConnection.connect();
    } catch (error) {
        log.error('MongoDB loader failed', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
    }
};

export default mongooseLoader;
