import { ChatDeepSeek } from "@langchain/deepseek";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai"
import { ChatGroq } from "@langchain/groq"
import { ChatOpenRouter } from "@langchain/openrouter";

const groq = new ChatGroq({
    model: "openai/gpt-oss-120b",
    
})


const gemini = new ChatGoogleGenerativeAI({
    model: "gemini-3.6-flash",
    temperature: 0,
    
})


const deepSeekLLM = new ChatDeepSeek({
  model: "deepseek-reasoner",
  temperature: 0,
  // other params...
})

const openRouter = new ChatOpenRouter({
  model: "deepseek/deepseek-chat",
  temperature:0,
  maxTokens:2000
  
  
});


export const getModel = async(agent)=>{
 
 switch (agent) {
    case "chat":
        return groq;
    case "search":
        return groq;
    case "coding":
        return deepSeekLLM;
    case "imageAnalyzer":
        return gemini;
    case "intent":
      return groq;
    default:
        return groq;
  }
}