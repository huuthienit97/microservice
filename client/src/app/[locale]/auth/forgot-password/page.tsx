'use client';

import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation'; 
import { authService } from '@/lib/auth.service';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { useTranslations } from 'next-intl';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;
  const t = useTranslations('Auth.forgotPassword');
  const tCommon = useTranslations('Common');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      setStatus('error');
      setMessage('Vui lòng nhập địa chỉ email.');
      return;
    }

    setStatus('loading');
    setMessage('');

    try {
      await authService.forgotPassword(email);
      setStatus('success');
      setMessage('Chúng tôi đã gửi liên kết đặt lại mật khẩu đến email của bạn. Vui lòng kiểm tra hộp thư (kể cả thư mục spam).');
    } catch (error: any) {
      setStatus('error');
      setMessage(error.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    }
  };

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-300">
      <div className="max-w-md w-full space-y-8">
        {/* Language & Theme Switchers */}
        <div className="flex justify-between items-center">
          <ThemeSwitcher />
          <LanguageSwitcher variant="minimal" />
        </div>
        
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900 dark:text-gray-100">
            {t('title')}
          </h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            {locale === 'vi' 
              ? 'Nhập địa chỉ email của bạn để nhận liên kết đặt lại mật khẩu'
              : 'Enter your email address to receive a password reset link'
            }
          </p>
        </div>

        <Card className="p-8">
          {status === 'success' ? (
            <div className="text-center space-y-4">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/20">
                <svg className="h-6 w-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                {locale === 'vi' ? 'Email đã được gửi!' : 'Email sent!'}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">{message}</p>
              
              <div className="space-y-3">
                <Button
                  onClick={() => {
                    setStatus('idle');
                    setMessage('');
                    setEmail('');
                  }}
                  variant="outline"
                  className="w-full"
                >
                  {locale === 'vi' ? 'Gửi lại email' : 'Resend email'}
                </Button>
                
                <Button
                  onClick={() => router.push(`/${locale}/auth/login`)}
                  className="w-full"
                >
                  {locale === 'vi' ? 'Về trang đăng nhập' : 'Back to login'}
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {locale === 'vi' ? 'Địa chỉ email' : 'Email address'}
                </label>
                <div className="mt-1">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md placeholder-gray-400 dark:placeholder-gray-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:focus:ring-blue-400 dark:focus:border-blue-400 sm:text-sm transition-colors duration-200"
                    placeholder={locale === 'vi' ? 'Nhập địa chỉ email của bạn' : 'Enter your email address'}
                  />
                </div>
                {email && !validateEmail(email) && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {locale === 'vi' ? 'Định dạng email không hợp lệ' : 'Invalid email format'}
                  </p>
                )}
              </div>

              {status === 'error' && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-red-800 dark:text-red-400">{message}</p>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <Button
                  type="submit"
                  disabled={status === 'loading' || !email || !validateEmail(email)}
                  className="w-full flex justify-center"
                >
                  {status === 'loading' ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      {locale === 'vi' ? 'Đang gửi...' : 'Sending...'}
                    </>
                  ) : (
                    locale === 'vi' ? 'Gửi liên kết đặt lại mật khẩu' : 'Send password reset link'
                  )}
                </Button>
              </div>
            </form>
          )}
        </Card>

        <div className="text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {t('backToLogin')}{' '}
            <button
              onClick={() => router.push(`/${locale}/auth/login`)}
              className="font-medium text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 transition-colors"
            >
              {locale === 'vi' ? 'Đăng nhập ngay' : 'Sign in now'}
            </button>
          </p>
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {locale === 'vi' ? 'Chưa có tài khoản?' : "Don't have an account?"}{' '}
            <button
              onClick={() => router.push(`/${locale}/auth/register`)}
              className="font-medium text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 transition-colors"
            >
              {locale === 'vi' ? 'Đăng ký miễn phí' : 'Sign up for free'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
} 