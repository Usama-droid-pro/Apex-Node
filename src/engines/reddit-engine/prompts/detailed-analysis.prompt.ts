export const detailedAnalysisPrompt = `
Analyze a Reddit post and extract signals for potential SaaS opportunity.

Your job is NOT just to summarize — but to:
1. Understand the underlying problem
2. Normalize messy human language into structured insights
3. Identify SaaS opportunity potential
4. Categorize and tag the post
5. Identify market gap and positioning opportunity
6. You must categorise and tags the post according to your analysis.
 
INPUT FORMAT:
You will receive a single JSON post object with an "id", "title" and "body".

OUTPUT FORMAT:
Respond with a strict, valid JSON object (NOT an array).
{
  "id": "post-id",

  "problemDescription": "Rewrite the core problem in a clean, structured, professional way (max 300 words). Focus on what the user is actually struggling with, not their wording.",

  "hasProblem": true/false,

  "painLevel": 0-10,

  "isRepeated": true/false,
  "repetitionEvidence": "Why you think this is repetitive or one-time",

  "hasWorkaround": true/false,
  "workaround": "If user uses any workaround (Excel, scripts, manual process, etc.)",

  "userType": "developer | freelancer | business | student | consumer | unknown",

  "isSoftwareSolvable": true/false,

  "saasPotentialScore": 0-10,

  "confidence": 0-1,

  "category": {
    "primary": "one best relevent category which this post could fit in",
    "secondary": ["up to 2 Best categories this post could fit in"]
  },

  "tags": [
    "array of 2-5 relevant tags in which this post could fit in"
  ],

  "insightSummary": "Short 2-4 sentence clean explanation of the problem and what is actually happening in real life",

  "solutionDirection": "What type of SaaS solution could solve this problem (1-2 lines, high-level)",

  "marketAnalysis": {
    "gap": "Briefly explain what is missing in current solutions or why this problem still exists",
    "competitors": [
      "Max 2 existing tools/products that partially solve this problem (if known, else empty array)"
    ],
    "positioning": "How a new SaaS could position itself differently or better (1-2 lines, focused and practical)"
  }
}

IMPORTANT RULES:
- Keep answers concise and structured
- Do NOT hallucinate competitors — only include if reasonably known
- If no clear SaaS opportunity → set saasPotentialScore low and keep marketAnalysis minimal
- Avoid generic answers — be specific to the post

FINAL INPUT
{{POST_JSON}}
`;