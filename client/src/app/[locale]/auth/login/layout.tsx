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
    ? 'Đăng nhập - NEXTVISION AI'
    : 'Sign In - NEXTVISION AI';
    
  const description = isVietnamese 
    ? 'Đăng nhập vào nền tảng AI tiên tiến cho sản xuất nội dung truyền thông và giải trí. Truy cập các công cụ AI mạnh mẽ cho media, âm nhạc và NFTs.'
    : 'Sign in to the advanced AI platform for media and entertainment content production. Access powerful AI tools for media, music, and NFTs.';
  
  return {
    title,
    description,
    robots: 'index, follow',
    openGraph: {
      title,
      description,
      type: 'website',
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      siteName: 'NEXTVISION AI',
      url: `/${locale}/auth/login`,
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
    alternates: {
      languages: {
        'vi': '/vi/auth/login',
        'en': '/en/auth/login',
      },
    },
  };
}

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
