import type { Metadata } from 'next';
import { Locale } from '@/i18n/config';

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isVietnamese = locale === 'vi';
  
  const siteTitle = 'NEXTVISION AI';
  const tagline = 'AI for Media, Music & Future';
  
  // Default auth metadata - will be overridden by specific pages if needed
  const title = isVietnamese 
    ? `Xác thực - ${siteTitle}`
    : `Authentication - ${siteTitle}`;
    
  const description = isVietnamese 
    ? 'Đăng nhập hoặc đăng ký để truy cập nền tảng AI tiên tiến cho sản xuất nội dung truyền thông và giải trí.'
    : 'Sign in or sign up to access the advanced AI platform for media and entertainment content production.';
  
  return {
    title,
    description,
    robots: 'index, follow',
    openGraph: {
      title,
      description,
      type: 'website',
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      siteName: siteTitle,
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
  };
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
