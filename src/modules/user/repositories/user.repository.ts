import { User, Role, UserDocument } from '@/database/mongoose';
import { ListUsersQuery, UpdateUserInput } from '../validators';

/**
 * User Repository
 */

/**
 * Find user by ID
 */
export const findById = async (id: string): Promise<UserDocument | null> => {
    return User.findById(id).populate({
        path: 'roles',
        populate: {
            path: 'permissions',
        },
    });
};

/**
 * Find user by email
 */
export const findByEmail = async (email: string): Promise<UserDocument | null> => {
    return User.findOne({ email: email.toLowerCase() }).populate({
        path: 'roles',
        populate: {
            path: 'permissions',
        },
    });
};

/**
 * List users with pagination and filtering
 */
export const findAll = async (query: ListUsersQuery): Promise<{ users: UserDocument[]; total: number }> => {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc', search, isActive, isEmailVerified, role } = query;

    const filter: any = {};

    if (search) {
        filter.$or = [
            { email: { $regex: search, $options: 'i' } },
            { firstName: { $regex: search, $options: 'i' } },
            { lastName: { $regex: search, $options: 'i' } },
        ];
    }

    if (isActive !== undefined) {
        filter.isActive = isActive;
    }

    if (isEmailVerified !== undefined) {
        filter.isEmailVerified = isEmailVerified;
    }

    if (role) {
        const roleDoc = await Role.findOne({ name: role.toLowerCase() });
        if (roleDoc) {
            filter.roles = roleDoc._id;
        }
    }

    const skip = (page - 1) * limit;
    const sort: any = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [users, total] = await Promise.all([
        User.find(filter)
            .populate({
                path: 'roles',
                populate: {
                    path: 'permissions',
                },
            })
            .sort(sort)
            .skip(skip)
            .limit(limit),
        User.countDocuments(filter),
    ]);

    return { users, total };
};

/**
 * Update user
 */
export const update = async (id: string, updates: UpdateUserInput): Promise<UserDocument | null> => {
    if (updates.roles) {
        const roleIds = await Promise.all(
            updates.roles.map(async (roleName) => {
                const role = await Role.findOne({ name: roleName.toLowerCase() });
                return role?._id;
            })
        );
        (updates as any).roles = roleIds.filter(Boolean);
    }

    return User.findByIdAndUpdate(id, updates, { new: true }).populate({
        path: 'roles',
        populate: {
            path: 'permissions',
        },
    });
};

/**
 * Delete user
 */
export const deleteUser = async (id: string): Promise<boolean> => {
    const result = await User.findByIdAndDelete(id);
    return !!result;
};
// Note: Exporting as `delete` is allowed but `delete` is a reserved word in JS (though allowed as property name).
// However, `deleteUser` is safer. But for compatibility I should export `delete` in the object.

/**
 * Add role to user
 */
export const addRole = async (userId: string, roleName: string): Promise<UserDocument | null> => {
    const role = await Role.findOne({ name: roleName.toLowerCase() });
    if (!role) return null;

    return User.findByIdAndUpdate(
        userId,
        { $addToSet: { roles: role._id } },
        { new: true }
    ).populate({
        path: 'roles',
        populate: {
            path: 'permissions',
        },
    });
};

/**
 * Remove role from user
 */
export const removeRole = async (userId: string, roleName: string): Promise<UserDocument | null> => {
    const role = await Role.findOne({ name: roleName.toLowerCase() });
    if (!role) return null;

    return User.findByIdAndUpdate(
        userId,
        { $pull: { roles: role._id } },
        { new: true }
    ).populate({
        path: 'roles',
        populate: {
            path: 'permissions',
        },
    });
};

/**
 * Count users
 */
export const count = async (filter: any = {}): Promise<number> => {
    return User.countDocuments(filter);
};

export const userRepository = {
    findById,
    findByEmail,
    findAll,
    update,
    delete: deleteUser,
    addRole,
    removeRole,
    count,
};

export default userRepository;
