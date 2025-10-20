import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AdminDashboardClient } from './AdminDashboardClient';

interface AdminDashboardPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminDashboardPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'AdminDashboard' });

  const siteTitle = 'NEXTVISION AI';
  const pageTitle = t('title');

  return {
    title: `${pageTitle} - ${siteTitle}`,
    description: t('description'),
    keywords: locale === 'vi'
      ? ['admin', 'dashboard', 'quản trị', 'bảng điều khiển', 'hệ thống', 'user management', 'quản lý người dùng']
      : ['admin', 'dashboard', 'administration', 'control panel', 'system', 'user management', 'management'],
    authors: [{ name: 'NEXTVISION AI Admin Team' }],
    robots: 'noindex, nofollow', // Admin pages should not be indexed
    openGraph: {
      title: `${pageTitle} - ${siteTitle}`,
      description: t('description'),
      type: 'website',
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      siteName: siteTitle,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${pageTitle} - ${siteTitle}`,
      description: t('description'),
      creator: '@nextvisionai',
    },
    alternates: {
      canonical: `https://nextvision.ai/${locale}/admin/dashboard`,
      languages: {
        'vi': 'https://nextvision.ai/vi/admin/dashboard',
        'en': 'https://nextvision.ai/en/admin/dashboard',
        'x-default': 'https://nextvision.ai/en/admin/dashboard',
      },
    },
  };
}

export default function AdminDashboardPage({ params }: AdminDashboardPageProps) {
  return <AdminDashboardClient params={params} />;
}
