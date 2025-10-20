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
    ? 'Quên mật khẩu - NEXTVISION AI'
    : 'Forgot Password - NEXTVISION AI';
    
  const description = isVietnamese 
    ? 'Đặt lại mật khẩu cho tài khoản NEXTVISION AI của bạn. Khôi phục quyền truy cập vào các công cụ AI cho media và âm nhạc.'
    : 'Reset your NEXTVISION AI account password. Restore access to AI tools for media and music production.';
  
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
      url: `/${locale}/auth/forgot-password`,
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
    alternates: {
      languages: {
        'vi': '/vi/auth/forgot-password',
        'en': '/en/auth/forgot-password',
      },
    },
  };
}

export default function ForgotPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
