/**
 * Centralized, validated environment configuration.
 *
 * SERVER-ONLY. Do not import this from client components - it exposes secrets.
 * For values needed on the client, use `NEXT_PUBLIC_*` vars read directly.
 *
 * Philosophy (see DECISIONS D-003): every external dependency defaults to a dev
 * mock so the app boots with an empty `.env`. Real keys flip a provider from
 * `mock` to its real implementation. Genuinely-required secrets are only enforced
 * when `NODE_ENV === 'production'`.
 */
import { z } from 'zod';

const bool = z
  .string()
  .transform((v) => v === 'true' || v === '1' || v === 'yes')
  .pipe(z.boolean());

const int = (def: number) =>
  z.coerce.number().int().catch(def).default(def) as unknown as z.ZodDefault<z.ZodNumber>;

const providerEnum = <T extends [string, ...string[]]>(values: T, def: T[number]) =>
  z.enum(values).catch(def).default(def);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_URL: z.string().url().default('http://localhost:3000'),
  APP_NAME: z.string().default('CreatorHub'),

  // Database. MySQL 8. Defaults to the local Docker dev DB (docker compose up -d db).
  // DB code throws a clear error if used while unreachable; pure unit tests never touch it.
  DATABASE_URL: z
    .string()
    .default('mysql://creatorhub:creatorhub@127.0.0.1:3307/creatorhub'),

  // ---- Auth ----
  JWT_ACCESS_SECRET: z.string().min(1).default('dev-access-secret-change-me-please-0001'),
  JWT_REFRESH_SECRET: z.string().min(1).default('dev-refresh-secret-change-me-please-0002'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL: z.string().default('30d'),
  PASSWORD_RESET_TTL: z.string().default('1h'),

  // ---- Google OAuth (sign-in + YouTube verification) ----
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_OAUTH_REDIRECT: z.string().optional(),

  // ---- Provider selectors ----
  PAYMENT_PROVIDER: providerEnum(
    ['mock', 'payhere', 'webxpay', 'coinbase', 'binancepay', 'coinpayments'],
    'mock',
  ),
  AI_PROVIDER: providerEnum(['mock', 'openai'], 'mock'),
  UPLOAD_PROVIDER: providerEnum(['local', 's3'], 'local'),
  VIDEO_PROVIDER: providerEnum(['mock', 'livekit', 'daily'], 'mock'),
  REALTIME_PROVIDER: providerEnum(['mock', 'pusher'], 'mock'),
  EMAIL_PROVIDER: providerEnum(['console', 'smtp', 'resend'], 'console'),
  // MySQL has no pgvector; cosine top-K runs in-app (see adapters/vector).
  VECTOR_BACKEND: providerEnum(['memory'], 'memory'),

  // ---- AI ----
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_CHAT_MODEL: z.string().default('gpt-4o-mini'),
  OPENAI_EMBED_MODEL: z.string().default('text-embedding-3-small'),
  EMBED_DIM: int(1536),

  // ---- Payments (all optional; mock used when absent) ----
  PAYHERE_MERCHANT_ID: z.string().optional(),
  PAYHERE_MERCHANT_SECRET: z.string().optional(),
  PAYHERE_SANDBOX: bool.default('true'),
  WEBXPAY_SECRET_KEY: z.string().optional(),
  WEBXPAY_PUBLIC_KEY: z.string().optional(),
  COINBASE_COMMERCE_API_KEY: z.string().optional(),
  COINBASE_COMMERCE_WEBHOOK_SECRET: z.string().optional(),
  BINANCE_PAY_API_KEY: z.string().optional(),
  BINANCE_PAY_API_SECRET: z.string().optional(),
  COINPAYMENTS_PUBLIC_KEY: z.string().optional(),
  COINPAYMENTS_PRIVATE_KEY: z.string().optional(),
  COINPAYMENTS_IPN_SECRET: z.string().optional(),

  // ---- Uploads / Storage ----
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  UPLOAD_LOCAL_DIR: z.string().default('public/uploads'),

  // ---- Video ----
  LIVEKIT_URL: z.string().optional(),
  LIVEKIT_API_KEY: z.string().optional(),
  LIVEKIT_API_SECRET: z.string().optional(),

  // ---- Realtime ----
  PUSHER_APP_ID: z.string().optional(),
  PUSHER_KEY: z.string().optional(),
  PUSHER_SECRET: z.string().optional(),
  PUSHER_CLUSTER: z.string().optional(),

  // ---- Email ----
  SMTP_URL: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default('CreatorHub <no-reply@creatorhub.dev>'),

  // ---- Economics / business config ----
  PLATFORM_COMMISSION_BPS: int(1500), // 15%
  DEFAULT_CURRENCY: z.string().default('USD'),
  POINTS_PER_USD: int(100),
  SIGNUP_BONUS_POINTS: int(50),
  REFERRAL_REWARD_POINTS: int(500),
  AI_FREE_MONTHLY_QUOTA: int(10),
  VERIFY_PUBLIC_TOLERANCE_PCT: int(35),
  BOOST_RELEVANCE_FLOOR: z.coerce.number().catch(0.15).default(0.15),
  BOOST_PROMOTED_SLOTS: int(3),
  AI_POWER_FEATURE_POINT_COST: int(120),
  BOOST_POINT_COST_PER_DAY: int(200),

  // ---- Misc ----
  RATE_LIMIT_DISABLED: bool.default('false'),
});

export type Env = z.infer<typeof schema>;

function load(): Env {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    // With `.catch`/`.default` on every field this is essentially unreachable, but
    // we surface a readable message instead of a raw ZodError just in case.
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${issues.join('\n')}`);
  }
  const env = parsed.data;

  // Enforce strong secrets at production *runtime* only - `next build` sets
  // NODE_ENV=production but shouldn't require real secrets to compile.
  const isBuildPhase = process.env.NEXT_PHASE === 'phase-production-build';
  if (env.NODE_ENV === 'production' && !isBuildPhase) {
    const required: Array<[keyof Env, string]> = [
      ['JWT_ACCESS_SECRET', 'a strong access-token secret'],
      ['JWT_REFRESH_SECRET', 'a strong refresh-token secret'],
    ];
    const weak = required.filter(([k]) => String(env[k]).includes('change-me'));
    if (weak.length) {
      throw new Error(
        `Refusing to start in production with default secrets: ${weak
          .map(([k]) => k)
          .join(', ')}. Set strong values.`,
      );
    }
  }
  return env;
}

export const env = load();

export const isProd = env.NODE_ENV === 'production';
export const isDev = env.NODE_ENV === 'development';
export const isTest = env.NODE_ENV === 'test';
