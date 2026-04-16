// ─────────────────────────────────────────────────────────────────────────────
// Pipeline Stage 4 — Post Embedding
// Generates a full semantic vector for the complete post (title + body +
// AI-generated insights combined). Stored in embeddings.textVector.
// This enables vector-based semantic search on the frontend later.
// ─────────────────────────────────────────────────────────────────────────────

import { logger } from '@logger/index';
import { SaasPost } from '@database/mongoose/models';
import { generateEmbedding } from '../services/gemini.client';
import { POST_STATUS } from '../reddit-engine.constants';

export const runStage4PostEmbedding = async (): Promise<{ processed: number; errors: number }> => {
    // Find posts that have been classified but not yet embedded
    const posts = await SaasPost.find({
        'meta.status': POST_STATUS.RAW,
        'classification.category.primary': { $exists: true },
        'embeddings.textVector': { $size: 0 }, // Empty vector = not yet embedded
    }).lean();

    logger.info(`[Stage4] Found ${posts.length} posts to embed`);

    let processed = 0;
    let errors = 0;

    for (const post of posts) {
        try {
            // Combine the original post content + AI insights for a rich embedding
            const textToEmbed = [
                post.content.title,
                post.content.body,
                post.analysis?.problemDescription ?? '',
                post.analysis?.insightSummary ?? '',
                post.analysis?.solutionDirection ?? '',
            ]
                .filter(Boolean)
                .join('\n\n');

            const vector = await generateEmbedding(textToEmbed);

            await SaasPost.updateOne(
                { _id: post._id },
                { $set: { 'embeddings.textVector': vector } }
            );

            processed++;
            logger.debug(`[Stage4] Embedded post ${post._id} (dim=${vector.length})`);
        } catch (error) {
            errors++;
            logger.error(`[Stage4] Error embedding post ${post._id}: ${(error as Error).message}`);
        }
        
        // Small delay to prevent RPS limit breaches on text-embedding
        await new Promise(resolve => setTimeout(resolve, 500));
    }

    logger.info(`[Stage4] Done — processed=${processed}, errors=${errors}`);
    return { processed, errors };
};
