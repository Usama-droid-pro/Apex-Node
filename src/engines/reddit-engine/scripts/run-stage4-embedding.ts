/**
 * Standalone runner — Step 4: Post Embedding
 * Generates vector embeddings for classified posts.
 *
 * Usage: npm run core-engine-reddit:embedding
 */

import { connect as connectMongoose } from '@database/mongoose/connection';
import { logger } from '@logger/index';

import { runStage4PostEmbedding } from '../pipeline/4_post_embedding';

const run = async (): Promise<void> => {
    logger.info('═══════════════════════════════════════════════════');
    logger.info('  🧠  Reddit Engine — Step 4: Post Embedding');
    logger.info('═══════════════════════════════════════════════════');

    const result = await runStage4PostEmbedding();

    logger.info(`[Stage4] Done — processed=${result.processed} | errors=${result.errors}`);
};

connectMongoose()
    .then(() => run())
    .then(() => process.exit(0))
    .catch((err: Error) => {
        logger.error(`[Stage4] Fatal error: ${err.message}`);
        process.exit(1);
    });
