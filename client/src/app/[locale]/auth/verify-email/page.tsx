'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { authService } from '@/lib/auth.service';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export default function VerifyEmailPage() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'invalid'>('loading');
  const [message, setMessage] = useState('');
  const [user, setUser] = useState<any>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setStatus('invalid');
        setMessage('Token xác thực không hợp lệ hoặc bị thiếu.');
        return;
      }

      try {
        const result = await authService.verifyEmail(token);
        setStatus('success');
        setMessage('Email đã được xác thực thành công!');
        setUser(result.data?.user);
        
        // Redirect to login after 3 seconds
        setTimeout(() => {
          router.push('/auth/login?verified=true');
        }, 3000);
      } catch (error: any) {
        setStatus('error');
        setMessage(error.message || 'Xác thực email thất bại. Token có thể đã hết hạn hoặc không hợp lệ.');
      }
    };

    verifyEmail();
  }, [token, router]);

  const handleResendVerification = async () => {
    if (!user?.email) return;
    
    try {
      await authService.resendEmailVerification(user.email);
      setMessage('Email xác thực mới đã được gửi!');
    } catch (error: any) {
      setMessage('Không thể gửi lại email xác thực: ' + error.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Xác Thực Email
          </h2>
        </div>

        <Card className="p-8">
          <div className="text-center">
            {status === 'loading' && (
              <div className="space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-gray-600">Đang xác thực email của bạn...</p>
              </div>
            )}

            {status === 'success' && (
              <div className="space-y-4">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100">
                  <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900">Thành công!</h3>
                <p className="text-sm text-gray-600">{message}</p>
                {user && (
                  <p className="text-sm text-blue-600">
                    Chào mừng {user.firstName} {user.lastName}!
                  </p>
                )}
                <p className="text-xs text-gray-500">
                  Bạn sẽ được chuyển hướng đến trang đăng nhập trong 3 giây...
                </p>
              </div>
            )}

            {status === 'error' && (
              <div className="space-y-4">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                  <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900">Xác thực thất bại</h3>
                <p className="text-sm text-gray-600">{message}</p>
                
                <div className="space-y-3">
                  {user?.email && (
                    <Button
                      onClick={handleResendVerification}
                      variant="outline"
                      className="w-full"
                    >
                      Gửi lại email xác thực
                    </Button>
                  )}
                  
                  <Button
                    onClick={() => router.push('/auth/login')}
                    className="w-full"
                  >
                    Về trang đăng nhập
                  </Button>
                </div>
              </div>
            )}

            {status === 'invalid' && (
              <div className="space-y-4">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-yellow-100">
                  <svg className="h-6 w-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900">Liên kết không hợp lệ</h3>
                <p className="text-sm text-gray-600">{message}</p>
                
                <Button
                  onClick={() => router.push('/auth/login')}
                  className="w-full"
                >
                  Về trang đăng nhập
                </Button>
              </div>
            )}
          </div>
        </Card>

        <div className="text-center">
          <p className="text-sm text-gray-600">
            Cần hỗ trợ?{' '}
            <a href="mailto:support@cobic.io" className="font-medium text-blue-600 hover:text-blue-500">
              Liên hệ với chúng tôi
            </a>
          </p>
        </div>
      </div>
    </div>
  );
} 