import type { Metadata } from 'next';
import { Eyebrow } from '@/components/marketing/section';
import { Reveal } from '@/components/motion/reveal';
import { AiMatchPanel } from './panel';

export const metadata: Metadata = { title: 'AI Match' };

const STEPS = [
  { n: '01', label: 'Parse intent', desc: 'We read your brief for niche, platform, budget, and goal.' },
  { n: '02', label: 'Semantic search', desc: 'We rank verified creators by how closely they fit your ask.' },
  { n: '03', label: 'Explain the fit', desc: 'You get the shortlist plus the reasoning behind each match.' },
];

export default function AiMatchPage() {
  return (
    <section className="container-tight py-16 lg:py-24">
      <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
        {/* Left rail: editorial intro + how it works */}
        <Reveal>
          <Eyebrow>AI matching, free for members</Eyebrow>
          <h1 className="mt-6 text-balance font-display text-[2.4rem] font-medium leading-[1.04] tracking-tight sm:text-5xl">
            Describe your campaign, get a{' '}
            <span className="italic text-primary">verified</span> shortlist.
          </h1>
          <p className="mt-6 max-w-md text-pretty text-lg leading-relaxed text-muted-foreground">
            Write the brief in plain language. We parse your intent, run a semantic search across
            verified creators, and explain why each one fits.
          </p>

          <ol className="mt-12 divide-y divide-border/70 border-y border-border/70">
            {STEPS.map((s) => (
              <li key={s.n} className="flex items-start gap-5 py-5">
                <span className="font-display text-lg font-medium text-primary/90">{s.n}</span>
                <div>
                  <p className="font-display text-base font-medium tracking-tight">{s.label}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>

        {/* Right: the working panel */}
        <Reveal delay={0.1}>
          <AiMatchPanel />
        </Reveal>
      </div>
    </section>
  );
}
