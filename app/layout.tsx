import type { Metadata, Viewport } from 'next';
import { Manrope, Lora, Amiri } from 'next/font/google';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
});

const lora = Lora({
  subsets: ['latin'],
  variable: '--font-lora',
  display: 'swap',
});

const amiri = Amiri({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F7F4EB' },
    { media: '(prefers-color-scheme: dark)', color: '#161A18' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'AYATI — Read. Understand. Reflect.',
  description:
    'Mobile-first Quran reading, study, and daily habit-building application with immersive vertical ayah scrolling, authentic Arabic typography, multilingual support, and private reflections.',
  applicationName: 'AYATI',
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'AYATI',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'AYATI — Read. Understand. Reflect.',
    description:
      'Replace mindless scrolling with quiet, immersive Quran reading, deep study, and daily reflection.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AYATI — Read. Understand. Reflect.',
    description:
      'Replace mindless scrolling with quiet, immersive Quran reading, deep study, and daily reflection.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${manrope.variable} ${lora.variable} ${amiri.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-dvh bg-[#F7F4EB] text-[#102C26] dark:bg-[#161A18] dark:text-[#F2EFE6] antialiased selection:bg-[#286652]/20 selection:text-[#102C26] dark:selection:bg-[#D6B981]/25 dark:selection:text-[#F7F4EB]"
      >
        {children}
      </body>
    </html>
  );
}
