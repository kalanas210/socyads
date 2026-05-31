import Link from 'next/link';
import { ShieldCheck, BadgeCheck, Lock, Sparkles } from 'lucide-react';
import { Logo } from '@/components/brand/logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-foreground p-10 text-background lg:flex">
        <div className="gradient-mesh absolute inset-0 opacity-40" />
        <Logo href="/" className="relative text-background" />
        <div className="relative space-y-6">
          <h2 className="font-display text-3xl font-bold leading-tight">
            The trust-first marketplace for influencer marketing.
          </h2>
          <ul className="space-y-4 text-sm text-background/80">
            {[
              { icon: BadgeCheck, t: 'Verified audiences', d: 'API, live, and self-reported tiers — always transparent.' },
              { icon: Lock, t: 'Escrow protection', d: 'Funds released only when you approve the work.' },
              { icon: Sparkles, t: 'AI matching', d: 'Describe your campaign; get the best-fit creators instantly.' },
            ].map((f) => (
              <li key={f.t} className="flex gap-3">
                <f.icon className="mt-0.5 size-5 shrink-0 text-background" />
                <span>
                  <span className="font-semibold text-background">{f.t}.</span> {f.d}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-background/60">
          © {new Date().getFullYear()} CreatorHub
        </p>
      </div>

      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo href="/" />
          </div>
          {children}
          <p className="mt-8 text-center text-xs text-muted-foreground">
            By continuing you agree to our{' '}
            <Link href="/how-it-works" className="underline underline-offset-2">
              terms
            </Link>{' '}
            and acknowledge this is a demo platform.
          </p>
        </div>
      </div>
    </div>
  );
}
