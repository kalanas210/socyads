# CreatorHub

A production-grade, two-sided **influencer-marketing marketplace** — Fiverr-for-creators,
specialized for trust: businesses hire social-media creators whose audience numbers are
**genuinely verified**, pay safely through **escrow**, and run the whole engagement in one place.

Built with Next.js 15 (App Router), React 19, TypeScript (strict), Prisma + PostgreSQL, custom
JWT auth + Google OAuth, an adapter layer for every external service (with working dev mocks),
and a polished shadcn-style UI.

> **Status:** all three phases implemented · 70 tests green · zero type/lint errors · production
> build passes · runs fully locally with mocks and seeded demo data. See `PROGRESS.md`.

---

## Highlights

- **Trust-first verification** — three tiers shown transparently everywhere: `API-verified`
  (YouTube metrics pulled live via Google OAuth), `Live-verified` (meeting screen-share +
  public follower cross-check), `Self-reported` (screenshots).
- **Escrow + commission** — a fully-tested state machine. Buyer pays → funds held → seller
  delivers → buyer accepts → funds released minus a 15% platform commission. Exact integer-cents
  money math; disputes routed to admin.
- **Unified payments** — one `PaymentProvider` interface, adapters for PayHere, WEBXPAY, Coinbase
  Commerce, Binance Pay, CoinPayments, plus a fully-working **mock** gateway. Webhooks verify
  signatures and are idempotent.
- **AI gig matching** — embed query → **vector top-K** (pgvector in prod / in-app cosine in dev)
  → intent filter → boost-aware re-rank → LLM explanation. Never dumps all gigs into a prompt.
- **Points economy** — closed-loop, spend-only. Buy with money, earn via referrals (rewarded only
  after the referred user's first order), spend on AI power tools and gig boosts.
- **Real-time chat** with Fiverr-style **contact masking**, video meetings + scheduling, gig
  boosts with a relevance floor, and an admin console with **Recharts** analytics.

---

## Quick start

### Prerequisites
- **Node ≥ 20.11** and **pnpm** (`npm i -g pnpm`)
- A **PostgreSQL** database (two easy options below)

### 1. Install
```bash
pnpm install
cp .env.example .env     # the defaults run everything on dev mocks — no real keys needed
```

### 2. Start a database

**Option A — Docker (recommended; includes pgvector):**
```bash
docker compose up -d db
# then set DATABASE_URL to the 5432 line in .env.example
```

**Option B — local cluster (no Docker), uses your installed PostgreSQL:**
```bash
pnpm dev:db:up          # provisions a throwaway cluster on port 5544 under .localdb/
```
The default `.env` already points at the port-5544 cluster.

### 3. Set up schema + seed demo data
```bash
pnpm setup              # prisma generate + db push + seed
```

### 4. Run
```bash
pnpm dev                # http://localhost:3000
```

### Demo logins (password: `password123`)
| Role   | Email                     | Notes                                |
|--------|---------------------------|--------------------------------------|
| Admin  | `admin@creatorhub.dev`    | moderation, disputes, analytics      |
| Buyer  | `buyer@creatorhub.dev`    | 5,000 points, has orders & referrals |
| Seller | `kasun@creatorhub.dev`    | cricket YouTuber, API-verified       |

Sign in with **Google** also works in dev — it opens a local mock consent screen (no Google
project required).

---

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Start the dev server |
| `pnpm build` / `pnpm start` | Production build / serve |
| `pnpm setup` | `prisma generate` + `db push` + `seed` |
| `pnpm db:seed` / `pnpm db:reset` | Re-seed / reset the database |
| `pnpm dev:db:up` / `pnpm dev:db:down` | Manage the local Postgres cluster |
| `pnpm test` | Unit + integration tests (Vitest) |
| `pnpm test:e2e` | Playwright happy-path (needs the app + seed; `npx playwright install chromium` once) |
| `pnpm typecheck` / `pnpm lint` | Strict TS / ESLint |
| `pnpm check` | typecheck + lint + test |

---

## How the mocks work (and going to real services)

Every external dependency sits behind an adapter selected by an env var. With an empty `.env`,
everything uses a **dev mock** and the app is fully functional. To "go live", flip the relevant
selector and provide credentials — **no code changes required**.

| Concern | Env selector | Dev default | Real options |
|---|---|---|---|
| Payments | `PAYMENT_PROVIDER` | `mock` (simulated gateway at `/checkout/mock`) | `payhere`, `webxpay`, `coinbase`, `binancepay`, `coinpayments` |
| AI (chat + embeddings) | `AI_PROVIDER` | `mock` (deterministic feature-hash embeddings + templated text) | `openai` |
| Vector search | `VECTOR_BACKEND` | `memory` (in-app cosine over `Float[]`) | `pgvector` |
| Google sign-in / YouTube | `GOOGLE_CLIENT_ID/SECRET` | mock consent screen | real Google OAuth + YouTube Data API |
| File uploads | `UPLOAD_PROVIDER` | `local` (writes to `public/uploads`) | `s3` (AWS/R2/MinIO, real SigV4) |
| Video meetings | `VIDEO_PROVIDER` | `mock` (simulated room) | `livekit` |
| Realtime | `REALTIME_PROVIDER` | `mock` (in-process SSE bus) | `pusher` |
| Email | `EMAIL_PROVIDER` | `console` (logs to terminal) | `resend`, `smtp` |

---

## ✅ Go-live checklist — what **you** must provide

Account creation and credential provisioning are your responsibility. To run in production, set
`NODE_ENV=production` and supply:

1. **PostgreSQL** (managed, e.g. Neon/RDS/Supabase). Set `DATABASE_URL`. Run `pnpm prisma migrate deploy`.
   - **pgvector (optional, recommended):** enable the extension and add a vector column, then set
     `VECTOR_BACKEND=pgvector`:
     ```sql
     CREATE EXTENSION IF NOT EXISTS vector;
     ALTER TABLE "GigEmbedding" ADD COLUMN IF NOT EXISTS embedding vector(1536);
     CREATE INDEX IF NOT EXISTS gigembedding_ann ON "GigEmbedding"
       USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
     ```
     Re-index embeddings after enabling (re-save gigs or run a backfill).
2. **Auth secrets (required):** strong random `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`
   (e.g. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`). The app
   refuses to boot in production with the placeholder secrets.
3. **Google OAuth + YouTube** — Google Cloud project; OAuth client (web) with redirect
   `https://yourdomain/api/auth/google/callback`; enable **YouTube Data API v3**; scopes
   `openid email profile https://www.googleapis.com/auth/youtube.readonly`. Set
   `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT`.
4. **Payments** — create merchant accounts and set keys + `PAYMENT_PROVIDER`:
   - PayHere (LK): `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`
   - WEBXPAY (LK): `WEBXPAY_PUBLIC_KEY`, `WEBXPAY_SECRET_KEY` _(swap the stubbed callback check for real RSA verification — see `src/lib/adapters/payments/webxpay.ts`)_
   - Coinbase Commerce: `COINBASE_COMMERCE_API_KEY`, `COINBASE_COMMERCE_WEBHOOK_SECRET`
   - Binance Pay: `BINANCE_PAY_API_KEY`, `BINANCE_PAY_API_SECRET`
   - CoinPayments: `COINPAYMENTS_PUBLIC_KEY`, `COINPAYMENTS_PRIVATE_KEY`, `COINPAYMENTS_IPN_SECRET`
   - Configure each gateway's webhook to `https://yourdomain/api/payments/webhook/<provider>`.
   - **Seller payouts** are modeled (escrow → `payout` step). Real payouts need the gateway's
     payout API or manual processing — wire `PaymentProvider.payout` where supported.
   - Wire a points-purchase webhook to credit points (dev uses a simulated confirm).
5. **OpenAI** — `OPENAI_API_KEY` and `AI_PROVIDER=openai` (re-embed gigs after switching).
6. **File storage** — S3-compatible bucket: `S3_ENDPOINT/REGION/BUCKET/ACCESS_KEY_ID/SECRET_ACCESS_KEY`, `UPLOAD_PROVIDER=s3`.
7. **Video** — LiveKit project: `LIVEKIT_URL/API_KEY/API_SECRET`, `VIDEO_PROVIDER=livekit` (and render the LiveKit client in the room page).
8. **Realtime** — Pusher app: `PUSHER_APP_ID/KEY/SECRET/CLUSTER`, `REALTIME_PROVIDER=pusher`.
9. **Email** — Resend (`RESEND_API_KEY`, `EMAIL_PROVIDER=resend`) or SMTP (`SMTP_URL`).
10. **Hardening for scale** — move the in-memory rate limiter to Redis/Upstash (same interface in
    `src/server/rate-limit.ts`) and run behind HTTPS so secure cookies apply.

`.env.example` documents every variable and where to get it.

---

## Project layout & docs

```
prisma/            schema + migrations + seed
src/lib/domain/    pure, tested business logic (money, escrow, points, verification, …)
src/lib/adapters/  external services behind interfaces (+ mocks)
src/lib/services/  orchestration (transactions, side effects)
src/server/        API plumbing (envelope, errors, auth wrappers, rate limit)
src/app/           App Router pages + route handlers
src/components/    UI design system + feature components
tests/             integration + e2e
```

- **`PLAN.md`** — full architecture, data model, API surface, phase breakdown.
- **`DECISIONS.md`** — every assumption/trade-off and why.
- **`PROGRESS.md`** — what's done, what's mocked, remaining real-world steps.

---

## Security notes

JWT access (15m) + refresh (30d, rotated in middleware) in httpOnly cookies; RBAC enforced
server-side on every protected route; Zod validation on all inputs; webhook signature
verification + idempotency; integer-cents money math; rate limiting on auth/AI/webhooks; no raw
string SQL (Prisma). This is a demo platform — review thoroughly before handling real funds.
