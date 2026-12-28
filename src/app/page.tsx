import type { Metadata } from 'next';
import LandingContent from '@/components/landing/LandingContent';
import { APP_NAME, APP_DESCRIPTION, APP_URL } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Mind Sensei',
  description: 'Train focus, memory, reaction speed, and logical reasoning with focused exercises. Privacy-first, offline after initial setup, adaptive difficulty.',
  openGraph: {
    title: 'Mind Sensei',
    description: 'Practice focus, memory, reaction speed, and logic. No accounts, no tracking, offline after setup.',
    type: 'website',
  },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: APP_NAME,
  description: APP_DESCRIPTION,
  url: APP_URL,
  applicationCategory: 'HealthApplication',
  operatingSystem: 'Any (web browser)',
  browserRequirements: 'Requires JavaScript and IndexedDB.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  featureList: ['Focus training', 'Working memory training', 'Reaction time training', 'Logical reasoning training'],
  isAccessibleForFree: true,
};

export default function HomePage() {
  return (
    <>
      {/* Rendered as text content so no dangerouslySetInnerHTML is needed. */}
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      <LandingContent />
    </>
  );
}
