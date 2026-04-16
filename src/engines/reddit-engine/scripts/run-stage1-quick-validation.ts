/**
 * Standalone runner — Step 1: Quick Validation
 * Runs the LLM-based quick validation over all RAW posts.
 *
 * Usage: npm run core-engine-reddit:quickvalidation
 */

import { connect as connectMongoose } from '@database/mongoose/connection';
import { logger } from '@logger/index';

import { runStage1QuickValidation } from '../pipeline/1_quick_validation';

const run = async (): Promise<void> => {
    logger.info('═══════════════════════════════════════════════════');
    logger.info('  ✅  Reddit Engine — Step 1: Quick Validation');
    logger.info('═══════════════════════════════════════════════════');

    const result = await runStage1QuickValidation();

    logger.info(`[Stage1] Done — processed=${result.processed} | rejected=${result.rejected} | errors=${result.errors}`);
};

connectMongoose()
    .then(() => run())
    .then(() => process.exit(0))
    .catch((err: Error) => {
        logger.error(`[Stage1] Fatal error: ${err.message}`);
        process.exit(1);
    });
