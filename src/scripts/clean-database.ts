import mongoose from 'mongoose';
import { databaseConfig } from '@/config/database.config';
import { SaasPost } from '@/database/mongoose/models/saas-post.model';
import { log } from '@/logger';
import { RedditEngineRules } from '@/engines/reddit-engine/rules.config';
import highSignalsRaw from '@/engines/reddit-engine/data/highsignals.json';

const { trackA_toolSeeking, trackB_painSignals, trackC_workflowContext, trackC_problemWords } = highSignalsRaw;

const escapeForRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toRx = (phrase: string): RegExp => {
    const words = phrase.trim().split(/\s+/);
    const escaped = words.map(escapeForRegex).join('[\\s\\-]+');
    const trailingBoundary = words.length === 1 ? '\\w*\\b' : '\\b';
    return new RegExp(`\\b${escaped}${trailingBoundary}`, 'i');
};
const trackA_rx = trackA_toolSeeking.map(toRx);
const trackB_rx = trackB_painSignals.map(toRx);
const trackC_wf_rx = trackC_workflowContext.map(toRx);
const trackC_prob_rx = trackC_problemWords.map(toRx);

const passesSignalGate = (text: string): boolean => {
    if (trackA_rx.some(rx => rx.test(text))) return true;
    if (trackB_rx.filter(rx => rx.test(text)).length >= 2) return true;
    return trackC_wf_rx.some(rx => rx.test(text)) && trackC_prob_rx.some(rx => rx.test(text));
};

const run = async (): Promise<void> => {
    try {
        await mongoose.connect(databaseConfig.mongodb.uri);
        log.info('✅ Connected to MongoDB');

        log.info('Fetching all posts for cleanup verification...');
        const allPosts = await SaasPost.find({});
        log.info(`Found ${allPosts.length} posts in total.`);

        let deletedCount = 0;
        let validCount = 0;

        const { filter } = RedditEngineRules;

        for (const post of allPosts) {
            let isValid = true;
            let rejectReason = '';

            if (filter.ignoreDeletedOrRemoved) {
                if (!post.content.body || post.content.body === '[deleted]' || post.content.body === '[removed]') {
                    isValid = false;
                    rejectReason = 'Deleted or removed body';
                }
            }

            if (isValid) {
                const wordCount = post.content.fullText.split(/\s+/).filter(Boolean).length;
                if (wordCount < filter.minWordCount) {
                    isValid = false;
                    rejectReason = `Word count ${wordCount} < ${filter.minWordCount}`;
                }
            }

            if (isValid) {
                const meetsEngagement = filter.engagement.requireBoth
                    ? post.engagement.upvotes >= filter.engagement.minUpvotes && post.engagement.comments >= filter.engagement.minComments
                    : post.engagement.upvotes >= filter.engagement.minUpvotes || post.engagement.comments >= filter.engagement.minComments;

                if (!meetsEngagement) {
                    isValid = false;
                    rejectReason = `Failed engagement (U:${post.engagement.upvotes}, C:${post.engagement.comments})`;
                }
            }

            if (isValid) {
                if (!passesSignalGate(post.content.fullText)) {
                    isValid = false;
                    rejectReason = 'Failed signal gate (3-track OR check)';
                }
            }

            if (!isValid) {
                log.info(`Deleting post ${post._id} - Reason: ${rejectReason}`);
                await SaasPost.deleteOne({ _id: post._id });
                deletedCount++;
            } else {
                validCount++;
            }
        }

        log.info('✅ Cleanup Complete!');
        log.info(`- Kept ${validCount} valid posts.`);
        log.info(`- Deleted ${deletedCount} invalid posts.`);
    } catch (error) {
        log.error('❌ Cleanup failed', { error: (error as Error).message });
        process.exit(1);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
};

run();
