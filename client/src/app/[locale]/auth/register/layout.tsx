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
    ? 'Đăng ký - NEXTVISION AI'
    : 'Sign Up - NEXTVISION AI';
    
  const description = isVietnamese 
    ? 'Tạo tài khoản miễn phí để truy cập nền tảng AI cho media và giải trí. Bắt đầu sản xuất nội dung với công nghệ AI tiên tiến.'
    : 'Create a free account to access the AI platform for media and entertainment. Start producing content with advanced AI technology.';
  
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
      url: `/${locale}/auth/register`,
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
    alternates: {
      languages: {
        'vi': '/vi/auth/register',
        'en': '/en/auth/register',
      },
    },
  };
}

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
