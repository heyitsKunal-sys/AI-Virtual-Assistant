# ChatPlug – AI-Powered Website Assistant

ChatPlug is a customizable, embeddable AI assistant that helps businesses automate customer support, answer website-specific questions, and simplify website navigation through text and voice interactions.

Website owners can configure their assistant, index their website content, and integrate the assistant using a simple JavaScript embed script.

## Key Features

- **AI-Powered Assistance:** Answers user questions using website-specific knowledge.
- **Voice and Text Interaction:** Supports natural language conversations.
- **Website Navigation:** Helps users navigate to supported website pages.
- **RAG Pipeline:** Retrieves relevant website information to generate context-aware responses.
- **Automated Website Indexing:** Crawls website content and generates vector embeddings.
- **Multi-LLM Support:** Supports Gemini, OpenAI, and Groq.
- **Redis Caching:** Reduces repeated LLM requests and response latency.
- **Background Job Processing:** Uses BullMQ for asynchronous website indexing.
- **Job Deduplication:** Prevents redundant indexing jobs.
- **Website Verification:** Supports HTML meta tag and DNS TXT verification.
- **Customizable Assistant:** Allows businesses to configure assistant appearance, tone, and identity.
- **Subscription Management:** Supports subscription plans through Razorpay.
- **Rate Limiting:** Protects APIs against excessive requests.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| Caching | Redis |
| Job Queue | BullMQ |
| Artificial Intelligence | Gemini, OpenAI, Groq |
| Knowledge Retrieval | RAG, MongoDB Atlas Vector Search |
| Embeddings | Hugging Face Transformers |
| Text Processing | LangChain |
| Website Crawling | Axios, Cheerio, Playwright |
| Voice Interaction | Web Speech API |
| Authentication | Firebase, JWT |
| Payment Gateway | Razorpay |
| Deployment | Render |
| Version Control | Git, GitHub |

## System Architecture

```mermaid
flowchart TD
    A[Website Owner] --> B[React Dashboard]
    B --> C[Express Backend]
    C --> D[Redis and BullMQ]
    D --> E[Indexing Worker]
    E --> F[Website Crawler]
    F --> G[Text Chunking]
    G --> H[Vector Embeddings]
    H --> I[MongoDB Atlas]
    J[Embedded Assistant] --> C
    C --> K{Redis Cache}
    K -->|Cache Hit| L[Return Response]
    K -->|Cache Miss| M[Vector Retrieval]
    I --> M
    M --> N[LLM Provider]
    N --> L
```

## How It Works

### 1. Assistant Configuration

Website owners create an account and configure their assistant by selecting its name, appearance, tone, business information, and AI provider.

### 2. Website Verification

Website ownership is verified using an HTML meta tag or DNS TXT record before indexing.

### 3. Website Indexing

The backend creates an indexing job using BullMQ. A background worker processes the job, crawls accessible website content, divides it into smaller chunks, generates vector embeddings, and stores them in MongoDB Atlas.

### 4. Assistant Integration

The platform generates a JavaScript embed script that website owners can add to their website.

### 5. AI Response Generation

When a user submits a question:

1. The backend checks Redis for a cached response.
2. If a valid cached response exists, it returns that response.
3. Otherwise, relevant website content is retrieved using vector search.
4. The retrieved context is provided to the selected LLM.
5. The generated response is returned to the user.

## Performance Benchmarks

The following results were recorded during developer-conducted testing.

| Performance Metric | Result |
|---|---:|
| Live API requests tested | 16 |
| HTTP success rate | 100% |
| Overall functional success rate | 93.75% |
| Average API response time | 3.91 seconds |
| Redundant indexing jobs prevented | 88% |
| Repeated-query latency reduction | 58.43% |
| Cached response latency | 1.80 seconds |

### Job Deduplication Test

- Total requests submitted: 40
- Accepted requests: 25
- Rate-limited requests: 15
- Unique indexing jobs: 3
- Redundant jobs prevented: 22

Deduplication effectiveness:

```text
(25 - 3) / 25 × 100 = 88%
```

### Redis Caching Test

```text
Initial response: 4.33 seconds
Cached response:  1.80 seconds

Latency reduction:
(4.33 - 1.80) / 4.33 × 100 = 58.43%
```

These benchmarks represent specific test conditions rather than guaranteed production performance. The cache result is based on one paired test, and the job deduplication result was recorded before the latest crawler changes.

## Security Features

- Website ownership verification
- JWT-based session authentication
- HTTP-only authentication cookies
- Distributed API rate limiting
- Server-side request validation
- SSRF protection
- Tenant-specific knowledge retrieval
- Payment verification
- Atomic usage quota management

## Local Installation

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account
- Redis instance
- Firebase project
- Supported LLM API key

### Backend Setup

```bash
cd backend
npm install
npx playwright install chromium
```

Configure the required environment variables for MongoDB, Redis, authentication, AI providers, and Razorpay.

Start the backend:

```bash
node index.js
```

### Background Worker

Open another terminal:

```bash
cd backend
node workers/indexing.worker.js
```

The worker must be running to process website indexing jobs.

### Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

## Deployment

ChatPlug is deployed using Render.

The frontend serves the assistant dashboard and embeddable JavaScript widget. The backend handles authentication, AI requests, subscriptions, and indexing job submission.

The indexing worker processes background jobs and requires access to the same Redis and MongoDB instances as the backend.

For production workloads, running the worker as a separate background service is recommended.

## Current Limitations

- Some dynamically rendered website routes may not be discovered during crawling.
- Navigation depends on available and identifiable website routes.
- Free hosting instances may introduce cold-start delays.
- Website indexing requires an active background worker.
- AI response quality depends on indexed content and the selected LLM.

## Future Improvements

- Advanced dynamic route discovery
- Improved website navigation accuracy
- Automated performance and AI evaluation tests
- Dedicated background worker infrastructure
- Horizontal worker scaling
- Advanced monitoring and analytics

## Author

**Kunal Bhardwaj**

Full-Stack Developer | Applied AI Developer

---

Built to make website interactions smarter, faster, and more accessible.
