// ─────────────────────────────────────────────────────────────────────────────
// Reddit Engine — Fetcher
// Fetches posts from Reddit's public JSON API (no auth required)
// and applies pre-filter rules before returning clean posts.
// ─────────────────────────────────────────────────────────────────────────────

import axios from 'axios';
import { logger } from '@logger/index';
import { RedditEngineRules } from './rules.config';
import { REDDIT_BASE_URL, REDDIT_USER_AGENT, REDDIT_REQUEST_DELAY_MS } from './reddit-engine.constants';
import type { FetchSubredditOptions, CleanRedditPost, RedditApiPost, RedditListingResponse } from './reddit-engine.types';

// ── Sleep helper for rate-limiting ────────────────────────────────────────────

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

// ── Pre-filter: decides if a raw post is worth storing ────────────────────────

const isPostValid = (post: RedditApiPost): boolean => {
    const { filter } = RedditEngineRules;

    // Must be a self (text) post — not a link or image
    if (!post.is_self) return false;

    // Skip deleted / removed posts
    if (filter.ignoreDeletedOrRemoved) {
        const text = post.selftext?.trim().toLowerCase();
        if (!text || text === '[deleted]' || text === '[removed]') return false;
        if (post.removed_by_category !== null) return false;
    }

    // Must meet minimum engagement thresholds
    if (post.score < filter.engagement.minUpvotes && post.num_comments < filter.engagement.minComments) {
        return false;
    }

    // Must meet minimum word count
    const wordCount = `${post.title} ${post.selftext}`.trim().split(/\s+/).length;
    if (wordCount < filter.minWordCount) return false;

    return true;
};

// ── Map raw Reddit post → clean internal shape ────────────────────────────────

const toCleanPost = (post: RedditApiPost): CleanRedditPost => ({
    externalId: post.id,
    subreddit: post.subreddit,
    title: post.title.trim(),
    body: post.selftext.trim(),
    fullText: `${post.title.trim()}\n\n${post.selftext.trim()}`,
    url: `${REDDIT_BASE_URL}${post.permalink}`,
    author: post.author,
    upvotes: post.ups,
    comments: post.num_comments,
    ratio: post.upvote_ratio,
    postedAt: new Date(post.created_utc * 1000), // Reddit timestamps are UTC seconds
});

// ── Core fetch function for a single subreddit ────────────────────────────────

export const fetchSubredditPosts = async (options: FetchSubredditOptions): Promise<CleanRedditPost[]> => {
    const { subreddit, limit, sort = 'hot', timeRange = 'week' } = options;

    const url = `${REDDIT_BASE_URL}/r/${subreddit}/${sort}.json`;
    const params: Record<string, string | number> = {
        limit,
        t: timeRange,
        raw_json: 1,
    };

    logger.info(`[Fetcher] Fetching r/${subreddit} (sort=${sort}, limit=${limit})`);

    try {
        const response = await axios.get<RedditListingResponse>(url, {
            params,
            headers: {
                'User-Agent': REDDIT_USER_AGENT,
                Accept: 'application/json',
            },
            timeout: 10_000,
        });

        const children = response.data?.data?.children ?? [];
        const rawPosts = children
            .filter((child: { kind: string; data: RedditApiPost }) => child.kind === 't3') // t3 = link/post type in Reddit API
            .map((child: { kind: string; data: RedditApiPost }) => child.data);

        const validPosts = rawPosts.filter(isPostValid).map(toCleanPost);

        logger.info(`[Fetcher] r/${subreddit}: fetched=${rawPosts.length}, valid=${validPosts.length}`);
        return validPosts;
    } catch (error) {
        logger.error(`[Fetcher] Failed to fetch r/${subreddit}: ${(error as Error).message}`);
        return [];
    }
};


export const fetchAllSubreddits = async (subreddits: string[]): Promise<CleanRedditPost[]> => {
    const allPosts: CleanRedditPost[] = [];

    for (const subreddit of subreddits) {
        const posts = await fetchSubredditPosts({
            subreddit,
            limit: RedditEngineRules.fetch.limitPerRequest,
        });

        allPosts.push(...posts);

        // Respect Reddit rate limits between requests
        await sleep(REDDIT_REQUEST_DELAY_MS);
    }

    logger.info(`[Fetcher] Total posts fetched across ${subreddits.length} subreddits: ${allPosts.length}`);
    return allPosts;
};
