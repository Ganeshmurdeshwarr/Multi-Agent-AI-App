# Agent service: PDF RAG

## Workflow

- Upload a PDF with a question through `POST /chat`. The service validates conversation ownership, extracts text page by page, chunks it, and stores dense and sparse vectors in a stable per-document Qdrant collection.
- MongoDB records the document owner, conversation, content hash, filename, page count, collection, and indexing status. Re-uploading the same content in the same conversation reuses its existing collection.
- Follow-up requests in `Auto` mode retrieve from the latest indexed PDF in that conversation. Pass `documentId` in the multipart/form body to target a specific PDF.
- Retrieval filters by authenticated user, document, and conversation, fuses dense and sparse results using Qdrant RRF, then reranks up to 20 candidates with Cohere before grounding the answer and page citations.

## Document endpoints

- `GET /documents?conversationId=<id>` lists the authenticated user's indexed PDFs in a conversation.
- `DELETE /documents/:documentId` removes the authenticated user's PDF record and its Qdrant collection.

The gateway exposes these endpoints below `/api/agent`. They require the same authenticated session as `/chat`.

## Configuration and limitations

Copy `.env.example` values into the agent service environment. PDF RAG requires MongoDB, Google embeddings, Qdrant, and Cohere reranking credentials. Cohere receives the retrieved chunk text for reranking. Retrieval fails explicitly if reranking is not configured or unavailable; it does not fall back to semantic-only results.

Text extraction does not perform OCR. Image-only/scanned PDFs receive a clear extraction error.
The configured Qdrant server must support named dense/sparse vectors and Query API fusion (Qdrant 1.10 or later).
