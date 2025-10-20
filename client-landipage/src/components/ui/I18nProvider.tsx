'use client';

import React, { useEffect, useState } from 'react';
import '@/i18n'; // Import i18n configuration

interface I18nProviderProps {
  children: React.ReactNode;
}

const I18nProvider: React.FC<I18nProviderProps> = ({ children }) => {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Initialize i18n when component mounts
    const initI18n = async () => {
      try {
        // i18n is already initialized in the import
        setIsLoaded(true);
      } catch (error) {
        console.error('Failed to initialize i18n:', error);
        setIsLoaded(true); // Still set to true to prevent infinite loading
      }
    };

    initI18n();
  }, []);

  // Show loading state while i18n is initializing
  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {children}
    </div>
  );
};

export default I18nProvider;
