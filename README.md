# ChatPlug

A configurable voice-first AI website assistant. Embed the framework-independent widget in a verified website, train its public knowledge base, and let visitors ask questions or open relevant pages.

## Features
- Friendly, Professional and Sales tones; Gemini, Groq and OpenAI providers.
- Live DOM context, semantic navigation, bounded in-memory conversation history.
- Public website crawling, embeddings and tenant-isolated MongoDB Atlas vector retrieval (RAG).
- Redis response caching and distributed rate limiting; BullMQ background indexing.
- Firebase Google login, JWT cookies, domain ownership verification and Razorpay billing.

## Architecture
Dashboard (React/Vite/Tailwind) → Express core API → MongoDB.
Widget (vanilla JS/CSS, Web Speech API) → core or optional Assistant API → Redis / Atlas / selected LLM.
Training → BullMQ / Redis → indexing worker → Axios / Cheerio crawler → LangChain splitter → Hugging Face embeddings → Atlas.

## Local setup
Use Node 22 or newer supported LTS and npm. Run `npm ci` separately in backend and frontend.
Set backend environment variables (never commit secrets):

```env
PORT=8000
NODE_ENV=development
CHATPLUG_LOCAL_DEV=true
DASHBOARD_ORIGINS=http://localhost:5173
TRUST_PROXY_HOPS=0
MONGODB_URL=<Atlas connection string>
REDIS_URL=<Redis TLS connection string>
JWT_SECRET=<long random secret>
FIREBASE_PROJECT_ID=chatplug-60e41
FIREBASE_WEB_API_KEY=<Firebase web key>
RAZORPAY_KEY_ID=<key>
RAZORPAY_KEY_SECRET=<secret>
```

Frontend `.env`:
```env
VITE_FIREBASE_API_KEY=<Firebase web key>
VITE_SERVER_URL=http://localhost:8000
VITE_CLIENT_URL=http://localhost:5173
VITE_ASSISTANT_SERVICE_URL=http://localhost:8000
```

Run `npm run dev` in backend and frontend; run `node workers/indexing.worker.js` in backend in a third terminal. Optional standalone assistant: `npm run dev:assistant` with `ASSISTANT_PORT=8001` and matching frontend URL. Local bypass is limited to localhost:5173; training requires verified public origins.

## Atlas setup
Create a vector search index named `knowledge_vector_index` on collection `knowledge`:
```json
{"fields":[{"type":"vector","path":"embedding","numDimensions":384,"similarity":"cosine"},{"type":"filter","path":"userId"},{"type":"filter","path":"website"},{"type":"filter","path":"version"}]}
```
Use Atlas replica-set deployment for payment transactions. Wait for vector index readiness.

## Embed and train
1. Sign in, configure business, tone, provider key and navigation in Builder.
2. Register the exact public website origin. Add the generated HTML meta tag to its head or DNS TXT record, deploy, then verify.
3. Copy the generated script tag into the host website. The widget checks the registered origin.
4. Train the website in Builder; wait for the worker to complete. Retrain after content changes.
5. Ask questions and request navigation. Standard links are discovered automatically; SPA controls may expose `data-chatplug-route="/actual-path"`.

The crawler follows same-origin public links and optional standard sitemap entries, with robots.txt, 40 attempted pages, depth 3, 10-second request timeout and 2 MB response cap. It does not execute JavaScript. Live DOM complements static HTML. Indexed page URLs supplement current links. RAG retrieves up to eight chunks above score 0.60; this tuning needs evaluation on real websites.

## Render redeployment
Use existing services; no new dependencies.
| Service | Root | Build | Start / publish |
|---|---|---|---|
| Core API | backend | npm ci | npm start |
| Indexing worker (always-on background worker) | backend | npm ci | node workers/indexing.worker.js |
| Frontend static site | frontend | npm ci && npm run build | dist |
| Optional Assistant API | backend | npm ci | npm run start:assistant |

Set backend/worker environment values as above, but `NODE_ENV=production`, `CHATPLUG_LOCAL_DEV=false`, `DASHBOARD_ORIGINS=https://ai-virtual-assistant-ukw3.onrender.com`. Render supplies web-service PORT. Set TRUST_PROXY_HOPS only after verifying the actual trusted proxy chain. Use the same Atlas and Redis on all processes; configure Redis with no eviction for queue reliability. Keep provider and payment secrets server-side. Set frontend build variables:
```env
VITE_SERVER_URL=https://ai-virtual-assistant-backend-mqd6.onrender.com
VITE_CLIENT_URL=https://ai-virtual-assistant-ukw3.onrender.com
VITE_ASSISTANT_SERVICE_URL=https://ai-virtual-assistant-backend-mqd6.onrender.com
VITE_FIREBASE_API_KEY=<Firebase web key>
```
Add Firebase authorized frontend domain. Configure static-site rewrite `/*` → `/index.html` (200). Browser third-party cookie restrictions may affect cross-site dashboard login. Verify ChatPlug's own production origin too before expecting its widget to appear. Use a worker with enough RAM for local embedding model; first download may take time. Redeploy frontend, API and worker and retrain websites.

## Security and limits
Firebase identity is verified server-side; dashboard JWT cookies are HTTP-only and secure in production. Origin checks, CSRF guard, rate limits, atomic free quota reservation, payment ownership/signature checks, SSRF controls and versioned tenant isolation remain. Origin headers are not strong authentication for non-browser clients. API keys are not exposed to the widget; database key encryption remains a hardening item.
Public crawling and visible DOM cannot guarantee complete inventory, private data, real-time stock or hidden SPA routes. Missing evidence is not proof of absence. The widget does not execute purchases or arbitrary actions. Conversation history is bounded to the current widget instance and is lost on reload. Cache is exact-context, five minutes, and bypassed for follow-up history. Speech recognition depends on browser support and HTTPS. No live deployment or full integration tests are claimed for this patch.
