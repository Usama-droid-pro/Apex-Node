/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { Strategy as JwtStrategy, ExtractJwt, StrategyOptionsWithoutRequest } from 'passport-jwt';
import { User } from '@/database/mongoose';
import { jwtConfig } from '@/config/jwt.config';
import { ApiError } from '@/common/responses';
import { AuthenticatedRequest, JwtPayload } from '@/common/types';
import { RESPONSE_MESSAGES } from '@/constants';

/**
 * JWT Strategy Options
 */
const jwtOptions: StrategyOptionsWithoutRequest = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: jwtConfig.access.secret,
    issuer: jwtConfig.access.verifyOptions.issuer as string,
    audience: jwtConfig.access.verifyOptions.audience as string,
};

/**
 * Configure JWT Strategy
 */
passport.use(
    'jwt',
    new JwtStrategy(jwtOptions, async (payload: JwtPayload, done: any) => {
        try {
            if (payload.type !== 'access') {
                return done(null, false, { message: 'Invalid token type' });
            }

            const user = await User.findById(payload.sub).populate({
                path: 'roles',
                populate: {
                    path: 'permissions',
                },
            });

            if (!user) {
                return done(null, false, { message: 'User not found' });
            }

            if (!user.isActive) {
                return done(null, false, { message: 'Account is disabled' });
            }

            return done(null, user);
        } catch (error) {
            return done(error, false);
        }
    })
);

/**
 * Authentication Middleware
 */
export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
    passport.authenticate(
        'jwt',
        { session: false },
        (error: Error | null, user: any, info: any) => {
            if (error) {
                return next(error);
            }

            if (!user) {
                const message = info?.message || RESPONSE_MESSAGES.AUTHENTICATION_REQUIRED;
                return next(ApiError.unauthorized(message));
            }

            (req as AuthenticatedRequest).user = user;
            next();
        }
    )(req, res, next);
};

/**
 * Optional Authentication Middleware
 */
export const optionalAuthenticate = (req: Request, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next();
    }

    passport.authenticate(
        'jwt',
        { session: false },
        (error: Error | null, user: any) => {
            if (!error && user) {
                (req as AuthenticatedRequest).user = user;
            }
            next();
        }
    )(req, res, next);
};

/**
 * Extract user from request
 */
export const getAuthenticatedUser = (req: Request) => {
    return (req as AuthenticatedRequest).user;
};

/**
 * Initialize Passport
 */
export const initializePassport = (): ReturnType<typeof passport.initialize> => {
    return passport.initialize();
};

export { passport };
export default authenticate;
