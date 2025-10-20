'use client';

import React from 'react';
import { SunIcon, MoonIcon } from '@heroicons/react/24/outline';
import { useTheme } from '@/contexts/ThemeContext';

interface ThemeSwitcherProps {
  className?: string;
  showLabel?: boolean;
}

export function ThemeSwitcher({ className = '', showLabel = false }: ThemeSwitcherProps) {
  const { theme, toggleTheme } = useTheme();
  
  // Prevent hydration issues
  const [mounted, setMounted] = React.useState(false);
  
  React.useEffect(() => {
    setMounted(true);
  }, []);
  
  if (!mounted) {
    // Return a placeholder that matches the dark theme button
    return (
      <div className={`
        inline-flex items-center justify-center
        p-2 rounded-lg
        bg-gray-800 border border-gray-700
        w-9 h-9
        ${className}
      `}>
        <div className="w-5 h-5 bg-gray-600 rounded-full animate-pulse" />
      </div>
    );
  }

  return (
    <button
      onClick={toggleTheme}
      className={`
        inline-flex items-center justify-center
        p-2 rounded-lg transition-all duration-200
        bg-gray-100 hover:bg-gray-200 
        dark:bg-gray-800 dark:hover:bg-gray-700
        border border-gray-200 dark:border-gray-700
        text-gray-700 dark:text-gray-300
        hover:text-gray-900 dark:hover:text-gray-100
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
        dark:focus:ring-blue-400 dark:focus:ring-offset-gray-900
        ${className}
      `}
      title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <div className="relative w-5 h-5">
        {theme === 'dark' ? (
          <SunIcon className="w-5 h-5 transition-transform duration-200 hover:scale-110" />
        ) : (
          <MoonIcon className="w-5 h-5 transition-transform duration-200 hover:scale-110" />
        )}
      </div>
      {showLabel && (
        <span className="ml-2 text-sm font-medium">
          {theme === 'dark' ? 'Sáng' : 'Tối'}
        </span>
      )}
    </button>
  );
}

export default ThemeSwitcher;
