import { Request, Response, NextFunction } from 'express';
import { userService } from '../services';
import { sendSuccess, sendNoContent, sendPaginated } from '@/common/responses';
import { AuthenticatedRequest } from '@/common/types';
import { UpdateProfileInput, UpdateUserInput, ListUsersQuery } from '../validators';

/**
 * User Controller
 */

/**
 * Get current user profile
 * GET /api/v1/users/me
 */
export const getProfile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const user = (req as AuthenticatedRequest).user;

        if (!user) {
            throw new Error('User not found');
        }

        const result = await userService.getUserById(user.id);

        sendSuccess(res, { user: result });
    } catch (error) {
        next(error);
    }
};

/**
 * Update current user profile
 * PATCH /api/v1/users/me
 */
export const updateProfile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const user = (req as AuthenticatedRequest).user;
        const input = req.body as UpdateProfileInput;

        if (!user) {
            throw new Error('User not found');
        }

        const result = await userService.updateProfile(user.id, input);

        sendSuccess(res, { user: result }, 'Profile updated successfully');
    } catch (error) {
        next(error);
    }
};

/**
 * List all users (admin)
 * GET /api/v1/users
 */
export const listUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const query = req.query as unknown as ListUsersQuery;

        const { users, total } = await userService.listUsers(query);
        const page = query.page || 1;
        const limit = query.limit || 10;

        sendPaginated(res, users, page, limit, total);
    } catch (error) {
        next(error);
    }
};

/**
 * Get user by ID (admin)
 * GET /api/v1/users/:id
 */
export const getUserById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;

        const user = await userService.getUserById(id);

        sendSuccess(res, { user });
    } catch (error) {
        next(error);
    }
};

/**
 * Update user (admin)
 * PATCH /api/v1/users/:id
 */
export const updateUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const input = req.body as UpdateUserInput;

        const user = await userService.updateUser(id, input);

        sendSuccess(res, { user }, 'User updated successfully');
    } catch (error) {
        next(error);
    }
};

/**
 * Delete user (admin)
 * DELETE /api/v1/users/:id
 */
export const deleteUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;

        await userService.deleteUser(id);

        sendNoContent(res);
    } catch (error) {
        next(error);
    }
};

/**
 * Add role to user (admin)
 * POST /api/v1/users/:id/roles
 */
export const addRole = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        const user = await userService.addUserRole(id, role);

        sendSuccess(res, { user }, 'Role added successfully');
    } catch (error) {
        next(error);
    }
};

/**
 * Remove role from user (admin)
 * DELETE /api/v1/users/:id/roles/:role
 */
export const removeRole = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { id, role } = req.params;

        const user = await userService.removeUserRole(id, role);

        sendSuccess(res, { user }, 'Role removed successfully');
    } catch (error) {
        next(error);
    }
};

export const userController = {
    getProfile,
    updateProfile,
    listUsers,
    getUserById,
    updateUser,
    deleteUser,
    addRole,
    removeRole,
};

export default userController;
