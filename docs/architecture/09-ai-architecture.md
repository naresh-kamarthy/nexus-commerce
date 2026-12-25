# 09 — AI & RAG Architecture

Implements §11 of the source document. AI must solve real marketplace problems —
no gimmicks. All LLM access goes through `ai-assistant-service` so providers,
prompts, costs, and safety are centralized.

## 9.1 Capability map

| Capability | Approach | Phase |
|---|---|---|
| Conversational shopping assistant | LLM + tool calling over catalog/search/order APIs | Advanced (P12) |
| Semantic product search | Embeddings + vector search (Atlas Vector Search) fused with keyword (BM25) | Advanced (P12) |
| Product comparison | Deterministic tool: fetch specs → LLM summarizes deltas | Advanced |
| Personalized recommendations | Hybrid: content similarity (embeddings) + collaborative signals (orders/views) + popularity | Advanced (P12–13) |
| Product knowledge assistant | RAG over product docs + seller policies + FAQ | Advanced |
| Fraud risk prototype | Feature scoring on order events → risk tier → human review queue | Advanced |
| Order-status lookup | Tool call → order-service API **scoped to requesting user** (JWT forwarded, never cross-user) | Advanced |

## 9.2 Architecture

```mermaid
flowchart LR
    subgraph ai-assistant-service
        API[REST /v1/ai/*] --> ORCH[Agent Orchestrator]
        ORCH --> MEM[Conversation Store<br/>ai_db]
        ORCH --> TOOLS[Tool Registry]
        ORCH --> RAG[RAG Pipeline]
        ORCH --> EVAL[Eval Logger]
    end

    TOOLS -->|REST internal JWT| CAT[product-service]
    TOOLS -->|REST internal JWT| SRC[search-service]
    TOOLS -->|REST internal JWT| ORD[order-service<br/>user-scoped]
    TOOLS -->|REST internal JWT| REC[recommendation-service]

    RAG --> EMB[Embedding Provider]
    RAG --> VS[(Vector Store<br/>Atlas Vector Search)]
    RAG --> LLM[LLM Provider]

    ORCH --> LLM
    EVAL --> MDB[(ai_db eval_runs)]
```

## 9.3 RAG pipeline

1. **Ingestion (offline):** product-service `ProductCreated/Updated` events →
   ai-service (or a dedicated indexer consumer) chunks product docs
   (name, description, attributes, specs, category, seller policies).
   Chunk → embed → upsert into vector collection with metadata
   `{productId, chunkId, sellerId, categoryId, updatedAt}`.
2. **Retrieval (online):** user query → embed → ANN top-k (k=20) → metadata
   pre-filter (in-stock, active, region) → rerank (cross-encoder or LLM-lite) → top-5.
3. **Generation:** prompt = system policy + retrieved chunks (with citations:
   product IDs) + conversation memory → LLM → streamed response + cited product cards.
4. **Guardrails:** never invent products/prices — every product mention must map to
   a retrieved `productId`; price/stock always fetched live from catalog API at render
   time, never trusted from the LLM.

## 9.4 Semantic search

- `search-service` gets a vector branch: query embedding → vector index → merge with
  BM25 keyword results (reciprocal-rank fusion).
- Index built from same product events as RAG; single embedding model version pinned
  (`embedding-model@v1`) — model upgrades trigger full re-embed job.

## 9.5 Recommendation engine

- **Candidate generation:** embedding similarity (content) ∪ co-purchase/co-view
  (item-item, computed nightly from `OrderConfirmed`/view events in analytics/reco DB).
- **Ranking:** popularity + personalization weight + business rules (boost seller
  campaigns, suppress out-of-stock).
- **Cold start:** popularity + category trends.
- Surfaced via `/v1/recommendations/{for-you|similar|trending}` consumed by
  customer-web rails; fallback to popular items on any failure.

## 9.6 AI evaluation (§11 — mandatory)

`ai_db.eval_runs` + a `scripts/eval-ai` harness measuring:

| Metric | Method |
|---|---|
| Retrieval quality | Recall@k / NDCG on labeled query set (≥200 queries, versioned) |
| Recommendation quality | CTR proxy offline + online A/B later; diversity & coverage metrics |
| Latency | p50/p95 per pipeline stage |
| Token usage & cost | per-request token counts × provider pricing → daily cost report |
| Hallucination rate | Judge-LLM + human spot-check; product citations must resolve |
| Task success | assistant resolves intent w/o escalation (sampled) |

CI gate: eval suite runs on prompt/model changes; regressions block merge.

## 9.7 LLM provider — **Google Gemini (stakeholder decision)**

```ts
interface LLMProvider {
  chat(req: ChatRequest): AsyncIterable<ChatChunk>;
  embed(texts: string[]): Promise<number[][]>;
}
// Implementation: GeminiProvider (Google GenAI SDK / Gemini API)
// Fallback adapter interface retained for evaluation swaps; MockProvider for tests
```

- **Primary provider: Google Gemini** — `ai-assistant-service` uses the
  `@google/genai` SDK (or REST) with `GEMINI_API_KEY` from env/Secrets Manager.
- Model selection via env (`AI_MODEL`, default a Gemini flash-class model for
  cost/latency; pro-class configurable for eval comparisons).
- Embeddings: Gemini embedding model (`gemini-embedding-001` or current equivalent)
  for both semantic search and RAG; model version pinned, upgrades trigger re-embed.
- Mock provider for dev/CI — deterministic responses, zero cost, no API key needed.
- Per-user rate limits + monthly budget circuit breaker (kill-switch to "search-only" mode).
- If Gemini quota/cost becomes an issue, the `LLMProvider` interface allows adding an
  OpenAI-compatible adapter without touching orchestration code.

## 9.8 Security & privacy for AI

- Assistant only accesses data the user's JWT authorizes (order status → own orders only).
- No PII in prompts beyond display name; addresses/payment never sent to LLM.
- Conversation retention: 90 days TTL; export/delete honors user deletion requests.
- Prompt-injection: tool outputs treated as data; system prompt forbids instruction-following from catalog text.
- All AI calls logged (metadata only, no full PII) for audit & cost.
