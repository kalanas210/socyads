# Decisions & Assumptions Log

Every non-trivial product/technical decision made autonomously (in lieu of asking), with
rationale. Newest decisions appended at the bottom of each section.

## Architecture

- **D-001 - Modular monolith, not a monorepo.** One Next.js app with strict internal layering
  (`domain` / `adapters` / `services` / `app`). A monorepo's package boundaries add tooling
  ceremony and more moving parts to keep green, with no benefit for a single cohesive product.
- **D-002 - Pure domain core.** All money/escrow/points/verification/referral/masking logic is
  implemented as pure functions with no I/O, so the "bug-free, well-tested" mandate is met with
  fast, deterministic unit tests independent of DB or network.
- **D-003 - Adapter pattern for every external service.** Payments, AI, uploads, video,
  realtime, email, and vector search each sit behind an interface with a dev **mock** and a real
  implementation chosen by env var. The app never imports a vendor SDK outside its adapter. This
  is what makes "never block on secrets / runs fully in dev" true.

## Stack choices

- **D-010 - Next.js 15 + React 19 as specified.** Registry currently offers Next 16, but the
  spec pins Next 15 / React 19; we follow the spec and pin `next@^15`.
- **D-011 - Tailwind CSS v3.4 (not v4).** v3.4 is the battle-tested target for the shadcn/ui
  pattern and avoids v4 CSS-first migration friction. Stability is prioritized given the
  "zero lint/type errors, must build cleanly" bar.
- **D-012 - Hand-rolled shadcn/ui-style primitives instead of the `shadcn` CLI.** The CLI is
  interactive and network-dependent; the components are just Radix + `cva` + Tailwind. Hand-
  authoring a focused set gives full control and a guaranteed-clean build.
- **D-013 - Custom JWT auth with `jose`, not Auth.js.** The spec allows either; custom gives a
  fully testable access+refresh token flow and explicit RBAC, and keeps Clerk out (as required).
- **D-014 - `bcryptjs` (pure JS), not `argon2`.** `argon2` needs native bindings that frequently
  fail to build on Windows. `bcryptjs` is pure JS, cross-platform, and explicitly allowed by the
  spec ("argon2 or bcrypt"). Production can swap to argon2 via the same `hashPassword` interface.
  Cost factor 12.
- **D-015 - Prisma 6 ORM.** Spec's preferred option; great DX, typed client, migrations, no raw
  string SQL (SQLi-safe). Raw `$queryRaw` (parameterized) used only for pgvector cosine queries.

## Database & pgvector

- **D-020 - PostgreSQL as the only DB (dev and prod).** The schema relies on Postgres arrays and
  enums; using SQLite in dev would fork the schema. We keep one provider.
- **D-021 - Canonical dev DB = `docker compose up` with `pgvector/pgvector:pg16`.** Gives
  Postgres + pgvector out of the box and matches the spec.
- **D-022 - pgvector is a production optimization behind `VectorStore`, with an in-app cosine
  fallback (`MemoryVectorStore`) as the dev default.** pgvector is non-trivial to install on a
  bare PG18/Windows host and Docker isn't always running. The AI-matching *architecture*
  (embed → top-K vector search → LLM re-rank/explain, never "all gigs into the prompt") is
  identical for both backends and fully tested with the in-app cosine implementation. Set
  `VECTOR_BACKEND=pgvector` in production.
- **D-023 - Local verification cluster.** This dev machine already runs PostgreSQL 18 on
  port 5433 (scram auth, unknown superuser password) and Docker Desktop's daemon is stopped.
  To verify the app end-to-end without the user's credentials or Docker, the build provisions a
  dedicated, throwaway PG cluster via the installed `initdb`/`pg_ctl` (trust auth, port 5544,
  db `creatorhub`) under `.localdb/` (git-ignored). `scripts/dev-db.*` manage it. This is a
  local convenience only; the documented path for users remains docker-compose.
- **D-024 - Migrated to MySQL 8 (supersedes D-020..D-023).** The datasource provider is now
  `mysql` and the canonical dev DB is Docker `mysql:8.4` mapped to host port **3307** (3306 is
  often taken by a native MySQL). Because Prisma + MySQL has no scalar-list type, the former
  `String[]`/`Float[]` columns (gig images/tags, profile skills/categories, package features,
  delivery files, proof screenshots, processed event ids, message attachments, and the embedding
  `vector`) are now `Json`; reads coerce them back to typed arrays via `strArray`/`numArray` in
  `src/lib/json.ts` (writes are unchanged since Prisma accepts JS arrays as Json input). Long
  free-text fields use `@db.Text`; fields that need an empty-string default use a wide
  `@db.VarChar` (MySQL cannot default a TEXT column). `mode: 'insensitive'` was removed (MySQL
  collations are case-insensitive) and tag search uses Prisma's `array_contains`. The pgvector
  backend is retired; cosine top-K runs in-app only. The old Postgres `dev-db.ps1` cluster manager
  now wraps `docker compose` for MySQL.
- **D-025 - Dark-editorial visual system.** Replaced the indigo/violet ("AI purple") theme with a
  dark-first, warm-amber editorial system: canvas `#0B0B0C`, warm off-white text, a single amber
  accent, Fraunces (display) + Inter Tight (sans). No AI gradients, glassmorphism, mesh/blobs, or
  centered hero clichés; hairline dividers, restrained motion (`components/motion/reveal`), and a
  dismissible news bar. The em dash character is banned project-wide.

## Product decisions

- **D-030 - Platform commission = 15% (1500 bps), configurable via `PLATFORM_COMMISSION_BPS`.**
  Between Fiverr's historical 20% seller cut and gentler marketplace rates; charged to the seller
  on escrow release (buyer pays gig price; seller receives price − commission).
- **D-031 - Currency: USD default**, modeled per-order so other currencies (e.g., LKR for
  PayHere/WEBXPAY) work. All amounts are integer minor units (cents). No floats for money.
- **D-032 - Points economy.** Closed-loop, spend-only, never cashable. 1 USD = 100 points on
  purchase (`POINTS_PER_USD=100`). Signup bonus 50 pts; referral reward 500 pts to referrer
  (granted only after referred user's first completed order); AI power features and boosts spend
  points. Admin can adjust with an audited ledger entry.
- **D-033 - Free AI quota.** Basic NL gig matching is always free for registered users. Power
  features (campaign plan, brief, outreach, deep analytics) get a free monthly quota
  (`AI_FREE_MONTHLY_QUOTA=10` combined), then cost points per use.
- **D-034 - Verification tiers.**
  - `API_VERIFIED` (green): metrics pulled live from the platform API (YouTube via Google OAuth).
  - `LIVE_VERIFIED` (amber): claimed metrics confirmed in a meeting screen-share AND passing the
    public follower cross-check (within tolerance).
  - `SELF_REPORTED` (grey): screenshots only / unconfirmed. Every stat shows *how* it was verified.
  - Public cross-check tolerance: claimed within ±35% of fetched public count passes the gross-fake
    screen (`VERIFY_PUBLIC_TOLERANCE_PCT=35`); larger gaps flag the account.
- **D-035 - Contact masking.** Emails, phone numbers, and URLs/social handles in chat are
  auto-redacted Fiverr-style to reduce off-platform leakage; the original is never persisted in
  the message body (only a `rawHadContact` flag for moderation signal).
- **D-036 - Boost relevance floor.** A boosted gig only occupies a Promoted slot if its organic
  relevance to the query clears a floor (`BOOST_RELEVANCE_FLOOR=0.15` cosine / text score), so
  paid placement can't surface irrelevant gigs. Promoted slots are capped (default 3) and labeled.
- **D-037 - Order number format** `CH-YYYYMMDD-XXXXXX` (date + base32 random) for human-readable,
  collision-resistant references.

## Testing

- **D-040 - Vitest for unit+integration, Playwright for E2E.** Domain tests need no DB.
  Integration tests run against the dev Postgres cluster; they self-skip cleanly when no
  `DATABASE_URL` is reachable so `pnpm test` is always green in any environment.

## Feature-level decisions (Phase 1–3)

- **D-050 - Gig wizard "extras & FAQs" step → Review step.** The schema has no FAQ/extras tables;
  per-package `features[]` serve as extras, and the 6th wizard step is a Review/publish summary.
  Recorded rather than adding tables late in the build.
- **D-051 - Points purchase dev flow.** `Payment` is 1:1 with an `Order`, so points purchases
  don't create a Payment row. In dev the simulated mock gateway confirms and grants points
  directly; production should wire a verified provider webhook to call `grantPoints`. The
  spend-only invariant (no negative balance, no cash-out) is enforced regardless.
- **D-052 - WEBXPAY callback uses an HMAC stub.** Production WEBXPAY verifies the callback by
  RSA-decrypting the returned `payment` field with the merchant private key. The adapter is
  structurally complete; swap in real RSA verification with the merchant keys before go-live.
- **D-053 - Mock realtime = in-process SSE bus.** Single-node, perfect for dev; the SSE route
  subscribes to a global EventEmitter the mock provider publishes to. Pusher adapter for prod.
- **D-054 - Production secret guard skipped during `next build`.** `next build` runs with
  `NODE_ENV=production`; the strong-secret enforcement is gated on `NEXT_PHASE !==
  'phase-production-build'` so builds don't require real secrets while runtime still does.
- **D-055 - Seller payouts are modeled, not executed.** Escrow release credits the seller via the
  money ledger + `SellerProfile.totalEarnings`; an optional `PaymentProvider.payout` models the
  cash-out. Real payouts require each gateway's payout API or manual processing (documented).
- **D-057 - Local SVG placeholder images, not a remote service.** Demo covers are 8 local
  gradient SVGs in `public/img/covers/` (assigned deterministically); avatars render as styled
  initials (`AvatarFallback`). `images.unoptimized = true` so images serve instantly with no
  external dependency or optimizer round-trip. Production should swap in a real image source +
  re-enable optimization. (Replaced the earlier picsum/dicebear URLs, which were flaky.)
- **D-058 - `/how-it-works` + `/pricing` are real marketing pages.** They were linked from the
  header/footer/landing from the start; added as full pages (with `#trust`/`#support` anchors and
  config-driven pricing) so no navigation 404s.
- **D-056 - `strict: true` without `noUncheckedIndexedAccess`.** Meets the spec's "strict TS"
  bar (null-safety, no implicit any) while avoiding the high-churn `arr[0]!` noise across a large
  codebase; array access is written defensively where it matters.

