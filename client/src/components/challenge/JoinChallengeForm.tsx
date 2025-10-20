'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import challengeService from '@/lib/challenge.service';
import { useAuth } from '@/contexts/AuthContext';

interface JoinChallengeFormProps {
  challengeId: string;
  challengeTitle: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export const JoinChallengeForm: React.FC<JoinChallengeFormProps> = ({
  challengeId,
  challengeTitle,
  onSuccess,
  onCancel,
}) => {
  const t = useTranslations('JoinChallengeForm');
  const tInfo = useTranslations('JoinChallengeForm.info');
  const tFields = useTranslations('JoinChallengeForm.fields');
  const tPlaceholders = useTranslations('JoinChallengeForm.placeholders');
  const tValidation = useTranslations('JoinChallengeForm.validation');
  const tButtons = useTranslations('JoinChallengeForm.buttons');
  const tSuccess = useTranslations('JoinChallengeForm.success');
  const { user, loading: userLoading } = useAuth();

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.firstName || user?.lastName || '',
    introduction: '',
  });
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  // Don't render if user is still loading
  if (userLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <Card className="w-full max-w-2xl">
          <div className="p-6 text-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-300">{t('loading')}</p>
          </div>
        </Card>
      </div>
    );
  }

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = 'Full name must be at least 2 characters';
    } else if (formData.fullName.trim().length > 100) {
      newErrors.fullName = 'Full name cannot exceed 100 characters';
    }

    if (!formData.introduction.trim()) {
      newErrors.introduction = 'Introduction is required';
    } else if (formData.introduction.trim().length < 10) {
      newErrors.introduction = 'Introduction must be at least 10 characters';
    } else if (formData.introduction.trim().length > 500) {
      newErrors.introduction = 'Introduction cannot exceed 500 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      await challengeService.registerForChallenge(challengeId, {
        fullName: formData.fullName.trim(),
        introduction: formData.introduction.trim(),
      });

      alert('Registration request submitted successfully! Waiting for admin approval.');
      onSuccess();
    } catch (error: any) {
      console.error('Registration error:', error);
      alert(error.message || 'Failed to submit registration request');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {t('title', { challengeTitle })}
            </h2>
            <button
              onClick={onCancel}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              ✕
            </button>
          </div>

          <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <p className="text-blue-800 dark:text-blue-200 text-sm">
              {tInfo('registrationNotice')}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* User Info Display */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {tInfo('email')}
                </label>
                <p className="text-gray-900 dark:text-white font-medium">
                  {user?.email || 'Unknown'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {tInfo('username')}
                </label>
                <p className="text-gray-900 dark:text-white font-medium">
                  {user?.firstName || 'Unknown'}
                </p>
              </div>
            </div>

            {/* Full Name Input */}
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {tFields('fullName')} *
              </label>
              <input
                type="text"
                id="fullName"
                value={formData.fullName}
                onChange={(e) => handleInputChange('fullName', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.fullName
                    ? 'border-red-300 focus:ring-red-500'
                    : 'border-gray-300 dark:border-gray-600'
                } bg-white dark:bg-gray-700 text-gray-900 dark:text-white`}
                placeholder={tPlaceholders('fullName')}
                maxLength={100}
              />
              {errors.fullName && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.fullName}
                </p>
              )}
            </div>

            {/* Introduction Textarea */}
            <div>
              <label htmlFor="introduction" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {tFields('introduction')} *
              </label>
              <textarea
                id="introduction"
                value={formData.introduction}
                onChange={(e) => handleInputChange('introduction', e.target.value)}
                rows={4}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.introduction
                    ? 'border-red-300 focus:ring-red-500'
                    : 'border-gray-300 dark:border-gray-600'
                } bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-vertical`}
                placeholder={tPlaceholders('introduction')}
                maxLength={500}
              />
              <div className="mt-1 flex justify-between text-sm">
                <span className={errors.introduction ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}>
                  {errors.introduction || `${formData.introduction.length}/500 characters`}
                </span>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                disabled={loading}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    {tButtons('submitting')}
                  </span>
                ) : (
                  tButtons('submit')
                )}
              </Button>
              <Button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="bg-gray-500 hover:bg-gray-600 text-white font-medium py-2 px-4 rounded-lg"
              >
                {tButtons('cancel')}
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
};

export default JoinChallengeForm;
