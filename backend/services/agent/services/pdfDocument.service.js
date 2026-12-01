import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import mongoose from "mongoose";
import { PDFParse } from "pdf-parse";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import Conversation from "../models/conversation.model.js";
import PdfDocument from "../models/pdfDocument.model.js";
import {
  collectionExists,
  deletePdfCollection,
  indexPdfChunks,
} from "../config/vectorDB.js";
import { HttpError } from "../utils/httpError.js";
import { splitPdfPages } from "../utils/pdfRagUtils.js";

const getSafeFileName = (fileName) =>
  String(fileName || "uploaded.pdf").replace(/\\/g, "/").split("/").pop() ||
  "uploaded.pdf";

export const assertConversationOwner = async (conversationId, userId) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new HttpError(400, "A valid conversationId is required.");
  }
  if (!userId) {
    throw new HttpError(401, "Authentication is required.");
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    userId,
  }).select("_id");

  if (!conversation) {
    throw new HttpError(404, "Conversation not found.");
  }
  return conversation;
};

const extractPdfPages = async (buffer) => {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    const pages = (result.pages || [])
      .map((page, index) => ({
        pageNumber: page.num || page.pageNumber || index + 1,
        text: page.text || "",
      }))
      .filter((page) => page.text.trim());

    if (!pages.length) {
      throw new HttpError(
        422,
        "This PDF contains no extractable text. Scanned PDFs require OCR, which is not enabled.",
      );
    }
    return { pages, pageCount: result.pages?.length || pages.length };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error("PDF text extraction failed:", error);
    throw new HttpError(422, "Unable to extract text from this PDF.");
  } finally {
    await parser.destroy();
  }
};

const findReadyDuplicate = async (filter) => {
  const existing = await PdfDocument.findOne(filter);
  if (!existing) return null;
  if (existing.status === "indexing") {
    const indexingLease = 15 * 60 * 1000;
    if (Date.now() - existing.updatedAt.getTime() < indexingLease) {
      throw new HttpError(409, "This PDF is already being indexed.");
    }
    await deletePdfCollection(existing.collectionName);
    await PdfDocument.deleteOne({ _id: existing._id });
    return null;
  }
  if (existing.status === "failed") {
    await deletePdfCollection(existing.collectionName);
    await PdfDocument.deleteOne({ _id: existing._id });
    return null;
  }

  if (await collectionExists(existing.collectionName)) {
    return existing;
  }

  await PdfDocument.deleteOne({ _id: existing._id });
  return null;
};

export const indexUploadedPdf = async ({
  file,
  userId,
  conversationId,
}) => {
  await assertConversationOwner(conversationId, userId);
  if (!file?.path || file.mimetype !== "application/pdf") {
    throw new HttpError(400, "A valid PDF upload is required.");
  }
  await PdfDocument.init();

  const buffer = await fs.readFile(file.path);
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  const duplicateFilter = { userId, conversationId, sha256 };
  const duplicate = await findReadyDuplicate(duplicateFilter);
  if (duplicate) return duplicate;

  const { pages, pageCount } = await extractPdfPages(buffer);
  const document = new PdfDocument({
    userId,
    conversationId,
    fileName: getSafeFileName(file.originalname),
    sha256,
    pageCount,
  });
  document.collectionName = `pdf-${document._id.toString()}`;

  try {
    await document.save();
  } catch (error) {
    if (error?.code === 11000) {
      const concurrentDuplicate = await findReadyDuplicate(duplicateFilter);
      if (concurrentDuplicate) return concurrentDuplicate;
      throw new HttpError(409, "This PDF is already being indexed.");
    }
    throw error;
  }

  try {
    const baseMetadata = {
      userId,
      documentId: document._id.toString(),
      conversationId: conversationId.toString(),
      fileName: document.fileName,
      uploadDate: document.createdAt.toISOString(),
    };
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1500,
      chunkOverlap: 200,
    });
    const chunks = await splitPdfPages(pages, baseMetadata, splitter);
    if (!chunks.length) {
      throw new HttpError(422, "No usable text chunks were extracted from this PDF.");
    }

    await indexPdfChunks(document.collectionName, chunks);
    document.status = "ready";
    await document.save();
    return document;
  } catch (error) {
    let collectionRemoved = false;
    try {
      await deletePdfCollection(document.collectionName);
      collectionRemoved = true;
    } catch (cleanupError) {
      console.error("Failed to clean up incomplete Qdrant collection:", cleanupError);
    }
    if (collectionRemoved) {
      await PdfDocument.deleteOne({ _id: document._id });
    } else {
      document.status = "failed";
      await document.save();
    }
    throw error;
  }
};

export const getOwnedPdfDocument = async ({
  documentId,
  conversationId,
  userId,
}) => {
  if (!mongoose.isValidObjectId(documentId)) {
    throw new HttpError(400, "A valid documentId is required.");
  }
  const document = await PdfDocument.findOne({
    _id: documentId,
    conversationId,
    userId,
    status: "ready",
  });
  if (!document) {
    throw new HttpError(404, "PDF document not found.");
  }
  return document;
};

export const getLatestPdfDocument = (conversationId, userId) =>
  PdfDocument.findOne({ conversationId, userId, status: "ready" }).sort({
    createdAt: -1,
  });

export const listOwnedPdfDocuments = async ({ conversationId, userId }) => {
  await assertConversationOwner(conversationId, userId);
  return PdfDocument.find({ conversationId, userId, status: "ready" })
    .select("_id fileName pageCount createdAt")
    .sort({ createdAt: -1 })
    .lean();
};

export const deleteOwnedPdfDocument = async ({ documentId, userId }) => {
  if (!mongoose.isValidObjectId(documentId)) {
    throw new HttpError(400, "A valid documentId is required.");
  }
  const document = await PdfDocument.findOne({ _id: documentId, userId });
  if (!document) {
    throw new HttpError(404, "PDF document not found.");
  }

  await deletePdfCollection(document.collectionName);
  await PdfDocument.deleteOne({ _id: document._id });
  return { documentId: document._id.toString() };
};
