/**
 * Google OAuth + YouTube metrics behind an adapter. Dev mock provides a working
 * sign-in/verification flow with no Google project: the auth URL points at an
 * internal demo-consent page and metrics are deterministic. Real implementation
 * uses Google's OAuth 2.0 + YouTube Data API.
 */
import { env } from '@/lib/env';

export type OAuthScope = 'login' | 'youtube';

export interface GoogleProfile {
  googleId: string;
  email: string;
  name: string;
  avatarUrl?: string;
}

export interface OAuthTokens {
  accessToken: string;
  refreshToken?: string;
}

export interface YouTubeMetrics {
  subscribers: number;
  views: number;
  videoCount: number;
  engagementRatePct: number;
}

export interface GoogleOAuthAdapter {
  readonly name: string;
  getAuthUrl(state: string, scope: OAuthScope): string;
  exchangeCode(code: string, scope: OAuthScope): Promise<{ profile: GoogleProfile; tokens: OAuthTokens }>;
  fetchYouTube(tokens: OAuthTokens): Promise<YouTubeMetrics | null>;
}

function redirectUri(): string {
  return env.GOOGLE_OAUTH_REDIRECT ?? `${env.APP_URL}/api/auth/google/callback`;
}

function fnv1a(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

// ── Mock ──

class MockGoogleAdapter implements GoogleOAuthAdapter {
  readonly name = 'mock';

  getAuthUrl(state: string, scope: OAuthScope): string {
    const url = new URL('/auth/mock-google', env.APP_URL);
    url.searchParams.set('state', state);
    url.searchParams.set('scope', scope);
    return url.toString();
  }

  async exchangeCode(code: string): Promise<{ profile: GoogleProfile; tokens: OAuthTokens }> {
    // code = "mock:" + base64url(JSON{email,name,avatarUrl})
    let payload = { email: 'demo.creator@gmail.com', name: 'Demo Creator', avatarUrl: undefined as string | undefined };
    if (code.startsWith('mock:')) {
      try {
        payload = { ...payload, ...JSON.parse(Buffer.from(code.slice(5), 'base64url').toString('utf8')) };
      } catch {
        /* keep defaults */
      }
    }
    return {
      profile: {
        googleId: `mockg_${fnv1a(payload.email)}`,
        email: payload.email,
        name: payload.name,
        avatarUrl: payload.avatarUrl,
      },
      tokens: { accessToken: `mock_at_${fnv1a(payload.email)}` },
    };
  }

  async fetchYouTube(tokens: OAuthTokens): Promise<YouTubeMetrics> {
    const h = fnv1a(tokens.accessToken);
    const subscribers = 20_000 + (h % 480_000);
    return {
      subscribers,
      views: subscribers * (50 + (h % 120)),
      videoCount: 40 + (h % 460),
      engagementRatePct: 2 + (h % 600) / 100,
    };
  }
}

// ── Real Google ──

class RealGoogleAdapter implements GoogleOAuthAdapter {
  readonly name = 'google';

  getAuthUrl(state: string, scope: OAuthScope): string {
    const scopes =
      scope === 'youtube'
        ? 'openid email profile https://www.googleapis.com/auth/youtube.readonly'
        : 'openid email profile';
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('client_id', env.GOOGLE_CLIENT_ID ?? '');
    url.searchParams.set('redirect_uri', redirectUri());
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', scopes);
    url.searchParams.set('state', state);
    url.searchParams.set('access_type', 'offline');
    url.searchParams.set('include_granted_scopes', 'true');
    url.searchParams.set('prompt', 'consent');
    return url.toString();
  }

  async exchangeCode(code: string): Promise<{ profile: GoogleProfile; tokens: OAuthTokens }> {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID ?? '',
        client_secret: env.GOOGLE_CLIENT_SECRET ?? '',
        redirect_uri: redirectUri(),
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) throw new Error(`Google token exchange failed: ${tokenRes.status}`);
    const tokens = (await tokenRes.json()) as { access_token: string; refresh_token?: string };

    const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!infoRes.ok) throw new Error(`Google userinfo failed: ${infoRes.status}`);
    const info = (await infoRes.json()) as { sub: string; email: string; name: string; picture?: string };

    return {
      profile: { googleId: info.sub, email: info.email, name: info.name, avatarUrl: info.picture },
      tokens: { accessToken: tokens.access_token, refreshToken: tokens.refresh_token },
    };
  }

  async fetchYouTube(tokens: OAuthTokens): Promise<YouTubeMetrics | null> {
    const res = await fetch(
      'https://www.googleapis.com/youtube/v3/channels?part=statistics&mine=true',
      { headers: { Authorization: `Bearer ${tokens.accessToken}` } },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      items?: { statistics: { subscriberCount: string; viewCount: string; videoCount: string } }[];
    };
    const stats = json.items?.[0]?.statistics;
    if (!stats) return null;
    const subscribers = Number(stats.subscriberCount);
    const views = Number(stats.viewCount);
    const videoCount = Number(stats.videoCount);
    return {
      subscribers,
      views,
      videoCount,
      engagementRatePct: videoCount > 0 ? Number(((views / videoCount / Math.max(subscribers, 1)) * 100).toFixed(2)) : 0,
    };
  }
}

let cached: GoogleOAuthAdapter | undefined;
export function getGoogleAdapter(): GoogleOAuthAdapter {
  if (cached) return cached;
  cached = env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET ? new RealGoogleAdapter() : new MockGoogleAdapter();
  return cached;
}
