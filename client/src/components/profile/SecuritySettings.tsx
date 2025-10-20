'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';
import { authService } from '@/lib/auth.service';
import { toast } from 'react-hot-toast';
import { 
  ShieldCheckIcon, 
  DevicePhoneMobileIcon,
  ComputerDesktopIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XMarkIcon,
  EnvelopeIcon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';

interface LoginSession {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  isCurrent: boolean;
}

export default function SecuritySettings() {
  const t = useTranslations('Security');
  const { user } = useAuth();
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [sessions, setSessions] = useState<LoginSession[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Email change states
  const [showEmailChange, setShowEmailChange] = useState(false);
  const [emailForm, setEmailForm] = useState({
    newEmail: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmittingEmail, setIsSubmittingEmail] = useState(false);
  
  // Email verification states
  const [emailVerified, setEmailVerified] = useState(user?.emailVerified || false);
  const [isSendingVerification, setIsSendingVerification] = useState(false);

  // Load sessions from API
  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      setIsLoading(true);
      const result = await authService.getUserSessions();
      const sessionList = result.data?.sessions || [];
      
      // Transform API data to component format
      const transformedSessions: LoginSession[] = sessionList.map((session: any) => ({
        id: session.id,
        device: session.userAgent || 'Unknown Device',
        location: session.ipAddress || 'Unknown Location',
        lastActive: formatRelativeTime(new Date(session.lastUsedAt)),
        isCurrent: session.isCurrent || false
      }));
      
      setSessions(transformedSessions);
    } catch (error: any) {
      console.error('Failed to load sessions:', error);
      toast.error(t('messages.loadSessionsFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  const formatRelativeTime = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 60) {
      return `${diffMinutes} ${t('sessions.minutesAgo')}`;
    } else if (diffHours < 24) {
      return `${diffHours} ${t('sessions.hoursAgo')}`;
    } else {
      return `${diffDays} ${t('sessions.daysAgo')}`;
    }
  };

  const handleToggle2FA = async () => {
    try {
      setIsLoading(true);
      if (twoFactorEnabled) {
        // Disable 2FA
        // await authService.disable2FA();
        setTwoFactorEnabled(false);
        toast.success(t('messages.2faDisabled'));
      } else {
        // Enable 2FA - In real app, show QR code setup
        // await authService.enable2FA();
        setTwoFactorEnabled(true);
        toast.success(t('messages.2faEnabled'));
      }
    } catch (error) {
      console.error('2FA toggle error:', error);
      toast.error(t('messages.2faToggleFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleTerminateSession = async (sessionId: string) => {
    try {
      setIsLoading(true);
      await authService.revokeSession(sessionId);
      setSessions(prev => prev.filter(session => session.id !== sessionId));
      toast.success(t('messages.sessionTerminated'));
    } catch (error: any) {
      console.error('Terminate session error:', error);
      toast.error(t('messages.sessionTerminateFailed') + ': ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTerminateAllSessions = async () => {
    try {
      setIsLoading(true);
      const result = await authService.revokeAllSessions(true); // Keep current session
      await loadSessions(); // Reload sessions
      toast.success(t('messages.allSessionsTerminated', { count: result.data?.revokedCount || 0 }));
    } catch (error: any) {
      console.error('Terminate all sessions error:', error);
      toast.error(t('messages.allSessionsTerminateFailed') + ': ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };



  const getDeviceIcon = (device: string) => {
    if (device.toLowerCase().includes('iphone') || device.toLowerCase().includes('mobile')) {
      return <DevicePhoneMobileIcon className="w-5 h-5" />;
    }
    return <ComputerDesktopIcon className="w-5 h-5" />;
  };

  const formatLastActive = (date: string) => {
    const now = new Date();
    const lastActive = new Date(date);
    const diffInMinutes = Math.floor((now.getTime() - lastActive.getTime()) / 60000);

    if (diffInMinutes < 1) return t('sessions.justNow');
    if (diffInMinutes < 60) return `${diffInMinutes} ${t('sessions.minutesAgo')}`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours} ${t('sessions.hoursAgo')}`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} ${t('sessions.daysAgo')}`;
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEmailForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmitEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!emailForm.newEmail || !emailForm.password) {
      toast.error(t('messages.fillAllFields'));
      return;
    }

    if (emailForm.newEmail === user?.email) {
      toast.error(t('messages.emailMustBeDifferent'));
      return;
    }

    try {
      setIsSubmittingEmail(true);
      await authService.changeEmail(emailForm.newEmail, emailForm.password);
      toast.success(t('messages.emailChangeSuccess'));
      setEmailForm({ newEmail: '', password: '' });
      setShowEmailChange(false);
      // Note: In real app, you might want to refresh user data or redirect to login
    } catch (error) {
      console.error('Change email error:', error);
      toast.error(t('messages.emailChangeFailed'));
    } finally {
      setIsSubmittingEmail(false);
    }
  };

  const cancelEmailChange = () => {
    setEmailForm({ newEmail: '', password: '' });
    setShowEmailChange(false);
  };

  const handleSendEmailVerification = async () => {
    try {
      setIsSendingVerification(true);
      await authService.sendEmailVerification();
      toast.success(t('messages.verificationSent'));
    } catch (error: any) {
      console.error('Send email verification error:', error);
      toast.error(t('messages.verificationFailed') + ': ' + error.message);
    } finally {
      setIsSendingVerification(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Account Security Overview */}
      <Card className="p-6">
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 flex items-center">
            <ShieldCheckIcon className="w-5 h-5 mr-2" />
            {t('overview.title')}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {t('overview.description')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Email Verification Status */}
          <div className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div className="flex items-center">
              {emailVerified ? (
                <CheckCircleIcon className="w-5 h-5 text-green-500 mr-3" />
              ) : (
                <ExclamationTriangleIcon className="w-5 h-5 text-yellow-500 mr-3" />
              )}
              <div>
                <p className="font-medium text-gray-900 dark:text-gray-100">Email ({user?.email})</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {emailVerified ? t('email.verified') : t('email.notVerified')}
                </p>
              </div>
            </div>
            {!emailVerified && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleSendEmailVerification}
                disabled={isSendingVerification}
              >
                {isSendingVerification ? t('email.sending') : t('email.sendVerification')}
              </Button>
            )}
          </div>

          {/* 2FA Status */}
          <div className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div className="flex items-center">
              {twoFactorEnabled ? (
                <CheckCircleIcon className="w-5 h-5 text-green-500 mr-3" />
              ) : (
                <ExclamationTriangleIcon className="w-5 h-5 text-yellow-500 mr-3" />
              )}
              <div>
                <p className="font-medium text-gray-900 dark:text-gray-100">{t('twoFactor.title')}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {twoFactorEnabled ? t('twoFactor.enabled') : t('twoFactor.disabled')}
                </p>
              </div>
            </div>
            <Button 
              onClick={handleToggle2FA}
              disabled={isLoading}
              variant={twoFactorEnabled ? "outline" : "default"}
              size="sm"
            >
              {isLoading ? t('twoFactor.processing') : (twoFactorEnabled ? t('twoFactor.disable') : t('twoFactor.enable'))}
            </Button>
          </div>
        </div>
      </Card>

      {/* Change Email */}
      <Card className="p-6">
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 flex items-center">
            <EnvelopeIcon className="w-5 h-5 mr-2" />
            {t('email.title')}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {t('email.description')}
          </p>
        </div>

        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div>
            <p className="font-medium text-gray-900 dark:text-gray-100">{t('email.currentEmail')}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">{user?.email}</p>
          </div>
          <Button 
            onClick={() => setShowEmailChange(true)}
            variant="outline" 
            size="sm"
          >
            {t('email.changeEmail')}
          </Button>
        </div>

        {/* Email Change Form */}
        {showEmailChange && (
          <div className="mt-6 p-4 border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900 rounded-lg">
            <form onSubmit={handleSubmitEmailChange} className="space-y-4">
              <div>
                                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('email.newEmail')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="newEmail"
                  value={emailForm.newEmail}
                  onChange={handleEmailChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                  placeholder={t('placeholders.newEmail')}
                  required
                />
              </div>

              <div>
                                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('email.currentPassword')} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={emailForm.password}
                    onChange={handleEmailChange}
                    className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                    placeholder={t('placeholders.currentPassword')}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    {showPassword ? (
                      <EyeSlashIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                    ) : (
                      <EyeIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <Button
                  type="button"
                  onClick={cancelEmailChange}
                  variant="outline"
                  size="sm"
                >
                  {t('actions.cancel')}
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingEmail}
                  size="sm"
                >
                  {isSubmittingEmail ? t('actions.updating') : t('actions.update')}
                </Button>
              </div>
            </form>
          </div>
        )}
      </Card>

      {/* Active Sessions */}
      <Card className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 flex items-center">
              <ClockIcon className="w-5 h-5 mr-2" />
              {t('sessions.title')}
            </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {t('sessions.description')}
            </p>
          </div>
          <Button 
            onClick={handleTerminateAllSessions}
            variant="outline" 
            size="sm"
            className="text-red-600 dark:text-red-400 border-red-600 dark:border-red-500 hover:bg-red-50 dark:hover:bg-red-900"
          >
            {t('sessions.logoutAll')}
          </Button>
        </div>

        <div className="space-y-4">
          {sessions.map((session) => (
            <div 
              key={session.id}
              className={`flex items-center justify-between p-4 border rounded-lg ${
                session.isCurrent ? 'bg-blue-50 dark:bg-blue-900 border-blue-200 dark:border-blue-800' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'
              }`}
            >
              <div className="flex items-center">
                <div className="text-gray-500 dark:text-gray-400 mr-4">
                  {getDeviceIcon(session.device)}
                </div>
                <div>
                  <div className="flex items-center">
                    <p className="font-medium text-gray-900 dark:text-gray-100">{session.device}</p>
                    {session.isCurrent && (
                      <span className="ml-2 px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-full">
                        {t('sessions.current')}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{session.location}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {t('sessions.lastActive')}: {formatLastActive(session.lastActive)}
                  </p>
                </div>
              </div>
              {!session.isCurrent && (
                <Button
                  onClick={() => handleTerminateSession(session.id)}
                  variant="outline"
                  size="sm"
                  className="text-red-600 dark:text-red-400 border-red-600 dark:border-red-500 hover:bg-red-50 dark:hover:bg-red-900"
                >
                  <XMarkIcon className="w-4 h-4 mr-1" />
                  {t('sessions.logout')}
                </Button>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Security Recommendations */}
      <Card className="p-6">
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 flex items-center">
            <ExclamationTriangleIcon className="w-5 h-5 mr-2 text-yellow-500" />
            {t('recommendations.title')}
          </h3>
        </div>

        <div className="space-y-4">
          <div className="flex items-start p-4 bg-yellow-50 dark:bg-yellow-900 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600 mr-3 mt-0.5" />
            <div>
              <p className="font-medium text-yellow-800 dark:text-yellow-200">{t('recommendations.enable2FA.title')}</p>
              <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                {t('recommendations.enable2FA.description')}
              </p>
            </div>
          </div>

          <div className="flex items-start p-4 bg-blue-50 dark:bg-blue-900 border border-blue-200 dark:border-blue-800 rounded-lg">
            <CheckCircleIcon className="w-5 h-5 text-blue-600 mr-3 mt-0.5" />
            <div>
              <p className="font-medium text-blue-800 dark:text-blue-200">{t('recommendations.checkSessions.title')}</p>
              <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                {t('recommendations.checkSessions.description')}
              </p>
            </div>
          </div>

          <div className="flex items-start p-4 bg-green-50 dark:bg-green-900 border border-green-200 dark:border-green-800 rounded-lg">
            <CheckCircleIcon className="w-5 h-5 text-green-600 mr-3 mt-0.5" />
            <div>
              <p className="font-medium text-green-800 dark:text-green-200">{t('recommendations.strongPassword.title')}</p>
              <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                {t('recommendations.strongPassword.description')}
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
} 