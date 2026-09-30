/* mumbai hacks */
const apiClient = require("../utils/api.js");
const config = require("../config");

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "to",
  "of",
  "for",
  "in",
  "on",
  "with",
  "at",
  "by",
  "is",
  "are",
  "was",
  "were",
  "be",
  "this",
  "that",
  "there",
  "it",
  "as",
  "from",
]);

const normalize = (text = "") => text.toLowerCase().replace(/[^a-z0-9\s]/g, " ");

const extractKeywords = (text) =>
  normalize(text)
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));

const synthesizeWithoutAi = (claim, searchResults) => {
  const claimKeywords = new Set(extractKeywords(claim));

  const scored = searchResults
    .map((item) => {
      const combined = `${item.title || ""} ${item.snippet || ""}`;
      const words = extractKeywords(combined);
      const overlap = words.filter((word) => claimKeywords.has(word));
      return {
        ...item,
        overlapScore: overlap.length,
      };
    })
    .sort((a, b) => b.overlapScore - a.overlapScore);

  const top = scored.slice(0, 3);
  const sources = scored
    .map((item) => item.link)
    .filter((link) => typeof link === "string" && link.length > 0)
    .slice(0, 8);

  const conclusion =
    scored.filter((item) => item.overlapScore >= 3).length >= 2
      ? "Supported"
      : "Insufficient Information";

  const summary = top.length
    ? `Live search results were used to summarize the claim because the AI model is currently unavailable or rate-limited. The closest matching reports suggest: ${top
        .map((item) => item.title || "untitled source")
        .join("; ")}.`
    : "Live search results were found, but there was not enough clear overlap to produce a confident summary.";

  return {
    conclusion,
    summary,
    sources,
  };
};

exports.verifyClaim = async (claim) => {
  console.log(`[SERVICE] 1. Received claim: "${claim}"`);

  try {
    console.log("[SERVICE] 2. Calling apiClient.fetchSearchResults...");
    const searchResults = await apiClient.fetchSearchResults(claim);
    console.log("[SERVICE] 3. COMPLETED apiClient.fetchSearchResults.");

    // This check is now even more important.
    if (!searchResults || searchResults.length === 0) {
      console.log("[SERVICE] No search results found for this recent claim.");
      // We can handle this gracefully instead of throwing an error.
      return {
        conclusion: "Insufficient Information",
        summary:
          "No credible news reports or information could be found for this claim in recent search results. This may be because the event is too new, not widely reported, or based on a rumor.",
        sources: [],
      };
    }
    console.log(`[SERVICE] 4. Found ${searchResults.length} search results.`);

    const searchContext = searchResults
      .map(
        (item, index) =>
          `Source [${index + 1}]:\nTitle: ${item.title}\nLink: ${
            item.link
          }\nSnippet: ${item.snippet}`
      )
      .join("\n\n");

    // --- UPDATED NEWS-FOCUSED PROMPT ---
    const prompt = `
      You are a meticulous fact-checking assistant and news analyst. Your task is to analyze the user's claim about a recent event based ONLY on the provided search results. Do not use any prior knowledge.

      User's Claim: "${claim}"

      Search Results:
      ---
      ${searchContext}
      ---

      Based strictly on the provided search results, perform the following actions:
      1.  **Analyze Source Credibility and Timeliness:** Assess the search results. Are they from major news outlets, local news, blogs, or forums? How recent are they?
      2.  **Synthesize a Neutral Summary:** Write a concise summary of what the search results indicate. 
          - If sources confirm the event, summarize it.
          - If sources contradict each other or contain speculation, your summary MUST state that the information is still developing or that reports are conflicting.
          - If the sources are of low quality (e.g., only forums), state that there are no credible reports.
      3.  **Determine a Conclusion:**
          - "Supported": If multiple credible sources corroborate the claim.
          - "Refuted": If credible sources deny the claim.
          - "Insufficient Information": If the news is still developing, sources conflict, are of low quality, or don't directly address the user's claim. This is the default for breaking news.
      4.  **List Sources:** Provide the URLs so the user can read the articles themselves.

      Respond in a valid JSON object with this exact structure:
      {
        "conclusion": "Supported" | "Refuted" | "Insufficient Information",
        "summary": "Your detailed, analytical summary here.",
        "sources": ["url1", "url2", ...]
      }
    `;

    console.log("[SERVICE] 5. Calling apiClient.fetchAiResponse...");
    try {
      const aiResponse = await apiClient.fetchAiResponse(prompt);
      console.log("[SERVICE] 6. COMPLETED apiClient.fetchAiResponse.");
      return aiResponse;
    } catch (aiError) {
      console.error(
        "[SERVICE] AI unavailable, using search fallback:",
        aiError.message
      );
      return synthesizeWithoutAi(claim, searchResults);
    }
  } catch (error) {
    console.error("!!! [SERVICE] CRITICAL ERROR:", error.message);
    throw error;
  }
};
