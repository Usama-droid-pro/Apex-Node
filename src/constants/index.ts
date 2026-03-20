/**
 * HTTP Status Codes
 * Standard HTTP response status codes
 */
export const HTTP_STATUS = {
    // Success
    OK: 200,
    CREATED: 201,
    ACCEPTED: 202,
    NO_CONTENT: 204,

    // Redirection
    MOVED_PERMANENTLY: 301,
    FOUND: 302,
    NOT_MODIFIED: 304,
    TEMPORARY_REDIRECT: 307,
    PERMANENT_REDIRECT: 308,

    // Client Errors
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    PAYMENT_REQUIRED: 402,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    METHOD_NOT_ALLOWED: 405,
    NOT_ACCEPTABLE: 406,
    CONFLICT: 409,
    GONE: 410,
    UNPROCESSABLE_ENTITY: 422,
    TOO_MANY_REQUESTS: 429,

    // Server Errors
    INTERNAL_SERVER_ERROR: 500,
    NOT_IMPLEMENTED: 501,
    BAD_GATEWAY: 502,
    SERVICE_UNAVAILABLE: 503,
    GATEWAY_TIMEOUT: 504,
} as const;

/**
 * Response Messages
 * Standard response messages for API
 */
export const RESPONSE_MESSAGES = {
    // Success
    SUCCESS: 'Success',
    CREATED: 'Resource created successfully',
    UPDATED: 'Resource updated successfully',
    DELETED: 'Resource deleted successfully',

    // Auth
    LOGIN_SUCCESS: 'Login successful',
    LOGOUT_SUCCESS: 'Logout successful',
    REGISTRATION_SUCCESS: 'Registration successful. Please verify your email.',
    PASSWORD_RESET_REQUESTED: 'Password reset email sent',
    PASSWORD_RESET_SUCCESS: 'Password reset successful',
    PASSWORD_CHANGED: 'Password changed successfully',
    EMAIL_VERIFIED: 'Email verified successfully',
    TOKEN_REFRESHED: 'Token refreshed successfully',

    // Errors
    VALIDATION_ERROR: 'Validation failed',
    AUTHENTICATION_REQUIRED: 'Authentication required',
    INVALID_CREDENTIALS: 'Invalid email or password',
    INVALID_TOKEN: 'Invalid or expired token',
    TOKEN_EXPIRED: 'Token has expired',
    ACCESS_DENIED: 'Access denied',
    RESOURCE_NOT_FOUND: 'Resource not found',
    USER_NOT_FOUND: 'User not found',
    EMAIL_ALREADY_EXISTS: 'Email already exists',
    EMAIL_NOT_VERIFIED: 'Please verify your email first',
    ACCOUNT_DISABLED: 'Account has been disabled',
    TOO_MANY_REQUESTS: 'Too many requests. Please try again later.',
    INTERNAL_ERROR: 'Internal server error',
} as const;

/**
 * Pagination Defaults
 */
export const PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 100,
} as const;

/**
 * Token Types
 */
export const TOKEN_TYPES = {
    ACCESS: 'access',
    REFRESH: 'refresh',
    EMAIL_VERIFICATION: 'email_verification',
    PASSWORD_RESET: 'password_reset',
} as const;

/**
 * User Roles (Default roles that will be seeded)
 */
export const USER_ROLES = {
    SUPER_ADMIN: 'super-admin',
    ADMIN: 'admin',
    USER: 'user',
} as const;

/**
 * Permission Actions
 */
export const PERMISSION_ACTIONS = {
    CREATE: 'create',
    READ: 'read',
    UPDATE: 'update',
    DELETE: 'delete',
    MANAGE: 'manage', // All operations
} as const;

/**
 * Resource Names for RBAC
 */
export const RESOURCES = {
    USERS: 'users',
    ROLES: 'roles',
    PERMISSIONS: 'permissions',
    // Add more resources as needed
} as const;

/**
 * OAuth Providers
 */
export const OAUTH_PROVIDERS = {
    GOOGLE: 'google',
    FACEBOOK: 'facebook',
    GITHUB: 'github',
} as const;

/**
 * Email Templates
 */
export const EMAIL_TEMPLATES = {
    ACCOUNT_VERIFICATION: 'account-verification',
    PASSWORD_RESET: 'password-reset',
    OTP: 'otp',
    WELCOME: 'welcome',
} as const;

/**
 * Queue Names
 */
export const QUEUE_NAMES = {
    EMAIL: 'email-queue',
    CLEANUP: 'cleanup-queue',
} as const;

/**
 * Regular Expressions
 */
export const REGEX = {
    EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    MONGO_ID: /^[0-9a-fA-F]{24}$/,
    SLUG: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
} as const;
