import { Permission, Role } from '@/database/mongoose';
import { log } from '@/logger';
import { USER_ROLES, PERMISSION_ACTIONS, RESOURCES } from '@/constants';

/**
 * Default Permissions to seed
 */
const defaultPermissions = [
    // User permissions
    { name: 'users:create', resource: RESOURCES.USERS, action: PERMISSION_ACTIONS.CREATE, description: 'Create users' },
    { name: 'users:read', resource: RESOURCES.USERS, action: PERMISSION_ACTIONS.READ, description: 'View users' },
    { name: 'users:update', resource: RESOURCES.USERS, action: PERMISSION_ACTIONS.UPDATE, description: 'Update users' },
    { name: 'users:delete', resource: RESOURCES.USERS, action: PERMISSION_ACTIONS.DELETE, description: 'Delete users' },
    { name: 'users:manage', resource: RESOURCES.USERS, action: PERMISSION_ACTIONS.MANAGE, description: 'Full user management' },

    // Role permissions
    { name: 'roles:create', resource: RESOURCES.ROLES, action: PERMISSION_ACTIONS.CREATE, description: 'Create roles' },
    { name: 'roles:read', resource: RESOURCES.ROLES, action: PERMISSION_ACTIONS.READ, description: 'View roles' },
    { name: 'roles:update', resource: RESOURCES.ROLES, action: PERMISSION_ACTIONS.UPDATE, description: 'Update roles' },
    { name: 'roles:delete', resource: RESOURCES.ROLES, action: PERMISSION_ACTIONS.DELETE, description: 'Delete roles' },
    { name: 'roles:manage', resource: RESOURCES.ROLES, action: PERMISSION_ACTIONS.MANAGE, description: 'Full role management' },

    // Permission permissions
    { name: 'permissions:read', resource: RESOURCES.PERMISSIONS, action: PERMISSION_ACTIONS.READ, description: 'View permissions' },
    { name: 'permissions:manage', resource: RESOURCES.PERMISSIONS, action: PERMISSION_ACTIONS.MANAGE, description: 'Full permission management' },
];

/**
 * RBAC Loader
 *
 * Seeds the database with default roles and permissions on application startup.
 * Only creates entries that don't already exist.
 */
export const rbacLoader = async (): Promise<void> => {
    log.debug('Initializing RBAC system...');

    try {
        // Seed permissions
        const permissionIds = await seedPermissions();

        // Seed roles with permissions
        await seedRoles(permissionIds);

        log.debug('RBAC system initialized successfully');
    } catch (error) {
        log.error('RBAC loader failed', {
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
    }
};

/**
 * Seed permissions
 */
const seedPermissions = async (): Promise<Map<string, string>> => {
    const permissionMap = new Map<string, string>();

    for (const permData of defaultPermissions) {
        try {
            // Use findOneAndUpdate with upsert to avoid duplicates
            const permission = await Permission.findOneAndUpdate(
                { name: permData.name },
                {
                    $setOnInsert: {
                        name: permData.name,
                        resource: permData.resource,
                        action: permData.action,
                        description: permData.description,
                    },
                },
                { upsert: true, new: true }
            );

            if (permission) {
                permissionMap.set(permData.name, permission._id.toString());
            }
        } catch (error) {
            // Skip duplicate key errors
            if ((error as any).code !== 11000) {
                throw error;
            }
            // Fetch existing permission
            const existing = await Permission.findOne({ name: permData.name });
            if (existing) {
                permissionMap.set(permData.name, existing._id.toString());
            }
        }
    }

    log.debug(`Seeded ${permissionMap.size} permissions`);
    return permissionMap;
};

/**
 * Seed roles
 */
const seedRoles = async (permissionIds: Map<string, string>): Promise<void> => {
    const allPermissionIds = Array.from(permissionIds.values());

    const defaultRoles = [
        {
            name: USER_ROLES.SUPER_ADMIN,
            description: 'Super Administrator with full system access',
            permissions: allPermissionIds, // All permissions
            isDefault: false,
            isSystem: true,
        },
        {
            name: USER_ROLES.ADMIN,
            description: 'Administrator with limited admin access',
            permissions: [
                permissionIds.get('users:read'),
                permissionIds.get('users:update'),
                permissionIds.get('roles:read'),
                permissionIds.get('permissions:read'),
            ].filter(Boolean) as string[],
            isDefault: false,
            isSystem: true,
        },
        {
            name: USER_ROLES.USER,
            description: 'Regular user with basic access',
            permissions: [
                permissionIds.get('users:read'),
            ].filter(Boolean) as string[],
            isDefault: true, // This is the default role for new users
            isSystem: true,
        },
    ];

    for (const roleData of defaultRoles) {
        try {
            await Role.findOneAndUpdate(
                { name: roleData.name },
                {
                    $setOnInsert: {
                        name: roleData.name,
                        description: roleData.description,
                        permissions: roleData.permissions,
                        isDefault: roleData.isDefault,
                        isSystem: roleData.isSystem,
                    },
                },
                { upsert: true, new: true }
            );
        } catch (error) {
            // Skip duplicate key errors
            if ((error as any).code !== 11000) {
                throw error;
            }
        }
    }

    log.debug(`Seeded ${defaultRoles.length} roles`);
};

export default rbacLoader;
