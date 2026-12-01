import {
  assertConversationOwner,
  deleteOwnedPdfDocument,
  listOwnedPdfDocuments,
} from "../services/pdfDocument.service.js";

export const listPdfDocuments = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    if (!userId) {
      return res.status(401).json({ message: "Authentication is required." });
    }
    const documents = await listOwnedPdfDocuments({
      conversationId: req.query.conversationId,
      userId,
    });
    return res.status(200).json({ documents });
  } catch (error) {
    console.error("Failed to list PDF documents:", error);
    return res.status(error.status || 500).json({ message: error.message });
  }
};

export const deletePdfDocument = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    if (!userId) {
      return res.status(401).json({ message: "Authentication is required." });
    }

    const { documentId } = await deleteOwnedPdfDocument({
      documentId: req.params.documentId,
      userId,
    });
    return res.status(200).json({ documentId, deleted: true });
  } catch (error) {
    console.error("Failed to delete PDF document:", error);
    return res.status(error.status || 500).json({ message: error.message });
  }
};
