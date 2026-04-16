// ─────────────────────────────────────────────────────────────────────────────
// Pipeline Stage 5 — Scoring
// Computes a final composite score used to rank posts on the platform.
// Built from three weighted signal components:
//   - AI Score:        from Gemini's saasPotentialScore (the heavyweight)
//   - Keyword Score:   based on word count and body richness
//   - Engagement Score:based on Reddit upvotes, comments, and ratio
// ─────────────────────────────────────────────────────────────────────────────

import { logger } from '@logger/index';
import { SaasPost } from '@database/mongoose/models';
import { POST_STATUS } from '../reddit-engine.constants';

// ── Score weights — must sum to 1.0 ──────────────────────────────────────────

const WEIGHTS = {
    ai: 0.60,
    engagement: 0.25,
    keyword: 0.15,
} as const;

// ── Individual signal calculators ─────────────────────────────────────────────

/** Normalizes the AI score (0-10) to a 0-1 range */
const calcAiScore = (saasPotentialScore: number): number =>
    Math.min(saasPotentialScore / 10, 1);

/** 
 * Engagement score: rewards posts with high upvotes + comments.
 * Caps at a "good enough" ceiling so viral-but-irrelevant posts don't dominate.
 */
const calcEngagementScore = (upvotes: number, comments: number, ratio: number): number => {
    const upvoteScore = Math.min(upvotes / 500, 1);   // 500 up → full score
    const commentScore = Math.min(comments / 50, 1);  // 50 comments → full score
    const ratioScore = ratio;                         // Already 0-1 from Reddit
    return (upvoteScore * 0.5 + commentScore * 0.35 + ratioScore * 0.15);
};

/** Keyword score: longer, more detailed posts signal higher-quality problems */
const calcKeywordScore = (fullText: string): number => {
    const wordCount = fullText.trim().split(/\s+/).length;
    return Math.min(wordCount / 300, 1); // 300 words → full score
};

// ── Run stage 5 on all embedded posts ─────────────────────────────────────────

export const runStage5Scoring = async (): Promise<{ processed: number; errors: number }> => {
    // Find posts that are embedded but not yet scored/finalized
    const posts = await SaasPost.find({
        'meta.status': POST_STATUS.RAW,
        'embeddings.textVector.0': { $exists: true }, // Vector is non-empty
        'scoring.finalScore': 0,
    }).lean();

    logger.info(`[Stage5] Found ${posts.length} posts to score`);

    let processed = 0;
    let errors = 0;

    for (const post of posts) {
        try {
            const aiScore = calcAiScore(post.analysis?.saasPotentialScore ?? 0);
            const engagementScore = calcEngagementScore(
                post.engagement?.upvotes ?? 0,
                post.engagement?.comments ?? 0,
                post.engagement?.ratio ?? 0
            );
            const keywordScore = calcKeywordScore(post.content.fullText);

            const finalScore =
                aiScore * WEIGHTS.ai +
                engagementScore * WEIGHTS.engagement +
                keywordScore * WEIGHTS.keyword;

            await SaasPost.updateOne(
                { _id: post._id },
                {
                    $set: {
                        'scoring.finalScore': parseFloat(finalScore.toFixed(4)),
                        'scoring.signals.aiScore': parseFloat(aiScore.toFixed(4)),
                        'scoring.signals.engagementScore': parseFloat(engagementScore.toFixed(4)),
                        'scoring.signals.keywordScore': parseFloat(keywordScore.toFixed(4)),
                        'meta.status': POST_STATUS.PROCESSED, // ✅ Mark as fully processed
                    },
                }
            );

            processed++;
            logger.debug(`[Stage5] Post ${post._id} scored: final=${finalScore.toFixed(3)} (ai=${aiScore.toFixed(2)}, eng=${engagementScore.toFixed(2)}, kw=${keywordScore.toFixed(2)})`);
        } catch (error) {
            errors++;
            logger.error(`[Stage5] Error scoring post ${post._id}: ${(error as Error).message}`);
        }
    }

    logger.info(`[Stage5] Done — processed=${processed}, errors=${errors}`);
    return { processed, errors };
};
