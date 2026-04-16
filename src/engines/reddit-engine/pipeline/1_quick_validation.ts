
import { logger } from '@logger/index';
import { SaasPost } from '@database/mongoose/models';
import { quickValidationPrompt } from '../prompts/quick-validation.prompt';
import { generateLLMResponse } from '../services/deepseek.client';
import { POST_STATUS, STAGE1_DECISION, PIPELINE_VERSION } from '../reddit-engine.constants';
import { RedditEngineRules } from '../rules.config';
import Bottleneck from 'bottleneck';
import pLimit from 'p-limit';
import pRetry from 'p-retry';



export interface Stage1LLMResponse {
    id: string;
    decision: 'YES' | 'MAYBE' | 'NO';
    confidence: number;
    isRecurring: boolean;
    isSoftwareSolvable: boolean;
    reasonSignals: string[];
}

const parseStage1Response = (raw: string): Stage1LLMResponse => {
    // Strip markdown code fences if the LLM wraps the JSON
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsed = JSON.parse(cleaned) as Stage1LLMResponse;

    if (Array.isArray(parsed)) {
        throw new Error('Stage 1 response is an array, expected an object');
    }

    if (!['YES', 'MAYBE', 'NO'].includes(parsed.decision)) {
        throw new Error(`Invalid decision value: "${parsed.decision}"`);
    }
    if (typeof parsed.confidence !== 'number' || !Array.isArray(parsed.reasonSignals)) {
        throw new Error('Stage 1 response is missing required fields');
    }

    // Confidence gate — hard backstop in case the LLM ignores the prompt instruction
    // YES with confidence < 0.65 → downgrade to MAYBE
    // MAYBE with confidence < 0.45 → downgrade to NO
    if (parsed.decision === 'YES' && parsed.confidence < 0.65) {
        parsed.decision = 'MAYBE';
    } else if (parsed.decision === 'MAYBE' && parsed.confidence < 0.45) {
        parsed.decision = 'NO';
    }

    return parsed;
};

export const runStage1QuickValidation = async (): Promise<{ processed: number; rejected: number; errors: number }> => {
    logger.info(`[Stage1] Starting chunked stream of raw posts for validation`);

    const BATCH_SIZE = 50;
    let processed = 0;
    let rejected = 0;
    let errors = 0;

    const limit = pLimit(10);
    const { minTimeMs, maxConcurrent } = RedditEngineRules.stage1.bottleneck;
    const limiter = new Bottleneck({ minTime: minTimeMs, maxConcurrent });

    const processPost = async (post: any, bulkOps: any[]) => {
        try {
            const inputData = {
                id: post._id.toString(),
                title: post.content.title,
                body: post.content.body
            };
            const userContent = JSON.stringify(inputData, null, 2);

            const rawResponse = await pRetry(
                () => limiter.schedule(() => generateLLMResponse(quickValidationPrompt, userContent)),
                {
                    retries: 3,
                    onFailedAttempt: error => {
                        logger.warn(`[Stage1] LLM API attempt ${error.attemptNumber} failed: ${error.message}. Retrying...`);
                    }
                }
            );

            const result = parseStage1Response(rawResponse);
            const isRejected = result.decision === STAGE1_DECISION.NO;

            if (isRejected) {
                bulkOps.push({
                    deleteOne: {
                        filter: { _id: post._id }
                    }
                });
                rejected++;
                logger.debug(`[Stage1] DELETED REJECTED post "${post.content.title?.slice(0, 60)}..."`);
            } else {
                bulkOps.push({
                    updateOne: {
                        filter: { _id: post._id },
                        update: {
                            $set: {
                                stage1: {
                                    decision: result.decision,
                                    confidence: result.confidence,
                                    isRecurring: result.isRecurring,
                                    isSoftwareSolvable: result.isSoftwareSolvable,
                                    reasonSignals: result.reasonSignals,
                                    processedAt: new Date(),
                                },
                                'meta.status': POST_STATUS.RAW,
                                'meta.pipelineVersion': PIPELINE_VERSION,
                            },
                            $inc: { 'meta.processingAttempts': 1 },
                        }
                    }
                });
                processed++;
                logger.debug(`[Stage1] ${result.decision} — "${post.content.title?.slice(0, 60)}..."`);
            }
        } catch (error) {
            errors++;
            logger.error(`[Stage1] Error processing post ${post._id}: ${(error as Error).message}`);
            bulkOps.push({
                updateOne: {
                    filter: { _id: post._id },
                    update: { $inc: { 'meta.processingAttempts': 1 } }
                }
            });
        }
    };

    let lastId = null;
    let hasMore = true;

    while (hasMore) {
        const query: any = {
            'meta.status': POST_STATUS.RAW,
            'stage1.processedAt': { $exists: false }
        };
        if (lastId) {
            query._id = { $gt: lastId };
        }

        const posts = await SaasPost.find(query).sort({ _id: 1 }).limit(BATCH_SIZE).lean();
        if (posts.length === 0) {
            hasMore = false;
            break;
        }

        const bulkOps: any[] = [];
        const batchPromises: Promise<void>[] = [];

        for (const post of posts) {
            batchPromises.push(limit(() => processPost(post, bulkOps)));
        }

        await Promise.all(batchPromises);

        if (bulkOps.length > 0) {
            await SaasPost.bulkWrite(bulkOps);
        }

        lastId = posts[posts.length - 1]._id;
    }

    logger.info(`[Stage1] Done stream — processed=${processed}, rejected=${rejected}, errors=${errors}`);
    return { processed, rejected, errors };
};
