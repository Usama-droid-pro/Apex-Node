import { HTTP_STATUS, RESPONSE_MESSAGES } from '@/constants';

/**
 * Custom Error Interface
 */
export interface IApiError {
    success: boolean;
    message: string;
    statusCode: number;
    errors?: Record<string, string[]>;
    stack?: string;
    timestamp: string;
    path?: string;
}

/**
 * API Error Class
 * Base error class for all API errors
 */
export class ApiError extends Error implements IApiError {
    public success: boolean = false;
    public statusCode: number;
    public errors?: Record<string, string[]>;
    public timestamp: string;
    public path?: string;
    public isOperational: boolean;

    constructor(
        statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: string = RESPONSE_MESSAGES.INTERNAL_ERROR,
        errors?: Record<string, string[]>,
        isOperational: boolean = true
    ) {
        super(message);
        this.statusCode = statusCode;
        this.errors = errors;
        this.timestamp = new Date().toISOString();
        this.isOperational = isOperational;

        // Capture stack trace
        Error.captureStackTrace(this, this.constructor);
    }

    /**
     * Convert error to JSON response format
     */
    toJSON(): IApiError {
        return {
            success: this.success,
            message: this.message,
            statusCode: this.statusCode,
            errors: this.errors,
            timestamp: this.timestamp,
            path: this.path,
            ...(process.env.NODE_ENV === 'development' && { stack: this.stack }),
        };
    }

    /**
     * Create Bad Request error (400)
     */
    static badRequest(message: string = RESPONSE_MESSAGES.VALIDATION_ERROR): ApiError {
        return new ApiError(HTTP_STATUS.BAD_REQUEST, message);
    }

    /**
     * Create Unauthorized error (401)
     */
    static unauthorized(message: string = RESPONSE_MESSAGES.AUTHENTICATION_REQUIRED): ApiError {
        return new ApiError(HTTP_STATUS.UNAUTHORIZED, message);
    }

    /**
     * Create Forbidden error (403)
     */
    static forbidden(message: string = RESPONSE_MESSAGES.ACCESS_DENIED): ApiError {
        return new ApiError(HTTP_STATUS.FORBIDDEN, message);
    }

    /**
     * Create Not Found error (404)
     */
    static notFound(message: string = RESPONSE_MESSAGES.RESOURCE_NOT_FOUND): ApiError {
        return new ApiError(HTTP_STATUS.NOT_FOUND, message);
    }

    /**
     * Create Conflict error (409)
     */
    static conflict(message: string = RESPONSE_MESSAGES.EMAIL_ALREADY_EXISTS): ApiError {
        return new ApiError(HTTP_STATUS.CONFLICT, message);
    }

    /**
     * Create Unprocessable Entity error (422)
     */
    static unprocessableEntity(
        message: string = RESPONSE_MESSAGES.VALIDATION_ERROR,
        errors?: Record<string, string[]>
    ): ApiError {
        return new ApiError(HTTP_STATUS.UNPROCESSABLE_ENTITY, message, errors);
    }

    /**
     * Create Too Many Requests error (429)
     */
    static tooManyRequests(message: string = RESPONSE_MESSAGES.TOO_MANY_REQUESTS): ApiError {
        return new ApiError(HTTP_STATUS.TOO_MANY_REQUESTS, message);
    }

    /**
     * Create Internal Server Error (500)
     */
    static internal(message: string = RESPONSE_MESSAGES.INTERNAL_ERROR): ApiError {
        return new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, message, undefined, false);
    }
}

export default ApiError;
