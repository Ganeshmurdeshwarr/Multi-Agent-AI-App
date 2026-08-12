import "dotenv/config";
import { searchTool } from "../config/tavily.js";
import { deductCredits } from "../utils/deductCredits.js";
import { checkAgentLimit } from "../config/agentLimit.js";
import { checkCredits } from "../utils/checkCredits.js";

export const searchAgent = async (state) => {
  try {
    await checkAgentLimit(state.userId, "search");
    const credit = await checkCredits(state.userId, "search");

if (!credit?.enoughCredits) {
  return {
    ...state,
    aiResponse: `⚡ ${credit?.message || "Not enough credits."}`,
  };
}

    const result = await searchTool.invoke({
      query: state.prompt,
    });

    await deductCredits(state.userId, "search");

    return {
      ...state,
      searchResults: result,
      images: result.images,
    };
  } catch (error) {
    return {
      ...state,
      aiResponse: error?.data?.message || "❌ Failed to generate Search",
      searchResults: [],
      images: [],
    };
  }
};
