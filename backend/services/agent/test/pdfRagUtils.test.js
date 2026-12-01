import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPdfContext,
  buildSparseVector,
  createHybridQueryRequest,
  createPdfCollectionConfig,
  createPdfFilter,
  createPdfPoints,
  splitPdfPages,
} from "../utils/pdfRagUtils.js";

test("sparse vectors are stable and retain term frequency", () => {
  const repeated = buildSparseVector("Invoice-42 invoice-42 due 2025-01-03");
  const once = buildSparseVector("invoice-42 due 2025-01-03");
  const invoiceId = buildSparseVector("invoice-42").indices[0];

  assert.deepEqual(repeated.indices, [...repeated.indices].sort((a, b) => a - b));
  assert.equal(repeated.indices.length, 3);
  assert.ok(once.indices.includes(invoiceId));
  assert.equal(repeated.values[repeated.indices.indexOf(invoiceId)], 1 + Math.log(2));
  assert.deepEqual(buildSparseVector("Invoice-42"), buildSparseVector("invoice-42"));

  const email = buildSparseVector("jane.doe+ops@example.com").indices;
  const emailParts = buildSparseVector("jane.doe ops example com").indices;
  assert.ok(email.some((id) => !emailParts.includes(id)));
});

test("PDF Qdrant filters require owner, document, and conversation matches", () => {
  assert.deepEqual(
    createPdfFilter({
      userId: "user-1",
      documentId: "document-1",
      conversationId: "conversation-1",
    }),
    {
      must: [
        { key: "metadata.userId", match: { value: "user-1" } },
        { key: "metadata.documentId", match: { value: "document-1" } },
        { key: "metadata.conversationId", match: { value: "conversation-1" } },
      ],
    },
  );
});

test("Qdrant requests fuse filtered dense and sparse candidates with RRF", () => {
  const filter = createPdfFilter({
    userId: "user-1",
    documentId: "document-1",
    conversationId: "conversation-1",
  });
  const query = createHybridQueryRequest({
    denseVector: [0.2, 0.8],
    sparseVector: { indices: [12], values: [1] },
    filter,
    limit: 20,
  });

  assert.equal(query.query.fusion, "rrf");
  assert.equal(query.limit, 20);
  assert.deepEqual(
    query.prefetch.map(({ using, filter: appliedFilter }) => [using, appliedFilter]),
    [
      ["dense", filter],
      ["sparse", filter],
    ],
  );
});

test("Qdrant collection config enables dense vectors and IDF sparse vectors", () => {
  assert.deepEqual(createPdfCollectionConfig(768), {
    vectors: {
      dense: {
        size: 768,
        distance: "Cosine",
      },
    },
    sparse_vectors: {
      sparse: {
        modifier: "idf",
      },
    },
  });
});

test("page splitting preserves page numbers and unique chunk indexes", async () => {
  const splitter = {
    async createDocuments([pageText]) {
      return pageText.split("|").map((pageContent) => ({ pageContent }));
    },
  };
  const documents = await splitPdfPages(
    [
      { pageNumber: 2, text: "first chunk|second chunk" },
      { pageNumber: 4, text: "third chunk" },
    ],
    {
      userId: "user-1",
      documentId: "document-1",
      conversationId: "conversation-1",
      fileName: "report.pdf",
      uploadDate: "2026-12-01T10:00:00.000Z",
    },
    splitter,
  );

  assert.deepEqual(
    documents.map(({ metadata }) => [metadata.pageNumber, metadata.chunkIndex]),
    [
      [2, 0],
      [2, 1],
      [4, 2],
    ],
  );
  assert.equal(documents[0].metadata.fileName, "report.pdf");
  assert.equal(documents[0].metadata.conversationId, "conversation-1");
  assert.equal(documents[0].metadata.uploadDate, "2026-12-01T10:00:00.000Z");
});

test("stored points retain chunk metadata and contexts expose page citations", () => {
  const document = {
    pageContent: "The invoice number is INV-42.",
    metadata: { pageNumber: 3, documentId: "document-1" },
  };
  const [point] = createPdfPoints([document], [[0.1, 0.2]]);

  assert.deepEqual(point.vector.dense, [0.1, 0.2]);
  assert.equal(point.payload.metadata.documentId, "document-1");
  assert.match(buildPdfContext([document]), /^\[Page 3\]\n/);
});
