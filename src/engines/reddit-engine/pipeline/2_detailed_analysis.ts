
import { logger } from '@logger/index';
import { SaasPost } from '@database/mongoose/models';
import { detailedAnalysisPrompt } from '../prompts/detailed-analysis.prompt';
import { generateLLMResponse } from '../services/deepseek.client';
import { POST_STATUS, STAGE1_DECISION } from '../reddit-engine.constants';
import type { Stage2LLMResponse } from '../reddit-engine.types';


const parseStage2Response = (raw: string): Stage2LLMResponse => {
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsed = JSON.parse(cleaned) as Stage2LLMResponse;

    if (Array.isArray(parsed)) {
        throw new Error('Stage 2 response is an array, expected an object');
    }

    // Basic sanity checks
    if (!parsed.id) throw new Error('Missing id');
    if (typeof parsed.hasProblem !== 'boolean') throw new Error('Missing hasProblem boolean');
    if (typeof parsed.painLevel !== 'number') throw new Error('Missing painLevel number');
    if (typeof parsed.category?.primary !== 'string') throw new Error('Missing category.primary');
    if (!Array.isArray(parsed.tags)) throw new Error('Missing tags array');

    return parsed;
};

// ── Run stage 2 on all posts that passed Stage 1 ─────────────────────────────

export const runStage2DetailedAnalysis = async (): Promise<{ processed: number; errors: number }> => {
    // Fetch posts that passed Stage 1 but haven't been detailed yet
    const eligiblePosts = await SaasPost.find({
        'meta.status': POST_STATUS.RAW,
        'stage1.decision': { $in: [STAGE1_DECISION.YES, STAGE1_DECISION.MAYBE] },
        'analysis.processedAt': { $exists: false }, // Not yet analysed
    }).lean();

    logger.info(`[Stage2] Found ${eligiblePosts.length} posts eligible for detailed analysis`);

    let processed = 0;
    let errors = 0;

    for (const post of eligiblePosts) {
        try {
            const inputData = {
                id: post._id.toString(),
                title: post.content.title,
                body: post.content.body || '(no body)'
            };

            const inputString = JSON.stringify(inputData, null, 2);

            const rawResponse = await generateLLMResponse(detailedAnalysisPrompt, inputString);
            let result = parseStage2Response(rawResponse);
            result = postProcessStage2Result(result);

            await SaasPost.updateOne(
                { _id: post._id },
                {
                    $set: {
                        // AI-generated insights — stored separately from raw content
                        'analysis.problemDescription': result.problemDescription,
                        'analysis.hasProblem': result.hasProblem,
                        'analysis.painLevel': result.painLevel,
                        'analysis.isRepeated': result.isRepeated,
                        'analysis.repetitionEvidence': result.repetitionEvidence,
                        'analysis.hasWorkaround': result.hasWorkaround,
                        'analysis.workaround': result.workaround,
                        'analysis.userType': result.userType,
                        'analysis.isSoftwareSolvable': result.isSoftwareSolvable,
                        'analysis.saasPotentialScore': result.saasPotentialScore,
                        'analysis.confidence': result.confidence,
                        'analysis.insightSummary': result.insightSummary,
                        'analysis.solutionDirection': result.solutionDirection,
                        'analysis.marketAnalysis': result.marketAnalysis,
                        'analysis.processedAt': new Date(),

                        // Store raw text labels temporarily (Stage 3 converts to ObjectIds)
                        'display.shortTitle': post.content.title.slice(0, 120),
                        'display.previewText': result.insightSummary.slice(0, 280),
                        'display.highlightTags': result.tags.slice(0, 5),

                        // Stash category/tag text for Stage 3 to process
                        // We use a temporary field on the doc — Stage 3 reads and replaces
                        '_stage2Temp.primaryCategory': result.category.primary,
                        '_stage2Temp.secondaryCategories': result.category.secondary,
                        '_stage2Temp.tags': result.tags,
                    },
                }
            );

            processed++;
            logger.debug(`[Stage2] Analysed: "${post.content.title.slice(0, 60)}" | score=${result.saasPotentialScore}`);

        } catch (error) {
            errors++;
            logger.error(`[Stage2] Error processing post ${post._id}: ${(error as Error).message}`);
        }

        // Respect Gemini Free Tier rate limits (15 RPM -> 4s delay minimum)
        await new Promise(resolve => setTimeout(resolve, 4500));
    }

    logger.info(`[Stage2] Done — processed=${processed}, errors=${errors}`);
    return { processed, errors };
};


const postProcessStage2Result = (r: Stage2LLMResponse): Stage2LLMResponse => {
    if (!r.hasWorkaround) {
        if (r.workaround && r.workaround?.length > 10) {
            r.hasWorkaround = true
        }
    }

    if (!r.hasWorkaround) {
        if (r.painLevel >= 6 && r.isSoftwareSolvable) {
            r.hasWorkaround = true;
        }
    }

    if (r.hasWorkaround && (!r.workaround || r.workaround.length < 5)) {
        r.workaround = "User likely using manual or ad-hoc workaround (inferred)";
    }

    if (r.painLevel >= 4 && r.hasProblem === false) {
        r.hasProblem = true;
    }

    if (r.hasProblem && r.isSoftwareSolvable && r.saasPotentialScore < 5) {
        r.saasPotentialScore = 6;
    }

    if (!r.isSoftwareSolvable && r.saasPotentialScore > 3) {
        r.saasPotentialScore = 3;
    }

    if (r.confidence > 1) r.confidence = 1;
    if (r.confidence < 0) r.confidence = 0;

    if (!Array.isArray(r.tags) || r.tags.length === 0) {
        r.tags = ["uncategorized"];
    }

    if (r.tags.length > 5) {
        r.tags = r.tags.slice(0, 5);
    }

    if (!r.category?.primary) {
        r.category = {
            primary: "general",
            secondary: []
        };
    }

    if (!r.marketAnalysis) {
        r.marketAnalysis = {
            gap: "",
            competitors: [],
            positioning: ""
        };
    }

    if (!Array.isArray(r.marketAnalysis.competitors)) {
        r.marketAnalysis.competitors = [];
    }

    if (r.marketAnalysis.competitors.length > 2) {
        r.marketAnalysis.competitors = r.marketAnalysis.competitors.slice(0, 2);
    }

    return r;
};