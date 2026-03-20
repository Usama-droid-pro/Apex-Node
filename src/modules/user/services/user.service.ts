import { userRepository } from '../repositories';
import { ApiError } from '@/common/responses';
import { RESPONSE_MESSAGES } from '@/constants';
import { UpdateProfileInput, UpdateUserInput, ListUsersQuery } from '../validators';
import { toUserResponseDto, UserResponseDto } from '@/modules/auth/dtos';
import { log } from '@/logger';

/**
 * User Service
 */

/**
 * Get user by ID
 */
export const getUserById = async (id: string): Promise<UserResponseDto> => {
    const user = await userRepository.findById(id);

    if (!user) {
        throw ApiError.notFound(RESPONSE_MESSAGES.USER_NOT_FOUND);
    }

    return toUserResponseDto(user);
};

/**
 * List users with pagination
 */
export const listUsers = async (query: ListUsersQuery): Promise<{ users: UserResponseDto[]; total: number }> => {
    const { users, total } = await userRepository.findAll(query);

    return {
        users: users.map((user) => toUserResponseDto(user)),
        total,
    };
};

/**
 * Update user profile (self)
 */
export const updateProfile = async (userId: string, input: UpdateProfileInput): Promise<UserResponseDto> => {
    const user = await userRepository.update(userId, input);

    if (!user) {
        throw ApiError.notFound(RESPONSE_MESSAGES.USER_NOT_FOUND);
    }

    log.info('Profile updated', { userId });

    return toUserResponseDto(user);
};

/**
 * Update user (admin)
 */
export const updateUser = async (userId: string, input: UpdateUserInput): Promise<UserResponseDto> => {
    const user = await userRepository.update(userId, input);

    if (!user) {
        throw ApiError.notFound(RESPONSE_MESSAGES.USER_NOT_FOUND);
    }

    log.info('User updated by admin', { userId });

    return toUserResponseDto(user);
};

/**
 * Delete user
 */
export const deleteUser = async (userId: string): Promise<void> => {
    const deleted = await userRepository.delete(userId);

    if (!deleted) {
        throw ApiError.notFound(RESPONSE_MESSAGES.USER_NOT_FOUND);
    }

    log.info('User deleted', { userId });
};

/**
 * Activate/Deactivate user
 */
export const setUserActive = async (userId: string, isActive: boolean): Promise<UserResponseDto> => {
    const user = await userRepository.update(userId, { isActive });

    if (!user) {
        throw ApiError.notFound(RESPONSE_MESSAGES.USER_NOT_FOUND);
    }

    log.info(`User ${isActive ? 'activated' : 'deactivated'}`, { userId });

    return toUserResponseDto(user);
};

/**
 * Add role to user
 */
export const addUserRole = async (userId: string, roleName: string): Promise<UserResponseDto> => {
    const user = await userRepository.addRole(userId, roleName);

    if (!user) {
        throw ApiError.notFound('User or role not found');
    }

    log.info('Role added to user', { userId, role: roleName });

    return toUserResponseDto(user);
};

/**
 * Remove role from user
 */
export const removeUserRole = async (userId: string, roleName: string): Promise<UserResponseDto> => {
    const user = await userRepository.removeRole(userId, roleName);

    if (!user) {
        throw ApiError.notFound('User or role not found');
    }

    log.info('Role removed from user', { userId, role: roleName });

    return toUserResponseDto(user);
};

export const userService = {
    getUserById,
    listUsers,
    updateProfile,
    updateUser,
    deleteUser,
    setUserActive,
    addUserRole,
    removeUserRole,
};

export default userService;
