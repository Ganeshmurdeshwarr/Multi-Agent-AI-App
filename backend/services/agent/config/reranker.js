import "dotenv/config";

export const rerankPdfChunks = async (prompt, documents, limit = 5) => {
  const provider = process.env.RERANKER_PROVIDER || "cohere";
  if (provider !== "cohere") {
    throw new Error(`Unsupported PDF reranker provider: ${provider}`);
  }
  if (!process.env.COHERE_API_KEY) {
    throw new Error("COHERE_API_KEY is required for PDF reranking.");
  }

  const response = await fetch("https://api.cohere.com/v2/rerank", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.COHERE_API_KEY}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      model: process.env.COHERE_RERANK_MODEL || "rerank-v3.5",
      query: prompt,
      documents: documents.map((document) => document.pageContent),
      top_n: Math.min(limit, documents.length),
    }),
  });

  if (!response.ok) {
    console.error("Cohere reranking failed:", { status: response.status });
    throw new Error(`PDF reranking failed with status ${response.status}.`);
  }

  const result = await response.json();
  if (!Array.isArray(result.results)) {
    throw new Error("Cohere returned an invalid reranking response.");
  }

  return result.results.map(({ index, relevance_score }) => {
    const document = documents[index];
    if (!document || !Number.isFinite(relevance_score)) {
      throw new Error("Cohere returned an invalid PDF reranking result.");
    }
    return { ...document, relevanceScore: relevance_score };
  });
};
