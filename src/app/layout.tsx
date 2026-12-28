import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import '@/styles/globals.css';
import '@/styles/components.css';
import '@/styles/animations.css';
import '@/styles/appshell.css';
import '@/styles/training.css';
import '@/styles/dashboard.css';
import '@/styles/settings.css';
import '@/styles/completion.css';
import '@/styles/design.css';
import AppShell from '@/components/layout/AppShell';
import AppProvider from '@/components/layout/AppProvider';
import { APP_URL } from '@/lib/constants';

const instrument = localFont({ src: '../assets/fonts/instrument-sans-latin.woff2', variable: '--font-body', display: 'swap', weight: '400 700', fallback: ['Arial'] });
const cormorant = localFont({ src: '../assets/fonts/cormorant-garamond-latin.woff2', variable: '--font-editorial', display: 'swap', weight: '300 700', fallback: ['Georgia'], adjustFontFallback: 'Times New Roman' });

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: 'Mind Sensei',
    template: '%s | Mind Sensei',
  },
  description: 'A privacy-first cognitive performance platform to sharpen focus, memory, reaction speed, and logical thinking. All data stays on your device.',
  keywords: [
    'brain training game online',
    'focus improvement exercises',
    'reaction time test online',
    'improve working memory',
    'cognitive performance app',
    'brain training',
    'mental fitness',
  ],
  authors: [{ name: 'MindSensei' }],
  icons: {
    icon: '/brain.svg',
    apple: '/brain.svg',
  },
  openGraph: {
    title: 'Mind Sensei - Sharpen Your Mind',
    description: 'Train focus, memory, reaction speed, and logic. Privacy-first. No tracking. Your data stays local.',
    type: 'website',
    locale: 'en_US',
    siteName: 'Mind Sensei',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mind Sensei - Cognitive Performance Training',
    description: 'Train focus, memory, reaction speed, and logic. Privacy-first cognitive training.',
  },
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#0b0e0c',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${instrument.variable} ${cormorant.variable}`}>
      <body>
        <AppProvider><AppShell>{children}</AppShell></AppProvider>
      </body>
    </html>
  );
}
