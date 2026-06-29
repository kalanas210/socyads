import type { Metadata } from 'next';
import { Inter_Tight, Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

// Inter Tight: a compact, confident grotesque for the dark app UI + body.
const sans = Inter_Tight({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
// Fraunces: an editorial variable serif (optical sizing) for the dark app.
const display = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  style: ['normal', 'italic'],
});
// Plus Jakarta Sans: the modern geometric grotesque that drives the whole
// socyads marketing surface (display + body), scoped via .theme-editorial.
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'socyads · Hire verified social media creators',
    template: '%s · socyads',
  },
  description:
    'socyads connects brands with genuinely verified social media creators for sponsored content, ads, and reviews, with safe escrow payments and in-platform collaboration.',
  metadataBase: new URL(process.env.APP_URL ?? 'http://localhost:3000'),
  openGraph: { type: 'website', siteName: 'socyads' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${sans.variable} ${display.variable} ${jakarta.variable} font-sans`}>
        {children}
        <Toaster richColors closeButton position="top-center" theme="dark" />
      </body>
    </html>
  );
}
