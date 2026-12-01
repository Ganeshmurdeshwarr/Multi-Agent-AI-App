import mongoose from "mongoose";

const pdfDocumentSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    fileName: {
      type: String,
      required: true,
    },
    sha256: {
      type: String,
      required: true,
    },
    collectionName: {
      type: String,
      required: true,
      unique: true,
    },
    pageCount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["indexing", "ready", "failed"],
      default: "indexing",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

pdfDocumentSchema.index(
  { userId: 1, conversationId: 1, sha256: 1 },
  { unique: true },
);
pdfDocumentSchema.index({ userId: 1, conversationId: 1, createdAt: -1 });

const PdfDocument =
  mongoose.models.PdfDocument ||
  mongoose.model("PdfDocument", pdfDocumentSchema);

export default PdfDocument;
