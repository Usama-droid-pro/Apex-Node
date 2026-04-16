
import { logger } from '@logger/index';
import { connect as connectMongoose } from '@database/mongoose/connection';
import { SaasPost } from '@database/mongoose/models';

import subreddits from './data/subreddits.json';
import { fetchAllSubreddits } from './fetcher';
import { ingestPosts } from './services/ingestion.service';
import { runStage1QuickValidation } from './pipeline/1_quick_validation';
import { runStage2DetailedAnalysis } from './pipeline/2_detailed_analysis';
import { runStage3ClassificationLinker } from './pipeline/3_classification_linker';
import { runStage4PostEmbedding } from './pipeline/4_post_embedding';
import { runStage5Scoring } from './pipeline/5_scoring';
import { POST_STATUS } from './reddit-engine.constants';
import type { CleanRedditPost, PipelineRunResult } from './reddit-engine.types';


export const runRedditEngine = async (): Promise<PipelineRunResult> => {
    logger.info('═══════════════════════════════════════════════════');
    logger.info('  Reddit Engine — Starting Full Pipeline Run');
    logger.info('═══════════════════════════════════════════════════');

    // Step 0: Fetch from Reddit
    const fetchedPosts = await fetchAllSubreddits(subreddits);
    const { inserted, skipped } = await ingestPosts(fetchedPosts);
    logger.info(`[Orchestrator] Fetched ${fetchedPosts.length} posts | inserted=${inserted} | skipped=${skipped}`);

    // Steps 1-5: Sequential pipeline
    const stage1 = await runStage1QuickValidation();
    const stage2 = await runStage2DetailedAnalysis();
    const stage3 = await runStage3ClassificationLinker();
    const stage4 = await runStage4PostEmbedding();
    const stage5 = await runStage5Scoring();

    const result: PipelineRunResult = {
        total: inserted,
        processed: stage5.processed,
        rejected: stage1.rejected,
        skipped,
        errors: stage1.errors + stage2.errors + stage3.errors + stage4.errors + stage5.errors,
    };

    logger.info('═══════════════════════════════════════════════════');
    logger.info(`  Pipeline Complete: ${JSON.stringify(result)}`);
    logger.info('═══════════════════════════════════════════════════');

    return result;
};


export const runDummyTest = async (): Promise<void> => {
    logger.info('');
    logger.info('╔═══════════════════════════════════════════════╗');
    logger.info('  🧪  Reddit Engine — DUMMY TEST MODE');
    logger.info('╚═══════════════════════════════════════════════╝');

    const mockPost: CleanRedditPost = {
        externalId: 'dummy_test_001',
        subreddit: 'Entrepreneur',
        title: "I've been manually copy-pasting invoice data between Excel and my accounting software for 3 years - there has to be a better way",
        body: `Every month I spend about 6-8 hours just moving data between spreadsheets and QuickBooks. 
I have 200+ invoices from different clients in different formats (PDF, Excel, CSV, even photos of handwritten ones).
I tried Zapier but it's too complex and expensive for what I need. I tried hiring a VA but the error rate was too high.
My accountant suggested software but everything I find is either $500/month enterprise stuff or barely functional.
I'm a small business owner - 15 clients, $200k revenue. Is there anything out there that just handles this automatically?`,
        fullText: '',
        url: 'https://www.reddit.com/r/Entrepreneur/comments/dummy_test_001',
        author: 'test_business_owner',
        upvotes: 342,
        comments: 87,
        ratio: 0.96,
        postedAt: new Date(),
    };

    // Set fullText after construction
    mockPost.fullText = `${mockPost.title}\n\n${mockPost.body}`;

    // Step 0: Remove any previous dummy test data
    await SaasPost.deleteOne({ 'source.externalId': 'dummy_test_001' });
    logger.info('[DummyTest] Cleaned up previous test data');

    // Step 0b: Insert mock post directly into DB
    const { inserted } = await ingestPosts([mockPost]);
    logger.info(`[DummyTest] Ingested mock post: inserted=${inserted}`);

    // Steps 1-5
    logger.info('[DummyTest] ▶ Running Stage 1: Quick Validation...');
    const s1 = await runStage1QuickValidation();
    logger.info(`[DummyTest] Stage 1 result: ${JSON.stringify(s1)}`);

    logger.info('[DummyTest] ▶ Running Stage 2: Detailed Analysis...');
    const s2 = await runStage2DetailedAnalysis();
    logger.info(`[DummyTest] Stage 2 result: ${JSON.stringify(s2)}`);

    logger.info('[DummyTest] ▶ Running Stage 3: Classification Linker...');
    const s3 = await runStage3ClassificationLinker();
    logger.info(`[DummyTest] Stage 3 result: ${JSON.stringify(s3)}`);

    logger.info('[DummyTest] ▶ Running Stage 4: Post Embedding...');
    const s4 = await runStage4PostEmbedding();
    logger.info(`[DummyTest] Stage 4 result: ${JSON.stringify(s4)}`);

    logger.info('[DummyTest] ▶ Running Stage 5: Scoring...');
    const s5 = await runStage5Scoring();
    logger.info(`[DummyTest] Stage 5 result: ${JSON.stringify(s5)}`);

    // Fetch and display the final processed document
    const finalPost = await SaasPost.findOne({ 'source.externalId': 'dummy_test_001' })
        .populate('classification.category.primary', 'name slug')
        .populate('classification.category.secondary', 'name slug')
        .populate('classification.tags', 'name slug')
        .lean();

    if (!finalPost) {
        logger.error('[DummyTest] ❌ Final post not found in DB!');
        return;
    }

    logger.info('');
    logger.info('╔═══════════════════════════════════════════════╗');
    logger.info('  🎯  DUMMY TEST — FINAL DOCUMENT SNAPSHOT');
    logger.info('╚═══════════════════════════════════════════════╝');
    logger.info(`Status:         ${finalPost.meta.status}`);
    logger.info(`Pipeline Ver:   ${finalPost.meta.pipelineVersion}`);
    logger.info(`Stage1 Decision: ${finalPost.stage1?.decision} (conf=${finalPost.stage1?.confidence})`);
    logger.info(`PainLevel:       ${finalPost.analysis?.painLevel}/10`);
    logger.info(`SaaS Score:      ${finalPost.analysis?.saasPotentialScore}/10`);
    logger.info(`Final Score:     ${finalPost.scoring?.finalScore}`);
    logger.info(`HasWorkaround:   ${finalPost.analysis?.hasWorkaround}`);
    logger.info(`UserType:        ${finalPost.analysis?.userType}`);
    logger.info(`InsightSummary:  ${finalPost.analysis?.insightSummary}`);
    logger.info(`SolutionDir:     ${finalPost.analysis?.solutionDirection}`);
    logger.info(`Classification:  ${JSON.stringify(finalPost.classification, null, 2)}`);
    logger.info(`Embedding dim:   ${finalPost.embeddings?.textVector?.length ?? 0}`);
    logger.info('');

    const allGood = finalPost.meta.status === POST_STATUS.PROCESSED;
    if (allGood) {
        logger.info('✅  DUMMY TEST PASSED — Post is fully processed end-to-end!');
    } else {
        logger.warn(`⚠️  DUMMY TEST WARNING — Post status is "${finalPost.meta.status}", expected "processed"`);
    }
};



const runMode = process.argv[2]; // 'test' | 'run' | undefined

if (runMode === 'test' || runMode === 'run') {
    connectMongoose()
        .then(async () => {
            if (runMode === 'test') {
                await runDummyTest();
            } else {
                await runRedditEngine();
            }
            process.exit(0);
        })
        .catch((err: Error) => {
            logger.error(`[RedditEngine] Fatal error: ${err.message}`);
            process.exit(1);
        });
}
