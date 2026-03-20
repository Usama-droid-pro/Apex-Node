/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response, NextFunction } from 'express';
import { ApiError } from '@/common/responses';
import { AuthenticatedRequest } from '@/common/types';
import { RESPONSE_MESSAGES } from '@/constants';

/**
 * RBAC Authorization Options
 */
interface AuthorizeOptions {
    roles?: string[];
    permissions?: string[];
    ownerCheck?: (req: Request) => string | undefined;
    allowOwner?: boolean;
}

/**
 * RBAC Authorization Middleware
 */
export const authorize = (options: AuthorizeOptions | string[] = {}) => {
    const opts: AuthorizeOptions = Array.isArray(options) ? { roles: options } : options;

    return (req: Request, _res: Response, next: NextFunction): void => {
        const user = (req as AuthenticatedRequest).user;

        if (!user) {
            return next(ApiError.unauthorized(RESPONSE_MESSAGES.AUTHENTICATION_REQUIRED));
        }

        // Check owner access first
        if (opts.allowOwner && opts.ownerCheck) {
            const ownerId = opts.ownerCheck(req);
            if (ownerId && user.id === ownerId) {
                return next();
            }
        }

        // Get user's roles and permissions
        const userRoles = (user.roles as any[]).map((role: any) =>
            typeof role === 'string' ? role : role.name
        );

        const userPermissions = new Set<string>();
        (user.roles as any[]).forEach((role: any) => {
            if (typeof role !== 'string' && role.permissions) {
                role.permissions.forEach((perm: any) => {
                    if (typeof perm === 'string') {
                        userPermissions.add(perm);
                    } else if (perm && perm.name) {
                        userPermissions.add(perm.name);
                    }
                });
            }
        });

        // Check for super-admin
        if (userRoles.includes('super-admin')) {
            return next();
        }

        // Check role requirements
        if (opts.roles && opts.roles.length > 0) {
            const hasRole = opts.roles.some((role) => userRoles.includes(role));
            if (hasRole) {
                return next();
            }
        }

        // Check permission requirements
        if (opts.permissions && opts.permissions.length > 0) {
            const hasAllPermissions = opts.permissions.every((requiredPerm) => {
                if (userPermissions.has(requiredPerm)) {
                    return true;
                }

                const [resource] = requiredPerm.split(':');
                if (userPermissions.has(`${resource}:manage`)) {
                    return true;
                }

                if (userPermissions.has(`${resource}:*`)) {
                    return true;
                }

                return false;
            });

            if (hasAllPermissions) {
                return next();
            }
        }

        // If no roles or permissions specified, just being authenticated is enough
        if (!opts.roles?.length && !opts.permissions?.length) {
            return next();
        }

        // Access denied
        return next(ApiError.forbidden(RESPONSE_MESSAGES.ACCESS_DENIED));
    };
};

/**
 * Helper: Check if user has a specific role
 */
export const hasRole = (user: any, roleName: string): boolean => {
    if (!user || !user.roles) return false;

    return user.roles.some((role: any) => {
        const name = typeof role === 'string' ? role : role.name;
        return name === roleName;
    });
};

/**
 * Helper: Check if user has a specific permission
 */
export const hasPermission = (user: any, permissionName: string): boolean => {
    if (!user || !user.roles) return false;

    if (hasRole(user, 'super-admin')) return true;

    const [resource] = permissionName.split(':');

    for (const role of user.roles) {
        if (typeof role === 'string') continue;

        for (const perm of role.permissions || []) {
            const name = typeof perm === 'string' ? perm : perm.name;

            if (name === permissionName || name === `${resource}:manage` || name === `${resource}:*`) {
                return true;
            }
        }
    }

    return false;
};

export default authorize;
