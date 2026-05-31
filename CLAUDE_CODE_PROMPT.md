# Build Prompt — "CreatorHub" Influencer Marketing Marketplace (Production-Grade)

You are a **senior full-stack engineer and product architect**. Your job is to design, plan, and build a **complete, production-grade, bug-free influencer marketing marketplace** from scratch, end to end, with a polished, modern UI on par with Fiverr/Upwork. Build the entire thing across all three phases described below.

Work **fully autonomously**. Do not ask me clarifying questions. Make every reasonable product and technical decision yourself, document your assumptions, and keep going until everything is complete. Take however long you need — prioritize correctness, completeness, and quality over speed. When you finish a piece, test it, fix it, and move on. The end state must be a clean, well-architected codebase that runs locally with mock/stubbed external services and is ready to go live once real credentials are supplied.

---

## 0. How to work (read this first)

1. **Plan before coding.** Before writing any code, create `PLAN.md` containing: the full architecture, the complete data model, the folder structure, the API surface, and a phase-by-phase task breakdown with checkboxes. Then create `PROGRESS.md` and keep it updated as you complete tasks.
2. **Record decisions.** Keep `DECISIONS.md` where you log every assumption and architectural choice you make (and why). This replaces asking me questions.
3. **Build in order, phase by phase.** Finish Phase 1 to a working, tested state before starting Phase 2; finish Phase 2 before Phase 3. Do not leave half-built features behind you.
4. **Never block on secrets.** Anything that needs a real API key, merchant account, or third-party credential must be implemented behind an **adapter interface with a working mock/dev implementation**, driven by environment variables. Create a complete `.env.example` and document exactly which real keys are needed and where to get them in `README.md`. The app must run fully in local/dev mode with mocks and no real keys.
5. **Quality bar.** Strict TypeScript (no `any` unless unavoidable and commented), input validation on every endpoint, proper error handling, loading/empty/error states in the UI, and automated tests. Run the linter and type-checker and fix all issues. The build must pass with zero type errors and zero lint errors.
6. **Testing.** Write unit tests for business logic (escrow state machine, points ledger, commission math, verification tiers, referral rewards), integration tests for the critical API routes, and at least a few end-to-end happy-path tests (signup → create gig → order → deliver → review). All tests must pass.
7. **Commits.** Make small, logical commits with clear messages as you progress through each phase.
8. **Definition of done:** all three phases implemented, all tests green, lint/type-check clean, the app boots and is fully usable locally with seeded demo data, and `README.md` documents setup + the path to production. Provide a final summary of what was built, what is mocked, and the exact steps I must take to go live.

---

## 1. Product overview

**CreatorHub** is a two-sided marketplace that connects **businesses/brands (buyers)** with **social media creators/influencers (sellers)** for sponsored content, ads, and product reviews. It is gig-based, like Fiverr, but specialized for influencer marketing. The initial niche focus is **cricket / sports creators**, but the platform must support creators of any category.

The core value is **trust**: businesses can find creators whose audience numbers are genuinely verified, pay safely through escrow, and manage the whole engagement in one place. Creators get a steady, professional channel for finding sponsors and getting paid reliably.

**Three roles:**
- **Buyer (business/brand):** discovers creators, places orders, pays, communicates, schedules meetings, reviews delivered work.
- **Seller (creator):** applies and gets verified, lists gigs with tiered packages, fulfills orders, builds a profile and ratings.
- **Admin:** approves seller applications, moderates gigs, resolves disputes, manages users, and monitors platform analytics.

---

## 2. Tech stack (use exactly this)

- **Framework:** Next.js 15 (App Router, Server Components, Route Handlers), React 19, TypeScript 5.
- **Styling/UI:** Tailwind CSS, with **shadcn/ui** + Radix primitives for accessible components. Use `lucide-react` for icons. Smooth, tasteful animations (Framer Motion / `motion`).
- **Database:** **PostgreSQL** with the **pgvector** extension (used for AI gig matching). Use **Prisma** as the ORM (preferred) or Drizzle — pick one and stay consistent. Provide migrations and a seed script with realistic demo data.
- **Auth:** Custom **JWT-based authentication** (access + refresh tokens) with **email/password** (hash with argon2 or bcrypt) **and Google OAuth 2.0 sign-in**. **Do NOT use Clerk.** You may use Auth.js (NextAuth v5) configured with the Credentials + Google providers and the **JWT session strategy**, or a lightweight custom implementation using `jose`. Role-based access control enforced both server-side (route handlers/middleware) and in the UI.
- **Payments:** Build a **unified payment abstraction** (a `PaymentProvider` interface with `createCheckout`, `verifyWebhook`, `getStatus`, and `payout` where supported) and implement adapters for: **PayHere**, **WEBXPAY** (Sri Lankan card/local gateways, hosted-checkout + webhook), **Coinbase Commerce**, **Binance Pay**, and **CoinPayments** (crypto, hosted-checkout/IPN + webhook). All adapters must have mock implementations for dev. Webhook routes must verify signatures.
- **AI:** OpenAI API (chat + embeddings) behind an adapter with a deterministic mock for dev. Embeddings stored in pgvector.
- **Realtime chat:** WebSocket/SSE (e.g. a lightweight socket layer or Pusher-compatible adapter, mocked in dev). Messages persisted in Postgres.
- **Video meetings:** integrate an embeddable video SDK behind an adapter — default to **LiveKit** (open-source) or **Daily**/**Jitsi**. Mock in dev.
- **Scheduling:** meeting scheduling with availability + booking (build custom, or integrate a **Cal.com**-style embed behind an adapter).
- **File uploads:** an `UploadProvider` adapter (S3-compatible / UploadThing-style) with a local-disk mock in dev. Used for portfolios, gig media, verification screenshots, and delivery files.
- **Validation:** Zod schemas shared between client and server. **Forms:** React Hook Form + Zod.
- **Tooling:** ESLint, Prettier, Vitest/Jest for unit+integration, Playwright for E2E. pnpm.

If any library choice is ambiguous, pick the most popular, well-maintained, production-proven option and record it in `DECISIONS.md`.

---

## 3. Data model (design fully; this is the minimum)

Design normalized Postgres tables with proper relations, indexes, and constraints. At minimum:

- **User** — id, email, passwordHash (nullable for OAuth-only), googleId (nullable), name, avatar, role (`buyer` | `seller` | `admin`), isActive, createdAt.
- **SellerProfile** — userId, professionalTitle, bio, location, skills[], categories[], socialAccounts (per-platform handle/URL/claimed-follower-count), portfolioItems[], rating, totalEarnings, applicationStatus (`pending` | `approved` | `rejected`), kyc (idDocUrl, addressProofUrl, status).
- **SocialAccount / VerificationRecord** — per creator per platform (`youtube` | `facebook` | `tiktok` | `instagram`), verificationTier (`api_verified` | `live_verified` | `self_reported`), verifiedMetrics (subscribers/followers, views, engagement), proof (oauth tokens ref / screenshot urls / meeting ref), publicCountCheck result, verifiedAt.
- **Gig** — sellerId, title, category, subcategory, tags[], platform, description, requirements, packages (basic/standard/premium: price, deliveryDays, revisions, features[]), media (images[], video), status (`draft` | `pending` | `active` | `paused` | `denied`), metrics (views, clicks, orders, rating, reviewCount), boost info.
- **Order** — orderNumber, gigId, packageType, buyerId, sellerId, requirements, status (`pending_requirements` | `in_progress` | `delivered` | `revision_requested` | `completed` | `cancelled` | `disputed`), paymentStatus (`unpaid` | `escrow_held` | `released` | `refunded`), amount, commissionAmount, deliveryFiles[], revisionRequests[], timestamps.
- **EscrowTransaction / Payment** — orderId, provider, providerRef, amount, currency, state machine fields, payoutRef, ledger entries.
- **Message** — conversationId, orderId (nullable), senderId, body (with contact-info masking applied), attachments, readAt.
- **Conversation** — participants, lastMessageAt.
- **Meeting** — buyerId, sellerId, scheduledAt, duration, joinUrl/roomId (from video adapter), purpose (`verification` | `briefing` | `general`), status.
- **Review** — orderId, authorId, targetId, rating, comment, createdAt.
- **PointsLedger** — userId, delta, balanceAfter, reason (`purchase` | `referral_reward` | `ai_usage` | `boost_spend` | `admin_adjust`), refId. **Points are spend-only / closed-loop — no cash-out.**
- **Referral** — referrerId, referredUserId, status, rewardGrantedAt (reward only granted after the referred user completes their first transaction).
- **Boost** — gigId, slot, startsAt, endsAt, pointsSpent, status.
- **AiUsage** — userId, feature, tokensUsed, pointsCharged, createdAt; plus per-user free-quota tracking.

Add any supporting tables you need. Provide a seed with: 1 admin, ~8 sellers (mix of verification tiers and platforms), ~25 gigs, a few buyers, sample orders in various states, reviews, and messages.

---

## 4. Features by phase (build ALL phases)

### Phase 1 — Core loop (must be rock-solid)
The marketplace must function end to end and generate revenue via commission.

- **Auth:** email/password + Google sign-in, JWT sessions, refresh, logout, password reset (mock email), role-based guards.
- **Seller onboarding:** multi-step application (personal info → professional profile + social accounts → portfolio uploads → KYC: ID + address proof). Submits for admin approval.
- **Creator verification (critical trust feature):**
  - **YouTube:** creator connects via Google OAuth (extend the existing Google login scopes to YouTube read-only) → platform pulls **real** subscriber count, views, watch time, demographics via the YouTube API → mark as **API-verified**. Also accept screenshots as supplementary.
  - **Facebook / TikTok / Instagram:** screenshots at gig/profile creation **plus** a **public follower-count cross-check** (fetch the public profile and compare to the claimed number to catch gross fakes) → mark as **live-verified** once additionally confirmed via meeting screen-share (see Phase 2 video). Until then, **self-reported**.
  - **Verification tiers shown as badges to buyers:** `API-verified` (green), `Live-verified` (amber), `Self-reported` (grey). Always display *how* each stat was verified — transparency is a feature, not a flaw.
- **Gig creation wizard (6 steps):** overview (title/category/platform) → pricing (basic/standard/premium) → description + requirements → media → extras & FAQs → publish. Goes to `pending` for admin moderation.
- **Discovery:** home page (hero, stats, featured gigs, top creators, categories, how-it-works), explore/browse with filters (category, platform, price, verification tier, rating), gig detail page, public creator profile page.
- **Orders + escrow:** buyer selects a package → checkout via a payment provider → funds enter **escrow_held** → order created → buyer submits requirements → seller delivers → buyer accepts (or requests revision) → on acceptance, funds **released** to seller minus **platform commission**; on dispute, route to admin. Implement this as a clean, well-tested **state machine** plus a points/money **ledger**. (Note: real payouts to sellers may require gateway payout APIs or manual processing — model the payout step and document the real-world requirement.)
- **Chat:** real-time buyer↔seller messaging, persisted, with **contact-info masking** (auto-redact phone numbers/emails in message bodies to reduce off-platform leakage, Fiverr-style).
- **Reviews & ratings** after completed orders.
- **Admin (basic):** approve/reject seller applications, moderate gigs, manage/deactivate users, view orders.
- **Buyer & seller dashboards:** orders, stats, earnings, favorites.

### Phase 2 — Growth + collaboration + AI matching
- **Referral program:** unique referral links/codes; reward (points) granted **only after the referred user completes their first transaction** (anti-fraud); referral tracking dashboard.
- **Points system:** closed-loop virtual currency. Buy with money (via the payment adapters), earn via referrals, **spend-only (no cash-out)**. Full ledger with balance and history. Admin can adjust with audit trail.
- **Video meetings + scheduling:** schedule and join in-platform video calls (verification screen-shares, briefings, general). Use the video SDK adapter + scheduling. Completing a verification screen-share for FB/TikTok/IG upgrades that platform's badge to **live-verified**.
- **AI gig matching (architecture matters):** a buyer describes their need in natural language → the system returns the best-matched gigs. **Do not dump all gigs into an LLM prompt.** Instead:
  1. Store gig embeddings (title, description, tags, platform, category) in **pgvector**.
  2. Embed the buyer's query; run **vector similarity search** to get top candidates.
  3. Use the LLM only to **parse intent** (budget, platform, niche, deliverable type), **re-rank** candidates, and write a friendly explanation of the matches.
  Keep basic AI matching **free/generous** for registered users — it feeds the core loop.

### Phase 3 — Monetization extras (revenue beyond commission)
- **Gig boosts:** sellers spend points (or money) to promote gigs into a **limited, clearly-labeled "Promoted" slot** set. Boosted gigs must still respect a relevance/quality floor so search quality isn't degraded. Boost scheduling + expiry.
- **AI power features (points-gated):** beyond the free basic matching, charge points for premium tools — advanced AI campaign planning, bulk creator outreach, AI-drafted briefs, and deeper analytics. Enforce a **free monthly quota per registered user**, then require points. Track usage in `AiUsage`.
- **Advanced admin analytics:** revenue, GMV, user growth, gig status distribution, creator-verification breakdown, points economy health, boost revenue, configurable time ranges, charts (Recharts).

---

## 5. UI / UX requirements

- **Quality target:** clean, modern, trustworthy, on par with Fiverr/Upwork. Cohesive design system (consistent spacing, typography scale, color tokens, rounded cards, subtle shadows). Fully **responsive** (mobile-first) and **accessible** (semantic HTML, keyboard nav, ARIA, sufficient contrast).
- Polished states everywhere: **loading skeletons, empty states, error states, success toasts.** No raw JSON or unstyled error pages.
- Verification badges are visually prominent and consistent across gig cards, profiles, and search.
- Smooth micro-interactions and transitions; avoid generic/AI-looking layouts — make it feel like a real, designed product.
- Include a simple, attractive landing/marketing home page that sells the value proposition.

---

## 6. Security & correctness (non-negotiable)

- Validate and sanitize all inputs with Zod; never trust client data.
- Enforce auth + role checks on every protected route handler; never rely on UI hiding alone.
- Verify all webhook signatures (payments); make webhook handlers idempotent.
- Protect the escrow/points/commission logic with thorough tests; money math must be exact (use integer minor units, no floats for currency).
- Rate-limit auth, AI, and webhook endpoints.
- Store secrets only in env vars; never commit secrets; provide `.env.example`.
- Handle errors gracefully with a consistent error response shape and user-friendly messages.
- Prevent common web vulns (XSS, CSRF where relevant, SQL injection — use the ORM, no raw string SQL).

---

## 7. Deliverables

1. A complete, organized monorepo/app with the structure documented in `PLAN.md`.
2. `README.md` — full local setup, env configuration, how to run, how to seed, how to test, and **a precise checklist of exactly what I must provide to go live** (Postgres instance, Google OAuth credentials + YouTube API access, PayHere & WEBXPAY merchant accounts, Coinbase Commerce / Binance Pay / CoinPayments keys, video SDK keys, OpenAI key, file storage). Note that account creation and credential provisioning are my responsibility, not yours.
3. `.env.example` covering every variable.
4. Database migrations + seed script with rich demo data.
5. Passing test suite (unit + integration + a few E2E), clean lint and type-check.
6. `DECISIONS.md` and a final `PROGRESS.md` summary listing what is fully implemented, what is mocked/stubbed and why, and the remaining real-world steps to production.

---

**Begin by writing `PLAN.md`. Then build Phase 1 → Phase 2 → Phase 3, testing as you go. Do not stop until all phases are complete, all tests pass, and the app runs cleanly end to end in local/dev mode. Do not ask me questions — decide, document, and build.**
