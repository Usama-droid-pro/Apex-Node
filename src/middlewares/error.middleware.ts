import { Request, Response, NextFunction } from 'express';
import { ApiError } from '@/common/responses';
import { ValidationException } from '@/common/exceptions';
import { log } from '@/logger';
import { config } from '@/config';
import { HTTP_STATUS } from '@/constants';

/**
 * Error Handler Middleware
 *
 * Global error handler that catches all errors and returns a consistent response.
 */
export const errorHandler = (
    error: Error,
    req: Request,
    res: Response,
    _next: NextFunction
): void => {
    // Log the error
    log.error('Error caught by handler', {
        message: error.message,
        stack: config.isDevelopment ? error.stack : undefined,
        path: req.path,
        method: req.method,
    });

    // Handle ApiError
    if (error instanceof ApiError) {
        res.status(error.statusCode).json({
            success: false,
            message: error.message,
            errors: error.errors,
            timestamp: new Date().toISOString(),
            path: req.path,
            ...(config.isDevelopment && { stack: error.stack }),
        });
        return;
    }

    // Handle ValidationException
    if (error instanceof ValidationException) {
        res.status(HTTP_STATUS.UNPROCESSABLE_ENTITY).json({
            success: false,
            message: error.message,
            errors: error.validationErrors,
            timestamp: new Date().toISOString(),
            path: req.path,
        });
        return;
    }

    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
        const mongooseError = error as any;
        const errors: Record<string, string[]> = {};

        Object.keys(mongooseError.errors).forEach((key) => {
            errors[key] = [mongooseError.errors[key].message];
        });

        res.status(HTTP_STATUS.UNPROCESSABLE_ENTITY).json({
            success: false,
            message: 'Validation failed',
            errors,
            timestamp: new Date().toISOString(),
            path: req.path,
        });
        return;
    }

    // Handle Mongoose CastError (invalid ObjectId)
    if (error.name === 'CastError') {
        res.status(HTTP_STATUS.BAD_REQUEST).json({
            success: false,
            message: 'Invalid ID format',
            timestamp: new Date().toISOString(),
            path: req.path,
        });
        return;
    }

    // Handle Mongoose duplicate key error
    if ((error as any).code === 11000) {
        const field = Object.keys((error as any).keyValue)[0];
        res.status(HTTP_STATUS.CONFLICT).json({
            success: false,
            message: `Duplicate value for field: ${field}`,
            errors: { [field]: [`${field} already exists`] },
            timestamp: new Date().toISOString(),
            path: req.path,
        });
        return;
    }

    // Handle JWT errors
    if (error.name === 'JsonWebTokenError') {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
            success: false,
            message: 'Invalid token',
            timestamp: new Date().toISOString(),
            path: req.path,
        });
        return;
    }

    if (error.name === 'TokenExpiredError') {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
            success: false,
            message: 'Token expired',
            timestamp: new Date().toISOString(),
            path: req.path,
        });
        return;
    }

    // Handle SyntaxError (invalid JSON)
    if (error instanceof SyntaxError && 'body' in error) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({
            success: false,
            message: 'Invalid JSON in request body',
            timestamp: new Date().toISOString(),
            path: req.path,
        });
        return;
    }

    // Default to 500 Internal Server Error
    res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: config.isProduction ? 'Internal server error' : error.message,
        timestamp: new Date().toISOString(),
        path: req.path,
        ...(config.isDevelopment && { stack: error.stack }),
    });
};

/**
 * Not Found Handler
 *
 * Catches all unmatched routes.
 */
export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
    next(ApiError.notFound(`Route ${req.method} ${req.path} not found`));
};

export default errorHandler;
