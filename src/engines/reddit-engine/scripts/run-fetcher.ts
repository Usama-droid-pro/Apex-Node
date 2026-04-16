/**
 * Standalone runner — Step 0: Fetcher
 *
 * ── Modes ────────────────────────────────────────────────────────────────────
 *
 *  1. CALENDAR MONTH
 *       --month <1-12> --year <YYYY>
 *       Fetches a single full calendar month (e.g. March 2025).
 *
 *  2. LATEST  (default when no args given)
 *       --latest
 *       Reads last successful fetch date from FetchState (MongoDB).
 *       Fetches everything from the day after that date up to today.
 *       On first ever run (no state) defaults to current calendar month.
 *
 *  3. DATE RANGE
 *       --from YYYY-MM-DD  --to YYYY-MM-DD
 *       Fetches an explicit day-level range (e.g. --from 2025-01-15 --to 2025-03-20).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Usage examples:
 *   npm run core-engine-reddit:fetcher
 *   npm run core-engine-reddit:fetcher -- --latest
 *   npm run core-engine-reddit:fetcher -- --month 3 --year 2025
 *   npm run core-engine-reddit:fetcher -- --from 2025-01-01 --to 2025-03-31
 */

import { connect as connectMongoose } from '@database/mongoose/connection';
import { FetchState } from '@database/mongoose/models';
import { logger } from '@logger/index';

import subreddits from '../data/subreddits.json';
import { fetchAllSubreddits } from '../fetcher';
import { ingestPosts } from '../services/ingestion.service';
import type { FetchAllOptions } from '../fetcher';

// ── CLI arg helpers ───────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const getArg = (flag: string): string | undefined => {
    const idx = args.indexOf(flag);
    return idx !== -1 ? args[idx + 1] : undefined;
};

const toDateString = (d: Date): string => d.toISOString().slice(0, 10); // YYYY-MM-DD

const SOURCE = 'reddit';

// ── Resolve what to fetch ─────────────────────────────────────────────────────
const resolveFetchOptions = async (): Promise<{ options: FetchAllOptions; label: string }> => {
    const now = new Date();

    // ── Mode 1: calendar month ───────────────────────────────────────────────
    const monthArg = getArg('--month');
    const yearArg  = getArg('--year');
    if (monthArg || yearArg) {
        const month = monthArg ? parseInt(monthArg, 10) : now.getMonth() + 1;
        const year  = yearArg  ? parseInt(yearArg,  10) : now.getFullYear();
        if (isNaN(month) || month < 1 || month > 12) {
            logger.error(`[Fetcher] Invalid --month: "${monthArg}". Must be 1–12.`);
            process.exit(1);
        }
        if (isNaN(year) || year < 2020) {
            logger.error(`[Fetcher] Invalid --year: "${yearArg}".`);
            process.exit(1);
        }
        const label = new Date(year, month - 1).toLocaleString('en', { month: 'long' }) + ` ${year}`;
        return { options: { month, year }, label };
    }

    // ── Mode 2: explicit date range ──────────────────────────────────────────
    const fromArg = getArg('--from');
    const toArg   = getArg('--to');
    if (fromArg || toArg) {
        const fromDate = fromArg ?? toDateString(now);
        const toDate   = toArg   ?? toDateString(now);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
            logger.error(`[Fetcher] --from and --to must be YYYY-MM-DD format.`);
            process.exit(1);
        }
        return { options: { fromDate, toDate }, label: `${fromDate} → ${toDate}` };
    }

    // ── Mode 3: --latest / default ───────────────────────────────────────────
    // (triggered by --latest flag OR no args at all)
    const state = await FetchState.findOne({ source: SOURCE }).lean();

    if (!state) {
        // First ever run — use current calendar month as baseline
        const month = now.getMonth() + 1;
        const year  = now.getFullYear();
        const label = now.toLocaleString('en', { month: 'long' }) + ` ${year} (first run)`;
        logger.info('[Fetcher] No previous fetch state found. Fetching current month as baseline.');
        return { options: { month, year }, label };
    }

    // Day after last fetch → today
    const lastDate = new Date(state.lastFetchedAt);
    lastDate.setDate(lastDate.getDate() + 1);
    const fromDate = toDateString(lastDate);
    const toDate   = toDateString(now);

    if (fromDate > toDate) {
        logger.info('[Fetcher] Already up to date — last fetch was today. Nothing to do.');
        process.exit(0);
    }

    return { options: { fromDate, toDate }, label: `${fromDate} → ${toDate} (incremental)` };
};

// ── Runner ────────────────────────────────────────────────────────────────────
const run = async (): Promise<void> => {
    const { options, label } = await resolveFetchOptions();

    logger.info('═══════════════════════════════════════════════════');
    logger.info('  🔍  Reddit Engine — Step 0: Fetcher');
    logger.info(`  📅  Window : ${label}`);
    logger.info('═══════════════════════════════════════════════════');

    const fetchedPosts = await fetchAllSubreddits(subreddits, options);
    const { inserted, skipped } = await ingestPosts(fetchedPosts);

    logger.info(`[Fetcher] Done — fetched=${fetchedPosts.length} | inserted=${inserted} | skipped(duplicate)=${skipped}`);

    // Persist fetch state so --latest knows where to resume next time
    await FetchState.findOneAndUpdate(
        { source: SOURCE },
        { lastFetchedAt: new Date(), lastFetchMonth: new Date().getMonth() + 1, lastFetchYear: new Date().getFullYear() },
        { upsert: true, new: true },
    );
};

connectMongoose()
    .then(() => run())
    .then(() => process.exit(0))
    .catch((err: Error) => {
        logger.error(`[Fetcher] Fatal error: ${err.message}`);
        process.exit(1);
    });
