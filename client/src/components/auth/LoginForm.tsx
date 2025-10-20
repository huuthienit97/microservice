'use client';

// ============================================================================
// LOGIN FORM COMPONENT
// ============================================================================

import React, { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import GoogleSignInButton from './GoogleSignInButton';
import { useAuth } from '@/contexts/AuthContext';
import { LoginRequest } from '@/types/auth';
import { useTranslations } from 'next-intl';

interface LoginFormProps {
  redirectTo?: string;
  onSuccess?: () => void;
}

interface FormErrors {
  email?: string;
  password?: string;
  general?: string;
}

export function LoginForm({ redirectTo = '/dashboard', onSuccess }: LoginFormProps) {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;
  const { login, loading } = useAuth();
  const t = useTranslations('Auth.login');
  const tCommon = useTranslations('Common');

  // Form state
  const [formData, setFormData] = useState<LoginRequest>({
    email: '',
    password: '',
    rememberMe: false,
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);

  // ============================================================================
  // VALIDATION
  // ============================================================================

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Email validation
    if (!formData.email) {
      newErrors.email = locale === 'vi' ? 'Email là bắt buộc' : 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = locale === 'vi' ? 'Email không hợp lệ' : 'Invalid email format';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = locale === 'vi' ? 'Mật khẩu là bắt buộc' : 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = locale === 'vi' ? 'Mật khẩu phải có ít nhất 6 ký tự' : 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    // Clear error when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors(prev => ({
        ...prev,
        [name]: undefined,
      }));
    }
  };

  const performRedirect = async (url: string) => {
    console.log('🔄 Performing redirect to:', url);
    
    try {
      // Use window.location for more reliable redirect
      window.location.href = url;
    } catch (error) {
      console.error('❌ Window redirect failed, trying router.push:', error);
      router.push(url);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      console.log('🔄 Attempting login with data:', { email: formData.email });
      await login(formData);
      console.log('✅ Login successful!');
      
      // Success callback
      if (onSuccess) {
        console.log('🔄 Executing onSuccess callback');
        onSuccess();
      } else {
        // Clean redirectTo path - remove existing locale prefix if present
        let cleanRedirectTo = redirectTo;
        
        // Check if redirectTo already has a locale prefix
        const localePattern = /^\/[a-z]{2}(\/|$)/;
        if (localePattern.test(redirectTo)) {
          // Remove existing locale prefix (e.g., /en/dashboard -> /dashboard)
          cleanRedirectTo = redirectTo.replace(/^\/[a-z]{2}/, '');
          console.log('🔧 Stripped existing locale from redirectTo:', redirectTo, '->', cleanRedirectTo);
        }
        
        // Ensure cleanRedirectTo starts with /
        if (!cleanRedirectTo.startsWith('/')) {
          cleanRedirectTo = '/' + cleanRedirectTo;
        }
        
        const redirectUrl = `/${locale}${cleanRedirectTo}`;
        console.log('🔄 Will redirect to:', redirectUrl);
        console.log('🔄 Current URL:', window.location.href);
        console.log('🔧 Debug - locale:', locale, 'cleanRedirectTo:', cleanRedirectTo);
        
        // Show success message
        console.log('🎉 Redirecting to dashboard...');
        
        // Add delay to ensure auth state is updated
        setTimeout(() => {
          performRedirect(redirectUrl);
        }, 1000);
      }
    } catch (error) {
      console.error('❌ Login failed:', error);
      setErrors({
        general: error instanceof Error ? error.message : t('serverError'),
      });
    }
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-300">
      <div className="max-w-md w-full space-y-8">
        {/* Language & Theme Switchers */}
        <div className="flex justify-between items-center">
          <ThemeSwitcher />
          <LanguageSwitcher variant="minimal" />
        </div>
        
        {/* Header */}
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900 dark:text-gray-100">
            {t('title')}
          </h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            {locale === 'vi' ? 'Chưa có tài khoản?' : "Don't have an account?"}{' '}
            <a
              href={`/${locale}/auth/register`}
              className="font-medium text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 transition-colors"
            >
              {locale === 'vi' ? 'Đăng ký miễn phí' : 'Sign up for free'}
            </a>
          </p>
        </div>

        {/* Form */}
        <Card className="p-8">
          {/* Google Sign In Button */}
          <GoogleSignInButton 
            mode="signin" 
            onSuccess={onSuccess}
          />
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* General Error */}
            {errors.general && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                <p className="text-sm text-red-600 dark:text-red-400">{errors.general}</p>
              </div>
            )}

            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t('email')}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleInputChange}
                className={`
                  w-full px-3 py-2 border rounded-lg shadow-sm placeholder-gray-400 dark:placeholder-gray-500
                  bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
                  focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                  dark:focus:ring-blue-400 dark:focus:border-blue-400
                  transition-colors duration-200
                  ${errors.email ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'}
                `}
                placeholder={t('emailPlaceholder')}
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.email}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t('password')}
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className={`
                    w-full px-3 py-2 pr-10 border rounded-lg shadow-sm placeholder-gray-400 dark:placeholder-gray-500
                    bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
                    focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                    dark:focus:ring-blue-400 dark:focus:border-blue-400
                    transition-colors duration-200
                    ${errors.password ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'}
                  `}
                  placeholder={t('passwordPlaceholder')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-5 w-5" />
                  ) : (
                    <EyeIcon className="h-5 w-5" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.password}</p>
              )}
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="rememberMe"
                  name="rememberMe"
                  type="checkbox"
                  checked={formData.rememberMe}
                  onChange={handleInputChange}
                  className="h-4 w-4 text-blue-600 dark:text-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded transition-colors"
                />
                <label htmlFor="rememberMe" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                  {locale === 'vi' ? 'Ghi nhớ đăng nhập' : 'Remember me'}
                </label>
              </div>

              <div className="text-sm">
                <a
                  href={`/${locale}/auth/forgot-password`}
                  className="font-medium text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 transition-colors"
                >
                  {t('forgotPassword')}
                </a>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={loading}
              className="w-full"
              variant="default"
            >
              {loading ? t('signingIn') : t('title')}
            </Button>

            
          </form>
        </Card>

        {/* Footer */}
        <div className="text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {locale === 'vi' 
              ? 'Bằng cách đăng nhập, bạn đồng ý với' 
              : 'By signing in, you agree to our'
            }{' '}
            <a href={`/${locale}/terms`} className="underline hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
              {locale === 'vi' ? 'Điều khoản sử dụng' : 'Terms of Service'}
            </a>{' '}
            {locale === 'vi' ? 'và' : 'and'}{' '}
            <a href={`/${locale}/privacy`} className="underline hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
              {locale === 'vi' ? 'Chính sách bảo mật' : 'Privacy Policy'}
            </a>
            {locale === 'vi' ? ' của chúng tôi.' : '.'} 
          </p>
        </div>
      </div>
    </div>
  );
} 