import { Router } from 'express';
import { userController } from '../controllers';
import { authenticate } from '@/middlewares/auth.middleware';
import { authorize } from '@/middlewares/rbac.middleware';
import { validateBody, validateQuery, validateParams } from '@/middlewares/validate.middleware';
import { USER_ROLES } from '@/constants';
import {
    updateProfileSchema,
    updateUserSchema,
    listUsersQuerySchema,
    userIdParamSchema,
} from '../validators';
import { z } from 'zod';

const router = Router();

// =============================================================================
// USER ROUTES (Self)
// =============================================================================

/**
 * @route   GET /api/v1/users/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', authenticate, userController.getProfile.bind(userController));

/**
 * @route   PATCH /api/v1/users/me
 * @desc    Update current user profile
 * @access  Private
 */
router.patch(
    '/me',
    authenticate,
    validateBody(updateProfileSchema),
    userController.updateProfile.bind(userController)
);

// =============================================================================
// ADMIN ROUTES
// =============================================================================

/**
 * @route   GET /api/v1/users
 * @desc    List all users
 * @access  Private (Admin)
 */
router.get(
    '/',
    authenticate,
    authorize({ roles: [USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN] }),
    validateQuery(listUsersQuerySchema),
    userController.listUsers.bind(userController)
);

/**
 * @route   GET /api/v1/users/:id
 * @desc    Get user by ID
 * @access  Private (Admin)
 */
router.get(
    '/:id',
    authenticate,
    authorize({
        roles: [USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN],
        ownerCheck: (req) => req.params.id,
        allowOwner: true,
    }),
    validateParams(userIdParamSchema),
    userController.getUserById.bind(userController)
);

/**
 * @route   PATCH /api/v1/users/:id
 * @desc    Update user
 * @access  Private (Admin)
 */
router.patch(
    '/:id',
    authenticate,
    authorize({ roles: [USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN] }),
    validateParams(userIdParamSchema),
    validateBody(updateUserSchema),
    userController.updateUser.bind(userController)
);

/**
 * @route   DELETE /api/v1/users/:id
 * @desc    Delete user
 * @access  Private (Super Admin)
 */
router.delete(
    '/:id',
    authenticate,
    authorize({ roles: [USER_ROLES.SUPER_ADMIN] }),
    validateParams(userIdParamSchema),
    userController.deleteUser.bind(userController)
);

/**
 * @route   POST /api/v1/users/:id/roles
 * @desc    Add role to user
 * @access  Private (Super Admin)
 */
router.post(
    '/:id/roles',
    authenticate,
    authorize({ roles: [USER_ROLES.SUPER_ADMIN] }),
    validateParams(userIdParamSchema),
    validateBody(z.object({ role: z.string().min(1) })),
    userController.addRole.bind(userController)
);

/**
 * @route   DELETE /api/v1/users/:id/roles/:role
 * @desc    Remove role from user
 * @access  Private (Super Admin)
 */
router.delete(
    '/:id/roles/:role',
    authenticate,
    authorize({ roles: [USER_ROLES.SUPER_ADMIN] }),
    validateParams(
        z.object({
            id: z.string(),
            role: z.string(),
        })
    ),
    userController.removeRole.bind(userController)
);

export { router as userRoutes };
export default router;
