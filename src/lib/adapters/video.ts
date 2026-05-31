/**
 * Video meetings behind an adapter. Dev mock returns an internal room URL (a
 * simulated call surface). LiveKit implementation mints a real access token.
 */
import { env } from '@/lib/env';
import { SignJWT } from 'jose';

export interface VideoRoom {
  roomId: string;
  joinUrl: string;
}

export interface VideoProvider {
  readonly name: string;
  createRoom(opts: { name: string }): Promise<VideoRoom>;
  token(opts: { roomId: string; identity: string; name?: string }): Promise<string>;
}

class MockVideoProvider implements VideoProvider {
  readonly name = 'mock';
  async createRoom(opts: { name: string }): Promise<VideoRoom> {
    const roomId = `room_${opts.name}`.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 48);
    return { roomId, joinUrl: `${env.APP_URL}/meetings/room/${roomId}` };
  }
  async token(opts: { roomId: string; identity: string }): Promise<string> {
    return Buffer.from(`mock:${opts.roomId}:${opts.identity}`).toString('base64url');
  }
}

class LiveKitVideoProvider implements VideoProvider {
  readonly name = 'livekit';
  async createRoom(opts: { name: string }): Promise<VideoRoom> {
    const roomId = opts.name.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    return { roomId, joinUrl: env.LIVEKIT_URL ?? '' };
  }
  async token(opts: { roomId: string; identity: string; name?: string }): Promise<string> {
    const secret = new TextEncoder().encode(env.LIVEKIT_API_SECRET ?? '');
    return new SignJWT({
      video: { room: opts.roomId, roomJoin: true, canPublish: true, canSubscribe: true },
      name: opts.name,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer(env.LIVEKIT_API_KEY ?? '')
      .setSubject(opts.identity)
      .setIssuedAt()
      .setExpirationTime('2h')
      .sign(secret);
  }
}

let cached: VideoProvider | undefined;
export function getVideoProvider(): VideoProvider {
  if (cached) return cached;
  cached =
    env.VIDEO_PROVIDER === 'livekit' && env.LIVEKIT_API_KEY
      ? new LiveKitVideoProvider()
      : new MockVideoProvider();
  return cached;
}
