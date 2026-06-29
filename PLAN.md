# CreatorHub - Architecture & Build Plan

> Production-grade, two-sided influencer-marketing marketplace (Fiverr-for-creators).
> Single Next.js 15 application, strict TypeScript, PostgreSQL + Prisma, adapter-based
> external integrations with working dev mocks. Built across three phases.

This document is the blueprint. `PROGRESS.md` tracks execution; `DECISIONS.md` logs every
assumption and trade-off; `README.md` is the operator's guide.

---

## 1. Architectural overview

A **modular monolith** on the Next.js App Router. One deployable, clean internal layering.
(Rationale in `DECISIONS.md` D-001 - a monorepo adds ceremony without payoff for a single
cohesive product and makes "keep everything green" harder.)

```
┌───────────────────────────────────────────────────────────────┐
│  Next.js App Router (RSC + Route Handlers + Server Actions)     │
│                                                                 │
│  app/(marketing)  app/(app)  app/(auth)  app/admin  app/api/*   │
│        │              │           │          │          │       │
│        ▼              ▼           ▼          ▼          ▼       │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  src/lib/services/   (application services, tx boundaries)  │ │
│  └───────────────────────────────────────────────────────────┘ │
│        │                 │                  │                    │
│        ▼                 ▼                  ▼                    │
│  ┌───────────┐   ┌──────────────┐   ┌──────────────────────┐    │
│  │ domain/   │   │ adapters/    │   │ db (Prisma client)   │    │
│  │ (pure,    │   │ (payments,   │   │ PostgreSQL           │    │
│  │  tested)  │   │  ai, upload, │   │ (+ pgvector in prod) │    │
│  │           │   │  video, rt,  │   └──────────────────────┘    │
│  │           │   │  email)      │                               │
│  └───────────┘   └──────────────┘                               │
└───────────────────────────────────────────────────────────────┘
```

### Layering rules
- **`src/lib/domain/`** - pure functions, no I/O, no framework imports. The money math,
  escrow state machine, points ledger, commission, verification tiers, referral rules,
  contact masking, boost ranking, and vector/AI ranking live here. 100% unit-tested.
- **`src/lib/adapters/`** - every external dependency sits behind a TypeScript interface
  with a **mock/dev implementation** and a **real implementation**, chosen by env var.
  Nothing else in the app imports a third-party SDK directly.
- **`src/lib/services/`** - orchestration. Compose domain + db + adapters, own DB
  transactions, enforce invariants. Route handlers and server actions are thin shells.
- **`src/server/`** - HTTP plumbing: typed JSON responses, error envelope, auth wrappers,
  rate limiting, request validation.
- **`src/app/`** - pages + route handlers + server actions only.

---

## 2. Tech stack (locked)

| Concern        | Choice                                                        |
|----------------|---------------------------------------------------------------|
| Framework      | Next.js 15 (App Router), React 19, TypeScript 5 (strict)      |
| Styling        | Tailwind CSS v3.4 + hand-rolled shadcn/ui-style primitives    |
| Components     | Radix UI primitives, `class-variance-authority`, `lucide-react`|
| Animation      | `framer-motion`                                               |
| ORM / DB       | Prisma 6 → PostgreSQL 16/18 (pgvector optional, see §6)       |
| Auth           | Custom JWT (`jose`) access+refresh, `bcryptjs`, Google OAuth   |
| Validation     | Zod (shared client/server); React Hook Form + Zod resolver    |
| Payments       | `PaymentProvider` adapter: PayHere, WEBXPAY, Coinbase Commerce, Binance Pay, CoinPayments (+ mock) |
| AI             | `AiProvider` adapter (OpenAI chat+embeddings) + deterministic mock |
| Vector search  | `VectorStore` adapter: pgvector (prod) / in-app cosine (dev)  |
| Realtime chat  | `RealtimeProvider` adapter: Pusher-compatible / SSE + mock    |
| Video meetings | `VideoProvider` adapter: LiveKit + mock                       |
| Uploads        | `UploadProvider` adapter: S3-compatible / local-disk mock     |
| Email          | `EmailProvider` adapter: SMTP/Resend / console mock           |
| Charts         | Recharts                                                      |
| Testing        | Vitest (unit+integration), Testing Library, Playwright (E2E)  |
| Tooling        | ESLint, Prettier, pnpm                                        |

Versions pinned in `package.json`. Rationale for each non-obvious pick in `DECISIONS.md`.

---

## 3. Data model (Prisma → PostgreSQL)

Money is stored as **integer minor units** (`Int` cents) plus a currency code - never floats.
Points are integers. Enums are Postgres enums. Arrays use Postgres `text[]`.

**Core entities**
- `User` - id, email, passwordHash?, googleId?, name, avatarUrl?, role(`BUYER|SELLER|ADMIN`),
  isActive, pointsBalance, createdAt.
- `SellerProfile` - userId(1:1), professionalTitle, bio, location, skills[], categories[],
  rating, ratingCount, totalEarningsCents, applicationStatus(`PENDING|APPROVED|REJECTED`),
  kycIdDocUrl?, kycAddressProofUrl?, kycStatus.
- `SocialAccount` - sellerId, platform(`YOUTUBE|FACEBOOK|TIKTOK|INSTAGRAM`), handle, profileUrl,
  claimedFollowers, verificationTier(`API_VERIFIED|LIVE_VERIFIED|SELF_REPORTED`),
  verifiedFollowers?, verifiedViews?, engagementRatePct?, publicCountCheck(json),
  proofScreenshotUrls[], oauthRef?, meetingId?, verifiedAt?.
- `Gig` - sellerId, title, slug, category, subcategory?, platform, tags[], description,
  requirements, status(`DRAFT|PENDING|ACTIVE|PAUSED|DENIED`), images[], videoUrl?,
  views, clicks, orderCount, rating, reviewCount, createdAt. Has 3 `GigPackage` rows.
- `GigPackage` - gigId, tier(`BASIC|STANDARD|PREMIUM`), title, description, priceCents,
  deliveryDays, revisions, features[].
- `Order` - orderNumber, gigId, packageTier, buyerId, sellerId, requirements?,
  status(`PENDING_REQUIREMENTS|IN_PROGRESS|DELIVERED|REVISION_REQUESTED|COMPLETED|CANCELLED|DISPUTED`),
  paymentStatus(`UNPAID|ESCROW_HELD|RELEASED|REFUNDED`), amountCents, commissionCents,
  sellerEarningsCents, currency, deliveryNote?, deliveryFiles[], revisionCount, dueAt?, timestamps.
- `RevisionRequest` - orderId, message, createdAt.
- `Payment` - orderId(1:1), provider, providerRef?, checkoutUrl?, amountCents, currency,
  state(`CREATED|PENDING|HELD|RELEASED|REFUNDED|FAILED`), payoutRef?, rawEvents(json[]),
  idempotencyKeys[].
- `LedgerEntry` - userId?, orderId?, kind(`ESCROW_HOLD|ESCROW_RELEASE|COMMISSION|REFUND|PAYOUT`),
  amountCents, currency, memo, createdAt. (Money ledger, append-only.)
- `Conversation` - participantAId, participantBId, orderId?, lastMessageAt.
- `Message` - conversationId, senderId, body(masked), rawHadContact(bool), attachments[], readAt.
- `Meeting` - buyerId, sellerId, scheduledAt, durationMins, roomId?, joinUrl?,
  purpose(`VERIFICATION|BRIEFING|GENERAL`), status(`SCHEDULED|LIVE|COMPLETED|CANCELLED`),
  socialAccountId?(for verification upgrades).
- `AvailabilitySlot` - sellerId, weekday, startMin, endMin (for scheduling).
- `Review` - orderId(1:1), authorId, targetId, gigId, rating, comment, createdAt.
- `PointsLedger` - userId, delta, balanceAfter, reason(`PURCHASE|REFERRAL_REWARD|AI_USAGE|BOOST_SPEND|ADMIN_ADJUST|SIGNUP_BONUS`), refId?, memo, createdAt.
- `Referral` - referrerId, referredUserId?, code, status(`PENDING|QUALIFIED|REWARDED`),
  rewardPoints, rewardGrantedAt?.
- `Boost` - gigId, slot, startsAt, endsAt, pointsSpent, status(`SCHEDULED|ACTIVE|EXPIRED|CANCELLED`).
- `GigEmbedding` - gigId(1:1), vector(Float[] dev / pgvector prod), model, updatedAt.
- `AiUsage` - userId, feature, tokensUsed, pointsCharged, createdAt.
- `AiQuota` - userId, periodYYYYMM, freeUsed (per-feature counts json).
- `Notification` - userId, kind, title, body, href?, readAt, createdAt.

Indexes on every FK, `Gig(status, category, platform)`, `Order(buyerId|sellerId, status)`,
`Message(conversationId, createdAt)`, unique on `User.email`, `Gig.slug`, `Order.orderNumber`,
`Referral.code`, `Review.orderId`.

Seed: 1 admin, 8 sellers (mixed tiers/platforms, cricket-heavy), 25 gigs (75 packages),
4 buyers, ~10 orders across every status, reviews, conversations+messages, referrals,
boosts, points history, gig embeddings.

---

## 4. Folder structure

```
creatorhub/
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts
├─ src/
│  ├─ app/
│  │  ├─ (marketing)/            # landing, how-it-works, pricing
│  │  ├─ (auth)/                 # login, register, forgot/reset, oauth callback
│  │  ├─ (app)/                  # authed: explore, gig/[slug], creators, dashboard, orders, messages, meetings, points, referrals
│  │  ├─ admin/                  # admin console
│  │  ├─ api/                    # route handlers (REST) + webhooks
│  │  ├─ layout.tsx  globals.css  not-found.tsx  error.tsx
│  ├─ components/
│  │  ├─ ui/                     # primitives: button, card, input, badge, dialog, ...
│  │  ├─ marketing/  gig/  order/  chat/  dashboard/  admin/  verification/
│  ├─ lib/
│  │  ├─ domain/                 # PURE logic + co-located *.test.ts
│  │  ├─ services/               # orchestration
│  │  ├─ adapters/               # payments/ ai/ upload/ video/ realtime/ email/ vector/
│  │  ├─ auth/                   # jwt, password, session, rbac, google-oauth
│  │  ├─ validation/             # zod schemas
│  │  ├─ db.ts  env.ts  money.ts  utils.ts  config.ts
│  ├─ server/                    # api-response, errors, rate-limit, with-auth
│  ├─ hooks/  types/
├─ tests/
│  ├─ integration/               # route handler + service tests
│  └─ e2e/                       # Playwright happy paths
├─ scripts/                      # dev-db (local pg cluster), check, etc.
├─ docker-compose.yml            # pgvector/pgvector:pg16 (canonical dev DB)
├─ .env.example  README.md  PLAN.md  PROGRESS.md  DECISIONS.md
└─ package.json  tsconfig.json  vitest.config.ts  playwright.config.ts  ...
```

---

## 5. API surface (route handlers under `src/app/api`)

```
POST   /api/auth/register            email/password signup (+ optional referral code)
POST   /api/auth/login               credentials → access+refresh cookies
POST   /api/auth/refresh             rotate access token
POST   /api/auth/logout
POST   /api/auth/forgot-password     (mock email) issue reset token
POST   /api/auth/reset-password
GET    /api/auth/google              start Google OAuth (adapter)
GET    /api/auth/google/callback     exchange code → upsert user → session
GET    /api/auth/me                  current session

POST   /api/seller/apply             submit/seller application (multi-step persisted)
GET    /api/seller/me                seller profile
POST   /api/seller/social            add social account (claimed)
POST   /api/verification/youtube/start    Google/YouTube OAuth scope grant (adapter)
POST   /api/verification/youtube/callback pull real metrics → API_VERIFIED
POST   /api/verification/public-check     public follower cross-check
POST   /api/verification/screenshot       upload proof

GET    /api/gigs                      list/search (filters, sort, boost-aware)
POST   /api/gigs                      create (draft → pending)
GET    /api/gigs/:slug                detail
PATCH  /api/gigs/:id                  update / submit / pause
GET    /api/creators                  list creators
GET    /api/creators/:id              public profile

POST   /api/orders                    create from gig+package → checkout
GET    /api/orders                    my orders (role-scoped)
GET    /api/orders/:id
POST   /api/orders/:id/requirements   buyer submits requirements
POST   /api/orders/:id/deliver        seller delivers
POST   /api/orders/:id/accept         buyer accepts → release escrow
POST   /api/orders/:id/revision       buyer requests revision
POST   /api/orders/:id/cancel
POST   /api/orders/:id/dispute

POST   /api/payments/checkout         provider-agnostic checkout session
POST   /api/payments/webhook/:provider  verified, idempotent webhook sink
GET    /api/payments/:id/status

GET    /api/conversations             my conversations
GET    /api/conversations/:id/messages
POST   /api/conversations/:id/messages (contact-masked)
GET    /api/realtime/stream           SSE channel (dev realtime)

POST   /api/meetings                  schedule
GET    /api/meetings                  list
POST   /api/meetings/:id/join         get room/join url (adapter)
POST   /api/meetings/:id/complete     verification screen-share → LIVE_VERIFIED

POST   /api/reviews                   create after completed order
GET    /api/reviews?gigId=|creatorId=

POST   /api/points/purchase           buy points (payment adapter)
GET    /api/points                    balance + ledger
GET    /api/referrals                  my code + stats
POST   /api/referrals/claim           attach code at signup (handled in register)

POST   /api/ai/match                   free: NL query → vector search → re-rank + explain
POST   /api/ai/campaign-plan           points-gated power feature
POST   /api/ai/brief                    points-gated
POST   /api/ai/outreach                 points-gated
GET    /api/ai/quota                    free quota status

POST   /api/boosts                     buy a promoted slot (points)
GET    /api/boosts                     my boosts

# Admin
GET    /api/admin/seller-applications  + POST .../:id/approve|reject
GET    /api/admin/gigs                 + POST .../:id/approve|deny
GET    /api/admin/users                + POST .../:id/deactivate
GET    /api/admin/orders  /disputes    + POST resolve
POST   /api/admin/points/adjust        audited manual adjustment
GET    /api/admin/analytics            GMV, revenue, growth, verification mix, points econ
```

Every handler: Zod-validate input → auth/role guard → service call → typed envelope
`{ ok: true, data } | { ok: false, error: { code, message, details? } }`. Rate-limited where noted.

---

## 6. pgvector strategy

The spec mandates pgvector. We honor it as the **production** vector backend while keeping the
app runnable without it (Docker/pgvector not always present locally):

- `VectorStore` adapter with `upsert(gigId, vector)` and `search(queryVector, k, filters)`.
- **`PgVectorStore`** (prod, `VECTOR_BACKEND=pgvector`): `vector(1536)` column + `ivfflat`
  index, raw `<=>` cosine queries via Prisma `$queryRaw`.
- **`MemoryVectorStore`** (dev default, `VECTOR_BACKEND=memory`): embeddings stored in the
  `GigEmbedding.vector Float[]` column; cosine similarity computed in app (pure, tested).
- AI matching pipeline is identical for both: embed query → `VectorStore.search` top-K →
  LLM parses intent + re-ranks + explains. The pipeline never dumps all gigs into a prompt.

`README.md` documents enabling pgvector for production. `docker-compose.yml` ships the
`pgvector/pgvector:pg16` image so the canonical dev DB has pgvector available too.

---

## 7. Cross-cutting concerns

- **Money:** `Money` = `{ cents: int, currency }`. Commission via integer basis points
  (`PLATFORM_COMMISSION_BPS`, default 1500 = 15%). All math in `domain/money.ts`, tested for
  rounding/exactness.
- **Auth/RBAC:** access JWT (15m) + refresh JWT (30d, rotated), httpOnly cookies. `withAuth`
  / `withRole` wrappers guard every protected handler; middleware gates page routes.
- **Validation:** Zod everywhere; never trust client. Shared schemas in `lib/validation`.
- **Security:** signed+idempotent webhooks; rate limiting on auth/ai/webhook; no raw SQL
  string concat; CSRF-safe (same-site cookies + origin checks on mutations); XSS-safe
  (no `dangerouslySetInnerHTML` on user data); secrets only via env.
- **Errors/UX:** consistent error envelope; every async UI surface has loading skeleton,
  empty state, error state, success toast.
- **Idempotency:** webhook events keyed by provider event id; order state transitions guarded
  by the domain state machine (illegal transitions throw typed errors).

---

## 8. Phase task breakdown

### Phase 0 - Foundation
- [ ] Scaffold Next.js 15 + TS strict + Tailwind + ESLint/Prettier + Vitest/Playwright
- [ ] env loader (`lib/env.ts`) + `.env.example`
- [ ] Prisma schema (all models) + local dev DB + initial migration
- [ ] UI primitives (button, card, input, textarea, select, badge, dialog, toast, tabs, avatar, skeleton, etc.) + design tokens
- [ ] App shell: marketing header/footer, app sidebar, theme

### Phase 1 - Core loop
- [ ] Domain: money/commission, escrow state machine, points ledger, verification tiers, contact masking (+ tests)
- [ ] Auth: register/login/refresh/logout/reset, Google OAuth adapter, RBAC guards
- [ ] Seller onboarding multi-step + KYC uploads (upload adapter)
- [ ] Verification: YouTube API-verify (adapter), public count cross-check, screenshots, tier badges
- [ ] Gig creation wizard (6 steps) → pending moderation
- [ ] Discovery: landing, explore w/ filters, gig detail, creator profile
- [ ] Orders + escrow: checkout (payment adapter) → escrow → requirements → deliver → accept/revision → release; dispute → admin
- [ ] Chat: realtime adapter + persistence + contact masking
- [ ] Reviews & ratings
- [ ] Admin basics: approve sellers, moderate gigs, manage users, view orders
- [ ] Buyer & seller dashboards
- [ ] Integration tests (auth, order lifecycle) + E2E happy path

### Phase 2 - Growth, collaboration, AI matching
- [ ] Referrals: codes/links, reward-after-first-transaction, dashboard (+ tests)
- [ ] Points: purchase (payment adapter), ledger, balance/history, admin adjust
- [ ] Video meetings + scheduling (adapter); verification screen-share → LIVE_VERIFIED
- [ ] AI matching: embeddings → pgvector/memory search → LLM re-rank + explain; free for users
- [ ] Tests for referral rewards, points, vector ranking

### Phase 3 - Monetization extras
- [ ] Gig boosts: spend points → promoted slots w/ relevance floor; scheduling/expiry (+ tests)
- [ ] AI power features (points-gated) + free monthly quota tracking in AiUsage
- [ ] Admin analytics dashboard (Recharts): GMV, revenue, growth, verification mix, points econ, boost revenue

### Closeout
- [ ] Full lint + type-check + test pass
- [ ] Seed verified end-to-end; manual smoke of the core loop
- [ ] README go-live checklist; final PROGRESS + DECISIONS summary
```
