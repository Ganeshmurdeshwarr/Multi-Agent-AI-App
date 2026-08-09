import axios from "axios";
import { response } from "express";
import { graph } from "../graph/graph.js";
import { addMessage } from "../config/memory.js";

export const agent = async (req, res) => {
  try {
    const { prompt, conversationId , agent} = req.body;
    const  file = req.file
    const userId =  req.headers["x-user-id"];


    if (!prompt) {
      return res.status(400).json({ message: "Prompt is required" });
    }

    
    await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
      conversationId,
      role: "user",
      content: prompt,
    });
    
    const result = await graph.invoke({
      prompt,
      conversationId,
      agent,
      userId,
      file,
    });
    
    const response = result.aiResponse;
    await addMessage(conversationId,  "user",  prompt );
    await addMessage( conversationId,  "assistant", response );
    await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
      conversationId,
      role: "assistant",
      content: response,
      images:result?.images,
      artifacts:result?.artifacts

    });

    return res.status(200).json({
      answer:response,
      images:result?.images,
      artifacts:result?.artifacts
    });
  } catch (error) {
     return res.status(error.status || 500).json({
      message: error?.data?.message || error.message || "Something went wrong",
    });
  }
};
