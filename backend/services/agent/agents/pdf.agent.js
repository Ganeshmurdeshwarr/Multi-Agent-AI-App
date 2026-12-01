
import { checkAgentLimit } from "../config/agentLimit.js";
import { getModel } from "../config/LLMModel.js";
import { checkCredits } from "../utils/checkCredits.js";
import { deductCredits } from "../utils/deductCredits.js";
import { generatePdf } from "../utils/generatePdf.js";
import { uploadCloudinary } from "../utils/uploadToCloudinary.js";

export const pdfAgent = async (state) => {
  try {
    await checkAgentLimit(state.userId, "pdf");

    const credit = await checkCredits(state.userId, "pdf");

    if (!credit?.enoughCredits) {
      return {
        ...state,
        aiResponse: `⚡ ${credit?.message || "Not enough credits."}`,
      };
    }

    const llm = await getModel("pdf");

    const prompt = `
You are an expert document writer.

Return ONLY valid JSON.
Do NOT return markdown.
Do NOT return explanation.

Structure:
{
  "title": "",
  "subtitle": "",
  "section": [
    {
      "heading": "",
      "points": []
    }
  ]
}

Generate 4-8 sections.
Each section should have 3-6 concise bullet points.

Topic:
${state.prompt}`;

    const res = await llm.invoke(prompt);

    const data = JSON.parse(res.content);

    const pdfBuffer = await generatePdf(data);

    const filename = `pdf-${Date.now()}.pdf`;

    const downloadUrl = await uploadCloudinary(
      filename,
      pdfBuffer,
      "application/pdf"
    );

    await deductCredits(state.userId, "pdf");

    return {
      ...state,
      aiResponse: `# PDF Generated

**${data.title}**

📩 [Download PDF](${downloadUrl})`,
    };

  } catch (error) {
    console.log(error);

    return {
      ...state,
      aiResponse:
        error?.data?.message || "❌ Failed to generate PDF",
    };
  }
};
