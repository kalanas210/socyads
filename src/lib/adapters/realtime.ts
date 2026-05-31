/**
 * Realtime fan-out behind an adapter. Dev mock is an in-process event bus the
 * SSE route subscribes to (single-node, fine for dev). Pusher implementation
 * posts to the Pusher REST API.
 */
import { EventEmitter } from 'node:events';
import { env } from '@/lib/env';
import { createHash, createHmac } from 'node:crypto';

export interface RealtimePayload {
  event: string;
  data: unknown;
}

export interface RealtimeProvider {
  readonly name: string;
  publish(channel: string, event: string, data: unknown): Promise<void>;
}

// Global in-process bus (survives Next hot reloads).
const globalForBus = globalThis as unknown as { __realtimeBus?: EventEmitter };
export const realtimeBus = globalForBus.__realtimeBus ?? new EventEmitter();
realtimeBus.setMaxListeners(0);
if (!globalForBus.__realtimeBus) globalForBus.__realtimeBus = realtimeBus;

class MockRealtimeProvider implements RealtimeProvider {
  readonly name = 'mock';
  async publish(channel: string, event: string, data: unknown): Promise<void> {
    realtimeBus.emit(channel, { event, data } satisfies RealtimePayload);
    realtimeBus.emit('*', { channel, event, data });
  }
}

class PusherRealtimeProvider implements RealtimeProvider {
  readonly name = 'pusher';
  async publish(channel: string, event: string, data: unknown): Promise<void> {
    const body = JSON.stringify({ name: event, channel, data: JSON.stringify(data) });
    const bodyMd5 = createHash('md5').update(body).digest('hex');
    const ts = Math.floor(Date.now() / 1000);
    const path = `/apps/${env.PUSHER_APP_ID}/events`;
    const params = `auth_key=${env.PUSHER_KEY}&auth_timestamp=${ts}&auth_version=1.0&body_md5=${bodyMd5}`;
    const toSign = `POST\n${path}\n${params}`;
    const signature = createHmac('sha256', env.PUSHER_SECRET ?? '').update(toSign).digest('hex');
    const url = `https://api-${env.PUSHER_CLUSTER}.pusher.com${path}?${params}&auth_signature=${signature}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    if (!res.ok) throw new Error(`Pusher publish failed: ${res.status}`);
  }
}

let cached: RealtimeProvider | undefined;
export function getRealtimeProvider(): RealtimeProvider {
  if (cached) return cached;
  cached =
    env.REALTIME_PROVIDER === 'pusher' && env.PUSHER_KEY
      ? new PusherRealtimeProvider()
      : new MockRealtimeProvider();
  return cached;
}
