'use client';

import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { Navigation } from '@/components/ui/Navigation';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const t = useTranslations('Navigation');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      {/* Navigation */}
      <Navigation title="NEXTVISION AI" showUserMenu={true} />
      
      {/* Main Content */}
      <main className="transition-colors duration-200">
        {children}
      </main>
    </div>
  );
}