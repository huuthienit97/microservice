'use client';

import { useEffect } from 'react';
import { useSearchParams, useParams } from 'next/navigation';
import { LoginForm } from '@/components/auth/LoginForm';
import { toast } from 'react-hot-toast';
import { useTranslations } from 'next-intl';

export default function LoginPage() {
  const searchParams = useSearchParams();
  const params = useParams();
  const locale = params.locale as string;

  // Get redirect destination from URL params
  const redirectTo = searchParams.get('redirect') || '/dashboard';

  useEffect(() => {
    const verified = searchParams.get('verified');
    const reset = searchParams.get('reset');

    if (verified === 'true') {
      const message = locale === 'vi' 
        ? 'Email đã được xác thực thành công! Bạn có thể đăng nhập ngay bây giờ.'
        : 'Email verified successfully! You can now sign in.';
      toast.success(message);
    }

    if (reset === 'true') {
      const message = locale === 'vi'
        ? 'Mật khẩu đã được đặt lại thành công! Vui lòng đăng nhập với mật khẩu mới.'
        : 'Password reset successfully! Please sign in with your new password.';
      toast.success(message);
    }
  }, [searchParams, locale]);

  console.log('🔄 Login page - Redirect destination:', redirectTo);
  console.log('🔄 Login page - Current locale:', locale);

  return <LoginForm redirectTo={redirectTo} />;
}