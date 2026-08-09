import { z } from "zod";

import { checkAgentLimit } from "../config/agentLimit.js";
import { getModel } from "../config/LLMModel.js";
import { deductCredits } from "../utils/deductCredits.js";


const codingSchema = z.object({
  files: z.array(
    z.object({
      name: z.string(),
      content: z.string(),
    })
  ),
});

export const codingAgent = async (state) => {
  try {
    await checkAgentLimit(state.userId, "coding");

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
    console.error("🔥 CODING AGENT ERROR:", error);
    console.error("🔥 ERROR MESSAGE:", error?.message);
    console.error("🔥 ERROR STACK:", error?.stack);
    console.error("🔥 ERROR RESPONSE:", error?.response?.data || error?.response);

    return {
      ...state,
      aiResponse: `❌ Failed to generate code: ${error?.message || "Unknown error"}`,
      artifacts: [],
    };
  }
};
