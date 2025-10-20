'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { authService } from '@/lib/auth.service';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export default function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'submitting' | 'success' | 'error' | 'invalid'>('loading');
  const [message, setMessage] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const tokenFromUrl = searchParams.get('token');
    
    if (!tokenFromUrl) {
      setStatus('invalid');
      setMessage('Token đặt lại mật khẩu không hợp lệ hoặc bị thiếu.');
      return;
    }

    setToken(tokenFromUrl);
    verifyToken(tokenFromUrl);
  }, [searchParams]);

  const verifyToken = async (tokenToVerify: string) => {
    try {
      const result = await authService.verifyResetToken(tokenToVerify);
      
      if (result.data?.isValid) {
        setStatus('ready');
        setEmail(result.data.email || '');
      } else {
        setStatus('invalid');
        setMessage('Token đặt lại mật khẩu đã hết hạn hoặc không hợp lệ.');
      }
    } catch (error: any) {
      setStatus('invalid');
      setMessage(error.message || 'Không thể xác thực token. Vui lòng thử lại.');
    }
  };

  const validatePassword = (password: string) => {
    const minLength = password.length >= 8;
    const hasLowercase = /[a-z]/.test(password);
    const hasUppercase = /[A-Z]/.test(password);
    const hasNumber = /\d/.test(password);
    
    return {
      isValid: minLength && hasLowercase && hasUppercase && hasNumber,
      errors: {
        minLength,
        hasLowercase,
        hasUppercase,
        hasNumber
      }
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newPassword || !confirmPassword) {
      setStatus('error');
      setMessage('Vui lòng nhập đầy đủ thông tin.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus('error');
      setMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      setStatus('error');
      setMessage('Mật khẩu không đáp ứng yêu cầu bảo mật.');
      return;
    }

    setStatus('submitting');
    setMessage('');

    try {
      await authService.resetPassword(token, newPassword);
      setStatus('success');
      setMessage('Mật khẩu đã được đặt lại thành công!');
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        router.push('/auth/login?reset=true');
      }, 3000);
    } catch (error: any) {
      setStatus('error');
      setMessage(error.message || 'Có lỗi xảy ra khi đặt lại mật khẩu. Vui lòng thử lại.');
    }
  };

  const passwordValidation = validatePassword(newPassword);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Đặt lại mật khẩu
          </h2>
          {email && (
            <p className="mt-2 text-sm text-gray-600">
              Cho tài khoản: {email}
            </p>
          )}
        </div>

        <Card className="p-8">
          {status === 'loading' && (
            <div className="text-center space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-600">Đang xác thực liên kết...</p>
            </div>
          )}

          {status === 'invalid' && (
            <div className="text-center space-y-4">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900">Liên kết không hợp lệ</h3>
              <p className="text-sm text-gray-600">{message}</p>
              
              <div className="space-y-3">
                <Button
                  onClick={() => router.push('/auth/forgot-password')}
                  className="w-full"
                >
                  Yêu cầu liên kết mới
                </Button>
                
                <Button
                  onClick={() => router.push('/auth/login')}
                  variant="outline"
                  className="w-full"
                >
                  Về trang đăng nhập
                </Button>
              </div>
            </div>
          )}

          {status === 'success' && (
            <div className="text-center space-y-4">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100">
                <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900">Thành công!</h3>
              <p className="text-sm text-gray-600">{message}</p>
              <p className="text-xs text-gray-500">
                Bạn sẽ được chuyển hướng đến trang đăng nhập trong 3 giây...
              </p>
            </div>
          )}

          {(status === 'ready' || status === 'submitting' || status === 'error') && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700">
                  Mật khẩu mới
                </label>
                <div className="mt-1 relative">
                  <input
                    id="newPassword"
                    name="newPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 pr-10 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    placeholder="Nhập mật khẩu mới"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"></path>
                      </svg>
                    ) : (
                      <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                      </svg>
                    )}
                  </button>
                </div>

                {newPassword && (
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-gray-600">Yêu cầu mật khẩu:</p>
                    <ul className="text-xs space-y-1">
                      <li className={`flex items-center ${passwordValidation.errors.minLength ? 'text-green-600' : 'text-red-600'}`}>
                        <span className="mr-2">{passwordValidation.errors.minLength ? '✓' : '✗'}</span>
                        Ít nhất 8 ký tự
                      </li>
                      <li className={`flex items-center ${passwordValidation.errors.hasLowercase ? 'text-green-600' : 'text-red-600'}`}>
                        <span className="mr-2">{passwordValidation.errors.hasLowercase ? '✓' : '✗'}</span>
                        Có chữ thường (a-z)
                      </li>
                      <li className={`flex items-center ${passwordValidation.errors.hasUppercase ? 'text-green-600' : 'text-red-600'}`}>
                        <span className="mr-2">{passwordValidation.errors.hasUppercase ? '✓' : '✗'}</span>
                        Có chữ hoa (A-Z)
                      </li>
                      <li className={`flex items-center ${passwordValidation.errors.hasNumber ? 'text-green-600' : 'text-red-600'}`}>
                        <span className="mr-2">{passwordValidation.errors.hasNumber ? '✓' : '✗'}</span>
                        Có số (0-9)
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                  Xác nhận mật khẩu mới
                </label>
                <div className="mt-1">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    placeholder="Nhập lại mật khẩu mới"
                  />
                </div>
                {confirmPassword && newPassword !== confirmPassword && (
                  <p className="mt-1 text-sm text-red-600">
                    Mật khẩu xác nhận không khớp
                  </p>
                )}
              </div>

              {status === 'error' && (
                <div className="bg-red-50 border border-red-200 rounded-md p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-red-800">{message}</p>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <Button
                  type="submit"
                  disabled={
                    status === 'submitting' || 
                    !newPassword || 
                    !confirmPassword || 
                    newPassword !== confirmPassword || 
                    !passwordValidation.isValid
                  }
                  className="w-full flex justify-center"
                >
                  {status === 'submitting' ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Đang đặt lại...
                    </>
                  ) : (
                    'Đặt lại mật khẩu'
                  )}
                </Button>
              </div>
            </form>
          )}
        </Card>

        <div className="text-center">
          <p className="text-sm text-gray-600">
            Nhớ mật khẩu rồi?{' '}
            <button
              onClick={() => router.push('/auth/login')}
              className="font-medium text-blue-600 hover:text-blue-500"
            >
              Đăng nhập ngay
            </button>
          </p>
        </div>
      </div>
    </div>
  );
} 