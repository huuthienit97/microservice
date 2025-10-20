'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { authService } from '@/lib/auth.service';
import { toast } from 'react-hot-toast';
import { 
  KeyIcon, 
  EyeIcon, 
  EyeSlashIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

interface PasswordChangeForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export default function PasswordChange() {
  const t = useTranslations('Password');
  const [formData, setFormData] = useState<PasswordChangeForm>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const togglePasswordVisibility = (field: keyof typeof showPasswords) => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const validatePassword = (password: string) => {
    const requirements = {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };
    return requirements;
  };

  const passwordRequirements = validatePassword(formData.newPassword);
  const isPasswordValid = Object.values(passwordRequirements).every(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      toast.error(t('messages.fillAllFields'));
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      toast.error(t('messages.passwordMismatch'));
      return;
    }

    if (!isPasswordValid) {
      toast.error(t('messages.requirementsFailed'));
      return;
    }

    try {
      setIsSubmitting(true);
      await authService.changePassword(formData.currentPassword, formData.newPassword, formData.confirmPassword);
      toast.success(t('messages.updateSuccess'));
      setFormData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      
      // Redirect to login page since tokens are invalidated
      setTimeout(() => {
        window.location.href = '/auth/login';
      }, 2000);
    } catch (error) {
      console.error('Change password error:', error);
      toast.error(t('messages.updateFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="mb-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 flex items-center">
          <KeyIcon className="w-5 h-5 mr-2" />
          {t('title')}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          {t('description')}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Current Password */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('fields.currentPassword')} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type={showPasswords.current ? 'text' : 'password'}
              name="currentPassword"
              value={formData.currentPassword}
              onChange={handleInputChange}
              className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              placeholder={t('placeholders.currentPassword')}
              required
            />
            <button
              type="button"
              onClick={() => togglePasswordVisibility('current')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              {showPasswords.current ? (
                <EyeSlashIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
              ) : (
                <EyeIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
              )}
            </button>
          </div>
        </div>

        {/* New Password */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('fields.newPassword')} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type={showPasswords.new ? 'text' : 'password'}
              name="newPassword"
              value={formData.newPassword}
              onChange={handleInputChange}
              className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              placeholder={t('placeholders.newPassword')}
              required
            />
            <button
              type="button"
              onClick={() => togglePasswordVisibility('new')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              {showPasswords.new ? (
                <EyeSlashIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
              ) : (
                <EyeIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
              )}
            </button>
          </div>

          {/* Password Requirements */}
          {formData.newPassword && (
            <div className="mt-3 space-y-2">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('requirements.title')}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                <div className={`flex items-center ${passwordRequirements.length ? 'text-green-600' : 'text-red-600'}`}>
                  {passwordRequirements.length ? (
                    <CheckCircleIcon className="w-4 h-4 mr-1" />
                  ) : (
                    <ExclamationTriangleIcon className="w-4 h-4 mr-1" />
                  )}
                  {t('requirements.length')}
                </div>
                <div className={`flex items-center ${passwordRequirements.uppercase ? 'text-green-600' : 'text-red-600'}`}>
                  {passwordRequirements.uppercase ? (
                    <CheckCircleIcon className="w-4 h-4 mr-1" />
                  ) : (
                    <ExclamationTriangleIcon className="w-4 h-4 mr-1" />
                  )}
                  {t('requirements.uppercase')}
                </div>
                <div className={`flex items-center ${passwordRequirements.lowercase ? 'text-green-600' : 'text-red-600'}`}>
                  {passwordRequirements.lowercase ? (
                    <CheckCircleIcon className="w-4 h-4 mr-1" />
                  ) : (
                    <ExclamationTriangleIcon className="w-4 h-4 mr-1" />
                  )}
                  {t('requirements.lowercase')}
                </div>
                <div className={`flex items-center ${passwordRequirements.number ? 'text-green-600' : 'text-red-600'}`}>
                  {passwordRequirements.number ? (
                    <CheckCircleIcon className="w-4 h-4 mr-1" />
                  ) : (
                    <ExclamationTriangleIcon className="w-4 h-4 mr-1" />
                  )}
                  {t('requirements.number')}
                </div>
                <div className={`flex items-center ${passwordRequirements.special ? 'text-green-600' : 'text-red-600'}`}>
                  {passwordRequirements.special ? (
                    <CheckCircleIcon className="w-4 h-4 mr-1" />
                  ) : (
                    <ExclamationTriangleIcon className="w-4 h-4 mr-1" />
                  )}
                  {t('requirements.special')}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Confirm Password */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('fields.confirmPassword')} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type={showPasswords.confirm ? 'text' : 'password'}
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              placeholder={t('placeholders.confirmPassword')}
              required
            />
            <button
              type="button"
              onClick={() => togglePasswordVisibility('confirm')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              {showPasswords.confirm ? (
                <EyeSlashIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
              ) : (
                <EyeIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
              )}
            </button>
          </div>
          {formData.confirmPassword && formData.newPassword !== formData.confirmPassword && (
            <p className="mt-1 text-sm text-red-600 flex items-center">
              <ExclamationTriangleIcon className="w-4 h-4 mr-1" />
              {t('messages.passwordMismatch')}
            </p>
          )}
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isSubmitting || !isPasswordValid || formData.newPassword !== formData.confirmPassword}
            className="px-6"
          >
            {isSubmitting ? t('actions.updating') : t('actions.update')}
          </Button>
        </div>
      </form>
    </Card>
  );
} 