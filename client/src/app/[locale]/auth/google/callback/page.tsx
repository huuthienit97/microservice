'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { authService } from '@/lib/auth.service';
import { Card } from '@/components/ui/Card';
import { useTranslations } from 'next-intl';
import { toast } from 'react-hot-toast';

export default function GoogleCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshToken, updateUser } = useAuth(); // Use refreshToken to refresh auth state
  const t = useTranslations('Auth');
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(true);

  useEffect(() => {
    const handleGoogleCallback = async () => {
      try {
        // Get authorization code and state from URL
        const code = searchParams.get('code');
        const state = searchParams.get('state');
        const error = searchParams.get('error');

        // Check for OAuth error
        if (error) {
          throw new Error(error === 'access_denied' 
            ? 'You denied access to your Google account' 
            : `Google authentication failed: ${error}`
          );
        }

        // Validate code and state
        if (!code) {
          throw new Error('Authorization code is missing');
        }

        // Verify state (CSRF protection)
        const savedState = sessionStorage.getItem('google_oauth_state');
        const savedMode = sessionStorage.getItem('google_oauth_mode') || 'signin';
        
        if (savedState && state !== savedState) {
          throw new Error('Invalid state parameter. Please try again.');
        }

        // Call backend to exchange code for tokens
        const response = await authService.handleGoogleCallback(code, state || '');
        
        // Clear saved state
        sessionStorage.removeItem('google_oauth_state');
        sessionStorage.removeItem('google_oauth_mode');

        // Update auth context  
        if (response && response.user) {
          // Token has been set by authService.handleGoogleCallback
          // Update user in auth context
          updateUser(response.user);
          
          // Show success message
          toast.success(
            savedMode === 'signup' 
              ? t('signUpSuccess') 
              : t('signInSuccess')
          );

          // Redirect to dashboard or intended page
          const redirectTo = sessionStorage.getItem('redirect_after_login') || '/dashboard';
          sessionStorage.removeItem('redirect_after_login');
          
          // Use window.location for more reliable redirect
          window.location.href = redirectTo;
        }
      } catch (error: any) {
        console.error('Google callback error:', error);
        setError(error.message || 'Authentication failed. Please try again.');
        setIsProcessing(false);
        
        // Redirect to login after delay
        setTimeout(() => {
          router.push('/auth/login');
        }, 3000);
      }
    };

    handleGoogleCallback();
  }, [searchParams, router, updateUser, t]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        <Card className="p-8 text-center">
          {isProcessing ? (
            <>
              <div className="mb-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/20">
                  <svg
                    className="animate-spin h-8 w-8 text-blue-600 dark:text-blue-400"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                </div>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                {t('processingGoogleSignIn')}
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t('pleaseWait')}
              </p>
            </>
          ) : error ? (
            <>
              <div className="mb-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/20">
                  <svg
                    className="h-8 w-8 text-red-600 dark:text-red-400"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                {t('authenticationFailed')}
              </h2>
              <p className="text-sm text-red-600 dark:text-red-400 mb-4">
                {error}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t('redirectingToLogin')}
              </p>
            </>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
