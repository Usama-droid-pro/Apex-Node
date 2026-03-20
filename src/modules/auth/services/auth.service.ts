/* eslint-disable @typescript-eslint/no-unused-vars */
import jwt from 'jsonwebtoken';
import { authRepository } from '../repositories';
import { ApiError } from '@/common/responses';
import { jwtConfig } from '@/config/jwt.config';
import { mailConfig } from '@/config/mail.config';
import { config } from '@/config';
import { hashPassword, comparePassword, generateToken } from '@/utils';
import { RESPONSE_MESSAGES } from '@/constants';
import { JwtPayload } from '@/common/types';
import { UserDocument } from '@/database/mongoose';
import {
    RegisterInput,
    LoginInput,
    ResetPasswordInput,
    ChangePasswordInput,
} from '../validators';
import { TokensDto, toAuthResponseDto, AuthResponseDto } from '../dtos';
import { dispatchEmail } from '@/emails';
import { log } from '@/logger';

/**
 * Auth Service
 */

/**
 * Send verification email (Internal)
 */
const sendVerificationEmail = async (email: string, token: string): Promise<void> => {
    const verificationUrl = `${config.frontend.emailVerificationUrl}?token=${token}`;

    await dispatchEmail({
        to: email,
        subject: 'Verify your email address',
        template: 'account-verification',
        context: {
            verificationUrl,
            expiresIn: '24 hours',
        },
    });
};

/**
 * Send password reset email (Internal)
 */
const sendPasswordResetEmail = async (email: string, token: string): Promise<void> => {
    const resetUrl = `${config.frontend.passwordResetUrl}?token=${token}`;

    await dispatchEmail({
        to: email,
        subject: 'Reset your password',
        template: 'password-reset',
        context: {
            resetUrl,
            expiresIn: '1 hour',
        },
    });
};

/**
 * Generate JWT tokens (Internal)
 */
const generateTokens = async (
    user: UserDocument,
    userAgent?: string,
    ipAddress?: string
): Promise<TokensDto> => {
    const userId = user._id.toString();
    const roles = user.roles?.map((r: any) => (typeof r === 'string' ? r : r.name)) || [];

    const accessPayload: JwtPayload = {
        sub: userId,
        email: user.email,
        roles,
        type: 'access',
    };

    const refreshPayload: JwtPayload = {
        sub: userId,
        email: user.email,
        roles,
        type: 'refresh',
    };

    const accessToken = jwt.sign(accessPayload, jwtConfig.access.secret, jwtConfig.access.signOptions);
    const refreshToken = jwt.sign(refreshPayload, jwtConfig.refresh.secret, jwtConfig.refresh.signOptions);

    const refreshExpires = new Date(Date.now() + jwtConfig.refreshExpirationMs);
    await authRepository.createRefreshToken({
        token: refreshToken,
        userId,
        expiresAt: refreshExpires,
        userAgent,
        ipAddress,
    });

    return {
        accessToken,
        refreshToken,
        expiresIn: Math.floor(jwtConfig.accessExpirationMs / 1000),
    };
};

/**
 * Register a new user
 */
export const register = async (input: RegisterInput): Promise<AuthResponseDto> => {
    const { email, password, firstName, lastName } = input;

    const emailExists = await authRepository.emailExists(email);
    if (emailExists) {
        throw ApiError.conflict(RESPONSE_MESSAGES.EMAIL_ALREADY_EXISTS);
    }

    const hashedPassword = await hashPassword(password);

    const user = await authRepository.createUser({
        email,
        password: hashedPassword,
        firstName,
        lastName,
        isEmailVerified: false,
    });

    const verificationToken = generateToken(32);
    const verificationExpires = new Date(Date.now() + mailConfig.verification.expirationMs);

    await authRepository.setEmailVerificationToken(
        user._id.toString(),
        verificationToken,
        verificationExpires
    );

    await sendVerificationEmail(user.email, verificationToken);

    const tokens = await generateTokens(user);

    log.info('User registered', { userId: user._id.toString(), email: user.email });

    return toAuthResponseDto(user, tokens);
};

/**
 * Login user
 */
export const login = async (input: LoginInput, userAgent?: string, ipAddress?: string): Promise<AuthResponseDto> => {
    const { email, password } = input;

    const user = await authRepository.findUserByEmail(email);
    if (!user) {
        throw ApiError.unauthorized(RESPONSE_MESSAGES.INVALID_CREDENTIALS);
    }

    if (!user.isActive) {
        throw ApiError.unauthorized(RESPONSE_MESSAGES.ACCOUNT_DISABLED);
    }

    if (!user.password) {
        throw ApiError.unauthorized('Please use social login for this account');
    }

    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
        throw ApiError.unauthorized(RESPONSE_MESSAGES.INVALID_CREDENTIALS);
    }

    await authRepository.updateUser(user._id.toString(), {
        lastLoginAt: new Date(),
    });

    const tokens = await generateTokens(user, userAgent, ipAddress);

    log.info('User logged in', { userId: user._id.toString(), email: user.email });

    return toAuthResponseDto(user, tokens);
};

/**
 * Refresh access token
 */
export const refreshTokens = async (refreshToken: string, userAgent?: string, ipAddress?: string): Promise<TokensDto> => {
    let payload: JwtPayload;
    try {
        payload = jwt.verify(refreshToken, jwtConfig.refresh.secret, jwtConfig.refresh.verifyOptions) as JwtPayload;
    } catch {
        throw ApiError.unauthorized(RESPONSE_MESSAGES.INVALID_TOKEN);
    }

    if (payload.type !== 'refresh') {
        throw ApiError.unauthorized(RESPONSE_MESSAGES.INVALID_TOKEN);
    }

    const storedToken = await authRepository.findRefreshToken(refreshToken);
    if (!storedToken) {
        throw ApiError.unauthorized(RESPONSE_MESSAGES.INVALID_TOKEN);
    }

    const user = await authRepository.findUserById(payload.sub);
    if (!user || !user.isActive) {
        throw ApiError.unauthorized(RESPONSE_MESSAGES.INVALID_TOKEN);
    }

    await authRepository.revokeRefreshToken(refreshToken);

    const tokens = await generateTokens(user, userAgent, ipAddress);

    log.debug('Tokens refreshed', { userId: user._id.toString() });

    return tokens;
};

/**
 * Logout user
 */
export const logout = async (refreshToken: string): Promise<void> => {
    await authRepository.revokeRefreshToken(refreshToken);
    log.debug('User logged out');
};

/**
 * Logout from all devices
 */
export const logoutAll = async (userId: string): Promise<void> => {
    await authRepository.revokeAllUserTokens(userId);
    log.info('User logged out from all devices', { userId });
};

/**
 * Verify email
 */
export const verifyEmail = async (token: string): Promise<void> => {
    const user = await authRepository.findUserByVerificationToken(token);
    if (!user) {
        throw ApiError.badRequest(RESPONSE_MESSAGES.INVALID_TOKEN);
    }

    await authRepository.verifyEmail(user._id.toString());

    log.info('Email verified', { userId: user._id.toString(), email: user.email });
};

/**
 * Resend verification email
 */
export const resendVerificationEmail = async (email: string): Promise<void> => {
    const user = await authRepository.findUserByEmail(email);
    if (!user) {
        return;
    }

    if (user.isEmailVerified) {
        throw ApiError.badRequest('Email is already verified');
    }

    const verificationToken = generateToken(32);
    const verificationExpires = new Date(Date.now() + mailConfig.verification.expirationMs);

    await authRepository.setEmailVerificationToken(
        user._id.toString(),
        verificationToken,
        verificationExpires
    );

    await sendVerificationEmail(user.email, verificationToken);

    log.info('Verification email resent', { email: user.email });
};

/**
 * Request password reset
 */
export const forgotPassword = async (email: string): Promise<void> => {
    const user = await authRepository.findUserByEmail(email);
    if (!user) {
        return;
    }

    const resetToken = generateToken(32);
    const resetExpires = new Date(Date.now() + mailConfig.passwordReset.expirationMs);

    await authRepository.setPasswordResetToken(
        user._id.toString(),
        resetToken,
        resetExpires
    );

    await sendPasswordResetEmail(user.email, resetToken);

    log.info('Password reset requested', { email: user.email });
};

/**
 * Reset password
 */
export const resetPassword = async (input: ResetPasswordInput): Promise<void> => {
    const { token, password } = input;

    const user = await authRepository.findUserByPasswordResetToken(token);
    if (!user) {
        throw ApiError.badRequest(RESPONSE_MESSAGES.INVALID_TOKEN);
    }

    const hashedPassword = await hashPassword(password);

    await authRepository.resetPassword(user._id.toString(), hashedPassword);

    await authRepository.revokeAllUserTokens(user._id.toString());

    log.info('Password reset completed', { userId: user._id.toString() });
};

/**
 * Change password
 */
export const changePassword = async (userId: string, input: ChangePasswordInput): Promise<void> => {
    const { currentPassword, newPassword } = input;

    const user = await authRepository.findUserByEmail(
        (await authRepository.findUserById(userId))?.email || ''
    );

    if (!user || !user.password) {
        throw ApiError.badRequest('Cannot change password for this account');
    }

    const isPasswordValid = await comparePassword(currentPassword, user.password);
    if (!isPasswordValid) {
        throw ApiError.badRequest('Current password is incorrect');
    }

    const hashedPassword = await hashPassword(newPassword);

    await authRepository.updateUser(userId, { password: hashedPassword });

    log.info('Password changed', { userId });
};

/**
 * Handle OAuth login/register
 */
export const handleOAuthLogin = async (
    provider: string,
    profile: {
        id: string;
        email: string;
        firstName?: string;
        lastName?: string;
    },
    userAgent?: string,
    ipAddress?: string
): Promise<AuthResponseDto> => {
    let user = await authRepository.findUserByOAuth(provider, profile.id);

    if (!user) {
        const existingUser = await authRepository.findUserByEmail(profile.email);

        if (existingUser) {
            user = existingUser;
        } else {
            user = await authRepository.createUser({
                email: profile.email,
                firstName: profile.firstName,
                lastName: profile.lastName,
                oauthProvider: provider,
                oauthId: profile.id,
                isEmailVerified: true,
            });
        }
    }

    await authRepository.updateUser(user._id.toString(), {
        lastLoginAt: new Date(),
    });

    const tokens = await generateTokens(user, userAgent, ipAddress);

    log.info('OAuth login', { userId: user._id.toString(), provider });

    return toAuthResponseDto(user, tokens);
};

export const authService = {
    register,
    login,
    refreshTokens,
    logout,
    logoutAll,
    verifyEmail,
    resendVerificationEmail,
    forgotPassword,
    resetPassword,
    changePassword,
    handleOAuthLogin,
};

export default authService;
