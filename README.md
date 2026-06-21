# Ledger — AI WhatsApp Expense Tracker

Message your expenses to a WhatsApp bot in plain language ("spent 450 on
groceries at dmart yesterday"); it parses, categorizes, and stores them. A web
portal lets you view, manage, and visualize spending, and the bot answers
questions about your spending behavior. **Bring your own** Claude or Gemini API
key. Ships with Docker for one-command deployment.

> Full product plan and roadmap: see [`plan.md`](./plan.md).

## Monorepo layout

```
.
├── backend/            TypeScript API: webhook, LLM + WhatsApp abstractions, pipeline, REST
├── frontend/           Next.js admin portal ("Ledger" design system)
├── proxy/Caddyfile     TLS termination + routing for the webhook and portal
├── docker-compose.yml  api + web + postgres + redis + proxy
├── .env.example        every configuration variable, documented
└── plan.md             architecture, data model, roadmap, risks
```

## Architecture at a glance

```
WhatsApp ──▶ provider (Twilio/Meta) ──▶ /webhook ──▶ pipeline ──▶ Postgres
                                                       │  (intent → extract → store)
   portal ◀── REST /api ◀── backend ◀─────────────────┘
```

- **Provider abstractions** mean you can swap Twilio ↔ Meta Cloud API and
  Claude ↔ Gemini without touching business logic.
- **Numbers stay exact:** spending questions are answered by deterministic SQL
  aggregation, not LLM mental math. The model only phrases the insight.
- **Security first:** webhook signature verification + sender allowlist, BYOK
  keys encrypted at rest (AES-256-GCM), read-only DB role for the query path.

## Quick start (Docker)

```bash
cp .env.example .env          # then edit secrets, allowlist, provider keys
docker compose up -d --build
docker compose exec api npm run db:migrate
docker compose exec api npm run db:seed     # optional demo data
```

Point your WhatsApp provider's inbound webhook at
`https://<your-domain>/webhook`. For local testing, expose it with a tunnel:

```bash
cloudflared tunnel --url http://localhost:80     # or: ngrok http 80
```

- Portal: `http://localhost` (or your domain)
- API health: `http://localhost/api/health`

## Local development (without Docker)

```bash
# Backend
cd backend && npm install && npm run dev          # http://localhost:4000

# Frontend
cd frontend && npm install && npm run dev          # http://localhost:3000
```

The portal runs against sample data out of the box, so you can explore the UI
before wiring up the database or a WhatsApp number.

## The design system

The portal is themed **"Ledger"** — a tracker you *talk to* that marries
conversational warmth with accounting precision. Deep pine-ink navigation, warm
paper canvas, editorial emerald, and a receipt-tape transaction ledger with
mono-spaced amounts. See [`frontend/README.md`](./frontend/README.md) for the
token system and rationale.

## Security notes

- The `/webhook` route is internet-exposed; signature verification and the
  sender allowlist are enforced on every inbound call.
- Set a strong `MASTER_ENCRYPTION_KEY` and `AUTH_SECRET` (`openssl rand -hex 32`).
- Change `ADMIN_PASSWORD` immediately after first login.
