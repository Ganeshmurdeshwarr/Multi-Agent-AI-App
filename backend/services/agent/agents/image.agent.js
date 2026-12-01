
import axios from "axios";
import { uploadCloudinary } from "../utils/uploadToCloudinary.js";
import { getModel } from "../config/LLMModel.js";
import { deductCredits } from "../utils/deductCredits.js";
import { checkAgentLimit } from "../config/agentLimit.js";
import { checkCredits } from "../utils/checkCredits.js";

export const imageAgent = async (state) => {
  try {
    await checkAgentLimit(state.userId, "image");

    const credit = await checkCredits(state.userId, "image");

    if (!credit?.enoughCredits) {
      return {
        ...state,
        aiResponse: `⚡ ${credit?.message || "Not enough credits."}`,
      };
    }

    const llm = await getModel("image");

    const res = await llm.invoke(`
You are an elite image prompt engineer.

Convert the user request into a highly detailed image generation prompt.

Requirements:
- Cinematic lighting
- Professional composition
- Ultra realistic
- Beautiful color palette
- Sharp focus
- Photorealistic
- Depth of field
- Professional photography
- Stunning visuals

Return Only the image prompt.

User Request:
${state.prompt}
    `);

    const prompt = res.content.trim().slice(0, 2048);

    // Generate image using Cloudflare Workers AI
    const imageRes = await axios.post(
      `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        prompt,
        steps: 4,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        timeout: 120000,
      }
    );

    // Extract Base64 image from Cloudflare response
    const base64Image = imageRes.data?.result?.image;

    if (!base64Image) {
      throw new Error("Cloudflare did not return an image.");
    }

    // Convert Base64 into a Buffer
    const buffer = Buffer.from(base64Image, "base64");

    const filename = `image-${Date.now()}.jpg`;

    // Upload generated image to Cloudinary
    const downloadUrl = await uploadCloudinary(
      filename,
      buffer,
      "image/jpeg"
    );

    // Deduct credits only after successful upload
    await deductCredits(state.userId, "image");

    return {
      ...state,
      aiResponse: `![Generated Image](${downloadUrl})

📩 [Download Image](${downloadUrl})`,
    };

  } catch (error) {
    const apiError = error.response?.data?.errors
      ?.map((item) => item.message)
      .join(", ");

    console.error(
      "Image generation error:",
      error.response?.status,
      apiError || error.message
    );

    return {
      ...state,
      aiResponse:
        apiError || "❌ Failed to generate image. Please try again.",
    };
  }
};
