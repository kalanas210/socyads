'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { initials } from '@/lib/utils';

const PERSONAS = [
  { name: 'Demo Creator', email: 'demo.creator@gmail.com' },
  { name: 'Aria Brand', email: 'aria.brand@gmail.com' },
  { name: 'Kasun Perera', email: 'kasun.cricket@gmail.com' },
];

function encodeCode(name: string, email: string): string {
  const json = JSON.stringify({ name, email });
  return `mock:${btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

export function MockGoogleConsent() {
  const params = useSearchParams();
  const state = params.get('state') ?? '';
  const scope = params.get('scope') ?? 'login';

  const [name, setName] = React.useState(PERSONAS[0]!.name);
  const [email, setEmail] = React.useState(PERSONAS[0]!.email);

  const callbackBase = scope === 'youtube' ? '/api/verification/youtube/callback' : '/api/auth/google/callback';

  function continueAs(n: string, e: string) {
    const url = `${callbackBase}?state=${encodeURIComponent(state)}&code=${encodeURIComponent(encodeCode(n, e))}`;
    window.location.href = url;
  }

  return (
    <Card className="w-full max-w-md p-6 shadow-lift">
      <div className="mb-5 flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
          <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z" />
        </svg>
        <span className="text-sm font-medium text-muted-foreground">Sign in with Google</span>
        <span className="ml-auto rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-semibold text-warning-foreground">
          DEV MOCK
        </span>
      </div>

      <h1 className="font-display text-lg font-semibold">
        {scope === 'youtube' ? 'Connect your YouTube channel' : 'Choose an account'}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {scope === 'youtube'
          ? 'Grant read-only access so CreatorHub can verify your real subscriber numbers.'
          : 'This is a local mock - no real Google account is used.'}
      </p>

      <div className="mt-4 space-y-2">
        {PERSONAS.map((p) => (
          <button
            key={p.email}
            onClick={() => continueAs(p.name, p.email)}
            className="flex w-full items-center gap-3 rounded-lg border p-3 text-left transition hover:border-primary/40 hover:bg-secondary"
          >
            <Avatar className="size-9">
              <AvatarFallback>{initials(p.name)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium">{p.name}</p>
              <p className="text-xs text-muted-foreground">{p.email}</p>
            </div>
          </button>
        ))}
      </div>

      <div className="my-4 border-t pt-4">
        <p className="mb-2 text-xs font-medium text-muted-foreground">Or use a custom identity</p>
        <div className="space-y-3">
          <Field label="Name" htmlFor="m-name">
            <Input id="m-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Email" htmlFor="m-email">
            <Input id="m-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button className="w-full" onClick={() => continueAs(name, email)} disabled={!email}>
            Continue
          </Button>
        </div>
      </div>
    </Card>
  );
}
