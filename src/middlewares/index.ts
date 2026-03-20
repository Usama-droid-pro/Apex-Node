// Error handling
export { errorHandler, notFoundHandler } from './error.middleware';

// Authentication
export { authenticate, optionalAuthenticate, initializePassport, passport } from './auth.middleware';

// Authorization (RBAC)
export { authorize, hasRole, hasPermission } from './rbac.middleware';

// Validation
export { validate, validateBody, validateQuery, validateParams } from './validate.middleware';

// Rate limiting
export {
    apiLimiter,
    strictLimiter,
    authLimiter,
    passwordResetLimiter,
    emailVerificationLimiter,
    customLimiter,
} from './rate-limit.middleware';

// Security
export { applySecurityMiddleware, xssClean } from './security.middleware';

// CSRF
export { csrfGenerate, csrfProtect, cleanupExpiredCsrfTokens } from './csrf.middleware';
