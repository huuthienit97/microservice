import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AdminRolesClient } from './AdminRolesClient';

interface AdminRolesPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminRolesPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'AdminRoles' });

  const siteTitle = 'NEXTVISION AI';
  const pageTitle = t('title');

  return {
    title: `${pageTitle} - ${siteTitle}`,
    description: t('description'),
    keywords: locale === 'vi'
      ? ['admin', 'roles', 'permissions', 'quản trị', 'vai trò', 'phân quyền', 'quản lý quyền']
      : ['admin', 'roles', 'permissions', 'administration', 'roles management', 'access control'],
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
      canonical: `https://nextvision.ai/${locale}/admin/roles`,
      languages: {
        'vi': 'https://nextvision.ai/vi/admin/roles',
        'en': 'https://nextvision.ai/en/admin/roles',
        'x-default': 'https://nextvision.ai/en/admin/roles',
      },
    },
  };
}

export default function AdminRolesPage({ params }: AdminRolesPageProps) {
  return <AdminRolesClient params={params} />;
}
