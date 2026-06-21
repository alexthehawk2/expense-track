# Ledger — portal

The admin portal for the AI WhatsApp Expense Tracker. Next.js (App Router) +
TypeScript + Recharts. It runs against a built-in sample dataset, so every panel
is explorable before the backend or a WhatsApp number is connected.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (also type-checks)
```

## The "Ledger" design system

A tracker you *talk to*. The interface marries **conversational warmth** (its
WhatsApp origin) with **accounting precision** (paper, ink, monospaced figures).
The goal was a finance tool that feels kept, not generated — so the choices are
grounded in the world of receipts and ledgers rather than a default dashboard.

### Color

| Token | Hex | Role |
| --- | --- | --- |
| Ink | `#14241C` | Navigation + primary text (deep pine, not black) |
| Paper | `#F7F5EF` | App canvas — warm ledger paper |
| Surface | `#FFFFFF` | Cards |
| Sunken | `#F0EEE6` | Insets, table headers, receipt rules |
| Line | `#E4E0D4` | Hairline borders (warm) |
| Brand | `#1C6B47` | Editorial emerald — money, positive |
| Brand bright | `#25A06A` | Hovers, the live "connected" dot |
| Signal | `#E2613B` | Persimmon — the one bold accent (primary CTA) |
| Gold | `#C99A2E` | "Needs review" / 80% budget warning |
| Danger | `#C2422E` | Over budget / destructive |

Category charts cycle a six-color set derived from the same family
(`#1C6B47 #E2613B #C99A2E #2A8C8C #7C5C8A #46618F`).

### Type

- **Bricolage Grotesque** — display/headlines. Characterful, modern, used with restraint.
- **Hanken Grotesk** — body/UI. Clean and warm.
- **Space Mono** — every amount, date, and code. The monospaced tabular figures
  are what make the ledger feel like a ledger.

### Signature elements

1. **The receipt tape.** Transactions render as a continuous paper tape: a torn
   zigzag bottom edge, merchant → dotted leader → right-aligned mono amount, a
   category color tick, a perforated total, and a printed barcode. This is where
   the design spends its boldness; everything around it stays quiet.
2. **The chat echo.** A small panel replays the actual WhatsApp exchange — your
   raw message and the bot's parsed confirmation — keeping the product's "you
   talk to it" nature present inside the portal.

### Quality floor

Responsive down to mobile (the sidebar collapses behind a menu button), visible
keyboard focus rings, and `prefers-reduced-motion` respected. Chart entrance
animations are disabled in favor of instant, calm data — appropriate for a tool
about exact numbers.

## Panels

| Route | Panel |
| --- | --- |
| `/` | Dashboard — KPIs, cumulative trend, category donut, receipt tape, chat echo, budget watch |
| `/expenses` | Searchable ledger table with the review queue for low-confidence parses |
| `/categories` | Category cards with spend, plus a create form |
| `/budgets` | Per-category progress with on-track / warning / over states |
| `/analytics` | Daily bars, category split, top merchants, and an "ask your spending" demo |
| `/settings` | BYOK key management (Claude/Gemini), WhatsApp connection, data export |

## Wiring to the live backend

`src/lib/data.ts` mirrors the backend REST response shapes. To go live, replace
those imports with `fetch` calls to the API (`NEXT_PUBLIC_API_URL`) — the
component layer doesn't change.
