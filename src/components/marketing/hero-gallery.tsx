'use client';

import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * HeroGallery — two columns of creator imagery that scroll vertically in
 * opposite directions (onething/framer-style). The continuous loop is a CSS
 * marquee (paused under prefers-reduced-motion via the global guard); the
 * entrance is a framer reveal on a separate wrapper so the transforms never
 * fight. Images come from real featured gigs, falling back to local art.
 */
function Column({
  images,
  reverse,
  duration,
}: {
  images: string[];
  reverse?: boolean;
  duration: number;
}) {
  // Double the set so translateY(-50%) loops seamlessly.
  const loop = [...images, ...images];
  return (
    <div
      className={cn('flex animate-marquee-y flex-col gap-4', reverse && '[animation-direction:reverse]')}
      style={{ animationDuration: `${duration}s` }}
    >
      {loop.map((src, i) => (
        <div
          key={i}
          className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-border bg-secondary shadow-[0_18px_40px_-26px_rgba(40,20,10,0.5)]"
        >
          <Image
            src={src}
            alt=""
            fill
            sizes="(max-width: 1024px) 40vw, 240px"
            className="object-cover"
          />
          <div className="absolute inset-0 ring-1 ring-inset ring-black/5" />
        </div>
      ))}
    </div>
  );
}

export function HeroGallery({ images }: { images: string[] }) {
  const reduce = useReducedMotion();

  // Guarantee enough tiles per column for a tall, seamless loop.
  const pool = images.length >= 4 ? images : [...images, ...images, ...images].slice(0, 6);
  const colA = pool.filter((_, i) => i % 2 === 0);
  const colB = pool.filter((_, i) => i % 2 === 1);

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
      className="mask-fade-y relative grid h-[30rem] grid-cols-2 gap-4 overflow-hidden sm:h-[34rem]"
      aria-hidden
    >
      <Column images={colA} duration={34} />
      <Column images={colB} reverse duration={40} />
    </motion.div>
  );
}
