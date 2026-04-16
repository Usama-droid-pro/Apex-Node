import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

/**
 * Environment validation schema using Zod
 * Ensures all required environment variables are present and valid
 */
const envSchema = z.object({
    // Application
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.string().default('3000').transform(Number),
    API_VERSION: z.string().default('v1'),
    API_PREFIX: z.string().default('/api'),

    // MongoDB
    MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
    MONGODB_URI_TEST: z.string().optional(),

    // Prisma (Optional)
    DATABASE_URL: z.string().optional(),

    // Redis
    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.string().default('6379').transform(Number),
    REDIS_PASSWORD: z.string().default(''),
    REDIS_DB: z.string().default('0').transform(Number),

    // JWT
    JWT_ACCESS_SECRET: z.string().min(1, 'JWT_ACCESS_SECRET is required'),
    JWT_REFRESH_SECRET: z.string().min(1, 'JWT_REFRESH_SECRET is required'),
    JWT_ACCESS_EXPIRATION: z.string().default('15m'),
    JWT_REFRESH_EXPIRATION: z.string().default('7d'),
    JWT_ISSUER: z.string().default('nodejs-template'),
    JWT_AUDIENCE: z.string().default('nodejs-template-users'),

    // Email
    SMTP_HOST: z.string().default('smtp.mailtrap.io'),
    SMTP_PORT: z.string().default('2525').transform(Number),
    SMTP_SECURE: z
        .string()
        .default('false')
        .transform((val) => val === 'true'),
    SMTP_USER: z.string().optional(),
    SMTP_PASSWORD: z.string().optional(),
    EMAIL_FROM: z.string().default('noreply@example.com'),
    EMAIL_FROM_NAME: z.string().default('Node.js Template'),

    // OAuth - Google
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    GOOGLE_CALLBACK_URL: z.string().optional(),

    // OAuth - Facebook
    FACEBOOK_APP_ID: z.string().optional(),
    FACEBOOK_APP_SECRET: z.string().optional(),
    FACEBOOK_CALLBACK_URL: z.string().optional(),

    // CORS
    CORS_ORIGIN: z.string().default('http://localhost:3000'),
    CORS_CREDENTIALS: z
        .string()
        .default('true')
        .transform((val) => val === 'true'),

    // Rate Limiting
    RATE_LIMIT_WINDOW_MS: z.string().default('900000').transform(Number),
    RATE_LIMIT_MAX_REQUESTS: z.string().default('100').transform(Number),
    RATE_LIMIT_LOGIN_WINDOW_MS: z.string().default('900000').transform(Number),
    RATE_LIMIT_LOGIN_MAX_ATTEMPTS: z.string().default('5').transform(Number),

    // Security
    BCRYPT_SALT_ROUNDS: z.string().default('12').transform(Number),
    CSRF_SECRET: z.string().optional(),

    // Logging
    LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('debug'),
    LOG_DIR: z.string().default('logs'),

    // Frontend URLs
    FRONTEND_URL: z.string().default('http://localhost:5173'),
    EMAIL_VERIFICATION_URL: z.string().default('http://localhost:5173/verify-email'),
    PASSWORD_RESET_URL: z.string().default('http://localhost:5173/reset-password'),

    // AI
    GEMINI_API_KEY: z.string().optional(),
    DEEPSEEK_API_KEY: z.string().optional(),
});

/**
 * Validate environment variables
 */
const validateEnv = () => {
    try {
        return envSchema.parse(process.env);
    } catch (error) {
        if (error instanceof z.ZodError) {
            const missingVars = error.errors.map((err) => `${err.path.join('.')}: ${err.message}`);
            console.error('❌ Environment validation failed:');
            missingVars.forEach((msg) => console.error(`   - ${msg}`));
            process.exit(1);
        }
        throw error;
    }
};

const env = validateEnv();

/**
 * Application Configuration
 * Centralized configuration object with type safety
 */
export const config = {
    // Application
    env: env.NODE_ENV,
    isDevelopment: env.NODE_ENV === 'development',
    isProduction: env.NODE_ENV === 'production',
    isTest: env.NODE_ENV === 'test',
    port: env.PORT,
    apiVersion: env.API_VERSION,
    apiPrefix: env.API_PREFIX,

    // Full API path
    get apiPath() {
        return `${this.apiPrefix}/${this.apiVersion}`;
    },

    // Database
    database: {
        mongodb: {
            uri: env.NODE_ENV === 'test' ? env.MONGODB_URI_TEST || env.MONGODB_URI : env.MONGODB_URI,
        },
        prisma: {
            url: env.DATABASE_URL,
        },
    },

    // Redis
    redis: {
        host: env.REDIS_HOST,
        port: env.REDIS_PORT,
        password: env.REDIS_PASSWORD || undefined,
        db: env.REDIS_DB,
        get url() {
            const auth = env.REDIS_PASSWORD ? `:${env.REDIS_PASSWORD}@` : '';
            return `redis://${auth}${env.REDIS_HOST}:${env.REDIS_PORT}/${env.REDIS_DB}`;
        },
    },

    // JWT
    jwt: {
        accessSecret: env.JWT_ACCESS_SECRET,
        refreshSecret: env.JWT_REFRESH_SECRET,
        accessExpiration: env.JWT_ACCESS_EXPIRATION,
        refreshExpiration: env.JWT_REFRESH_EXPIRATION,
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE,
    },

    // Email
    email: {
        smtp: {
            host: env.SMTP_HOST,
            port: env.SMTP_PORT,
            secure: env.SMTP_SECURE,
            auth: {
                user: env.SMTP_USER,
                pass: env.SMTP_PASSWORD,
            },
        },
        from: env.EMAIL_FROM,
        fromName: env.EMAIL_FROM_NAME,
    },

    // OAuth
    oauth: {
        google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
            callbackUrl: env.GOOGLE_CALLBACK_URL,
            get isConfigured() {
                return !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
            },
        },
        facebook: {
            appId: env.FACEBOOK_APP_ID,
            appSecret: env.FACEBOOK_APP_SECRET,
            callbackUrl: env.FACEBOOK_CALLBACK_URL,
            get isConfigured() {
                return !!(env.FACEBOOK_APP_ID && env.FACEBOOK_APP_SECRET);
            },
        },
    },

    // CORS
    cors: {
        origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
        credentials: env.CORS_CREDENTIALS,
    },

    // Rate Limiting
    rateLimit: {
        windowMs: env.RATE_LIMIT_WINDOW_MS,
        maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
        login: {
            windowMs: env.RATE_LIMIT_LOGIN_WINDOW_MS,
            maxAttempts: env.RATE_LIMIT_LOGIN_MAX_ATTEMPTS,
        },
    },

    // Security
    security: {
        bcryptSaltRounds: env.BCRYPT_SALT_ROUNDS,
        csrfSecret: env.CSRF_SECRET,
    },

    // Logging
    logging: {
        level: env.LOG_LEVEL,
        dir: env.LOG_DIR,
    },

    // Frontend URLs
    frontend: {
        url: env.FRONTEND_URL,
        emailVerificationUrl: env.EMAIL_VERIFICATION_URL,
        passwordResetUrl: env.PASSWORD_RESET_URL,
    },

    // AI
    ai: {
        gemini: {
            apiKey: env.GEMINI_API_KEY,
        },
        deepseek: {
            apiKey: env.DEEPSEEK_API_KEY,
        },
    },
} as const;

export type Config = typeof config;
export default config;
