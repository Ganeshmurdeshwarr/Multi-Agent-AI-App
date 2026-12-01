import { randomUUID } from "node:crypto";

const tokenPattern = /[\p{L}\p{N}]+(?:[._%+-][\p{L}\p{N}]+)*/gu;
const emailPattern =
  /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu;

const tokenId = (token) => {
  let hash = 2166136261;
  for (const character of token) {
    hash ^= character.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

export const buildSparseVector = (text) => {
  const frequencies = new Map();
  const normalizedText = text.toLowerCase();
  const tokens = [
    ...(normalizedText.match(tokenPattern) || []),
    ...(normalizedText.match(emailPattern) || []),
  ];
  for (const token of tokens) {
    const id = tokenId(token);
    frequencies.set(id, (frequencies.get(id) || 0) + 1);
  }

  const entries = [...frequencies.entries()].sort(([left], [right]) => left - right);
  return {
    indices: entries.map(([id]) => id),
    values: entries.map(([, frequency]) => 1 + Math.log(frequency)),
  };
};

export const createPdfFilter = ({ userId, documentId, conversationId }) => ({
  must: [
    { key: "metadata.userId", match: { value: userId } },
    { key: "metadata.documentId", match: { value: documentId } },
    { key: "metadata.conversationId", match: { value: conversationId } },
  ],
});

export const createHybridQueryRequest = ({
  denseVector,
  sparseVector,
  filter,
  limit,
}) => ({
  prefetch: [
    { query: denseVector, using: "dense", filter, limit },
    { query: sparseVector, using: "sparse", filter, limit },
  ],
  query: { fusion: "rrf" },
  limit,
  with_payload: true,
});

export const createPdfCollectionConfig = (vectorSize) => ({
  vectors: {
    dense: {
      size: vectorSize,
      distance: "Cosine",
    },
  },
  sparse_vectors: {
    sparse: {
      modifier: "idf",
    },
  },
});

export const createPdfPoints = (documents, denseVectors) =>
  documents.map((document, index) => ({
    id: randomUUID(),
    vector: {
      dense: denseVectors[index],
      sparse: buildSparseVector(document.pageContent),
    },
    payload: {
      pageContent: document.pageContent,
      metadata: document.metadata,
    },
  }));

export const buildPdfContext = (documents) =>
  documents
    .map(
      (document) =>
        `[Page ${document.metadata.pageNumber}]\n${document.pageContent}`,
    )
    .join("\n\n");

export const splitPdfPages = async (pages, baseMetadata, splitter) => {
  const documents = [];
  for (const page of pages) {
    const text = page.text?.trim();
    if (!text) continue;

    const chunks = await splitter.createDocuments([text]);
    for (const chunk of chunks) {
      documents.push({
        ...chunk,
        metadata: {
          ...baseMetadata,
          pageNumber: page.pageNumber,
          chunkIndex: documents.length,
        },
      });
    }
  }
  return documents;
};
