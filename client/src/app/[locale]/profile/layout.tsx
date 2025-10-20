import type { Metadata } from 'next';
import { Locale } from '@/i18n/config';

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isVietnamese = locale === 'vi';
  
  const title = isVietnamese 
    ? 'Hồ sơ cá nhân - NEXTVISION AI'
    : 'User Profile - NEXTVISION AI';
    
  const description = isVietnamese
    ? 'Quản lý thông tin cá nhân, cài đặt tài khoản và tổ chức doanh nghiệp trên nền tảng NEXTVISION AI.'
    : 'Manage personal information, account settings and business organization on NEXTVISION AI platform.';
    
  const keywords = isVietnamese
    ? ['hồ sơ cá nhân', 'cài đặt tài khoản', 'thông tin cá nhân', 'tổ chức doanh nghiệp', 'quản lý profile', 'NEXTVISION AI']
    : ['user profile', 'account settings', 'personal information', 'business organization', 'profile management', 'NEXTVISION AI'];

  return {
    title,
    description,
    keywords,
    robots: 'noindex, nofollow', // Profile pages should not be indexed
    openGraph: {
      title,
      description,
      type: 'profile',
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
  };
}

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
