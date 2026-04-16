// ─────────────────────────────────────────────────────────────────────────────
// Cosine Similarity — Pure math utility
// Used for comparing embedding vectors from Gemini to find the
// closest existing Category or Tag in MongoDB.
// No external dependencies — pure TypeScript.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Calculates the cosine similarity between two equal-length vectors.
 * Returns a value between -1.0 and 1.0 (1.0 = identical direction).
 */
export const cosineSimilarity = (vectorA: number[], vectorB: number[]): number => {
    if (vectorA.length !== vectorB.length) {
        throw new Error(`Vector dimension mismatch: ${vectorA.length} vs ${vectorB.length}`);
    }

    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < vectorA.length; i++) {
        dotProduct += vectorA[i] * vectorB[i];
        magnitudeA += vectorA[i] ** 2;
        magnitudeB += vectorB[i] ** 2;
    }

    const denominator = Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB);
    if (denominator === 0) return 0;

    return dotProduct / denominator;
};

/**
 * Given an embedding and a list of candidate items with their stored embeddings,
 * returns the best match and its similarity score.
 * Returns null if no candidates are provided.
 */
export const findBestMatch = <T extends { embedding: number[] }>(
    queryEmbedding: number[],
    candidates: T[]
): { item: T; similarity: number } | null => {
    if (candidates.length === 0) return null;

    let bestMatch = candidates[0];
    let bestScore = cosineSimilarity(queryEmbedding, candidates[0].embedding);

    for (let i = 1; i < candidates.length; i++) {
        const score = cosineSimilarity(queryEmbedding, candidates[i].embedding);
        if (score > bestScore) {
            bestScore = score;
            bestMatch = candidates[i];
        }
    }

    return { item: bestMatch, similarity: bestScore };
};
