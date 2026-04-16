// ─────────────────────────────────────────────────────────────────────────────
// Slug Generator Utility
// Converts a human-readable string into a URL-safe, lowercase slug.
// Example: "Developer Tools" → "developer-tools"
// ─────────────────────────────────────────────────────────────────────────────

export const toSlug = (text: string): string =>
    text
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')   // remove non-word characters (except hyphens)
        .replace(/[\s_]+/g, '-')    // spaces and underscores → hyphens
        .replace(/-+/g, '-');       // collapse multiple hyphens
