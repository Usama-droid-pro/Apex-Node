// ─────────────────────────────────────────────────────────────────────────────
// Reddit Engine — Fetcher (Scraping version)
// Fetches posts by using the Python scraper via child_process
// ─────────────────────────────────────────────────────────────────────────────

import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs/promises';
import { logger } from '@logger/index';
import { RedditEngineRules } from './rules.config';
import { REDDIT_REQUEST_DELAY_MS } from './reddit-engine.constants';
import type { FetchSubredditOptions, CleanRedditPost } from './reddit-engine.types';
import highSignalsData from './data/highsignals.json';
const {
    trackA_toolSeeking,
    trackB_painSignals,
    trackC_workflowContext,
    trackC_problemWords,
} = highSignalsData;

// ── Pre-compile all signal arrays into regex for fast matching ────────────────
const escapeForRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toWordBoundaryRegex = (phrase: string): RegExp => {
    const words = phrase.trim().split(/\s+/);
    const escaped = words.map(escapeForRegex).join('[\\s\\-]+');
    const trailingBoundary = words.length === 1 ? '\\w*\\b' : '\\b';
    return new RegExp(`\\b${escaped}${trailingBoundary}`, 'i');
};

const trackA_rx = trackA_toolSeeking.map(toWordBoundaryRegex);
const trackB_rx = trackB_painSignals.map(toWordBoundaryRegex);
const trackC_wf_rx = trackC_workflowContext.map(toWordBoundaryRegex);
const trackC_prob_rx = trackC_problemWords.map(toWordBoundaryRegex);

/**
 * 3-track OR gate — passes a post if ANY track fires:
 *   Track A: explicit tool-seeking signal (1 match = pass)
 *   Track B: pain accumulation (2+ distinct pain signals = pass)
 *   Track C: workflow context word + problem word (both present = pass)
 */
const passesSignalGate = (text: string): boolean => {
    if (trackA_rx.some(rx => rx.test(text))) return true;
    const painHits = trackB_rx.filter(rx => rx.test(text)).length;
    if (painHits >= 2) return true;
    const hasWorkflow = trackC_wf_rx.some(rx => rx.test(text));
    const hasProblem = trackC_prob_rx.some(rx => rx.test(text));
    if (hasWorkflow && hasProblem) return true;
    return false;
};

const execAsync = promisify(exec);

// Path to the scraper directory (assuming server runs from Apex-Node dir)
const SCRAPER_DIR = path.resolve(process.cwd(), 'scraper');

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export const fetchSubredditPosts = async (options: FetchSubredditOptions): Promise<CleanRedditPost[]> => {
    const { subreddit, limit = 20, month, year, fromDate, toDate } = options;

    // Priority: explicit date range > month/year > no-filter
    let dateLabel: string;
    let dateFlags: string;
    let outputFilename: string;

    if (fromDate && toDate) {
        dateLabel     = `${fromDate} → ${toDate}`;
        dateFlags     = `--from-date ${fromDate} --to-date ${toDate}`;
        outputFilename = `output_${fromDate}_${toDate}.json`;
    } else if (month && year) {
        dateLabel     = `${year}-${String(month).padStart(2, '0')}`;
        dateFlags     = `--month ${month} --year ${year}`;
        outputFilename = `output_${year}_${String(month).padStart(2, '0')}.json`;
    } else {
        dateLabel     = 'no-date-filter';
        dateFlags     = '--no-date-filter';
        outputFilename = 'output.json';
    }

    logger.info(`[Fetcher-Scraping] Scraping r/${subreddit} (limit=${limit}, window=${dateLabel})`);

    try {

        const command = [
            `cd "${SCRAPER_DIR}"`,
            `&& ./venv/bin/python main.py`,
            `--subreddits "${subreddit}"`,
            `--limit ${limit}`,
            `--workers 1`,       // single-subreddit calls don't need >1 worker
            `--output "${outputFilename}"`,
            dateFlags,
        ].join(' ');
        logger.debug(`[Fetcher-Scraping] Executing: ${command}`);

        await execAsync(command);

        const outputFilePath = path.join(SCRAPER_DIR, outputFilename);
        const fileContent = await fs.readFile(outputFilePath, 'utf-8');
        const pythonPosts = JSON.parse(fileContent);

        const cleanPosts: CleanRedditPost[] = pythonPosts.map((p: any) => ({
            externalId: p.id,
            subreddit: p.subreddit,
            title: p.title.trim(),
            body: p.content.trim(),
            fullText: `${p.title.trim()}\n\n${p.content.trim()}`,
            url: p.url,
            author: p.author,
            upvotes: p.score,
            comments: p.num_comments,
            ratio: 1.0,
            postedAt: new Date(p.created_utc * 1000),
        }));

        const { filter } = RedditEngineRules;
        const validPosts = cleanPosts.filter((post) => {
            if (filter.ignoreDeletedOrRemoved) {
                if (!post.body || post.body === '[deleted]' || post.body === '[removed]') {
                    return false;
                }
            }
            const wordCount = post.fullText.split(/\s+/).filter(Boolean).length;
            if (wordCount < filter.minWordCount) {
                return false;
            }
            const meetsEngagement = filter.engagement.requireBoth
                ? post.upvotes >= filter.engagement.minUpvotes && post.comments >= filter.engagement.minComments
                : post.upvotes >= filter.engagement.minUpvotes || post.comments >= filter.engagement.minComments;

            if (!meetsEngagement) {
                return false;
            }

            if (!passesSignalGate(post.fullText)) {
                return false;
            }

            return true;
        });

        logger.info(`[Fetcher-Scraping] r/${subreddit}: scraped ${cleanPosts.length} raw, ${validPosts.length} valid leads after pre-filtering`);

        // Clean up output file
        await fs.unlink(outputFilePath).catch(() => { });

        return validPosts;
    } catch (error) {
        logger.error(`[Fetcher-Scraping] Failed to scrape r/${subreddit}: ${(error as Error).message}`);
        return [];
    }
};


export interface FetchAllOptions {
    month?: number;
    year?: number;
    /** Explicit start date YYYY-MM-DD. Takes priority over month/year. */
    fromDate?: string;
    /** Explicit end date YYYY-MM-DD. Takes priority over month/year. */
    toDate?: string;
}

export const fetchAllSubreddits = async (
    subreddits: string[],
    options: FetchAllOptions = {},
): Promise<CleanRedditPost[]> => {
    const { month, year, fromDate, toDate } = options;
    const allPosts: CleanRedditPost[] = [];

    for (const subreddit of subreddits) {
        const posts = await fetchSubredditPosts({
            subreddit,
            limit: RedditEngineRules.fetch.limitPerRequest,
            month,
            year,
            fromDate,
            toDate,
        });

        allPosts.push(...posts);

        // Small delay between sequential single-subreddit calls
        await sleep(REDDIT_REQUEST_DELAY_MS);
    }

    logger.info(`[Fetcher-Scraping] Total posts scraped across ${subreddits.length} subreddits: ${allPosts.length}`);
    return allPosts;
};
