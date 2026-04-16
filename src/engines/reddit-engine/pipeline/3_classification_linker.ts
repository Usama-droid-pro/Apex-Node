import { Types } from 'mongoose';
import { logger } from '@logger/index';
import { SaasPost, Category, Tag } from '@database/mongoose/models';
import { generateEmbedding } from '../services/gemini.client';
import { cosineSimilarity } from '../utils/cosine-similarity';
import { toSlug } from '../utils/slug';
import { SIMILARITY_THRESHOLD, POST_STATUS } from '../reddit-engine.constants';
import type { ClassificationResult } from '../reddit-engine.types';



type LeanCategory = { _id: Types.ObjectId; name: string; slug: string; embedding: number[] };
type LeanTag = { _id: Types.ObjectId; name: string; slug: string; embedding: number[] };

/** Minimal plain-object shape for stage-3 post queries — avoids FlattenMaps issues */
type LeanSaasPost = {
    _id: Types.ObjectId;
    meta: { status: string };
    analysis?: { processedAt?: Date };
    classification: { category: { primary?: Types.ObjectId } };
    _stage2Temp?: {
        primaryCategory: string;
        secondaryCategories: string[];
        tags: string[];
    };
};

// ── Helper: Resolve a text label to a Category ObjectId ──────────────────────

const resolveCategory = async (
    label: string,
    allCategories: LeanCategory[]
): Promise<Types.ObjectId> => {
    const embedding = await generateEmbedding(label);

    // Find the closest existing category by cosine similarity
    let bestSimilarity = 0;
    let bestMatch: LeanCategory | null = null;

    for (const cat of allCategories) {
        if (cat.embedding.length === 0) continue;
        const sim = cosineSimilarity(embedding, cat.embedding);
        if (sim > bestSimilarity) {
            bestSimilarity = sim;
            bestMatch = cat;
        }
    }

    if (bestMatch && bestSimilarity >= SIMILARITY_THRESHOLD) {
        logger.debug(
            `[Stage3] Category "${label}" → matched "${bestMatch.name}" (sim=${bestSimilarity.toFixed(3)})`
        );
        return bestMatch._id;
    }

    // No match — create a new Category
    const slug = toSlug(label);
    const newCategory = await Category.create({ name: label, slug, embedding });
    const lean: LeanCategory = {
        _id: newCategory._id as Types.ObjectId,
        name: newCategory.name,
        slug: newCategory.slug,
        embedding,
    };
    allCategories.push(lean); // Add to in-memory list for subsequent lookups

    logger.info(`[Stage3] Category "${label}" → NEW created (slug=${slug})`);
    return lean._id;
};

// ── Helper: Resolve a text label to a Tag ObjectId ───────────────────────────

const resolveTag = async (
    label: string,
    allTags: LeanTag[]
): Promise<Types.ObjectId> => {
    const embedding = await generateEmbedding(label);

    let bestSimilarity = 0;
    let bestMatch: LeanTag | null = null;

    for (const tag of allTags) {
        if (tag.embedding.length === 0) continue;
        const sim = cosineSimilarity(embedding, tag.embedding);
        if (sim > bestSimilarity) {
            bestSimilarity = sim;
            bestMatch = tag;
        }
    }

    if (bestMatch && bestSimilarity >= SIMILARITY_THRESHOLD) {
        logger.debug(`[Stage3] Tag "${label}" → matched "${bestMatch.name}" (sim=${bestSimilarity.toFixed(3)})`);
        return bestMatch._id;
    }

    // No match — create a new Tag
    const slug = toSlug(label);
    const newTag = await Tag.create({ name: label, slug, embedding });
    const lean: LeanTag = {
        _id: newTag._id as Types.ObjectId,
        name: newTag.name,
        slug: newTag.slug,
        embedding,
    };
    allTags.push(lean);

    logger.info(`[Stage3] Tag "${label}" → NEW created (slug=${slug})`);
    return lean._id;
};

// ── Run stage 3 on all posts with Stage 2 temp data ──────────────────────────

export const runStage3ClassificationLinker = async (): Promise<{ processed: number; errors: number }> => {
    // Find posts that have been stage-2 analysed but not yet classified
    const posts = (await SaasPost.find({
        'meta.status': POST_STATUS.RAW,
        'analysis.processedAt': { $exists: true },
        'classification.category.primary': { $exists: false },
        '_stage2Temp.primaryCategory': { $exists: true },
    }).lean()) as unknown as LeanSaasPost[];

    logger.info(`[Stage3] Found ${posts.length} posts needing classification`);

    if (posts.length === 0) return { processed: 0, errors: 0 };

    // Load all existing categories and tags into memory once
    // This avoids N+1 DB queries per post
    const allCategories = await Category.find({}).lean() as unknown as LeanCategory[];
    const allTags = await Tag.find({}).lean() as unknown as LeanTag[];

    logger.debug(`[Stage3] Loaded ${allCategories.length} categories, ${allTags.length} tags from DB`);

    let processed = 0;
    let errors = 0;

    for (const post of posts) {
        try {
            // Read temp fields written by Stage 2 (typed via ISaasPost._stage2Temp)
            const temp = post._stage2Temp;

            if (!temp?.primaryCategory) {
                logger.warn(`[Stage3] Post ${post._id} has no temp category data, skipping`);
                continue;
            }

            // Resolve primary category
            const primaryCategoryId = await resolveCategory(temp.primaryCategory, allCategories);

            // Resolve secondary categories
            const secondaryCategoryIds: Types.ObjectId[] = [];
            for (const label of temp.secondaryCategories ?? []) {
                const id = await resolveCategory(label, allCategories);
                secondaryCategoryIds.push(id);
            }

            // Resolve tags
            const tagIds: Types.ObjectId[] = [];
            for (const label of temp.tags ?? []) {
                const id = await resolveTag(label, allTags);
                tagIds.push(id);
            }

            const result: ClassificationResult = {
                primaryCategoryId,
                secondaryCategoryIds,
                tagIds,
            };

            // Write resolved ObjectIds and clean up the temp field
            await SaasPost.updateOne(
                { _id: post._id },
                {
                    $set: {
                        'classification.category.primary': result.primaryCategoryId,
                        'classification.category.secondary': result.secondaryCategoryIds,
                        'classification.tags': result.tagIds,
                    },
                    $unset: { _stage2Temp: '' }, // Remove the temporary staging field
                }
            );

            processed++;
            logger.debug(`[Stage3] Classified post ${post._id} → category=${temp.primaryCategory}, tags=${temp.tags.length}`);
        } catch (error) {
            errors++;
            logger.error(`[Stage3] Error classifying post ${post._id}: ${(error as Error).message}`);
        }
        
        // Small delay to prevent RPS limit breaches on text-embedding for new tags/categories
        await new Promise(resolve => setTimeout(resolve, 500));
    }

    logger.info(`[Stage3] Done — processed=${processed}, errors=${errors}`);
    return { processed, errors };
};
