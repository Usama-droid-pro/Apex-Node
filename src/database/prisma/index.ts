/**
 * Prisma Database Adapter
 *
 * This adapter is completely independent from the Mongoose adapter.
 * You can safely delete this folder if you only want to use MongoDB.
 *
 * To use Prisma:
 * 1. Set DATABASE_URL in your .env file
 * 2. Run: npx prisma generate
 * 3. Run: npx prisma migrate dev
 * 4. Import from '@/database/prisma'
 *
 * To remove Prisma:
 * 1. Delete src/database/prisma folder
 * 2. Delete prisma folder (schema)
 * 3. Remove @prisma/client and prisma from package.json
 * 4. Remove prisma scripts from package.json
 */

export { prisma, prismaConnection } from './client';
