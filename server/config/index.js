/* mumbai hacks */
// require("dotenv").config();

const config = {
  port: process.env.PORT || 3000,
  openAiApiKey: process.env.OPENAI_API_KEY || process.env.AI_API_KEY,
  openAiApiUrl:
    process.env.OPENAI_API_URL ||
    "https://api.openai.com/v1/chat/completions",
  openAiModelName: process.env.OPENAI_MODEL_NAME || "gpt-4o-mini",
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiApiUrl:
    process.env.GEMINI_API_URL ||
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
  geminiModelName: process.env.GEMINI_MODEL_NAME || "gemini-2.5-flash",
  searchApiKey: process.env.SEARCH_API_KEY,
  searchApiUrl: process.env.SEARCH_API_URL,
};

// Simple validation to ensure essential keys are present
if ((!config.openAiApiKey && !config.geminiApiKey) || !config.searchApiKey) {
  throw new Error("Missing essential API keys in .env file.");
}

module.exports = config;
