import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import I18nProvider from "@/components/ui/I18nProvider";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

// Base metadata - will be enhanced by I18nProvider
export const metadata: Metadata = {
  title: {
    default: "NEXTVISION AI - Revolutionary AI Platform for Media & NFT",
    template: "%s | NEXTVISION AI"
  },
  description: "Ignite creativity – Elevate experiences – Lead digital transformation. AI and Blockchain applications for comprehensive digital media content production, NFT and copyright protection.",
  keywords: "AI, artificial intelligence, blockchain, NFT, media production, content creation, video advertising, podcast, music video, digital content, entertainment, nextvision",
  authors: [{ name: "NEXTVISION AI Team" }],
  creator: "NEXTVISION AI",
  publisher: "NEXTVISION AI",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://nextvisions.ai'),
  alternates: {
    canonical: '/',
    languages: {
      'en': '/',
      'vi': '/',
    },
  },
  openGraph: {
    title: "NEXTVISION AI - Revolutionary AI Platform for Media & NFT",
    description: "Ignite creativity with AI and Blockchain. Comprehensive solutions for digital content production, NFT and copyright protection.",
    url: 'https://nextvisions.ai',
    siteName: 'NEXTVISION AI',
    images: [
      {
        url: '/nextvision-og.jpg',
        width: 1200,
        height: 630,
        alt: 'NEXTVISION AI Platform',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "NEXTVISION AI - Revolutionary AI Platform for Media & NFT",
    description: "Ignite creativity with AI and Blockchain. Comprehensive solutions for digital content production and NFT.",
    images: ['/nextvision-twitter.jpg'],
    creator: '@nextvision_ai',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' }
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/apple-touch-icon.svg', sizes: '180x180', type: 'image/svg+xml' },
      { url: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }
    ],
  },
  colorScheme: 'dark light',
};

// Viewport configuration for theme colors and responsive behavior
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#DC2626' }
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="antialiased dark">
        <I18nProvider>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}