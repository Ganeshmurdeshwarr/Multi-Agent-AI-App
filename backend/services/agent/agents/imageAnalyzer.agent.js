import fs from "fs/promises";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
// import { checkAgentLimit } from "../config/agentRateLimit.js";
import { deductCredits } from "../utils/deductCredits.js";
import { getModel } from "../config/LLMModel.js";
import { checkAgentLimit } from "../config/agentLimit.js";
import { checkCredits } from "../utils/checkCredits.js";


export const imageAnalyzer= async(state)=>{

  try {

   await checkAgentLimit(state.userId ,"imageAnalyzer")
const credit = await checkCredits(state.userId, "image");

if (!credit?.enoughCredits) {
  return {
    ...state,
    aiResponse: `⚡ ${credit?.message || "Not enough credits."}`,
  };
}

    const llm =await getModel("imageAnalyzer");

    const imageBuffer =await fs.readFile( state.file.path);

    const base64Image =imageBuffer.toString("base64");

    const messages = [

      new SystemMessage(`

You are Power image analyzer  Agent.

Rules:

- Analyze only the uploaded image.
- Answer the user's question accurately.
- If text exists in the image, extract it.
- If charts or tables exist, explain them.
- If something is unclear, say so.
- Use Markdown when helpful.
- Do not hallucinate.

`),

      new HumanMessage({

        content: [
          {
            type: "text",
            text:state.prompt ||"analyze the image."
          },

          {
            type: "image_url",
            "image_url": {
              url: `data:${state.file.mimetype};base64,${base64Image}`
            }
          }
        ]
      })
    ];

    const response =await llm.invoke( messages);
  await deductCredits(state.userId, "image")

    return {
      ...state,
      aiResponse:
        response.content
    };

  }catch(error){
 
    return {
      ...state,
      aiResponse: error?.data?.message || "❌ Failed to Analyze image",
    };

}finally {
    if(state.file){
    await fs.unlink(state.file.path);
      
    }
}
}

  

