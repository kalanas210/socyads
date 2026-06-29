import type { Metadata } from 'next';
import { Inter_Tight, Fraunces } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

// Inter Tight: a compact, confident grotesque for UI + body.
const sans = Inter_Tight({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
// Fraunces: an editorial variable serif (optical sizing) for display headings.
const display = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  style: ['normal', 'italic'],
});

export const metadata: Metadata = {
  title: {
    default: 'CreatorHub · Hire verified social media creators',
    template: '%s · CreatorHub',
  },
  description:
    'CreatorHub connects brands with genuinely verified social media creators for sponsored content, ads, and reviews, with safe escrow payments and in-platform collaboration.',
  metadataBase: new URL(process.env.APP_URL ?? 'http://localhost:3000'),
  openGraph: { type: 'website', siteName: 'CreatorHub' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${sans.variable} ${display.variable} font-sans`}>
        {children}
        <Toaster richColors closeButton position="top-center" theme="dark" />
      </body>
    </html>
  );
}
