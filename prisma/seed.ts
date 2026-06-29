/* eslint-disable no-console */
/**
 * Seed: rich, deterministic demo data. Run with `pnpm db:seed`.
 * Standalone (no '@/' alias) so tsx runs it directly; pure helpers are inlined
 * and embeddings use the same feature-hash function as the dev AI mock.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import {
  PrismaClient,
  Role,
  Platform,
  VerificationTier,
  GigStatus,
  PackageTier,
  OrderStatus,
  PaymentStatus,
  PaymentState,
  LedgerKind,
  ApplicationStatus,
  KycStatus,
  ReferralStatus,
  BoostStatus,
  PointsReason,
  NotificationKind,
  MeetingPurpose,
  MeetingStatus,
} from '@prisma/client';
import type { User, SellerProfile } from '@prisma/client';

const db = new PrismaClient();
const DELIVERED_OR_DONE: OrderStatus[] = [OrderStatus.DELIVERED, OrderStatus.COMPLETED];
const EMBED_DIM = Number(process.env.EMBED_DIM ?? 1536);
const COMMISSION_BPS = Number(process.env.PLATFORM_COMMISSION_BPS ?? 1500);

// ── inlined pure helpers (mirror src/lib) ──
function fnv1a(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
function embed(text: string): number[] {
  const v = new Array<number>(EMBED_DIM).fill(0);
  for (const tok of text.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
    const idx = fnv1a(tok) % EMBED_DIM;
    v[idx] += fnv1a(tok + '#') % 2 === 0 ? 1 : -1;
  }
  const mag = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / mag);
}
function splitCommission(gross: number, bps: number) {
  const commission = Math.round((gross * bps) / 10_000);
  return { commission, net: gross - commission };
}
function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);
}
const ORDER_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
let orderSeq = 1000;
function orderNumber(): string {
  const d = new Date('2026-05-20T00:00:00Z');
  const stamp = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  let suffix = '';
  let n = orderSeq++;
  for (let i = 0; i < 6; i++) {
    suffix = ORDER_ALPHABET[n % 32] + suffix;
    n = Math.floor(n / 32) + 7;
  }
  return `CH-${stamp}-${suffix}`;
}
function img(seed: string, i: number): string {
  // Real demo photos via Lorem Picsum (deterministic by seed). Placeholder dummy
  // content to be replaced from the admin panel. next.config allows any https host.
  return `https://picsum.photos/seed/${encodeURIComponent(`${seed}-${i}`)}/1200/675`;
}
function avatar(name: string): string {
  // Real demo portrait via pravatar (deterministic by name). Replaceable later.
  return `https://i.pravatar.cc/300?u=${encodeURIComponent(name)}`;
}

interface SocialSpec {
  platform: Platform;
  handle: string;
  claimed: number;
  tier: VerificationTier;
}
interface GigSpec {
  title: string;
  category: string;
  subcategory?: string;
  platform: Platform;
  tags: string[];
  description: string;
  basePriceUsd: number;
  status?: GigStatus;
}
interface SellerSpec {
  name: string;
  email: string;
  title: string;
  bio: string;
  location: string;
  skills: string[];
  categories: string[];
  socials: SocialSpec[];
  gigs: GigSpec[];
}

const SELLERS: SellerSpec[] = [
  {
    name: 'Kasun Perera',
    email: 'kasun@creatorhub.dev',
    title: 'Cricket YouTuber & match analyst',
    bio: 'I break down cricket matches for 400k+ subscribers across Sri Lanka and the subcontinent. Sponsored integrations that feel native to my content.',
    location: 'Colombo, Sri Lanka',
    skills: ['Match analysis', 'Video editing', 'Live commentary', 'Brand integration'],
    categories: ['Cricket', 'Sports'],
    socials: [
      { platform: 'YOUTUBE', handle: '@KasunCricket', claimed: 428000, tier: 'API_VERIFIED' },
      { platform: 'INSTAGRAM', handle: '@kasun.cricket', claimed: 96000, tier: 'SELF_REPORTED' },
    ],
    gigs: [
      { title: 'I will create a sponsored cricket match analysis video', category: 'Cricket', subcategory: 'Match analysis', platform: 'YOUTUBE', tags: ['cricket', 'analysis', 'youtube', 'sponsorship'], description: 'A dedicated 10–15 minute match breakdown with your brand integrated naturally into the intro, mid-roll, and outro. Includes a pinned comment and end-screen CTA.', basePriceUsd: 220 },
      { title: 'I will feature your product in a cricket highlights reel', category: 'Cricket', subcategory: 'Highlights', platform: 'YOUTUBE', tags: ['cricket', 'highlights', 'product', 'review'], description: 'Your product woven into a fast-paced highlights reel reaching a highly engaged cricket audience. Great for apparel, gear, and apps.', basePriceUsd: 180 },
      { title: 'I will do a YouTube Shorts cricket promo for your brand', category: 'Cricket', subcategory: 'Shorts', platform: 'YOUTUBE', tags: ['cricket', 'shorts', 'promo'], description: 'Three vertical Shorts (under 60s) optimized for reach, each ending with your CTA. Ideal for launches.', basePriceUsd: 120 },
      { title: 'I will live-stream a cricket watch-along with your sponsorship', category: 'Cricket', subcategory: 'Livestream', platform: 'YOUTUBE', tags: ['cricket', 'livestream', 'watchalong'], description: 'A 2-hour sponsored watch-along with verbal shout-outs, overlay banners, and a giveaway segment.', basePriceUsd: 320 },
    ],
  },
  {
    name: 'Nimal Silva',
    email: 'nimal@creatorhub.dev',
    title: 'Cricket content creator',
    bio: 'Cricket reels, player edits, and match-day vlogs. Known for crisp edits and authentic fan energy.',
    location: 'Kandy, Sri Lanka',
    skills: ['Reels', 'Editing', 'Storytelling'],
    categories: ['Cricket', 'Sports'],
    socials: [
      { platform: 'YOUTUBE', handle: '@NimalCricketTV', claimed: 150000, tier: 'API_VERIFIED' },
      { platform: 'INSTAGRAM', handle: '@nimal.edits', claimed: 220000, tier: 'LIVE_VERIFIED' },
    ],
    gigs: [
      { title: 'I will make a cinematic cricket player edit with your brand', category: 'Cricket', subcategory: 'Edits', platform: 'INSTAGRAM', tags: ['cricket', 'edit', 'reel', 'cinematic'], description: 'A cinematic 30–45s reel featuring your brand alongside trending cricket moments. Trending audio, captions, and your CTA sticker.', basePriceUsd: 90 },
      { title: 'I will post a match-day vlog featuring your product', category: 'Cricket', subcategory: 'Vlog', platform: 'YOUTUBE', tags: ['cricket', 'vlog', 'matchday'], description: 'Take my audience to the stadium with your product in hand - authentic placement plus a dedicated talking segment.', basePriceUsd: 160 },
      { title: 'I will create 5 cricket meme reels promoting your app', category: 'Cricket', subcategory: 'Memes', platform: 'INSTAGRAM', tags: ['cricket', 'memes', 'reels', 'app'], description: 'Five witty cricket meme reels designed to go viral while subtly promoting your app or service.', basePriceUsd: 110 },
    ],
  },
  {
    name: 'Aisha Khan',
    email: 'aisha@creatorhub.dev',
    title: 'Lifestyle & sports-lifestyle creator',
    bio: 'Where sports culture meets lifestyle. Fashion, fan culture, and matchday styling for a fashion-forward audience.',
    location: 'Mumbai, India',
    skills: ['Styling', 'Photography', 'Reels'],
    categories: ['Lifestyle', 'Sports'],
    socials: [{ platform: 'INSTAGRAM', handle: '@aisha.styles', claimed: 310000, tier: 'LIVE_VERIFIED' }],
    gigs: [
      { title: 'I will style and promote your apparel in a matchday reel', category: 'Lifestyle', subcategory: 'Fashion', platform: 'INSTAGRAM', tags: ['lifestyle', 'fashion', 'matchday', 'apparel'], description: 'A polished matchday styling reel featuring your apparel, shot on location with professional lighting.', basePriceUsd: 140 },
      { title: 'I will do an Instagram story takeover for your brand', category: 'Lifestyle', subcategory: 'Stories', platform: 'INSTAGRAM', tags: ['lifestyle', 'stories', 'takeover'], description: 'A full-day story takeover (8–10 frames) with swipe-up links, polls, and authentic recommendations.', basePriceUsd: 95 },
      { title: 'I will create a lifestyle product photoshoot + reel', category: 'Lifestyle', subcategory: 'Photography', platform: 'INSTAGRAM', tags: ['lifestyle', 'photography', 'product'], description: 'Studio-quality product photos plus a companion reel. You receive 10 edited photos and one reel.', basePriceUsd: 200 },
    ],
  },
  {
    name: 'Ravi Sports',
    email: 'ravi@creatorhub.dev',
    title: 'TikTok cricket shorts creator',
    bio: 'Bite-sized cricket entertainment. Trick shots, reactions, and challenges for a Gen-Z sports crowd.',
    location: 'Delhi, India',
    skills: ['Short-form', 'Trends', 'Challenges'],
    categories: ['Cricket', 'Comedy'],
    socials: [{ platform: 'TIKTOK', handle: '@ravisports', claimed: 540000, tier: 'LIVE_VERIFIED' }],
    gigs: [
      { title: 'I will create a viral cricket challenge featuring your brand', category: 'Cricket', subcategory: 'Challenge', platform: 'TIKTOK', tags: ['cricket', 'tiktok', 'challenge', 'viral'], description: 'A branded cricket challenge designed for the For You page, with your hashtag and product front-and-center.', basePriceUsd: 130 },
      { title: 'I will do a cricket trick-shot ad for your product', category: 'Cricket', subcategory: 'Trick shots', platform: 'TIKTOK', tags: ['cricket', 'trickshot', 'ad'], description: 'A jaw-dropping trick-shot video ending with your product reveal. High completion rate, high shares.', basePriceUsd: 150 },
      { title: 'I will post 3 reaction videos promoting your app', category: 'Comedy', subcategory: 'Reactions', platform: 'TIKTOK', tags: ['reaction', 'comedy', 'app'], description: 'Three reaction-style clips that naturally feature your app with a clear download CTA.', basePriceUsd: 100 },
    ],
  },
  {
    name: 'Dilani Fernando',
    email: 'dilani@creatorhub.dev',
    title: 'Food & recipe YouTuber',
    bio: 'Authentic Sri Lankan recipes and food reviews. A warm, loyal community that trusts my recommendations.',
    location: 'Galle, Sri Lanka',
    skills: ['Recipe development', 'Food styling', 'Reviews'],
    categories: ['Food', 'Lifestyle'],
    socials: [{ platform: 'YOUTUBE', handle: '@DilaniCooks', claimed: 285000, tier: 'API_VERIFIED' }],
    gigs: [
      { title: 'I will create a sponsored recipe video with your product', category: 'Food', subcategory: 'Recipe', platform: 'YOUTUBE', tags: ['food', 'recipe', 'cooking', 'sponsored'], description: 'A full recipe video built around your product (sauce, appliance, ingredient) with a dedicated review segment.', basePriceUsd: 210 },
      { title: 'I will do an honest kitchen-gadget review for your brand', category: 'Food', subcategory: 'Review', platform: 'YOUTUBE', tags: ['food', 'review', 'gadget'], description: 'A trusted, honest review of your kitchen product with real cooking footage and an affiliate link.', basePriceUsd: 160 },
      { title: 'I will feature your restaurant in a food vlog', category: 'Food', subcategory: 'Vlog', platform: 'YOUTUBE', tags: ['food', 'vlog', 'restaurant'], description: 'A food vlog featuring a visit to your restaurant or a delivery taste-test with genuine reactions.', basePriceUsd: 180 },
    ],
  },
  {
    name: 'GamerLanka',
    email: 'gamer@creatorhub.dev',
    title: 'Gaming streamer & creator',
    bio: 'Mobile and PC gaming content with a passionate, interactive community.',
    location: 'Negombo, Sri Lanka',
    skills: ['Streaming', 'Gameplay', 'Community'],
    categories: ['Gaming', 'Tech'],
    socials: [{ platform: 'YOUTUBE', handle: '@GamerLanka', claimed: 64000, tier: 'SELF_REPORTED' }],
    gigs: [
      { title: 'I will play and review your mobile game on stream', category: 'Gaming', subcategory: 'Review', platform: 'YOUTUBE', tags: ['gaming', 'mobile', 'review', 'stream'], description: 'A full gameplay + review stream of your mobile game, with a download CTA and pinned link.', basePriceUsd: 90 },
      { title: 'I will create a sponsored gaming highlights montage', category: 'Gaming', subcategory: 'Montage', platform: 'YOUTUBE', tags: ['gaming', 'montage', 'sponsored'], description: 'An energetic highlights montage with your brand integrated into the intro and overlays.', basePriceUsd: 80 },
      { title: 'I will host a sponsored gaming tournament shout-out', category: 'Gaming', subcategory: 'Tournament', platform: 'YOUTUBE', tags: ['gaming', 'tournament', 'shoutout'], description: 'Sponsor a community tournament with verbal shout-outs, overlays, and a winner giveaway.', basePriceUsd: 140 },
    ],
  },
  {
    name: 'FitWithSam',
    email: 'sam@creatorhub.dev',
    title: 'Fitness & wellness creator',
    bio: 'Home workouts, nutrition, and athletic recovery. My audience trusts me for honest fitness product reviews.',
    location: 'Bengaluru, India',
    skills: ['Fitness', 'Nutrition', 'Reels'],
    categories: ['Fitness', 'Lifestyle'],
    socials: [{ platform: 'INSTAGRAM', handle: '@fitwithsam', claimed: 178000, tier: 'LIVE_VERIFIED' }],
    gigs: [
      { title: 'I will promote your supplement in a fitness reel', category: 'Fitness', subcategory: 'Supplements', platform: 'INSTAGRAM', tags: ['fitness', 'supplement', 'reel'], description: 'A high-energy workout reel featuring your supplement with an authentic testimonial and discount code.', basePriceUsd: 120 },
      { title: 'I will create a 7-day workout series featuring your gear', category: 'Fitness', subcategory: 'Series', platform: 'INSTAGRAM', tags: ['fitness', 'series', 'gear'], description: 'A 7-part workout series using your equipment or apparel, building daily engagement and trust.', basePriceUsd: 260 },
      { title: 'I will do an honest fitness app review for your brand', category: 'Fitness', subcategory: 'Review', platform: 'INSTAGRAM', tags: ['fitness', 'app', 'review'], description: 'A genuine multi-day test and review of your fitness app with screen recordings and results.', basePriceUsd: 150 },
    ],
  },
  {
    name: 'TechTalkLK',
    email: 'tech@creatorhub.dev',
    title: 'Tech reviewer & explainer',
    bio: 'Gadget reviews, app explainers, and buying guides for a tech-savvy South Asian audience.',
    location: 'Colombo, Sri Lanka',
    skills: ['Reviews', 'Explainers', 'Scripting'],
    categories: ['Tech', 'Education'],
    socials: [{ platform: 'YOUTUBE', handle: '@TechTalkLK', claimed: 332000, tier: 'API_VERIFIED' }],
    gigs: [
      { title: 'I will create an in-depth tech product review video', category: 'Tech', subcategory: 'Review', platform: 'YOUTUBE', tags: ['tech', 'review', 'gadget', 'youtube'], description: 'A thorough, honest review with unboxing, real-world testing, pros/cons, and a buy CTA.', basePriceUsd: 240, status: GigStatus.ACTIVE },
      { title: 'I will explain your app in a clear tutorial video', category: 'Tech', subcategory: 'Tutorial', platform: 'YOUTUBE', tags: ['tech', 'tutorial', 'app', 'explainer'], description: 'A polished, easy-to-follow tutorial that drives installs and reduces support load.', basePriceUsd: 190 },
      { title: 'I will produce a sponsored tech buying guide', category: 'Tech', subcategory: 'Buying guide', platform: 'YOUTUBE', tags: ['tech', 'buying guide', 'sponsored'], description: 'A "best of" buying guide featuring your product as a top pick with justification and links.', basePriceUsd: 170, status: GigStatus.PENDING },
    ],
  },
];

const PACKAGE_FEATURES: Record<PackageTier, (title: string) => { title: string; features: string[]; days: number; rev: number; mult: number }> = {
  BASIC: () => ({ title: 'Starter', features: ['1 deliverable', 'Brand mention', '1 revision', 'Standard delivery'], days: 5, rev: 1, mult: 1 }),
  STANDARD: () => ({ title: 'Growth', features: ['1 deliverable', 'Dedicated segment', 'CTA + link', '2 revisions', 'Faster delivery', 'Usage rights (30 days)'], days: 4, rev: 2, mult: 2.2 }),
  PREMIUM: () => ({ title: 'Campaign', features: ['Multiple deliverables', 'Scripted integration', 'CTA + link + pinned comment', 'Unlimited revisions', 'Priority delivery', 'Full usage rights', 'Performance report'], days: 3, rev: 5, mult: 4 }),
};

async function main() {
  console.log('🌱 Seeding CreatorHub…');
  const passwordHash = await bcrypt.hash('password123', 12);

  // Clear (dev only) in FK-safe order.
  console.log('  • clearing existing data');
  await db.$transaction([
    db.review.deleteMany(),
    db.revisionRequest.deleteMany(),
    db.ledgerEntry.deleteMany(),
    db.payment.deleteMany(),
    db.message.deleteMany(),
    db.conversation.deleteMany(),
    db.meeting.deleteMany(),
    db.boost.deleteMany(),
    db.gigEmbedding.deleteMany(),
    db.favorite.deleteMany(),
    db.gigPackage.deleteMany(),
    db.order.deleteMany(),
    db.gig.deleteMany(),
    db.socialAccount.deleteMany(),
    db.availabilitySlot.deleteMany(),
    db.aiUsage.deleteMany(),
    db.aiQuota.deleteMany(),
    db.notification.deleteMany(),
    db.pointsLedger.deleteMany(),
    db.referral.deleteMany(),
    db.passwordResetToken.deleteMany(),
    db.sellerProfile.deleteMany(),
    db.user.deleteMany(),
  ]);

  let refCounter = 0;
  const nextRef = () => `CH${(1000 + refCounter++).toString(36).toUpperCase()}${(7777 + refCounter * 13).toString(36).toUpperCase()}`;

  // Admin
  const admin = await db.user.create({
    data: {
      email: 'admin@creatorhub.dev',
      name: 'CreatorHub Admin',
      passwordHash,
      role: Role.ADMIN,
      referralCode: nextRef(),
      avatarUrl: avatar('CreatorHub Admin'),
      pointsBalance: 0,
      emailVerified: new Date(),
    },
  });

  // Buyers
  const BUYERS = [
    { name: 'Aria Brand', email: 'buyer@creatorhub.dev', points: 5000 },
    { name: 'Lanka Tea Co.', email: 'lankatea@creatorhub.dev', points: 1200 },
    { name: 'PlayMore Sports', email: 'playmore@creatorhub.dev', points: 800 },
    { name: 'FreshFit App', email: 'freshfit@creatorhub.dev', points: 2400 },
  ];
  const buyers: User[] = [];
  for (const b of BUYERS) {
    const u = await db.user.create({
      data: {
        email: b.email,
        name: b.name,
        passwordHash,
        role: Role.BUYER,
        referralCode: nextRef(),
        avatarUrl: avatar(b.name),
        pointsBalance: b.points,
        emailVerified: new Date(),
      },
    });
    await db.pointsLedger.create({ data: { userId: u.id, delta: 50, balanceAfter: 50, reason: PointsReason.SIGNUP_BONUS, memo: 'Welcome bonus' } });
    if (b.points > 50) {
      await db.pointsLedger.create({ data: { userId: u.id, delta: b.points - 50, balanceAfter: b.points, reason: PointsReason.PURCHASE, memo: 'Points top-up' } });
    }
    buyers.push(u);
  }

  // Sellers + profiles + socials + gigs + packages + embeddings
  const allGigs: { id: string; sellerId: string; basePriceUsd: number; title: string; status: GigStatus }[] = [];
  const sellers: { user: User; profile: SellerProfile }[] = [];

  for (const s of SELLERS) {
    const user = await db.user.create({
      data: {
        email: s.email,
        name: s.name,
        passwordHash,
        role: Role.SELLER,
        referralCode: nextRef(),
        avatarUrl: avatar(s.name),
        pointsBalance: 3000,
        emailVerified: new Date(),
      },
    });
    await db.pointsLedger.create({ data: { userId: user.id, delta: 3000, balanceAfter: 3000, reason: PointsReason.PURCHASE, memo: 'Points top-up for boosts' } });

    const profile = await db.sellerProfile.create({
      data: {
        userId: user.id,
        professionalTitle: s.title,
        bio: s.bio,
        location: s.location,
        skills: s.skills,
        categories: s.categories,
        rating: 0,
        applicationStatus: ApplicationStatus.APPROVED,
        appliedAt: new Date('2026-04-01'),
        reviewedAt: new Date('2026-04-03'),
        reviewedById: admin.id,
        kycStatus: KycStatus.APPROVED,
        kycIdDocUrl: '/uploads/demo/id-doc.png',
        kycAddressProofUrl: '/uploads/demo/address.png',
      },
    });

    for (const soc of s.socials) {
      const verified = soc.tier === 'API_VERIFIED' || soc.tier === 'LIVE_VERIFIED';
      await db.socialAccount.create({
        data: {
          sellerProfileId: profile.id,
          platform: soc.platform,
          handle: soc.handle,
          profileUrl: `https://${soc.platform.toLowerCase()}.com/${soc.handle.replace('@', '')}`,
          claimedFollowers: soc.claimed,
          verificationTier: soc.tier,
          verifiedFollowers: verified ? Math.round(soc.claimed * 0.98) : null,
          verifiedViews: verified ? soc.claimed * 60 : null,
          engagementRatePct: verified ? 3 + (fnv1a(soc.handle) % 400) / 100 : null,
          publicCheckPassed: soc.tier !== 'SELF_REPORTED' ? true : null,
          publicCheckFetched: soc.tier !== 'SELF_REPORTED' ? Math.round(soc.claimed * 0.97) : null,
          publicCheckRatio: soc.tier !== 'SELF_REPORTED' ? 1.03 : null,
          proofScreenshotUrls: ['/uploads/demo/proof-1.png'],
          verifiedAt: verified ? new Date('2026-04-05') : null,
        },
      });
    }

    for (const g of s.gigs) {
      const status = g.status ?? GigStatus.ACTIVE;
      const slug = `${slugify(g.title)}-${slugify(s.name)}`.slice(0, 70);
      const base = g.basePriceUsd * 100;
      const rating = status === GigStatus.ACTIVE ? 4.4 + (fnv1a(g.title) % 60) / 100 : 0;
      const reviewCount = status === GigStatus.ACTIVE ? 3 + (fnv1a(slug) % 40) : 0;
      const gig = await db.gig.create({
        data: {
          sellerId: user.id,
          title: g.title,
          slug,
          category: g.category,
          subcategory: g.subcategory,
          platform: g.platform,
          tags: g.tags,
          description: g.description,
          requirements: 'Please share your brand name, target audience, key message, any must-include points, and links/assets.',
          status,
          images: [img(slug, 1), img(slug, 2), img(slug, 3)],
          views: status === GigStatus.ACTIVE ? 200 + (fnv1a(slug) % 5000) : 0,
          clicks: status === GigStatus.ACTIVE ? 20 + (fnv1a(slug) % 400) : 0,
          orderCount: 0,
          rating: Math.round(rating * 10) / 10,
          reviewCount,
          packages: {
            create: (['BASIC', 'STANDARD', 'PREMIUM'] as PackageTier[]).map((tier) => {
              const meta = PACKAGE_FEATURES[tier](g.title);
              return {
                tier,
                title: meta.title,
                description: `${meta.title} package - ${g.subcategory ?? g.category}.`,
                priceCents: Math.round(base * meta.mult),
                deliveryDays: meta.days,
                revisions: meta.rev,
                features: meta.features,
              };
            }),
          },
        },
      });

      if (status === GigStatus.ACTIVE) {
        const content = `${g.title} ${g.description} ${g.tags.join(' ')} ${g.category} ${g.platform}`;
        await db.gigEmbedding.create({
          data: { gigId: gig.id, vector: embed(content), model: 'mock-feature-hash', content },
        });
      }

      allGigs.push({ id: gig.id, sellerId: user.id, basePriceUsd: g.basePriceUsd, title: g.title, status });
    }

    sellers.push({ user, profile });
  }

  console.log(`  • created ${sellers.length} sellers, ${allGigs.length} gigs`);

  // Availability for a couple sellers (for scheduling demo)
  for (const sel of sellers.slice(0, 4)) {
    for (const weekday of [1, 2, 3, 4, 5]) {
      await db.availabilitySlot.create({ data: { sellerId: sel.user.id, weekday, startMin: 540, endMin: 1020 } });
    }
  }

  // Orders across statuses
  const activeGigs = allGigs.filter((g) => g.status === GigStatus.ACTIVE);
  async function makeOrder(opts: {
    gigIdx: number;
    buyer: (typeof buyers)[number];
    tier: PackageTier;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    withReview?: { rating: number; comment: string };
    daysAgo: number;
  }) {
    const g = activeGigs[opts.gigIdx % activeGigs.length]!;
    const pkg = await db.gigPackage.findFirst({ where: { gigId: g.id, tier: opts.tier } });
    const amount = pkg!.priceCents;
    const { commission, net } = splitCommission(amount, COMMISSION_BPS);
    const released = opts.paymentStatus === PaymentStatus.RELEASED;
    const refunded = opts.paymentStatus === PaymentStatus.REFUNDED;
    const createdAt = new Date(Date.now() - opts.daysAgo * 86_400_000);

    const order = await db.order.create({
      data: {
        orderNumber: orderNumber(),
        gigId: g.id,
        packageTier: opts.tier,
        buyerId: opts.buyer.id,
        sellerId: g.sellerId,
        requirements: 'Brand: see attached. Audience: cricket fans 18–34. Message: drive app installs. Tone: energetic.',
        status: opts.status,
        paymentStatus: opts.paymentStatus,
        amountCents: amount,
        commissionCents: released ? commission : 0,
        sellerEarningsCents: released ? net : 0,
        currency: 'USD',
        maxRevisions: pkg!.revisions,
        revisionCount: opts.status === OrderStatus.REVISION_REQUESTED ? 1 : 0,
        deliveredAt: DELIVERED_OR_DONE.includes(opts.status) ? new Date(createdAt.getTime() + 3 * 86_400_000) : null,
        completedAt: opts.status === OrderStatus.COMPLETED ? new Date(createdAt.getTime() + 4 * 86_400_000) : null,
        deliveryNote: DELIVERED_OR_DONE.includes(opts.status) ? 'Here is the final deliverable - let me know if anything needs tweaking!' : null,
        deliveryFiles: DELIVERED_OR_DONE.includes(opts.status) ? ['/uploads/demo/delivery.mp4'] : [],
        createdAt,
        payment: {
          create: {
            provider: 'mock',
            providerRef: `mock_seed_${orderSeq}`,
            amountCents: amount,
            currency: 'USD',
            state: refunded ? PaymentState.REFUNDED : released ? PaymentState.RELEASED : PaymentState.HELD,
          },
        },
      },
    });

    // Ledger
    const ledger: { kind: LedgerKind; amountCents: number; userId: string | null; memo: string }[] = [
      { kind: LedgerKind.ESCROW_HOLD, amountCents: amount, userId: null, memo: 'Funds held in escrow' },
    ];
    if (released) {
      ledger.push({ kind: LedgerKind.ESCROW_RELEASE, amountCents: net, userId: g.sellerId, memo: 'Escrow released to seller' });
      ledger.push({ kind: LedgerKind.COMMISSION, amountCents: commission, userId: null, memo: 'Platform commission' });
    }
    if (refunded) ledger.push({ kind: LedgerKind.REFUND, amountCents: amount, userId: opts.buyer.id, memo: 'Refunded to buyer' });
    for (const l of ledger) {
      await db.ledgerEntry.create({ data: { ...l, orderId: order.id, currency: 'USD' } });
    }

    if (released) {
      await db.sellerProfile.update({ where: { userId: g.sellerId }, data: { totalEarningsCents: { increment: net }, completedOrders: { increment: 1 } } });
      await db.gig.update({ where: { id: g.id }, data: { orderCount: { increment: 1 } } });
    }

    if (opts.withReview) {
      await db.review.create({
        data: { orderId: order.id, authorId: opts.buyer.id, targetId: g.sellerId, gigId: g.id, rating: opts.withReview.rating, comment: opts.withReview.comment },
      });
    }
    return order;
  }

  await makeOrder({ gigIdx: 0, buyer: buyers[0]!, tier: 'STANDARD', status: OrderStatus.COMPLETED, paymentStatus: PaymentStatus.RELEASED, daysAgo: 20, withReview: { rating: 5, comment: 'Outstanding work - the integration felt completely natural and drove real installs. Will book again!' } });
  await makeOrder({ gigIdx: 4, buyer: buyers[1]!, tier: 'PREMIUM', status: OrderStatus.COMPLETED, paymentStatus: PaymentStatus.RELEASED, daysAgo: 18, withReview: { rating: 5, comment: 'Professional, fast, and the content quality exceeded expectations.' } });
  await makeOrder({ gigIdx: 9, buyer: buyers[3]!, tier: 'BASIC', status: OrderStatus.COMPLETED, paymentStatus: PaymentStatus.RELEASED, daysAgo: 15, withReview: { rating: 4, comment: 'Great reel, minor delay but communication was excellent throughout.' } });
  await makeOrder({ gigIdx: 1, buyer: buyers[2]!, tier: 'STANDARD', status: OrderStatus.IN_PROGRESS, paymentStatus: PaymentStatus.ESCROW_HELD, daysAgo: 4 });
  await makeOrder({ gigIdx: 6, buyer: buyers[0]!, tier: 'PREMIUM', status: OrderStatus.IN_PROGRESS, paymentStatus: PaymentStatus.ESCROW_HELD, daysAgo: 2 });
  await makeOrder({ gigIdx: 11, buyer: buyers[3]!, tier: 'STANDARD', status: OrderStatus.DELIVERED, paymentStatus: PaymentStatus.ESCROW_HELD, daysAgo: 3 });
  await makeOrder({ gigIdx: 2, buyer: buyers[1]!, tier: 'BASIC', status: OrderStatus.PENDING_REQUIREMENTS, paymentStatus: PaymentStatus.ESCROW_HELD, daysAgo: 1 });
  await makeOrder({ gigIdx: 7, buyer: buyers[2]!, tier: 'STANDARD', status: OrderStatus.REVISION_REQUESTED, paymentStatus: PaymentStatus.ESCROW_HELD, daysAgo: 6 });
  await makeOrder({ gigIdx: 3, buyer: buyers[0]!, tier: 'PREMIUM', status: OrderStatus.DISPUTED, paymentStatus: PaymentStatus.ESCROW_HELD, daysAgo: 8 });
  await makeOrder({ gigIdx: 13, buyer: buyers[3]!, tier: 'BASIC', status: OrderStatus.CANCELLED, paymentStatus: PaymentStatus.REFUNDED, daysAgo: 12 });

  console.log('  • created 10 orders across all statuses');

  // Recompute gig + seller ratings from reviews
  for (const g of activeGigs) {
    const reviews = await db.review.findMany({ where: { gigId: g.id } });
    if (reviews.length) {
      const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
      await db.gig.update({ where: { id: g.id }, data: { rating: Math.round(avg * 10) / 10, reviewCount: reviews.length } });
    }
  }
  for (const sel of sellers) {
    const reviews = await db.review.findMany({ where: { targetId: sel.user.id } });
    if (reviews.length) {
      const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
      await db.sellerProfile.update({ where: { userId: sel.user.id }, data: { rating: Math.round(avg * 10) / 10, ratingCount: reviews.length } });
    }
  }

  // A conversation with masked contact info
  const convBuyer = buyers[0]!;
  const convSeller = sellers[0]!.user;
  const conversation = await db.conversation.create({
    data: { participantAId: convBuyer.id, participantBId: convSeller.id, lastMessageAt: new Date() },
  });
  const msgs = [
    { sender: convBuyer.id, body: "Hi! Loved your last cricket analysis. Could you feature our app in a video?", contact: false },
    { sender: convSeller.id, body: 'Thanks! Absolutely - the Growth package would suit this well. What is your target audience?', contact: false },
    { sender: convBuyer.id, body: 'Cricket fans 18–34. You can reach me at [contact hidden] if easier.', contact: true },
    { sender: convSeller.id, body: "Let's keep it on CreatorHub so escrow protects us both. I'll send a custom offer today!", contact: false },
  ];
  for (const m of msgs) {
    await db.message.create({ data: { conversationId: conversation.id, senderId: m.sender, body: m.body, rawHadContact: m.contact } });
  }

  // Referrals: one rewarded, one pending
  await db.referral.create({ data: { referrerId: buyers[0]!.id, referredUserId: buyers[1]!.id, status: ReferralStatus.REWARDED, rewardPoints: 500, qualifiedAt: new Date('2026-05-01'), rewardGrantedAt: new Date('2026-05-01') } });
  await db.referral.create({ data: { referrerId: buyers[0]!.id, referredUserId: buyers[2]!.id, status: ReferralStatus.PENDING, rewardPoints: 500 } });
  const buyer0 = buyers[0]!;
  await db.pointsLedger.create({ data: { userId: buyer0.id, delta: 500, balanceAfter: buyer0.pointsBalance + 500, reason: PointsReason.REFERRAL_REWARD, memo: 'Referral reward: Lanka Tea Co.' } });
  await db.user.update({ where: { id: buyer0.id }, data: { pointsBalance: { increment: 500 } } });

  // Boosts - one per seller so balances stay consistent
  for (const [i, sel] of sellers.slice(0, 3).entries()) {
    const g = activeGigs.find((x) => x.sellerId === sel.user.id);
    if (!g) continue;
    const cost = 200 * 7;
    await db.boost.create({
      data: {
        gigId: g.id,
        slot: i,
        startsAt: new Date(Date.now() - 86_400_000),
        endsAt: new Date(Date.now() + 6 * 86_400_000),
        pointsSpent: cost,
        status: BoostStatus.ACTIVE,
      },
    });
    await db.pointsLedger.create({ data: { userId: sel.user.id, delta: -cost, balanceAfter: 3000 - cost, reason: PointsReason.BOOST_SPEND, memo: 'Gig boost (7 days)' } });
    await db.user.update({ where: { id: sel.user.id }, data: { pointsBalance: { decrement: cost } } });
  }

  // A scheduled verification meeting
  await db.meeting.create({
    data: {
      buyerId: admin.id,
      sellerId: sellers[2]!.user.id,
      scheduledAt: new Date(Date.now() + 2 * 86_400_000),
      durationMins: 30,
      purpose: MeetingPurpose.VERIFICATION,
      status: MeetingStatus.SCHEDULED,
      notes: 'Screen-share to confirm Instagram follower count for live-verification.',
    },
  });

  // Notifications
  for (const b of buyers.slice(0, 2)) {
    await db.notification.create({ data: { userId: b.id, kind: NotificationKind.SYSTEM, title: 'Welcome to CreatorHub', body: 'Explore verified creators and run your first campaign.', href: '/explore' } });
  }

  console.log('✅ Seed complete.');
  console.log('   Logins (password: password123):');
  console.log('     admin@creatorhub.dev  · buyer@creatorhub.dev  · kasun@creatorhub.dev');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
