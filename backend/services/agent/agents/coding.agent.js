import { z } from "zod";

import { checkAgentLimit } from "../config/agentLimit.js";
import { getModel } from "../config/LLMModel.js";
import { deductCredits } from "../utils/deductCredits.js";
import { checkCredits } from "../utils/checkCredits.js";

const codingSchema = z.object({
  files: z.array(
    z.object({
      name: z.string(),
      content: z.string(),
    }),
  ),
});

export const codingAgent = async (state) => {
  try {
    await checkAgentLimit(state.userId, "coding");

    const credit = await checkCredits(state.userId, "coding");

if (!credit?.enoughCredits) {
  return {
    ...state,
    aiResponse: `⚡ ${credit?.message || "Not enough credits."}`,
  };
}

    const intentLLM = await getModel("intent");

    const llm = await getModel("coding");

    const intentRes = await intentLLM.invoke(`

You are an intent classifier.

Return ONLY one of these values:

CODE_GENERATION
CODE_REVIEW
CODE_EXPLANATION
DEBUGGING
OPTIMIZATION
CONVERSION
DOCUMENTATION

User Request:

${state.prompt}

`);

    const intent = intentRes.content.trim();

    if (intent === `CODE_GENERATION`) {
      const prompt = `You are PowerAI Coding Agent.

Generate the requested project.

default stack:
- HTML
- CSS
- JavaScript

Use React / Next.js / Vue ONLY if explicitly requested

Rules:

- Modern UI
- Glassmorphism when suitable
- Responsive
- CSS Variables
- Grid/Flexbox
- Smooth Scroll
- Hover Effects
- Subtle Animations
- Professional spacing
- Single page unless user asks otherwise

OUTPUT SIZE RULES:

- Keep the project concise and production-ready.
- Generate only necessary code.
- Avoid excessive CSS.
- Avoid repeated CSS rules.
- Avoid excessive animations.
- Avoid unnecessary JavaScript.
- Do not add comments unless they are genuinely useful.
- Do not generate unused components/functions.
- Do not repeat styles.
- Prefer reusable CSS classes.
- Keep HTML semantic and concise.
- Keep JavaScript focused only on required interactions.
- For a single-page project, aim for:
  - HTML: under 15 KB
  - CSS: under 20 KB
  - JS: under 10 KB


  OUTPUT EFFICIENCY:

- Generate only the code required by the user's request.
- Keep the implementation concise and production-ready.
- Do not add features that were not requested.
- Do not generate unnecessary HTML elements.
- Do not generate unused CSS classes.
- Do not generate unused JavaScript.
- Avoid duplicate CSS.
- Avoid excessive animations.
- Avoid excessive comments.
- Do not create README files.
- Do not create package.json unless explicitly requested.
- Do not create additional files unless necessary.
- For a single-page website, normally generate only:
  index.html
  styles.css
  script.js
- Reuse CSS classes instead of repeating styles.
- Keep JavaScript focused on the requested interactions.

IMAGES
=========================

Always use real Unsplash images.

Never use placeholders.

Generate all required project files.

Each file must contain its complete source code.



User Request:
${state.prompt}

`;

      const structuredLLM = llm.withStructuredOutput(codingSchema);

      const data = await structuredLLM.invoke(prompt);

      await deductCredits(state.userId, "coding");

      return {
        ...state,
        aiResponse: "Code Generated Successfully",
        artifacts: [
          {
            id: Date.now(),
            type: "Project",
            files: data.files || [],
            title: state.prompt,
          },
        ],
      };
    }

    const res = await llm.invoke(`
  The user's request is:

  ${intent}

  Return Markdown only.
  Never generate project files.

  Use headings like:
    ## Overview
    ## Explanation
    ## Problems
    ## Improvements
    ## Best Practices
    ## Optimized Code(if needed)

  User Request

  ${state.prompt}

    `);

    const data = res.content;
    await deductCredits(state.userId, "coding");

    return {
      ...state,
      aiResponse: data,
      artifacts: [],
    };
  } catch (error) {
   
let errorMessage = "⚠️ AI provider credits are insufficient.";

if (error?.status === 503 || error?.statusCode === 503) {
  errorMessage =
    "⚠️ Gemini is currently experiencing high demand. Please try again shortly.";
} else if (error?.status === 429 || error?.statusCode === 429) {
  errorMessage =
    "⚠️ API rate limit reached. Please try again later.";
} else if (error?.status === 402 || error?.statusCode === 402) {
  errorMessage =
    "⚠️ AI provider credits are insufficient. Please check your API account.";
}

return {
  ...state,
  aiResponse: errorMessage,
  artifacts: [],
};

  }
};
