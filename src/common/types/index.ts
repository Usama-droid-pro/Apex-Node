import { Request } from 'express';

/**
 * Pagination Query Parameters
 */
export interface PaginationQuery {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

/**
 * Parsed Pagination with defaults
 */
export interface ParsedPagination {
    page: number;
    limit: number;
    skip: number;
    sortBy: string;
    sortOrder: 'asc' | 'desc';
}

/**
 * Base Entity with common fields
 */
export interface BaseEntity {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * User entity interface
 */
export interface IUser extends BaseEntity {
    email: string;
    password?: string;
    firstName?: string;
    lastName?: string;
    isEmailVerified: boolean;
    isActive: boolean;
    roles: string[];
    oauthProvider?: string;
    oauthId?: string;
    lastLoginAt?: Date;
}

/**
 * Role entity interface
 */
export interface IRole extends BaseEntity {
    name: string;
    description?: string;
    permissions: string[];
    isDefault: boolean;
    isSystem: boolean;
}

/**
 * Permission entity interface
 */
export interface IPermission extends BaseEntity {
    name: string;
    resource: string;
    action: string;
    description?: string;
}

/**
 * Refresh Token entity interface
 */
export interface IRefreshToken extends BaseEntity {
    token: string;
    userId: string;
    expiresAt: Date;
    isRevoked: boolean;
    userAgent?: string;
    ipAddress?: string;
}

/**
 * JWT Payload interface
 */
export interface JwtPayload {
    sub: string; // User ID
    email: string;
    roles: string[];
    type: 'access' | 'refresh';
    iat?: number;
    exp?: number;
    iss?: string;
    aud?: string;
}

/**
 * OAuth Profile interface
 */
export interface OAuthProfile {
    provider: string;
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
}

/**
 * Authenticated Request
 */
export interface AuthenticatedRequest extends Request {
    user?: IUser;
}

/**
 * Request with Pagination
 */
export interface PaginatedRequest extends Request {
    pagination?: ParsedPagination;
}

/**
 * Express Handler Result Types
 */
export type AsyncHandler<T = void> = (
    req: Request,
    res: Response,
    next: NextFunction
) => Promise<T>;

/**
 * Service Result wrapper
 */
export interface ServiceResult<T> {
    success: boolean;
    data?: T;
    error?: string;
}

/**
 * Query Filter Types
 */
export interface QueryFilter {
    [key: string]: string | number | boolean | Date | RegExp | object | undefined;
}

/**
 * Sort Options
 */
export interface SortOptions {
    [key: string]: 1 | -1 | 'asc' | 'desc';
}

// Re-export commonly used Express types
import { Response, NextFunction } from 'express';
export type { Request, Response, NextFunction } from 'express';
