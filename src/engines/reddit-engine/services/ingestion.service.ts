// ─────────────────────────────────────────────────────────────────────────────
// Reddit Engine — DB Ingestion Service
// Saves fetched CleanRedditPosts to MongoDB, handling duplicates gracefully
// via upsert on the externalId (Reddit's post ID).
// ─────────────────────────────────────────────────────────────────────────────

import { logger } from '@logger/index';
import { SaasPost } from '@database/mongoose/models';
import { POST_STATUS, PIPELINE_VERSION } from '../reddit-engine.constants';
import type { CleanRedditPost } from '../reddit-engine.types';

/**
 * Bulk-inserts an array of clean Reddit posts into MongoDB.
 * Uses upsert to gracefully skip exact duplicate posts (matched by externalId).
 * Returns the count of newly created posts.
 */
export const ingestPosts = async (posts: CleanRedditPost[]): Promise<{ inserted: number; skipped: number }> => {
    let inserted = 0;
    let skipped = 0;

    if (posts.length === 0) {
        return { inserted: 0, skipped: 0 };
    }

    try {
        const bulkOps = posts.map(post => ({
            updateOne: {
                filter: { 'source.externalId': post.externalId }, // Unique Reddit post ID
                update: {
                    $setOnInsert: {
                        // Source metadata
                        source: {
                            platform: 'reddit',
                            origin: post.subreddit,
                            externalId: post.externalId,
                            url: post.url,
                            author: post.author,
                            createdAt: post.postedAt,
                            fetchedAt: new Date(),
                        },
                        // Original content — never overwritten after insert
                        content: {
                            title: post.title,
                            body: post.body,
                            fullText: post.fullText,
                        },
                        // Engagement snapshot at fetch time
                        engagement: {
                            upvotes: post.upvotes,
                            comments: post.comments,
                            ratio: post.ratio,
                        },
                        // Pipeline state
                        meta: {
                            status: POST_STATUS.RAW,
                            pipelineVersion: PIPELINE_VERSION,
                            processingAttempts: 0,
                            isDuplicate: false,
                            duplicateOf: null,
                        },
                    },
                },
                upsert: true
            }
        }));

        const result = await SaasPost.bulkWrite(bulkOps, { ordered: false });

        inserted = result.upsertedCount || 0;
        skipped = posts.length - inserted;
    } catch (error) {
        logger.error(`[Ingestion] Bulk ingestion failed: ${(error as Error).message}`);
    }

    logger.info(`[Ingestion] Done — inserted=${inserted}, skipped(duplicate)=${skipped}`);
    return { inserted, skipped };
};
