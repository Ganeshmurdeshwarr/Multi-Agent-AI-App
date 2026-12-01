import "dotenv/config";
import { QdrantClient } from "@qdrant/js-client-rest";
import { embeddings } from "./embbeding.js";
import {
  buildSparseVector,
  createPdfCollectionConfig,
  createHybridQueryRequest,
  createPdfFilter,
  createPdfPoints,
} from "../utils/pdfRagUtils.js";

let client;

const getClient = () => {
  if (!process.env.QDRANT_URL) {
    throw new Error("QDRANT_URL is required for PDF retrieval.");
  }
  if (!client) {
    client = new QdrantClient({
      url: process.env.QDRANT_URL,
      apiKey: process.env.QDRANT_API_KEY,
    });
  }
  return client;
};

export const collectionExists = async (collectionName) => {
  const result = await getClient().collectionExists(collectionName);
  return result.exists;
};

export const indexPdfChunks = async (collectionName, documents) => {
  if (!documents.length) {
    throw new Error("Cannot index a PDF without extracted text.");
  }

  const denseVectors = await embeddings.embedDocuments(
    documents.map((document) => document.pageContent),
  );
  const vectorSize = denseVectors[0]?.length;
  if (!vectorSize || denseVectors.some((vector) => vector.length !== vectorSize)) {
    throw new Error("The embedding provider returned invalid PDF vectors.");
  }

  const qdrant = getClient();
  await qdrant.createCollection(
    collectionName,
    createPdfCollectionConfig(vectorSize),
  );

  try {
    for (const [field, schema] of [
      ["metadata.userId", "keyword"],
      ["metadata.documentId", "keyword"],
      ["metadata.conversationId", "keyword"],
    ]) {
      await qdrant.createPayloadIndex(collectionName, {
        field_name: field,
        field_schema: schema,
      });
    }

    await qdrant.upsert(collectionName, {
      points: createPdfPoints(documents, denseVectors),
      wait: true,
    });
  } catch (error) {
    console.error("Qdrant PDF indexing failed:", error);
    throw error;
  }
};

export const hybridSearchPdf = async ({
  collectionName,
  prompt,
  userId,
  documentId,
  conversationId,
  limit = 20,
}) => {
  if (!(await collectionExists(collectionName))) {
    throw new Error(
      "The stored PDF vector collection is missing. Re-upload the PDF to rebuild it.",
    );
  }

  const denseVector = await embeddings.embedQuery(prompt);
  const sparseVector = buildSparseVector(prompt);
  if (!denseVector?.length || !sparseVector.indices.length) {
    throw new Error("Could not create search vectors for the PDF question.");
  }

  const filter = createPdfFilter({ userId, documentId, conversationId });
  const result = await getClient().query(
    collectionName,
    createHybridQueryRequest({ denseVector, sparseVector, filter, limit }),
  );

  return result.points.map((point) => ({
    pageContent: point.payload?.pageContent || "",
    metadata: point.payload?.metadata || {},
    score: point.score,
  }));
};

export const deletePdfCollection = async (collectionName) => {
  const qdrant = getClient();
  const exists = await qdrant.collectionExists(collectionName);
  if (exists.exists) {
    await qdrant.deleteCollection(collectionName);
  }
};
