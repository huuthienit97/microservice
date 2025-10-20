import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AdminOrganizationsClient } from './AdminOrganizationsClient';

interface AdminOrganizationsPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminOrganizationsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'AdminOrganizations' });

  const siteTitle = 'NEXTVISION AI';
  const pageTitle = t('title');

  return {
    title: `${pageTitle} - ${siteTitle}`,
    description: t('description'),
    keywords: locale === 'vi'
      ? ['admin', 'organizations', 'quản trị', 'tổ chức', 'quản lý tổ chức', 'organization management', 'quản trị viên']
      : ['admin', 'organizations', 'administration', 'organization management', 'management', 'administrator'],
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
      canonical: `https://nextvision.ai/${locale}/admin/organizations`,
      languages: {
        'vi': 'https://nextvision.ai/vi/admin/organizations',
        'en': 'https://nextvision.ai/en/admin/organizations',
        'x-default': 'https://nextvision.ai/en/admin/organizations',
      },
    },
  };
}

export default function AdminOrganizationsPage({ params }: AdminOrganizationsPageProps) {
  return <AdminOrganizationsClient params={params} />;
}
