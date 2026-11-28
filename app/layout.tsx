import type { Metadata } from 'next';
import { Barlow_Condensed, DM_Sans } from 'next/font/google';
import './globals.css';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { MemberProvider } from '@/components/MemberProvider';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-barlow-condensed',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'DFC Gym — Neighbourhood Strength & Conditioning',
  description:
    'Neighbourhood strength and conditioning gym featuring live class schedules, trainer bios, membership signup with tokenized billing, and a member portal for monthly billing and workout progress tracking.',
  openGraph: {
    title: 'DFC Gym — Neighbourhood Strength & Conditioning',
    description:
      'Neighbourhood strength and conditioning gym featuring live class schedules, trainer bios, membership signup with tokenized billing, and a member portal for monthly billing and workout progress tracking.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DFC Gym — Neighbourhood Strength & Conditioning',
    description:
      'Neighbourhood strength and conditioning gym on Mercer Ave. Small-group classes, calibrated racks, cedar sauna, and straightforward month-to-month memberships.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${barlowCondensed.variable} ${dmSans.variable}`}>
      <body suppressHydrationWarning className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#141517]">
        <ErrorBoundary>
          <MemberProvider>
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </MemberProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
