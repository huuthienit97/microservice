/**
 * Date utility functions for blog service
 */

/**
 * Format date for API responses
 */
export function formatApiDate(date: Date): string {
  return date.toISOString();
}

/**
 * Format date for human reading
 */
export function formatReadableDate(date: Date, locale = 'en-US'): string {
  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Format date with time for human reading
 */
export function formatReadableDateTime(date: Date, locale = 'en-US'): string {
  return date.toLocaleString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Get relative time string (e.g., "2 hours ago", "3 days ago")
 */
export function getRelativeTime(date: Date, locale = 'en-US'): string {
  const now = new Date();
  const diffInSeconds = (now.getTime() - date.getTime()) / 1000;

  // Use Intl.RelativeTimeFormat if available
  if (Intl.RelativeTimeFormat) {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

    if (diffInSeconds < 60) {
      return rtf.format(-Math.floor(diffInSeconds), 'seconds');
    } else if (diffInSeconds < 3600) {
      return rtf.format(-Math.floor(diffInSeconds / 60), 'minutes');
    } else if (diffInSeconds < 86400) {
      return rtf.format(-Math.floor(diffInSeconds / 3600), 'hours');
    } else if (diffInSeconds < 2592000) {
      return rtf.format(-Math.floor(diffInSeconds / 86400), 'days');
    } else if (diffInSeconds < 31536000) {
      return rtf.format(-Math.floor(diffInSeconds / 2592000), 'months');
    } else {
      return rtf.format(-Math.floor(diffInSeconds / 31536000), 'years');
    }
  }

  // Fallback for older environments
  if (diffInSeconds < 60) {
    return 'just now';
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 2592000) {
    const days = Math.floor(diffInSeconds / 86400);
    return `${days} day${days !== 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 31536000) {
    const months = Math.floor(diffInSeconds / 2592000);
    return `${months} month${months !== 1 ? 's' : ''} ago`;
  } else {
    const years = Math.floor(diffInSeconds / 31536000);
    return `${years} year${years !== 1 ? 's' : ''} ago`;
  }
}

/**
 * Check if date is in the past
 */
export function isPastDate(date: Date): boolean {
  return date.getTime() < new Date().getTime();
}

/**
 * Check if date is in the future
 */
export function isFutureDate(date: Date): boolean {
  return date.getTime() > new Date().getTime();
}

/**
 * Get start of day
 */
export function getStartOfDay(date: Date): Date {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

/**
 * Get end of day
 */
export function getEndOfDay(date: Date): Date {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end;
}

/**
 * Add days to date
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Add hours to date
 */
export function addHours(date: Date, hours: number): Date {
  const result = new Date(date);
  result.setHours(result.getHours() + hours);
  return result;
}

/**
 * Add minutes to date
 */
export function addMinutes(date: Date, minutes: number): Date {
  const result = new Date(date);
  result.setMinutes(result.getMinutes() + minutes);
  return result;
}

/**
 * Get date range for blog filtering
 */
export interface DateRange {
  start: Date;
  end: Date;
}

/**
 * Get predefined date ranges
 */
export function getDateRange(period: 'today' | 'yesterday' | 'week' | 'month' | 'year'): DateRange {
  const now = new Date();

  switch (period) {
    case 'today':
      return {
        start: getStartOfDay(now),
        end: getEndOfDay(now)
      };

    case 'yesterday': {
      const yesterday = addDays(now, -1);
      return {
        start: getStartOfDay(yesterday),
        end: getEndOfDay(yesterday)
      };
    }

    case 'week': {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay()); // Start of week (Sunday)
      return {
        start: getStartOfDay(weekStart),
        end: getEndOfDay(now)
      };
    }

    case 'month': {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      return {
        start: getStartOfDay(monthStart),
        end: getEndOfDay(now)
      };
    }

    case 'year': {
      const yearStart = new Date(now.getFullYear(), 0, 1);
      return {
        start: getStartOfDay(yearStart),
        end: getEndOfDay(now)
      };
    }

    default:
      throw new Error(`Invalid period: ${period}`);
  }
}

/**
 * Validate date string and convert to Date
 */
export function parseAndValidateDate(dateString: string): Date | null {
  if (!dateString) return null;

  const date = new Date(dateString);
  
  // Check if date is valid
  if (isNaN(date.getTime())) {
    return null;
  }

  return date;
}

/**
 * Get publishing schedule info
 */
export interface ScheduleInfo {
  canPublishNow: boolean;
  scheduledTime?: Date;
  timeUntilPublish?: number; // milliseconds
  status: 'immediate' | 'scheduled' | 'past_due';
}

export function getScheduleInfo(scheduledAt?: Date): ScheduleInfo {
  if (!scheduledAt) {
    return {
      canPublishNow: true,
      status: 'immediate'
    };
  }

  const now = new Date();
  const timeUntilPublish = scheduledAt.getTime() - now.getTime();

  if (timeUntilPublish <= 0) {
    return {
      canPublishNow: true,
      scheduledTime: scheduledAt,
      timeUntilPublish: 0,
      status: 'past_due'
    };
  }

  return {
    canPublishNow: false,
    scheduledTime: scheduledAt,
    timeUntilPublish,
    status: 'scheduled'
  };
}

/**
 * Generate timestamp for file naming
 */
export function generateTimestamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
}

/**
 * Get timezone offset string
 */
export function getTimezoneOffset(): string {
  const offset = new Date().getTimezoneOffset();
  const hours = Math.floor(Math.abs(offset) / 60);
  const minutes = Math.abs(offset) % 60;
  const sign = offset <= 0 ? '+' : '-';
  
  return `${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

/**
 * Check if two dates are on the same day
 */
export function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

/**
 * Get age of date in days
 */
export function getAgeInDays(date: Date): number {
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  return Math.floor(diffInMs / (1000 * 60 * 60 * 24));
}

/**
 * Published at utility - handles published date logic
 */
export function publishedAt(status: string, publishedAt?: Date): Date | undefined {
  if (status === 'PUBLISHED' && !publishedAt) {
    return new Date();
  }
  return publishedAt;
}

export default {
  formatApiDate,
  formatReadableDate,
  formatReadableDateTime,
  getRelativeTime,
  isPastDate,
  isFutureDate,
  getStartOfDay,
  getEndOfDay,
  addDays,
  addHours,
  addMinutes,
  getDateRange,
  parseAndValidateDate,
  getScheduleInfo,
  generateTimestamp,
  getTimezoneOffset,
  isSameDay,
  getAgeInDays,
  publishedAt
};