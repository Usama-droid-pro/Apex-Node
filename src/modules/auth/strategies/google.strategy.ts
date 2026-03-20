/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Strategy as GoogleStrategy, Profile } from 'passport-google-oauth20';
import passport from 'passport';
import { config } from '@/config';
import { authService } from '../services';
import { log } from '@/logger';

/**
 * Configure Google OAuth Strategy
 */
export const configureGoogleStrategy = (): void => {
    if (!config.oauth.google.isConfigured) {
        log.warn('Google OAuth not configured - missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET');
        return;
    }

    passport.use(
        new GoogleStrategy(
            {
                clientID: config.oauth.google.clientId!,
                clientSecret: config.oauth.google.clientSecret!,
                callbackURL: config.oauth.google.callbackUrl,
                scope: ['profile', 'email'],
            },
            async (_accessToken: string, _refreshToken: string, profile: Profile, done: any) => {
                try {
                    const email = profile.emails?.[0]?.value;

                    if (!email) {
                        return done(new Error('No email found in Google profile'), undefined);
                    }

                    const result = await authService.handleOAuthLogin('google', {
                        id: profile.id,
                        email,
                        firstName: profile.name?.givenName,
                        lastName: profile.name?.familyName,
                    });

                    return done(null, result);
                } catch (error) {
                    log.error('Google OAuth error', {
                        error: error instanceof Error ? error.message : 'Unknown error',
                    });
                    return done(error as Error, undefined);
                }
            }
        )
    );

    log.info('Google OAuth strategy configured');
};

export default configureGoogleStrategy;
