/* eslint-disable @typescript-eslint/no-unused-vars */
import { Router, Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { authController } from '../controllers';
import { validateBody } from '@/middlewares/validate.middleware';
import { authenticate } from '@/middlewares/auth.middleware';
import {
    authLimiter,
    passwordResetLimiter,
    emailVerificationLimiter,
} from '@/middlewares/rate-limit.middleware';
import {
    registerSchema,
    loginSchema,
    refreshTokenSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    changePasswordSchema,
    verifyEmailSchema,
    resendVerificationSchema,
} from '../validators';
import { config } from '@/config';
import { ApiResponse } from '@/common/responses';
import { HTTP_STATUS } from '@/constants';

const router = Router();

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post(
    '/register',
    authLimiter,
    validateBody(registerSchema),
    authController.register.bind(authController)
);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post(
    '/login',
    authLimiter,
    validateBody(loginSchema),
    authController.login.bind(authController)
);

/**
 * @route   POST /api/v1/auth/refresh
 * @desc    Refresh access token
 * @access  Public
 */
router.post(
    '/refresh',
    validateBody(refreshTokenSchema),
    authController.refreshToken.bind(authController)
);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Logout user
 * @access  Public
 */
router.post(
    '/logout',
    validateBody(refreshTokenSchema),
    authController.logout.bind(authController)
);

/**
 * @route   POST /api/v1/auth/logout-all
 * @desc    Logout from all devices
 * @access  Private
 */
router.post(
    '/logout-all',
    authenticate,
    authController.logoutAll.bind(authController)
);

/**
 * @route   POST /api/v1/auth/verify-email
 * @desc    Verify email address
 * @access  Public
 */
router.post(
    '/verify-email',
    emailVerificationLimiter,
    validateBody(verifyEmailSchema),
    authController.verifyEmail.bind(authController)
);

/**
 * @route   POST /api/v1/auth/resend-verification
 * @desc    Resend verification email
 * @access  Public
 */
router.post(
    '/resend-verification',
    emailVerificationLimiter,
    validateBody(resendVerificationSchema),
    authController.resendVerification.bind(authController)
);

/**
 * @route   POST /api/v1/auth/forgot-password
 * @desc    Request password reset
 * @access  Public
 */
router.post(
    '/forgot-password',
    passwordResetLimiter,
    validateBody(forgotPasswordSchema),
    authController.forgotPassword.bind(authController)
);

/**
 * @route   POST /api/v1/auth/reset-password
 * @desc    Reset password
 * @access  Public
 */
router.post(
    '/reset-password',
    passwordResetLimiter,
    validateBody(resetPasswordSchema),
    authController.resetPassword.bind(authController)
);

/**
 * @route   POST /api/v1/auth/change-password
 * @desc    Change password (authenticated)
 * @access  Private
 */
router.post(
    '/change-password',
    authenticate,
    validateBody(changePasswordSchema),
    authController.changePassword.bind(authController)
);

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get current user
 * @access  Private
 */
router.get('/me', authenticate, authController.me.bind(authController));

// =============================================================================
// OAUTH ROUTES
// =============================================================================

/**
 * @route   GET /api/v1/auth/google
 * @desc    Initiate Google OAuth
 * @access  Public
 */
router.get(
    '/google',
    (_req: Request, res: Response, next: NextFunction) => {
        if (!config.oauth.google.isConfigured) {
            res.status(HTTP_STATUS.NOT_IMPLEMENTED).json(
                ApiResponse.error('Google OAuth is not configured')
            );
            return;
        }
        next();
    },
    passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

/**
 * @route   GET /api/v1/auth/google/callback
 * @desc    Google OAuth callback
 * @access  Public
 */
router.get(
    '/google/callback',
    passport.authenticate('google', { session: false, failureRedirect: '/login' }),
    (req: Request, res: Response) => {
        const authResult = req.user as any;

        if (config.isDevelopment) {
            res.json(ApiResponse.success(authResult, 'Google login successful'));
        } else {
            const redirectUrl = new URL(config.frontend.url);
            redirectUrl.pathname = '/oauth/callback';
            redirectUrl.searchParams.set('accessToken', authResult.tokens.accessToken);
            redirectUrl.searchParams.set('refreshToken', authResult.tokens.refreshToken);
            res.redirect(redirectUrl.toString());
        }
    }
);

/**
 * @route   GET /api/v1/auth/facebook
 * @desc    Initiate Facebook OAuth
 * @access  Public
 */
router.get(
    '/facebook',
    (_req: Request, res: Response, next: NextFunction) => {
        if (!config.oauth.facebook.isConfigured) {
            res.status(HTTP_STATUS.NOT_IMPLEMENTED).json(
                ApiResponse.error('Facebook OAuth is not configured')
            );
            return;
        }
        next();
    },
    passport.authenticate('facebook', { scope: ['email'], session: false })
);

/**
 * @route   GET /api/v1/auth/facebook/callback
 * @desc    Facebook OAuth callback
 * @access  Public
 */
router.get(
    '/facebook/callback',
    passport.authenticate('facebook', { session: false, failureRedirect: '/login' }),
    (req: Request, res: Response) => {
        const authResult = req.user as any;

        if (config.isDevelopment) {
            res.json(ApiResponse.success(authResult, 'Facebook login successful'));
        } else {
            const redirectUrl = new URL(config.frontend.url);
            redirectUrl.pathname = '/oauth/callback';
            redirectUrl.searchParams.set('accessToken', authResult.tokens.accessToken);
            redirectUrl.searchParams.set('refreshToken', authResult.tokens.refreshToken);
            res.redirect(redirectUrl.toString());
        }
    }
);

export { router as authRoutes };
export default router;
