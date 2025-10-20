import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AdminUsersClient } from './AdminUsersClient';

interface AdminUsersPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminUsersPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'AdminUsers' });

  const siteTitle = 'NEXTVISION AI';
  const pageTitle = t('title');

  return {
    title: `${pageTitle} - ${siteTitle}`,
    description: t('description'),
    keywords: locale === 'vi'
      ? ['admin', 'users', 'quản trị', 'người dùng', 'quản lý người dùng', 'user management', 'quản trị viên']
      : ['admin', 'users', 'administration', 'user management', 'management', 'administrator'],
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
      canonical: `https://nextvision.ai/${locale}/admin/users`,
      languages: {
        'vi': 'https://nextvision.ai/vi/admin/users',
        'en': 'https://nextvision.ai/en/admin/users',
        'x-default': 'https://nextvision.ai/en/admin/users',
      },
    },
  };
}

export default function AdminUsersPage({ params }: AdminUsersPageProps) {
  return <AdminUsersClient params={params} />;
}
