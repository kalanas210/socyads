/**
 * Transactional email behind an adapter. Dev default logs to the console and
 * keeps an in-memory outbox (used by tests / a dev inbox view). Resend is a real
 * implementation; SMTP is documented for production wiring.
 */
import { env } from '@/lib/env';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailProvider {
  readonly name: string;
  send(message: EmailMessage): Promise<void>;
}

const globalForOutbox = globalThis as unknown as { __emailOutbox?: EmailMessage[] };
export const emailOutbox: EmailMessage[] = globalForOutbox.__emailOutbox ?? [];
if (!globalForOutbox.__emailOutbox) globalForOutbox.__emailOutbox = emailOutbox;

class ConsoleEmailProvider implements EmailProvider {
  readonly name = 'console';
  async send(message: EmailMessage): Promise<void> {
    emailOutbox.push(message);
    // eslint-disable-next-line no-console
    console.info(`\n📧 [email:console] To: ${message.to}\n   Subject: ${message.subject}\n   ${message.text ?? message.html.replace(/<[^>]+>/g, ' ').trim().slice(0, 200)}\n`);
  }
}

class ResendEmailProvider implements EmailProvider {
  readonly name = 'resend';
  async send(message: EmailMessage): Promise<void> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}` },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
    });
    if (!res.ok) throw new Error(`Resend email failed: ${res.status}`);
  }
}

let cached: EmailProvider | undefined;
export function getEmailProvider(): EmailProvider {
  if (cached) return cached;
  cached =
    env.EMAIL_PROVIDER === 'resend' && env.RESEND_API_KEY
      ? new ResendEmailProvider()
      : new ConsoleEmailProvider();
  return cached;
}
