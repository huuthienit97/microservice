import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AdminStorageClient from './AdminStorageClient';

interface AdminStoragePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminStoragePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'AdminStorage' });

  const siteTitle = 'NEXTVISION AI';
  const pageTitle = t('title');

  return {
    title: `${pageTitle} - ${siteTitle}`,
    description: t('description'),
    keywords: locale === 'vi'
      ? ['admin', 'storage management', 'quản trị', 'quản lý lưu trữ', 'storage', 'files', 'quản lý file']
      : ['admin', 'storage management', 'administration', 'storage', 'files', 'file management'],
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
      canonical: `https://nextvision.ai/${locale}/admin/storage`,
      languages: {
        'vi': 'https://nextvision.ai/vi/admin/storage',
        'en': 'https://nextvision.ai/en/admin/storage',
        'x-default': 'https://nextvision.ai/en/admin/storage',
      },
    },
  };
}

export default function AdminStoragePage() {
  return <AdminStorageClient />;
}
