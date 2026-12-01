import test from "node:test";
import assert from "node:assert/strict";
import { rerankPdfChunks } from "../config/reranker.js";

const withCohereConfig = async (run) => {
  const previous = {
    fetch: globalThis.fetch,
    provider: process.env.RERANKER_PROVIDER,
    key: process.env.COHERE_API_KEY,
    model: process.env.COHERE_RERANK_MODEL,
  };
  process.env.RERANKER_PROVIDER = "cohere";
  process.env.COHERE_API_KEY = "test-key";
  process.env.COHERE_RERANK_MODEL = "test-model";
  try {
    await run();
  } finally {
    globalThis.fetch = previous.fetch;
    for (const [key, value] of [
      ["RERANKER_PROVIDER", previous.provider],
      ["COHERE_API_KEY", previous.key],
      ["COHERE_RERANK_MODEL", previous.model],
    ]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
};

test("Cohere results reorder candidates and retain their relevance scores", async () => {
  await withCohereConfig(async () => {
    globalThis.fetch = async (url, options) => {
      assert.equal(url, "https://api.cohere.com/v2/rerank");
      assert.equal(options.headers.Authorization, "Bearer test-key");
      assert.equal(JSON.parse(options.body).model, "test-model");
      return {
        ok: true,
        async json() {
          return {
            results: [
              { index: 1, relevance_score: 0.91 },
              { index: 0, relevance_score: 0.42 },
            ],
          };
        },
      };
    };

    const candidates = [
      { pageContent: "First", metadata: { pageNumber: 1 } },
      { pageContent: "Second", metadata: { pageNumber: 2 } },
    ];
    const result = await rerankPdfChunks("question", candidates);

    assert.equal(result[0].pageContent, "Second");
    assert.equal(result[0].relevanceScore, 0.91);
  });
});

test("Cohere failures are surfaced instead of falling back to candidates", async () => {
  await withCohereConfig(async () => {
    globalThis.fetch = async () => ({
      ok: false,
      status: 503,
      async text() {
        return "Unavailable";
      },
    });

    await assert.rejects(
      rerankPdfChunks("question", [{ pageContent: "Candidate" }]),
      /reranking failed with status 503/,
    );
  });
});

test("missing Cohere credentials fail explicitly", async () => {
  await withCohereConfig(async () => {
    delete process.env.COHERE_API_KEY;
    await assert.rejects(
      rerankPdfChunks("question", [{ pageContent: "Candidate" }]),
      /COHERE_API_KEY is required/,
    );
  });
});
