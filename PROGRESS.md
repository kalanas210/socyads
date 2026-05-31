# Progress

Legend: ✅ done · 🚧 in progress · ⬜ not started · 🔌 mocked (adapter, real impl pending creds)

_Last updated: 2026-05-31 — planning complete, scaffolding next._

## Phase 0 — Foundation
- 🚧 Scaffold Next.js 15 + TS strict + Tailwind + tooling
- ⬜ env loader + `.env.example`
- ⬜ Prisma schema + dev DB + initial migration
- ⬜ UI primitives + design tokens
- ⬜ App shell (marketing + app + admin)

## Phase 1 — Core loop
- ⬜ Domain: money/commission, escrow SM, points ledger, verification, masking (+tests)
- ⬜ Auth (register/login/refresh/logout/reset, Google OAuth 🔌, RBAC)
- ⬜ Seller onboarding + KYC (upload 🔌)
- ⬜ Verification (YouTube API 🔌, public cross-check, screenshots, badges)
- ⬜ Gig wizard → moderation
- ⬜ Discovery (landing, explore, gig detail, creator profile)
- ⬜ Orders + escrow (payments 🔌) + dispute
- ⬜ Chat (realtime 🔌, masking)
- ⬜ Reviews
- ⬜ Admin basics
- ⬜ Dashboards
- ⬜ Integration + E2E tests

## Phase 2 — Growth + AI matching
- ⬜ Referrals (reward-after-first-tx)
- ⬜ Points (purchase 🔌, ledger, admin adjust)
- ⬜ Video + scheduling (video 🔌) → LIVE_VERIFIED upgrade
- ⬜ AI matching (embeddings 🔌, vector search, re-rank/explain)

## Phase 3 — Monetization
- ⬜ Gig boosts (relevance floor, scheduling/expiry)
- ⬜ AI power features (points-gated) + free quota
- ⬜ Admin analytics (Recharts)

## Closeout
- ⬜ Lint + type-check + tests all green
- ⬜ Seed + end-to-end smoke
- ⬜ README go-live checklist + final summary

## What is mocked (and why)
External integrations run via dev adapters until real credentials are supplied. See README
"Go-live checklist" and `DECISIONS.md` D-003. Mocked surfaces: payments (PayHere, WEBXPAY,
Coinbase Commerce, Binance Pay, CoinPayments), AI (OpenAI), uploads (S3), video (LiveKit),
realtime, email, and the pgvector backend (in-app cosine fallback in dev).
