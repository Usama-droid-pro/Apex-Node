// ─────────────────────────────────────────────────────────────────────────────
// Reddit Engine — Shared Types
// ─────────────────────────────────────────────────────────────────────────────

// ── Reddit API ───────────────────────────────────────────────────────────────

/** Raw post shape returned by Reddit's public JSON API */
export interface RedditApiPost {
    id: string;
    title: string;
    selftext: string;
    url: string;
    author: string;
    subreddit: string;
    subreddit_name_prefixed: string;
    permalink: string;
    score: number;
    ups: number;
    num_comments: number;
    upvote_ratio: number;
    created_utc: number;
    is_self: boolean;
    removed_by_category: string | null;
    [key: string]: unknown;
}

/** Reddit listing response envelope */
export interface RedditListingResponse {
    data: {
        children: Array<{
            kind: string;
            data: RedditApiPost;
        }>;
        after: string | null;
        before: string | null;
    };
}

// ── Fetcher ───────────────────────────────────────────────────────────────────

/** Config passed into the fetcher for each subreddit batch */
export interface FetchSubredditOptions {
    subreddit: string;
    limit: number;
    sort?: 'hot' | 'new' | 'top' | 'rising';
    timeRange?: 'hour' | 'day' | 'week' | 'month' | 'year' | 'all';
    /** Target calendar month (1–12). Combined with year to filter posts by date. */
    month?: number;
    /** Target calendar year (e.g. 2025). Combined with month to filter posts by date. */
    year?: number;
    /** Explicit start date YYYY-MM-DD. Takes priority over month/year. */
    fromDate?: string;
    /** Explicit end date YYYY-MM-DD. Takes priority over month/year. */
    toDate?: string;
}

/** A clean post after pre-filtering (pre-DB insertion) */
export interface CleanRedditPost {
    externalId: string;
    subreddit: string;
    title: string;
    body: string;
    fullText: string;
    url: string;
    author: string;
    upvotes: number;
    comments: number;
    ratio: number;
    postedAt: Date;
}

// ── Stage 1 — Quick Validation ────────────────────────────────────────────────

export type Stage1Decision = 'YES' | 'MAYBE' | 'NO';

export interface Stage1LLMResponse {
    decision: Stage1Decision;
    confidence: number;
    reasonSignals: string[];
}

// ── Stage 2 — Detailed Analysis ───────────────────────────────────────────────

export type UserType = 'developer' | 'freelancer' | 'business' | 'student' | 'consumer' | 'unknown';

export interface Stage2LLMResponse {
    id: string;
    problemDescription: string;
    hasProblem: boolean;
    painLevel: number;
    isRepeated: boolean;
    repetitionEvidence: string;
    hasWorkaround: boolean;
    workaround: string;
    userType: UserType;
    isSoftwareSolvable: boolean;
    saasPotentialScore: number;
    confidence: number;
    category: {
        primary: string;
        secondary: string[];
    };
    tags: string[];
    insightSummary: string;
    solutionDirection: string;
    marketAnalysis: {
        gap: string;
        competitors: string[];
        positioning: string;
    };
}

// ── Stage 3 — Classification Linker ──────────────────────────────────────────

import { Types } from 'mongoose';

export interface ClassificationResult {
    primaryCategoryId: Types.ObjectId;
    secondaryCategoryIds: Types.ObjectId[];
    tagIds: Types.ObjectId[];
}

// ── Pipeline Run Result ───────────────────────────────────────────────────────

export interface PipelineRunResult {
    total: number;
    processed: number;
    rejected: number;
    skipped: number;
    errors: number;
}
