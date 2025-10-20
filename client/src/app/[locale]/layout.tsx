import type { Metadata } from 'next';
import { Nunito } from 'next/font/google';
import '../globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { NotificationProvider } from '@/contexts/NotificationContext';
import { Toaster } from 'react-hot-toast';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { localeConfig, Locale } from '@/i18n/config';
import { JsonLd, generateOrganizationSchema, generateWebsiteSchema, generateSoftwareApplicationSchema } from '@/components/seo/JsonLd';
import Notification from '@/components/ui/Notification';

const nunito = Nunito({ 
  subsets: ['latin', 'vietnamese'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-nunito',
  display: 'swap',
});

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isVietnamese = locale === 'vi';
  
  const siteTitle = 'NEXTVISION AI';
  const tagline = 'AI for Media, Music & Future';
  
  const title = `${siteTitle} - ${tagline}`;
  const description = isVietnamese 
    ? 'Nền tảng AI tiên tiến cho sản xuất nội dung truyền thông và giải trí, cung cấp giải pháp toàn diện từ video quảng cáo đến âm nhạc và NFTs.'
    : 'Advanced AI platform for media and entertainment content production, providing comprehensive solutions from advertising videos to music and NFTs.';
  
  const keywords = isVietnamese
    ? ['AI', 'trí tuệ nhân tạo', 'media', 'âm nhạc', 'NFT', 'video quảng cáo', 'sản xuất nội dung', 'giải trí', 'công nghệ', 'tương lai']
    : ['AI', 'artificial intelligence', 'media', 'music', 'NFT', 'advertising videos', 'content production', 'entertainment', 'technology', 'future'];
  
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://nextvision.ai'),
    title,
    description,
    keywords,
    authors: [{ name: 'NEXTVISION AI Team' }],
    robots: 'index, follow',
    openGraph: {
      title,
      description,
      type: 'website',
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      siteName: siteTitle,
      images: [
        {
          url: '/og-image.jpg',
          width: 1200,
          height: 630,
          alt: `${siteTitle} - ${tagline}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/twitter-image.jpg'],
      creator: '@nextvisionai',
    },
    applicationName: siteTitle,
    generator: 'Next.js',
    referrer: 'origin-when-cross-origin',
    alternates: {
      canonical: `https://nextvision.ai/${locale}`,
      languages: {
        'vi': 'https://nextvision.ai/vi',
        'en': 'https://nextvision.ai/en',
        'x-default': 'https://nextvision.ai/en',
      },
    },
    manifest: '/manifest.json',
  };
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'dark light',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#111827' },
  ],
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  
  // Load messages directly
  const messages = (await import(`../../messages/${locale}.json`)).default;
  const config = localeConfig[locale];

  return (
    <html lang={locale} dir={config.direction} className="h-full dark" suppressHydrationWarning>
      <body className={`${nunito.className} h-full antialiased bg-gray-900 text-gray-100`} suppressHydrationWarning>
        <ThemeProvider defaultTheme="dark">
          <NextIntlClientProvider messages={messages} locale={locale}>
            <AuthProvider>
              <NotificationProvider>
                <div className="min-h-full">
                  {children}
                </div>

                {/* Custom Notification System */}
                <Notification />

                {/* JSON-LD Structured Data */}
                <JsonLd key={`organization-schema-${locale}`} data={generateOrganizationSchema(locale)} />
                <JsonLd key={`website-schema-${locale}`} data={generateWebsiteSchema(locale)} />
                <JsonLd key={`software-schema-${locale}`} data={generateSoftwareApplicationSchema(locale)} />

                <Toaster
                  position="top-right"
                  toastOptions={{
                    duration: 4000,
                    style: {
                      background: 'var(--toast-bg)',
                      color: 'var(--toast-color)',
                    },
                    success: {
                      duration: 3000,
                      iconTheme: {
                        primary: '#22c55e',
                        secondary: '#fff',
                      },
                    },
                    error: {
                      duration: 5000,
                      iconTheme: {
                        primary: '#ef4444',
                        secondary: '#fff',
                      },
                    },
                  }}
                />
              </NotificationProvider>
            </AuthProvider>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}