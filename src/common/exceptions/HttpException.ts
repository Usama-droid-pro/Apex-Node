import { HTTP_STATUS, RESPONSE_MESSAGES } from '@/constants';
import { ApiError } from '@/common/responses';

/**
 * HTTP Exception Class
 * Extended exception for HTTP-specific errors
 */
export class HttpException extends ApiError {
    constructor(
        statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: string = RESPONSE_MESSAGES.INTERNAL_ERROR,
        errors?: Record<string, string[]>
    ) {
        super(statusCode, message, errors);
        this.name = 'HttpException';
    }

    /**
     * Create from ApiError
     */
    static fromApiError(error: ApiError): HttpException {
        const exception = new HttpException(error.statusCode, error.message, error.errors);
        exception.stack = error.stack;
        return exception;
    }

    /**
     * Bad Request (400)
     */
    static badRequest(message: string = 'Bad Request', errors?: Record<string, string[]>): HttpException {
        return new HttpException(HTTP_STATUS.BAD_REQUEST, message, errors);
    }

    /**
     * Unauthorized (401)
     */
    static unauthorized(message: string = 'Unauthorized'): HttpException {
        return new HttpException(HTTP_STATUS.UNAUTHORIZED, message);
    }

    /**
     * Forbidden (403)
     */
    static forbidden(message: string = 'Forbidden'): HttpException {
        return new HttpException(HTTP_STATUS.FORBIDDEN, message);
    }

    /**
     * Not Found (404)
     */
    static notFound(message: string = 'Not Found'): HttpException {
        return new HttpException(HTTP_STATUS.NOT_FOUND, message);
    }

    /**
     * Method Not Allowed (405)
     */
    static methodNotAllowed(message: string = 'Method Not Allowed'): HttpException {
        return new HttpException(HTTP_STATUS.METHOD_NOT_ALLOWED, message);
    }

    /**
     * Conflict (409)
     */
    static conflict(message: string = 'Conflict'): HttpException {
        return new HttpException(HTTP_STATUS.CONFLICT, message);
    }

    /**
     * Gone (410)
     */
    static gone(message: string = 'Resource no longer available'): HttpException {
        return new HttpException(HTTP_STATUS.GONE, message);
    }

    /**
     * Unprocessable Entity (422)
     */
    static unprocessableEntity(message: string = 'Unprocessable Entity', errors?: Record<string, string[]>): HttpException {
        return new HttpException(HTTP_STATUS.UNPROCESSABLE_ENTITY, message, errors);
    }

    /**
     * Too Many Requests (429)
     */
    static tooManyRequests(message: string = 'Too Many Requests'): HttpException {
        return new HttpException(HTTP_STATUS.TOO_MANY_REQUESTS, message);
    }

    /**
     * Internal Server Error (500)
     */
    static internalServerError(message: string = 'Internal Server Error'): HttpException {
        return new HttpException(HTTP_STATUS.INTERNAL_SERVER_ERROR, message);
    }

    /**
     * Service Unavailable (503)
     */
    static serviceUnavailable(message: string = 'Service Unavailable'): HttpException {
        return new HttpException(HTTP_STATUS.SERVICE_UNAVAILABLE, message);
    }
}

export default HttpException;
