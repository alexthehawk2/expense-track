# AI WhatsApp Expense Tracker — Project Plan

> A self-hosted bot you add to WhatsApp. You message it your expenses in plain
> language; it parses, categorizes, and stores them. A web portal lets you view,
> manage, and visualize your spending, and the bot can answer questions about
> your spending behavior. Bring your own Claude or Gemini API key. Ships with
> Docker for one-command deployment.

---

## 1. Goals & Non-Goals

### Goals
- Log expenses sent over WhatsApp in natural language ("spent 450 on groceries at dmart yesterday").
- Auto-categorize and structure each expense (amount, currency, category, merchant, date, payment method, notes).
- Let the user query spending behavior conversationally ("how much did I spend on food last month?", "am I overspending on subscriptions?").
- Provide a web admin portal for viewing, editing, correcting, and visualizing data.
- Support a **bring-your-own-key (BYOK)** model for Claude (Anthropic) or Gemini (Google).
- Be trivially deployable with Docker / Docker Compose.

### Non-Goals (initial version)
- Multi-tenant SaaS with billing (designed single-user / small-household first, but kept multi-user-ready).
- Bank/credit-card auto-import (can be a later phase).
- Mobile native app (the web portal is responsive instead).
- Financial advice / tax compliance guarantees.

---

## 2. High-Level Architecture

```
                        ┌──────────────────────────┐
   WhatsApp user  ─────▶│   WhatsApp Provider       │
   (your phone)         │   (Cloud API / Twilio)    │
                        └────────────┬──────────────┘
                                     │ inbound webhook (HTTPS)
                                     ▼
        ┌────────────────────────────────────────────────────────┐
        │                     Backend API (server)                │
        │                                                          │
        │  ┌─────────────┐   ┌──────────────┐   ┌──────────────┐  │
        │  │ Webhook /    │  │ LLM Service   │   │ Query Engine │  │
        │  │ Message      │─▶│ (extract +    │   │ (NL → SQL /  │  │
        │  │ Router       │   │ categorize)  │   │ analytics)   │  │
        │  └─────────────┘   └──────┬───────┘   └──────┬───────┘  │
        │         │                 │                  │          │
        │         ▼                 ▼                  ▼          │
        │  ┌────────────────────────────────────────────────┐    │
        │  │            Domain / Persistence layer           │    │
        │  └───────────────────────┬──────────────────────-─┘    │
        └──────────────────────────┼─────────────────────────────┘
                                   │
              ┌────────────────────┼─────────────────────┐
              ▼                    ▼                      ▼
       ┌────────────┐      ┌──────────────┐       ┌──────────────┐
       │ PostgreSQL │      │ Redis (queue │       │ LLM Provider │
       │ (expenses) │      │ + cache)     │       │ Claude/Gemini│
       └────────────┘      └──────────────┘       └──────────────┘
              ▲
              │ REST / WebSocket
       ┌──────┴───────┐
       │ Web Portal   │   (React/Next.js dashboard: tables, charts, settings)
       │ (admin UI)   │
       └──────────────┘
```

All components run as Docker containers orchestrated by `docker-compose`.

---

## 3. WhatsApp Integration — Options & Recommendation

This is the most important decision; each option has real tradeoffs.

| Option | Pros | Cons | Best for |
|---|---|---|---|
| **Meta WhatsApp Cloud API** (official) | Free tier, official, stable, no ban risk, rich messaging | Requires Meta Business account, phone number registration, app review for production | Long-term, "proper" deployment |
| **Twilio WhatsApp API** | Fastest to start (sandbox in minutes), great docs, official | Paid per message, still needs business approval for custom number | Quick MVP / prototyping |
| **whatsapp-web.js / Baileys** (unofficial) | No business account, uses your own number directly, free | **Against WhatsApp ToS, real ban risk**, fragile (breaks on WA updates), needs QR re-auth | Hobby/personal, accept the risk |

**Recommendation:**
- **MVP / development:** start on **Twilio Sandbox** (fastest feedback loop).
- **Production personal use:** migrate to **Meta WhatsApp Cloud API** (free, durable).
- Abstract the provider behind a `MessagingProvider` interface so we can swap without touching business logic.

```
interface MessagingProvider {
  verifyWebhook(req): boolean
  parseInbound(payload): InboundMessage   // {from, text, mediaUrl?, timestamp}
  sendText(to, text): Promise<void>
  sendMedia?(to, url, caption?): Promise<void>
}
```

---

## 4. Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Backend | **Node.js + TypeScript** (NestJS or Fastify) | Strong typing for LLM JSON contracts, great WhatsApp SDK support. *(Python/FastAPI is an equally valid alt.)* |
| Database | **PostgreSQL** | Relational data + strong aggregation for analytics; `pg_trgm` for fuzzy merchant matching |
| Cache / Queue | **Redis** + BullMQ | Async LLM processing, rate limiting, dedup of WhatsApp retries |
| LLM | **Claude / Gemini** behind an `LLMProvider` abstraction | BYOK requirement |
| Frontend | **Next.js (React) + TypeScript** | SSR dashboard, easy auth, good charting ecosystem |
| Charts | **Recharts** or **Chart.js** | Pie (category split), line (trend), bar (monthly) |
| ORM / Migrations | **Prisma** (or Drizzle) | Type-safe queries, versioned migrations |
| Auth (portal) | NextAuth / JWT + bcrypt | Protect admin portal |
| Deployment | **Docker + docker-compose** | Requirement; one command up |
| Reverse proxy | **Caddy** or **nginx** | TLS termination for the WhatsApp webhook (HTTPS required) |

---

## 5. Data Model (core tables)

```sql
users (
  id              uuid pk,
  whatsapp_number text unique,      -- E.164, the sender we trust
  display_name    text,
  created_at      timestamptz
)

llm_settings (
  id              uuid pk,
  user_id         uuid fk,
  provider        text,             -- 'anthropic' | 'gemini'
  model           text,             -- e.g. 'claude-3-5-sonnet', 'gemini-1.5-pro'
  api_key_enc     text,             -- ENCRYPTED at rest (see Security)
  created_at      timestamptz
)

categories (
  id        uuid pk,
  user_id   uuid fk,                -- null = system default
  name      text,                   -- Food, Transport, Rent, Subscriptions...
  icon      text,
  color     text,
  is_system boolean
)

expenses (
  id              uuid pk,
  user_id         uuid fk,
  amount          numeric(12,2),
  currency        char(3),          -- 'INR', 'USD'...
  category_id     uuid fk,
  merchant        text,
  description     text,
  payment_method  text,             -- cash, upi, card, ...
  spent_at        date,             -- the date the money was spent
  source          text,             -- 'whatsapp' | 'manual' | 'import'
  raw_message     text,             -- original WA text (audit/reparse)
  confidence      numeric,          -- LLM extraction confidence 0..1
  needs_review    boolean,          -- low confidence → flag in portal
  created_at      timestamptz
)

messages (                          -- full WhatsApp audit log
  id          uuid pk,
  user_id     uuid fk,
  direction   text,                 -- 'in' | 'out'
  body        text,
  intent      text,                 -- 'log_expense'|'query'|'correction'|'other'
  created_at  timestamptz
)

budgets (                           -- optional, enables alerts
  id          uuid pk,
  user_id     uuid fk,
  category_id uuid fk,
  period      text,                 -- 'monthly' | 'weekly'
  limit_amount numeric(12,2)
)
```

---

## 6. Message Processing Pipeline

1. **Inbound webhook** receives WhatsApp message → verify signature → enqueue job (Redis), respond `200` fast (WhatsApp retries on timeout).
2. **Auth/allowlist check** — only known `whatsapp_number`s are processed (prevents abuse + cost control).
3. **Intent classification** (single LLM call or lightweight router):
   - `log_expense` — one or more expenses to record.
   - `query` — a question about spending.
   - `correction` — "no, that was 500 not 50" / "change last one to transport".
   - `other` — greetings, help, unknown.
4. **For `log_expense`:** LLM **structured extraction** into strict JSON (schema-validated). Supports multi-expense messages ("250 coffee and 1200 for fuel").
5. **Normalization:** resolve relative dates ("yesterday", "last friday"), currency defaults, fuzzy-match merchant/category to existing records.
6. **Persist** expense(s); if `confidence` low → set `needs_review`.
7. **Confirm back** to the user on WhatsApp with a concise summary + correction hint:
   > ✅ Logged ₹450 — Groceries (DMart), 20 Jun. Reply "edit" to fix.
8. **For `query`:** Query Engine (see §7) → natural-language answer (+ optional chart image link to portal).

### Example structured-extraction schema
```json
{
  "expenses": [
    {
      "amount": 450,
      "currency": "INR",
      "category": "Groceries",
      "merchant": "DMart",
      "payment_method": "upi",
      "spent_at": "2026-06-20",
      "description": "groceries",
      "confidence": 0.93
    }
  ]
}
```

---

## 7. Query Engine ("answer my spending questions")

Two complementary strategies, picked by query type:

- **Deterministic analytics (preferred for totals/trends):** translate the question into a **safe, parameterized SQL aggregation** over the user's own rows. The LLM proposes a query against a *constrained* schema/allowlist (read-only role, `user_id` always injected server-side, `LIMIT` enforced) — never raw arbitrary SQL execution from the model. Results are summarized back in natural language. This keeps numbers exact.
- **Behavioral / qualitative questions:** fetch relevant aggregates (per-category totals, month-over-month deltas, top merchants) and feed them to the LLM to generate insight ("Your dining spend rose 38% vs last month, mostly from weekend orders.").

Guardrails:
- All queries scoped to the authenticated user.
- Read-only DB credentials for the query path.
- Cache frequent aggregates in Redis.

Example interactions:
- "How much on food this month?" → exact total + comparison to last month.
- "What's my biggest expense category?" → ranked list + pie chart link.
- "Did I stay under my dining budget?" → budget vs actual.

---

## 8. Frontend Admin Portal

**Pages:**
- **Login** (single/admin user; multi-user-ready).
- **Dashboard:** KPI cards (this month total, vs last month, top category), spend-over-time line chart, category pie, recent transactions.
- **Expenses table:** searchable/filterable, inline edit, bulk re-categorize, delete, **review queue** for low-confidence items.
- **Categories:** CRUD, colors/icons, merge.
- **Budgets:** set monthly/weekly limits per category; progress bars + alerts.
- **Analytics:** date-range filters, category drill-down, merchant breakdown, export CSV/JSON.
- **Settings:**
  - LLM provider + model + **API key entry** (BYOK), with a "test connection" button.
  - WhatsApp connection status / number allowlist.
  - Data export & wipe.

**Visualizations:** pie (category split), stacked bar (monthly by category), line (cumulative/trend), heatmap (spend by day-of-week), top-merchants table.

---

## 9. BYOK LLM Abstraction

```
interface LLMProvider {
  extractExpenses(text, context): Promise<ExtractionResult>   // structured JSON
  classifyIntent(text): Promise<Intent>
  answerQuery(question, data): Promise<string>
  testConnection(): Promise<boolean>
}

class AnthropicProvider implements LLMProvider { ... }   // Claude, tool-use/JSON mode
class GeminiProvider    implements LLMProvider { ... }   // Gemini, response schema
```

- User supplies key in portal Settings → stored **encrypted** (see Security).
- Provider/model selectable per user.
- Centralized: retry w/ backoff, token-usage logging, cost estimate display, graceful fallback message if the provider errors.

---

## 10. Security & Privacy

- **API keys & secrets:** encrypt at rest (AES-256-GCM) with a master key from env/secret store — never commit, never log. Mask in UI.
- **Webhook verification:** validate provider signature (Meta `X-Hub-Signature-256` / Twilio signature) on every inbound call.
- **Sender allowlist:** only process messages from configured numbers.
- **Portal auth:** hashed passwords (bcrypt/argon2), JWT/session, rate-limited login.
- **DB:** least-privilege roles; read-only role for the NL-query path; parameterized queries only.
- **Transport:** HTTPS everywhere (Caddy auto-TLS); WhatsApp webhooks require a public HTTPS URL.
- **PII minimization:** store only what's needed; provide export & delete.
- **Untrusted input:** treat message text as untrusted; the LLM never executes arbitrary SQL/commands.
- ⚠️ **Note:** the WhatsApp webhook is internet-exposed — it must ship with signature verification + allowlist from day one (no unauthenticated write path).

---

## 11. Docker & Deployment

`docker-compose.yml` services:
- `api` — backend (webhook + REST + workers, or split worker service).
- `web` — Next.js portal.
- `db` — PostgreSQL (named volume for persistence).
- `redis` — queue/cache.
- `proxy` — Caddy/nginx for TLS + routing (`/webhook`, `/api`, portal).

```
$ cp .env.example .env      # set DB creds, master encryption key, base URL
$ docker compose up -d      # everything boots
$ docker compose exec api npm run db:migrate
# point WhatsApp provider webhook → https://<your-domain>/webhook
```

- `.env.example` documents every variable.
- Healthchecks + restart policies.
- For local webhook testing: ngrok/cloudflared tunnel to expose `/webhook`.
- Optional: GitHub Actions to build/push images.

---

## 12. Suggested Extra Features (beyond the brief)

- **Receipt photos (OCR):** send a photo of a bill → vision model extracts line items. (Natural fit; both Claude & Gemini are multimodal.)
- **Voice notes:** transcribe WhatsApp audio → log expense hands-free.
- **Recurring/subscription detection:** auto-flag Netflix/rent-like patterns.
- **Budget alerts:** proactive WhatsApp nudge at 80%/100% of a category budget.
- **Weekly/monthly digest:** scheduled summary message + chart image.
- **Multi-currency** with FX conversion to a base currency.
- **Split/shared expenses** (household) — multi-user roles in portal.
- **Undo / correction grammar:** "delete last", "change last to transport".
- **Income & net cashflow** tracking (not just expenses).
- **Export to CSV / Google Sheets / accounting tools.**
- **Anomaly detection:** "this ₹8,000 is unusually high for Food."

---

## 13. Phased Roadmap

**Phase 0 — Foundations**
- Repo scaffold, docker-compose, Postgres + Prisma schema, env/secret handling, CI lint/test.

**Phase 1 — Core logging (MVP)**
- Twilio sandbox webhook → LLM extraction → store expense → WhatsApp confirmation.
- BYOK settings (single user, key encrypted).
- Sender allowlist + webhook verification.

**Phase 2 — Portal**
- Auth + dashboard + expenses table (edit/delete) + review queue + category CRUD.
- Core charts (pie, line, monthly bar).

**Phase 3 — Query engine**
- NL → safe aggregation, behavioral insights, chart links back to portal.

**Phase 4 — Smart features**
- Budgets + alerts, recurring detection, weekly digest.

**Phase 5 — Multimodal & polish**
- Receipt OCR, voice notes, exports, multi-currency.
- Migrate to Meta WhatsApp Cloud API for production.

---

## 14. Key Risks & Mitigations

| Risk | Mitigation |
|---|---|
| WhatsApp ToS / ban (unofficial libs) | Default to official Cloud API / Twilio for anything real |
| LLM mis-parses amount/category | Confidence score + `needs_review` queue + easy WhatsApp corrections |
| LLM cost runaway | Allowlist senders, cache, usage logging, cheap model for intent routing |
| Hallucinated query numbers | Deterministic SQL aggregation for totals, not free-form LLM math |
| Webhook exposed to internet | Signature verification + allowlist + HTTPS from day one |
| API key leakage | Encrypt at rest, mask in UI, never log |
| Ambiguous dates/currency | Normalization layer + user-configurable defaults |

---

## 15. Open Questions (to confirm before building)

1. **Single user (you) or household/multi-user?** (Affects auth + data model emphasis.)
2. **WhatsApp provider preference** — fastest MVP (Twilio) vs official (Meta Cloud API)?
3. **Backend language** — Node/TypeScript (plan default) or Python/FastAPI?
4. **Default currency & timezone** (for date normalization and reports)?
5. **Where will it be hosted** — local box, VPS, cloud? (TLS/domain for webhook.)
6. Do you want **receipt-photo OCR** in scope early, or strictly text first?
```