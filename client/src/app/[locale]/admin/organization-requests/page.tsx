import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AdminOrganizationRequestsClient } from './AdminOrganizationRequestsClient';

interface AdminOrganizationRequestsPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminOrganizationRequestsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'AdminOrganizationRequests' });

  const siteTitle = 'NEXTVISION AI';
  const pageTitle = t('title');

  return {
    title: `${pageTitle} - ${siteTitle}`,
    description: t('description'),
    keywords: locale === 'vi'
      ? ['admin', 'organization requests', 'quản trị', 'yêu cầu tổ chức', 'phê duyệt', 'duyệt tổ chức', 'organization approval']
      : ['admin', 'organization requests', 'administration', 'organization requests', 'approval', 'organization approval'],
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
      canonical: `https://nextvision.ai/${locale}/admin/organization-requests`,
      languages: {
        'vi': 'https://nextvision.ai/vi/admin/organization-requests',
        'en': 'https://nextvision.ai/en/admin/organization-requests',
        'x-default': 'https://nextvision.ai/en/admin/organization-requests',
      },
    },
  };
}

export default function AdminOrganizationRequestsPage() {
  return <AdminOrganizationRequestsClient />;
}
