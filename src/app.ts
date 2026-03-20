import express, { Express, Router } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';

import { config } from '@/config';
import { corsConfig } from '@/config/cors.config';
import { httpLogger } from '@/logger';
import {
    errorHandler,
    notFoundHandler,
    initializePassport,
    apiLimiter,
    applySecurityMiddleware,
} from '@/middlewares';
import { authRoutes, configureOAuthStrategies } from '@/modules/auth';
import { userRoutes } from '@/modules/user';
import { ApiResponse } from '@/common/responses';
import { log } from '@/logger';

/**
 * Create Express Application
 */
export const createApp = (): Express => {
    const app = express();

    // ==========================================================================
    // TRUST PROXY (for rate limiting behind reverse proxy)
    // ==========================================================================
    if (config.isProduction) {
        app.set('trust proxy', 1);
    }

    // ==========================================================================
    // SECURITY MIDDLEWARE
    // ==========================================================================
    applySecurityMiddleware(app);

    // ==========================================================================
    // CORS
    // ==========================================================================
    app.use(cors(corsConfig));

    // ==========================================================================
    // BODY PARSING
    // ==========================================================================
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    app.use(cookieParser());

    // ==========================================================================
    // HTTP REQUEST LOGGING
    // ==========================================================================
    app.use(httpLogger);

    // ==========================================================================
    // RATE LIMITING
    // ==========================================================================
    app.use(config.apiPath, apiLimiter);

    // ==========================================================================
    // PASSPORT INITIALIZATION
    // ==========================================================================
    app.use(initializePassport());
    configureOAuthStrategies();

    // ==========================================================================
    // HEALTH CHECK
    // ==========================================================================
    app.get('/health', (_req, res) => {
        res.json(
            ApiResponse.success(
                {
                    status: 'ok',
                    timestamp: new Date().toISOString(),
                    uptime: process.uptime(),
                    environment: config.env,
                },
                'Server is healthy'
            )
        );
    });

    // ==========================================================================
    // API ROUTES
    // ==========================================================================
    const apiRouter = Router();

    // Mount module routes
    apiRouter.use('/auth', authRoutes);
    apiRouter.use('/users', userRoutes);

    // API version prefix
    app.use(config.apiPath, apiRouter);

    // ==========================================================================
    // STATIC FILES (if needed)
    // ==========================================================================
    app.use('/static', express.static(path.join(process.cwd(), 'public')));

    // ==========================================================================
    // ERROR HANDLING
    // ==========================================================================
    app.use(notFoundHandler);
    app.use(errorHandler);

    log.info('Express application created');

    return app;
};

export default createApp;
