/* eslint-disable @typescript-eslint/no-unused-vars */
import { Request, Response, NextFunction } from 'express';
import { authService } from '../services';
import { ApiResponse, sendSuccess } from '@/common/responses';
import { AuthenticatedRequest } from '@/common/types';
import { getClientIp } from '@/utils';
import { RESPONSE_MESSAGES, HTTP_STATUS } from '@/constants';
import {
    RegisterInput,
    LoginInput,
    RefreshTokenInput,
    ForgotPasswordInput,
    ResetPasswordInput,
    ChangePasswordInput,
    VerifyEmailInput,
    ResendVerificationInput,
} from '../validators';

/**
 * Auth Controller
 */

/**
 * Register a new user
 */
export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const input = req.body as RegisterInput;
        const result = await authService.register(input);

        res.status(HTTP_STATUS.CREATED).json(
            ApiResponse.success(result, RESPONSE_MESSAGES.REGISTRATION_SUCCESS)
        );
    } catch (error) {
        next(error);
    }
};

/**
 * Login user
 */
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const input = req.body as LoginInput;
        const userAgent = req.headers['user-agent'];
        const ipAddress = getClientIp(req);

        const result = await authService.login(input, userAgent, ipAddress);

        sendSuccess(res, result, RESPONSE_MESSAGES.LOGIN_SUCCESS);
    } catch (error) {
        next(error);
    }
};

/**
 * Refresh access token
 */
export const refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { refreshToken } = req.body as RefreshTokenInput;
        const userAgent = req.headers['user-agent'];
        const ipAddress = getClientIp(req);

        const tokens = await authService.refreshTokens(refreshToken, userAgent, ipAddress);

        sendSuccess(res, { tokens }, RESPONSE_MESSAGES.TOKEN_REFRESHED);
    } catch (error) {
        next(error);
    }
};

/**
 * Logout user
 */
export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { refreshToken } = req.body as RefreshTokenInput;

        await authService.logout(refreshToken);

        sendSuccess(res, null, RESPONSE_MESSAGES.LOGOUT_SUCCESS);
    } catch (error) {
        next(error);
    }
};

/**
 * Logout from all devices
 */
export const logoutAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const user = (req as AuthenticatedRequest).user;

        if (!user) {
            throw new Error('User not found');
        }

        await authService.logoutAll(user.id);

        sendSuccess(res, null, 'Logged out from all devices');
    } catch (error) {
        next(error);
    }
};

/**
 * Verify email
 */
export const verifyEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { token } = req.body as VerifyEmailInput;

        await authService.verifyEmail(token);

        sendSuccess(res, null, RESPONSE_MESSAGES.EMAIL_VERIFIED);
    } catch (error) {
        next(error);
    }
};

/**
 * Resend verification email
 */
export const resendVerification = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { email } = req.body as ResendVerificationInput;

        await authService.resendVerificationEmail(email);

        sendSuccess(res, null, 'If your email is registered, you will receive a verification email');
    } catch (error) {
        next(error);
    }
};

/**
 * Request password reset
 */
export const forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const { email } = req.body as ForgotPasswordInput;

        await authService.forgotPassword(email);

        sendSuccess(res, null, RESPONSE_MESSAGES.PASSWORD_RESET_REQUESTED);
    } catch (error) {
        next(error);
    }
};

/**
 * Reset password
 */
export const resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const input = req.body as ResetPasswordInput;

        await authService.resetPassword(input);

        sendSuccess(res, null, RESPONSE_MESSAGES.PASSWORD_RESET_SUCCESS);
    } catch (error) {
        next(error);
    }
};

/**
 * Change password
 */
export const changePassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const user = (req as AuthenticatedRequest).user;
        const input = req.body as ChangePasswordInput;

        if (!user) {
            throw new Error('User not found');
        }

        await authService.changePassword(user.id, input);

        sendSuccess(res, null, RESPONSE_MESSAGES.PASSWORD_CHANGED);
    } catch (error) {
        next(error);
    }
};

/**
 * Get current user
 */
export const me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const user = (req as AuthenticatedRequest).user;

        if (!user) {
            throw new Error('User not found');
        }

        sendSuccess(res, { user });
    } catch (error) {
        next(error);
    }
};

export const authController = {
    register,
    login,
    refreshToken,
    logout,
    logoutAll,
    verifyEmail,
    resendVerification,
    forgotPassword,
    resetPassword,
    changePassword,
    me,
};

export default authController;
