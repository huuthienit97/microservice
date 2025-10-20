import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'NEXTVISION AI',
  description: 'AI for Media, Music & Future - Advanced AI platform for media and entertainment content production',
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.svg',
    apple: '/apple-touch-icon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Root layout only handles metadata
  // Actual HTML structure is in [locale]/layout.tsx
  return children;
} 