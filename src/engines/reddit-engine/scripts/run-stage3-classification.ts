/**
 * Standalone runner — Step 3: Classification Linker
 * Links posts to categories and tags in the database.
 *
 * Usage: npm run core-engine-reddit:classification
 */

import { connect as connectMongoose } from '@database/mongoose/connection';
import { logger } from '@logger/index';

import { runStage3ClassificationLinker } from '../pipeline/3_classification_linker';

const run = async (): Promise<void> => {
    logger.info('═══════════════════════════════════════════════════');
    logger.info('  🏷️   Reddit Engine — Step 3: Classification Linker');
    logger.info('═══════════════════════════════════════════════════');

    const result = await runStage3ClassificationLinker();

    logger.info(`[Stage3] Done — processed=${result.processed} | errors=${result.errors}`);
};

connectMongoose()
    .then(() => run())
    .then(() => process.exit(0))
    .catch((err: Error) => {
        logger.error(`[Stage3] Fatal error: ${err.message}`);
        process.exit(1);
    });
