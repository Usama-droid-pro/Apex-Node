import { User, Role, RefreshToken, UserDocument } from '@/database/mongoose';
import { hashToken } from '@/utils';

/**
 * Auth Repository
 */

/**
 * Find user by email
 */
export const findUserByEmail = async (email: string): Promise<UserDocument | null> => {
    return User.findOne({ email: email.toLowerCase() })
        .select('+password')
        .populate({
            path: 'roles',
            populate: {
                path: 'permissions',
            },
        });
};

/**
 * Find user by ID
 */
export const findUserById = async (id: string): Promise<UserDocument | null> => {
    return User.findById(id).populate({
        path: 'roles',
        populate: {
            path: 'permissions',
        },
    });
};

/**
 * Find user by OAuth provider
 */
export const findUserByOAuth = async (provider: string, oauthId: string): Promise<UserDocument | null> => {
    return User.findOne({
        oauthProvider: provider,
        oauthId: oauthId,
    }).populate({
        path: 'roles',
        populate: {
            path: 'permissions',
        },
    });
};

/**
 * Create a new user
 */
export const createUser = async (userData: {
    email: string;
    password?: string;
    firstName?: string;
    lastName?: string;
    oauthProvider?: string;
    oauthId?: string;
    isEmailVerified?: boolean;
}): Promise<UserDocument> => {
    const defaultRole = await Role.getDefaultRole();

    const user = new User({
        ...userData,
        email: userData.email.toLowerCase(),
        roles: defaultRole ? [defaultRole._id] : [],
    });

    await user.save();

    return (await findUserById(user._id.toString())) as UserDocument;
};

/**
 * Update user
 */
export const updateUser = async (
    id: string,
    updates: Partial<{
        password: string;
        firstName: string;
        lastName: string;
        isEmailVerified: boolean;
        isActive: boolean;
        lastLoginAt: Date;
        emailVerificationToken: string | null;
        emailVerificationExpires: Date | null;
        passwordResetToken: string | null;
        passwordResetExpires: Date | null;
    }>
): Promise<UserDocument | null> => {
    return User.findByIdAndUpdate(id, updates, { new: true }).populate({
        path: 'roles',
        populate: {
            path: 'permissions',
        },
    });
};

/**
 * Set email verification token
 */
export const setEmailVerificationToken = async (
    userId: string,
    token: string,
    expiresAt: Date
): Promise<void> => {
    await User.findByIdAndUpdate(userId, {
        emailVerificationToken: hashToken(token),
        emailVerificationExpires: expiresAt,
    });
};

/**
 * Find user by verification token
 */
export const findUserByVerificationToken = async (token: string): Promise<UserDocument | null> => {
    const hashedToken = hashToken(token);
    return User.findOne({
        emailVerificationToken: hashedToken,
        emailVerificationExpires: { $gt: new Date() },
    });
};

/**
 * Verify email
 */
export const verifyEmail = async (userId: string): Promise<UserDocument | null> => {
    return User.findByIdAndUpdate(
        userId,
        {
            isEmailVerified: true,
            emailVerificationToken: null,
            emailVerificationExpires: null,
        },
        { new: true }
    ).populate({
        path: 'roles',
        populate: {
            path: 'permissions',
        },
    });
};

/**
 * Set password reset token
 */
export const setPasswordResetToken = async (
    userId: string,
    token: string,
    expiresAt: Date
): Promise<void> => {
    await User.findByIdAndUpdate(userId, {
        passwordResetToken: hashToken(token),
        passwordResetExpires: expiresAt,
    });
};

/**
 * Find user by password reset token
 */
export const findUserByPasswordResetToken = async (token: string): Promise<UserDocument | null> => {
    const hashedToken = hashToken(token);
    return User.findOne({
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: new Date() },
    }).select('+password');
};

/**
 * Reset password
 */
export const resetPassword = async (userId: string, hashedPassword: string): Promise<UserDocument | null> => {
    return User.findByIdAndUpdate(
        userId,
        {
            password: hashedPassword,
            passwordResetToken: null,
            passwordResetExpires: null,
        },
        { new: true }
    ).populate({
        path: 'roles',
        populate: {
            path: 'permissions',
        },
    });
};

/**
 * Create refresh token
 */
export const createRefreshToken = async (data: {
    token: string;
    userId: string;
    expiresAt: Date;
    userAgent?: string;
    ipAddress?: string;
}): Promise<void> => {
    const refreshToken = new RefreshToken({
        ...data,
        token: hashToken(data.token),
    });
    await refreshToken.save();
};

/**
 * Find refresh token
 */
export const findRefreshToken = async (token: string): Promise<any | null> => {
    return RefreshToken.findByToken(hashToken(token));
};

/**
 * Revoke refresh token
 */
export const revokeRefreshToken = async (token: string): Promise<void> => {
    await RefreshToken.findOneAndUpdate(
        { token: hashToken(token) },
        { isRevoked: true }
    );
};

/**
 * Revoke all user refresh tokens
 */
export const revokeAllUserTokens = async (userId: string): Promise<void> => {
    await RefreshToken.revokeAllUserTokens(userId);
};

/**
 * Check if email exists
 */
export const emailExists = async (email: string): Promise<boolean> => {
    const count = await User.countDocuments({ email: email.toLowerCase() });
    return count > 0;
};

export const authRepository = {
    findUserByEmail,
    findUserById,
    findUserByOAuth,
    createUser,
    updateUser,
    setEmailVerificationToken,
    findUserByVerificationToken,
    verifyEmail,
    setPasswordResetToken,
    findUserByPasswordResetToken,
    resetPassword,
    createRefreshToken,
    findRefreshToken,
    revokeRefreshToken,
    revokeAllUserTokens,
    emailExists,
};

export default authRepository;
