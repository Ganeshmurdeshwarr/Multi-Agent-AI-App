import axios from "axios";
import fs from "node:fs/promises";
import { graph } from "../graph/graph.js";
import { addMessage } from "../config/memory.js";
import { HttpError } from "../utils/httpError.js";
import {
  assertConversationOwner,
  getLatestPdfDocument,
  getOwnedPdfDocument,
} from "../services/pdfDocument.service.js";

export const agent = async (req, res) => {
  const file = req.file;
  try {
    const {
      prompt,
      conversationId,
      agent: requestedAgent,
      documentId: requestedDocumentId,
    } = req.body;
    const selectedAgent =
      typeof requestedAgent === "string" ? requestedAgent.toLowerCase() : "auto";
    const userId = req.headers["x-user-id"];
    if (!prompt) {
      throw new HttpError(400, "Prompt is required.");
    }
    if (!userId) {
      throw new HttpError(401, "Authentication is required.");
    }
    await assertConversationOwner(conversationId, userId);

    if (file && requestedDocumentId) {
      throw new HttpError(
        400,
        "Upload a PDF or select a documentId, not both in one request.",
      );
    }

    let documentId = requestedDocumentId;
    if (documentId) {
      await getOwnedPdfDocument({ documentId, conversationId, userId });
    } else if (!file && selectedAgent === "auto") {
      const latestDocument = await getLatestPdfDocument(conversationId, userId);
      documentId = latestDocument?._id.toString();
    }

    await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
      conversationId,
      role: "user",
      content: prompt,
    });

    const result = await graph.invoke({
      prompt,
      conversationId,
      agent: selectedAgent,
      userId,
      file,
      documentId,
    });

    const response = result.aiResponse;
    await addMessage(conversationId, "user", prompt);
    await addMessage(conversationId, "assistant", response);
    await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
      conversationId,
      role: "assistant",
      content: response,
      images: result?.images,
      artifacts: result?.artifacts,
    });

    return res.status(200).json({
      answer: response,
      images: result?.images,
      artifacts: result?.artifacts,
      documentId: result?.documentId,
    });
  } catch (error) {
    console.error("Agent request failed:", error);
    return res.status(error.status || 500).json({
      message: error?.data?.message || error.message || "Something went wrong.",
    });
  } finally {
    if (file?.path) {
      try {
        await fs.unlink(file.path);
      } catch (error) {
        if (error.code !== "ENOENT") {
          console.error("Failed to remove uploaded temporary file:", error);
        }
      }
    }
  }
};
