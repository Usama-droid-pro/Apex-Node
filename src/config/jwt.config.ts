import { config } from './index';
import { SignOptions, VerifyOptions } from 'jsonwebtoken';

/**
 * JWT Configuration
 * Provides JWT signing and verification options
 */
export const jwtConfig = {
    /**
     * Access token configuration
     */
    access: {
        secret: config.jwt.accessSecret,
        signOptions: {
            expiresIn: config.jwt.accessExpiration,
            issuer: config.jwt.issuer,
            audience: config.jwt.audience,
            algorithm: 'HS256',
        } as SignOptions,
        verifyOptions: {
            issuer: config.jwt.issuer,
            audience: config.jwt.audience,
            algorithms: ['HS256'],
        } as VerifyOptions,
    },

    /**
     * Refresh token configuration
     */
    refresh: {
        secret: config.jwt.refreshSecret,
        signOptions: {
            expiresIn: config.jwt.refreshExpiration,
            issuer: config.jwt.issuer,
            audience: config.jwt.audience,
            algorithm: 'HS256',
        } as SignOptions,
        verifyOptions: {
            issuer: config.jwt.issuer,
            audience: config.jwt.audience,
            algorithms: ['HS256'],
        } as VerifyOptions,
    },

    /**
     * Token types
     */
    tokenTypes: {
        ACCESS: 'access',
        REFRESH: 'refresh',
        EMAIL_VERIFICATION: 'email_verification',
        PASSWORD_RESET: 'password_reset',
    } as const,

    /**
     * Parse expiration string to milliseconds
     */
    parseExpiration(expiration: string): number {
        const match = expiration.match(/^(\d+)([smhd])$/);
        if (!match) {
            throw new Error(`Invalid expiration format: ${expiration}`);
        }

        const value = parseInt(match[1], 10);
        const unit = match[2];

        const multipliers: Record<string, number> = {
            s: 1000,
            m: 60 * 1000,
            h: 60 * 60 * 1000,
            d: 24 * 60 * 60 * 1000,
        };

        return value * multipliers[unit];
    },

    /**
     * Get access token expiration in milliseconds
     */
    get accessExpirationMs(): number {
        return this.parseExpiration(config.jwt.accessExpiration);
    },

    /**
     * Get refresh token expiration in milliseconds
     */
    get refreshExpirationMs(): number {
        return this.parseExpiration(config.jwt.refreshExpiration);
    },
};

export default jwtConfig;
