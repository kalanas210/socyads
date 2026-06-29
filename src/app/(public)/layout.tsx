import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter } from '@/components/layout/site-footer';
import { AnnouncementBar } from '@/components/layout/announcement-bar';

/**
 * Public/marketing surface. Wrapped in `.theme-editorial`, which redefines the
 * design tokens to the light, paper-and-ink editorial palette. The dark app
 * chrome (auth, dashboard, admin) lives outside this group and is untouched.
 */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="theme-editorial relative flex min-h-dvh flex-col bg-background text-foreground">
      {/* Fixed paper grain over the whole surface, below all content. */}
      <div
        aria-hidden
        className="grain pointer-events-none fixed inset-0 z-0 opacity-[0.035] mix-blend-multiply"
      />
      <div className="relative z-10 flex min-h-dvh flex-col">
        <AnnouncementBar />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>
    </div>
  );
}
