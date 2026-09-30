/* mumbai hacks */
const axios = require("axios");
const config = require("../config");

exports.fetchSearchResults = async (query) => {
  console.log("  [CLIENT] Preparing to fetch search results...");
  console.log("  [CLIENT] Search URL:", config.searchApiUrl);
  console.log("  [CLIENT] Search API Key:", `"${config.searchApiKey}"`); // Quotes reveal extra spaces

  const options = {
    method: "POST",
    url: config.searchApiUrl,
    headers: {
      "X-API-KEY": config.searchApiKey,
      "Content-Type": "application/json",
    },
    data: { q: query },
  };

  try {
    const response = await axios.request(options);
    console.log("  [CLIENT] Successfully fetched search results.");
    return response.data.organic.slice(0, 5);
  } catch (error) {
    console.error(
      "  [CLIENT] Error fetching search results:",
      error.response?.data || error.message
    );
    throw new Error("Failed to connect to the search API.");
  }
};

exports.fetchAiResponse = async (prompt) => {
  console.log("  [CLIENT] Preparing to fetch AI response...");

  try {
    if (config.openAiApiKey) {
      console.log("  [CLIENT] Using OpenAI model:", config.openAiModelName);
      const openAiResponse = await axios.post(
        config.openAiApiUrl,
        {
          model: config.openAiModelName,
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
        },
        {
          headers: {
            Authorization: `Bearer ${config.openAiApiKey}`,
            "Content-Type": "application/json",
          },
        }
      );

      const openAiContent =
        openAiResponse.data?.choices?.[0]?.message?.content || "";
      const cleaned = openAiContent
        .replace(/```json\n|```/g, "")
        .replace(/^\s+|\s+$/g, "");

      return JSON.parse(cleaned);
    }
  } catch (openAiError) {
    console.error(
      "  [CLIENT] OpenAI AI call failed:",
      openAiError.response?.data || openAiError.message
    );
  }

  try {
    if (config.geminiApiKey) {
      console.log("  [CLIENT] Falling back to Gemini model:", config.geminiModelName);
      const geminiResponse = await axios.post(
        config.geminiApiUrl,
        {
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
          },
        },
        {
          headers: {
            "x-goog-api-key": config.geminiApiKey,
            "Content-Type": "application/json",
          },
        }
      );

      const geminiContent =
        geminiResponse.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const cleaned = geminiContent
        .replace(/```json\n|```/g, "")
        .replace(/^\s+|\s+$/g, "");

      return JSON.parse(cleaned);
    }
  } catch (geminiError) {
    console.error(
      "  [CLIENT] Gemini AI call failed:",
      geminiError.response?.data || geminiError.message
    );
  }

  throw new Error("Failed to connect to the AI API.");
};
