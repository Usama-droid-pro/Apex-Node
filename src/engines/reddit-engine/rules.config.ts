export const RedditEngineRules = {
  // Step 1: Data Fetching
  fetch: {
    // Posts to request per subreddit per run.
    // The 3-track gate passes ~19% to Stage 1. Stage 1 throughput scales with
    // bottleneck config below. With 300ms/3-concurrent (DeepSeek paid):
    //   2000 posts × 21 subs × 19% ≈ 7,980 Stage 1 calls ≈ ~45 min
    limitPerRequest: 2000,
    delayBetweenRequestsMs: 1500,
  },

  // Step 2: Pre-LLM Junk Filter
  // These run for FREE before any LLM API call.
  filter: {
    minWordCount: 25,               // Short posts rarely have enough context for analysis
    ignoreDeletedOrRemoved: true,   // Nothing to analyse if content is gone
    ignoreOldEditedPosts: false,    // Edited posts are still valid
    engagement: {
      minUpvotes: 3,                // Niche B2B subreddits have naturally low upvotes
      minComments: 2,               // Real pain points can go unanswered
      requireBoth: false,           // OR logic: either threshold is enough
    },
  },

  // Stage 1: LLM call throttling (Bottleneck config)
  // DeepSeek paid API can handle much higher throughput than the free tier.
  // Tune minTimeMs and maxConcurrent based on your plan's RPM/TPM limits.
  stage1: {
    bottleneck: {
      minTimeMs: 300,       // Min ms between LLM calls (0.3s = ~3 req/s per slot)
      maxConcurrent: 3,     // Parallel LLM calls in flight simultaneously
    },
  },
};

