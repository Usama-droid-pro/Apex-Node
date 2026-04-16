/**
 * Standalone runner — Step 5: Scoring
 * Computes and persists final SaaS opportunity scores.
 *
 * Usage: npm run core-engine-reddit:scoring
 */

import { connect as connectMongoose } from '@database/mongoose/connection';
import { logger } from '@logger/index';

import { runStage5Scoring } from '../pipeline/5_scoring';

const run = async (): Promise<void> => {
    logger.info('═══════════════════════════════════════════════════');
    logger.info('  🏆  Reddit Engine — Step 5: Scoring');
    logger.info('═══════════════════════════════════════════════════');

    const result = await runStage5Scoring();

    logger.info(`[Stage5] Done — processed=${result.processed} | errors=${result.errors}`);
};

connectMongoose()
    .then(() => run())
    .then(() => process.exit(0))
    .catch((err: Error) => {
        logger.error(`[Stage5] Fatal error: ${err.message}`);
        process.exit(1);
    });
