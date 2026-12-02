# Multi-Agent AI Application

A full-stack AI-powered platform that uses specialized AI agents to handle different user requests through an intelligent orchestration system. Built with **LangChain.js, LangGraph, and a microservices architecture**, the application provides a unified interface for interacting with AI agents and document-based RAG workflows.

## 🚀 Features

- **Multi-Agent Architecture:** Uses LangGraph to orchestrate specialized AI agents and process user requests.
- **Microservices Architecture:** Separates application functionality into independent services for better modularity and maintainability.
- **PDF-Based RAG:** Upload PDF documents and ask multiple questions without uploading the same document again.
- **Persistent Vector Storage:** Stores document embeddings in Qdrant collections for reuse across conversations.
- **Metadata-Based Filtering:** Retrieves relevant document chunks using metadata filters.
- **Redis Integration:** Handles caching and temporary data management.
- **Authentication:** Provides user authentication and protected application access.
- **Scalable Deployment:** Backend services are containerized using Docker and deployed on Render, with the frontend hosted on Vercel.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Redux Toolkit, Tailwind CSS |
| Backend | Node.js, Express.js |
| AI & Agents | LangChain.js, LangGraph |
| Database | MongoDB, Qdrant |
| Caching | Redis |
| RAG | PDF Processing, Embeddings, Vector Search |
| Authentication | JWT |
| Containerization | Docker |
| Deployment | Render, Vercel |

## 🏗️ Architecture

The application follows a microservices architecture, with each service responsible for a specific part of the system.

```text
                    Frontend (React)
                           |
                           v
                    API Gateway
                           |
        +------------------+------------------+
        |          |          |        |       |
        v          v          v        v       v
      Auth       Chat       Agent    Billing  Other
     Service    Service    Service  Service
                            |
                            v
                       LangGraph
                            |
                    Specialized Agents
                            |
              +-------------+-------------+
              |             |             |
              v             v             v
           LLM APIs      Qdrant       External Tools

        MongoDB       Redis       Docker
```

## 📄 PDF RAG Workflow

The application supports document-based question answering using Retrieval-Augmented Generation (RAG).

1. Upload a PDF document.
2. Extract and split the document into smaller chunks.
3. Generate embeddings for the document chunks.
4. Store the embeddings in a persistent Qdrant collection.
5. Retrieve relevant chunks when a user asks a question.
6. Pass the retrieved context to the language model.
7. Generate an answer based on the document context.

**Key capability:** A document can be uploaded once and reused for multiple questions without repeating the upload and indexing process.

## ⚙️ Getting Started

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd <PROJECT_DIRECTORY>
```

### 2. Install Dependencies

Install dependencies separately for the frontend and backend services.

```bash
npm install
```

Repeat this in the relevant service directories if each service has its own `package.json`.

### 3. Configure Environment Variables

Create `.env` files for the relevant services and configure the required credentials.

Example:

```env
MONGO_URL=
REDIS_URL=
JWT_SECRET=

QDRANT_URL=
QDRANT_API_KEY=

OPENAI_API_KEY=
GEMINI_API_KEY=
COHERE_API_KEY=
```

Add any other service-specific environment variables required by your configuration. Never commit actual API keys or secrets.

### 4. Run the Application

Start each backend service using its configured development script.

```bash
npm run dev
```

Start the frontend separately:

```bash
npm run dev
```

Refer to each service's `package.json` for its available scripts.

## ☁️ Deployment

- **Frontend:** Vercel
- **Backend Microservices:** Render
- **Application Database:** MongoDB
- **Vector Database:** Qdrant
- **Caching:** Redis
- **Containerization:** Docker

## 🎯 Project Objective

The goal of this project is to build a modular and scalable AI platform that combines multi-agent orchestration, microservices, and Retrieval-Augmented Generation to support intelligent task execution and document-based question answering.

## 👨‍💻 Author

**Shreeganesh Nagesh Devadiga**
