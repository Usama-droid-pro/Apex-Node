import { config } from './index';
import { CorsOptions } from 'cors';

/**
 * CORS Configuration
 * Provides Cross-Origin Resource Sharing options
 */
export const corsConfig: CorsOptions = {
    /**
     * Allowed origins
     * Can be a string, array, or function for dynamic checking
     */
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) {
            return callback(null, true);
        }

        // Check if the origin is in the allowed list
        if (config.cors.origin.includes(origin) || config.cors.origin.includes('*')) {
            callback(null, true);
        } else if (config.isDevelopment) {
            // In development, allow localhost origins
            if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
                callback(null, true);
            } else {
                callback(new Error(`Origin ${origin} not allowed by CORS`));
            }
        } else {
            callback(new Error(`Origin ${origin} not allowed by CORS`));
        }
    },

    /**
     * Allow credentials (cookies, authorization headers)
     */
    credentials: config.cors.credentials,

    /**
     * Allowed HTTP methods
     */
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    /**
     * Allowed headers
     */
    allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'Accept',
        'Origin',
        'X-CSRF-Token',
        'X-Refresh-Token',
    ],

    /**
     * Headers exposed to the client
     */
    exposedHeaders: ['X-Total-Count', 'X-Page', 'X-Per-Page', 'X-Total-Pages'],

    /**
     * Preflight cache duration (24 hours)
     */
    maxAge: 86400,

    /**
     * Pass preflight response to the next handler
     */
    preflightContinue: false,

    /**
     * Provide a status code for successful OPTIONS requests
     */
    optionsSuccessStatus: 204,
};

/**
 * CORS origins whitelist for reference
 */
export const corsWhitelist = config.cors.origin;

export default corsConfig;
