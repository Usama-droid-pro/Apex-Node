import { z } from 'zod';
import { REGEX } from '@/constants';

/**
 * Update Profile Schema
 */
export const updateProfileSchema = z.object({
    firstName: z
        .string()
        .min(1, 'First name is required')
        .max(50, 'First name must not exceed 50 characters')
        .trim()
        .optional(),
    lastName: z
        .string()
        .max(50, 'Last name must not exceed 50 characters')
        .trim()
        .optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/**
 * Update User Schema (Admin)
 */
export const updateUserSchema = z.object({
    firstName: z.string().max(50).trim().optional(),
    lastName: z.string().max(50).trim().optional(),
    isActive: z.boolean().optional(),
    isEmailVerified: z.boolean().optional(),
    roles: z.array(z.string()).optional(),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;

/**
 * User ID Param Schema
 */
export const userIdParamSchema = z.object({
    id: z.string().regex(REGEX.MONGO_ID, 'Invalid user ID format'),
});

export type UserIdParam = z.infer<typeof userIdParamSchema>;

/**
 * List Users Query Schema
 */
export const listUsersQuerySchema = z.object({
    page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
    limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 10)),
    sortBy: z.string().optional().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
    search: z.string().optional(),
    isActive: z.enum(['true', 'false']).optional().transform((val) => val === 'true'),
    isEmailVerified: z.enum(['true', 'false']).optional().transform((val) => val === 'true'),
    role: z.string().optional(),
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
