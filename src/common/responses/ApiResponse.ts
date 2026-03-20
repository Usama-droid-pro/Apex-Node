import { Response } from 'express';
import { HTTP_STATUS, RESPONSE_MESSAGES } from '@/constants';

/**
 * Pagination metadata interface
 */
export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

/**
 * API Response Interface
 */
export interface IApiResponse<T = unknown> {
    success: boolean;
    message: string;
    data?: T;
    meta?: PaginationMeta;
    errors?: Record<string, string[]>;
    timestamp: string;
    path?: string;
}

/**
 * Create success response
 */
const success = <T>(
    data?: T,
    message: string = RESPONSE_MESSAGES.SUCCESS,
    meta?: PaginationMeta
): IApiResponse<T> => {
    const timestamp = new Date().toISOString();
    return {
        success: true,
        message,
        data,
        meta,
        timestamp,
    };
};

/**
 * Create error response
 */
const error = <T>(
    message: string = RESPONSE_MESSAGES.INTERNAL_ERROR,
    errors?: Record<string, string[]>
): IApiResponse<T> => {
    const timestamp = new Date().toISOString();
    return {
        success: false,
        message,
        errors,
        timestamp,
    };
};

/**
 * Create paginated response
 */
const paginated = <T>(
    data: T[],
    page: number,
    limit: number,
    total: number,
    message: string = RESPONSE_MESSAGES.SUCCESS
): IApiResponse<T[]> => {
    const totalPages = Math.ceil(total / limit);
    const timestamp = new Date().toISOString();

    return {
        success: true,
        message,
        data,
        timestamp,
        meta: {
            page,
            limit,
            total,
            totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
        },
    };
};

/**
 * API Response Helper Object
 */
export const ApiResponse = {
    success,
    error,
    paginated,
};

/**
 * Response sender helper functions
 */
export const sendSuccess = <T>(
    res: Response,
    data?: T,
    message: string = RESPONSE_MESSAGES.SUCCESS,
    statusCode: number = HTTP_STATUS.OK
): Response => {
    return res.status(statusCode).json(ApiResponse.success(data, message));
};

export const sendCreated = <T>(
    res: Response,
    data?: T,
    message: string = RESPONSE_MESSAGES.CREATED
): Response => {
    return res.status(HTTP_STATUS.CREATED).json(ApiResponse.success(data, message));
};

export const sendNoContent = (res: Response): Response => {
    return res.status(HTTP_STATUS.NO_CONTENT).send();
};

export const sendPaginated = <T>(
    res: Response,
    data: T[],
    page: number,
    limit: number,
    total: number,
    message: string = RESPONSE_MESSAGES.SUCCESS
): Response => {
    return res.status(HTTP_STATUS.OK).json(ApiResponse.paginated(data, page, limit, total, message));
};

export default ApiResponse;
