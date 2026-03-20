/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Strategy as FacebookStrategy, Profile } from 'passport-facebook';
import passport from 'passport';
import { config } from '@/config';
import { authService } from '../services';
import { log } from '@/logger';

/**
 * Configure Facebook OAuth Strategy
 */
export const configureFacebookStrategy = (): void => {
    if (!config.oauth.facebook.isConfigured) {
        log.warn('Facebook OAuth not configured - missing FACEBOOK_APP_ID or FACEBOOK_APP_SECRET');
        return;
    }

    passport.use(
        new FacebookStrategy(
            {
                clientID: config.oauth.facebook.appId as string,
                clientSecret: config.oauth.facebook.appSecret as string,
                callbackURL: config.oauth.facebook.callbackUrl as string,
                profileFields: ['id', 'emails', 'name'],
            },
            async (_accessToken: string, _refreshToken: string, profile: Profile, done: any) => {
                try {
                    const email = profile.emails?.[0]?.value;

                    if (!email) {
                        return done(new Error('No email found in Facebook profile'), undefined);
                    }

                    const result = await authService.handleOAuthLogin('facebook', {
                        id: profile.id,
                        email,
                        firstName: profile.name?.givenName,
                        lastName: profile.name?.familyName,
                    });

                    return done(null, result);
                } catch (error) {
                    log.error('Facebook OAuth error', {
                        error: error instanceof Error ? error.message : 'Unknown error',
                    });
                    return done(error as Error, undefined);
                }
            }
        )
    );

    log.info('Facebook OAuth strategy configured');
};

export default configureFacebookStrategy;
