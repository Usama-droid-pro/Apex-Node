/**
 * Standalone runner — Step 2: Detailed Analysis
 * Runs deep LLM analysis on posts that passed Stage 1 (YES / MAYBE).
 *
 * Usage: npm run core-engine-reddit:detailedanalysis
 */

import { connect as connectMongoose } from '@database/mongoose/connection';
import { logger } from '@logger/index';

import { runStage2DetailedAnalysis } from '../pipeline/2_detailed_analysis';

const run = async (): Promise<void> => {
    logger.info('═══════════════════════════════════════════════════');
    logger.info('  🔬  Reddit Engine — Step 2: Detailed Analysis');
    logger.info('═══════════════════════════════════════════════════');

    const result = await runStage2DetailedAnalysis();

    logger.info(`[Stage2] Done — processed=${result.processed} | errors=${result.errors}`);
};

connectMongoose()
    .then(() => run())
    .then(() => process.exit(0))
    .catch((err: Error) => {
        logger.error(`[Stage2] Fatal error: ${err.message}`);
        process.exit(1);
    });
