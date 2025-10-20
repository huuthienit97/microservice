/**
 * Unit Tests for date.utils
 * 
 * Tests date formatting, relative time, date ranges, và scheduling utilities
 */

import {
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
} from '../../../src/utils/date.utils';

describe('date.utils', () => {
  describe('formatApiDate', () => {
    it('should format date to ISO string', () => {
      const date = new Date('2024-01-15T10:30:00Z');
      const formatted = formatApiDate(date);
      expect(formatted).toBe('2024-01-15T10:30:00.000Z');
    });

    it('should handle current date', () => {
      const date = new Date();
      const formatted = formatApiDate(date);
      expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });
  });

  describe('formatReadableDate', () => {
    it('should format date for human reading', () => {
      const date = new Date('2024-01-15');
      const formatted = formatReadableDate(date, 'en-US');
      expect(formatted).toBe('January 15, 2024');
    });

    it('should handle different locales', () => {
      const date = new Date('2024-01-15');
      const formatted = formatReadableDate(date, 'vi-VN');
      expect(formatted).toBeTruthy();
      expect(formatted).toContain('2024');
    });

    it('should use default locale', () => {
      const date = new Date('2024-01-15');
      const formatted = formatReadableDate(date);
      expect(formatted).toBeTruthy();
    });
  });

  describe('formatReadableDateTime', () => {
    it('should format date và time', () => {
      const date = new Date('2024-01-15T14:30:00');
      const formatted = formatReadableDateTime(date, 'en-US');
      expect(formatted).toContain('January');
      expect(formatted).toContain('15');
      expect(formatted).toContain('2024');
    });

    it('should include time', () => {
      const date = new Date('2024-01-15T14:30:00');
      const formatted = formatReadableDateTime(date);
      expect(formatted).toMatch(/\d{1,2}:\d{2}/);
    });
  });

  describe('getRelativeTime', () => {
    it('should return "just now" cho very recent dates', () => {
      const date = new Date(Date.now() - 30000); // 30 seconds ago
      const relative = getRelativeTime(date);
      expect(relative).toMatch(/second|just now/i);
    });

    it('should return minutes ago', () => {
      const date = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago
      const relative = getRelativeTime(date);
      expect(relative).toMatch(/5 minute/i);
    });

    it('should return hours ago', () => {
      const date = new Date(Date.now() - 3 * 60 * 60 * 1000); // 3 hours ago
      const relative = getRelativeTime(date);
      expect(relative).toMatch(/3 hour/i);
    });

    it('should return days ago', () => {
      const date = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000); // 5 days ago
      const relative = getRelativeTime(date);
      expect(relative).toMatch(/5 day/i);
    });

    it('should handle months ago', () => {
      const date = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000); // 60 days ago
      const relative = getRelativeTime(date);
      expect(relative).toMatch(/month/i);
    });

    it('should handle years ago', () => {
      const date = new Date(Date.now() - 400 * 24 * 60 * 60 * 1000); // 400 days ago
      const relative = getRelativeTime(date);
      expect(relative).toMatch(/year/i);
    });
  });

  describe('isPastDate', () => {
    it('should return true cho past dates', () => {
      const pastDate = new Date('2020-01-01');
      expect(isPastDate(pastDate)).toBe(true);
    });

    it('should return false cho future dates', () => {
      const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
      expect(isPastDate(futureDate)).toBe(false);
    });

    it('should handle current time', () => {
      const now = new Date();
      const result = isPastDate(now);
      expect(typeof result).toBe('boolean');
    });
  });

  describe('isFutureDate', () => {
    it('should return true cho future dates', () => {
      const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
      expect(isFutureDate(futureDate)).toBe(true);
    });

    it('should return false cho past dates', () => {
      const pastDate = new Date('2020-01-01');
      expect(isFutureDate(pastDate)).toBe(false);
    });
  });

  describe('getStartOfDay', () => {
    it('should return start of day (00:00:00.000)', () => {
      const date = new Date('2024-01-15T14:30:45.123');
      const start = getStartOfDay(date);
      expect(start.getHours()).toBe(0);
      expect(start.getMinutes()).toBe(0);
      expect(start.getSeconds()).toBe(0);
      expect(start.getMilliseconds()).toBe(0);
    });

    it('should preserve date', () => {
      const date = new Date('2024-01-15T14:30:00');
      const start = getStartOfDay(date);
      expect(start.getDate()).toBe(15);
      expect(start.getMonth()).toBe(0); // January
      expect(start.getFullYear()).toBe(2024);
    });

    it('should not mutate original date', () => {
      const date = new Date('2024-01-15T14:30:00');
      const originalTime = date.getTime();
      getStartOfDay(date);
      expect(date.getTime()).toBe(originalTime);
    });
  });

  describe('getEndOfDay', () => {
    it('should return end of day (23:59:59.999)', () => {
      const date = new Date('2024-01-15T14:30:00');
      const end = getEndOfDay(date);
      expect(end.getHours()).toBe(23);
      expect(end.getMinutes()).toBe(59);
      expect(end.getSeconds()).toBe(59);
      expect(end.getMilliseconds()).toBe(999);
    });

    it('should preserve date', () => {
      const date = new Date('2024-01-15T14:30:00');
      const end = getEndOfDay(date);
      expect(end.getDate()).toBe(15);
    });

    it('should not mutate original date', () => {
      const date = new Date('2024-01-15T14:30:00');
      const originalTime = date.getTime();
      getEndOfDay(date);
      expect(date.getTime()).toBe(originalTime);
    });
  });

  describe('addDays', () => {
    it('should add days to date', () => {
      const date = new Date('2024-01-15');
      const newDate = addDays(date, 5);
      expect(newDate.getDate()).toBe(20);
    });

    it('should handle negative days (subtract)', () => {
      const date = new Date('2024-01-15');
      const newDate = addDays(date, -5);
      expect(newDate.getDate()).toBe(10);
    });

    it('should handle month rollover', () => {
      const date = new Date('2024-01-30');
      const newDate = addDays(date, 5);
      expect(newDate.getMonth()).toBe(1); // February
    });

    it('should not mutate original date', () => {
      const date = new Date('2024-01-15');
      const originalTime = date.getTime();
      addDays(date, 5);
      expect(date.getTime()).toBe(originalTime);
    });
  });

  describe('addHours', () => {
    it('should add hours to date', () => {
      const date = new Date('2024-01-15T10:00:00');
      const newDate = addHours(date, 5);
      expect(newDate.getHours()).toBe(15);
    });

    it('should handle day rollover', () => {
      const date = new Date('2024-01-15T22:00:00');
      const newDate = addHours(date, 5);
      expect(newDate.getDate()).toBe(16);
      expect(newDate.getHours()).toBe(3);
    });

    it('should not mutate original date', () => {
      const date = new Date('2024-01-15T10:00:00');
      const originalTime = date.getTime();
      addHours(date, 5);
      expect(date.getTime()).toBe(originalTime);
    });
  });

  describe('addMinutes', () => {
    it('should add minutes to date', () => {
      const date = new Date('2024-01-15T10:30:00');
      const newDate = addMinutes(date, 45);
      expect(newDate.getMinutes()).toBe(75 % 60); // 15
      expect(newDate.getHours()).toBe(11);
    });

    it('should handle hour rollover', () => {
      const date = new Date('2024-01-15T10:45:00');
      const newDate = addMinutes(date, 30);
      expect(newDate.getHours()).toBe(11);
      expect(newDate.getMinutes()).toBe(15);
    });

    it('should not mutate original date', () => {
      const date = new Date('2024-01-15T10:30:00');
      const originalTime = date.getTime();
      addMinutes(date, 30);
      expect(date.getTime()).toBe(originalTime);
    });
  });

  describe('getDateRange', () => {
    it('should return today range', () => {
      const range = getDateRange('today');
      expect(range.start.getHours()).toBe(0);
      expect(range.end.getHours()).toBe(23);
      expect(isSameDay(range.start, range.end)).toBe(true);
    });

    it('should return yesterday range', () => {
      const range = getDateRange('yesterday');
      const yesterday = addDays(new Date(), -1);
      expect(isSameDay(range.start, yesterday)).toBe(true);
    });

    it('should return week range', () => {
      const range = getDateRange('week');
      expect(range.start).toBeDefined();
      expect(range.end).toBeDefined();
      expect(range.start.getTime()).toBeLessThan(range.end.getTime());
    });

    it('should return month range', () => {
      const range = getDateRange('month');
      expect(range.start.getDate()).toBe(1);
    });

    it('should return year range', () => {
      const range = getDateRange('year');
      expect(range.start.getMonth()).toBe(0); // January
      expect(range.start.getDate()).toBe(1);
    });

    it('should throw error for invalid period', () => {
      expect(() => getDateRange('invalid' as any)).toThrow();
    });
  });

  describe('parseAndValidateDate', () => {
    it('should parse valid date string', () => {
      const date = parseAndValidateDate('2024-01-15');
      expect(date).toBeInstanceOf(Date);
      expect(date?.getFullYear()).toBe(2024);
    });

    it('should return null for invalid date', () => {
      const date = parseAndValidateDate('invalid-date');
      expect(date).toBeNull();
    });

    it('should return null for empty string', () => {
      const date = parseAndValidateDate('');
      expect(date).toBeNull();
    });

    it('should handle ISO format', () => {
      const date = parseAndValidateDate('2024-01-15T10:30:00Z');
      expect(date).toBeInstanceOf(Date);
    });

    it('should handle timestamp', () => {
      const timestamp = Date.now().toString();
      const date = parseAndValidateDate(timestamp);
      expect(date).toBeInstanceOf(Date);
    });
  });

  describe('getScheduleInfo', () => {
    it('should return immediate status if no scheduled date', () => {
      const info = getScheduleInfo();
      expect(info.canPublishNow).toBe(true);
      expect(info.status).toBe('immediate');
    });

    it('should return scheduled status cho future date', () => {
      const futureDate = new Date(Date.now() + 60 * 60 * 1000);
      const info = getScheduleInfo(futureDate);
      expect(info.canPublishNow).toBe(false);
      expect(info.status).toBe('scheduled');
      expect(info.timeUntilPublish).toBeGreaterThan(0);
    });

    it('should return past_due status cho past date', () => {
      const pastDate = new Date(Date.now() - 60 * 60 * 1000);
      const info = getScheduleInfo(pastDate);
      expect(info.canPublishNow).toBe(true);
      expect(info.status).toBe('past_due');
      expect(info.timeUntilPublish).toBe(0);
    });

    it('should include scheduled time', () => {
      const scheduledDate = new Date(Date.now() + 60 * 60 * 1000);
      const info = getScheduleInfo(scheduledDate);
      expect(info.scheduledTime).toEqual(scheduledDate);
    });
  });

  describe('generateTimestamp', () => {
    it('should generate timestamp string', () => {
      const timestamp = generateTimestamp();
      expect(timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}/);
    });

    it('should not contain invalid characters', () => {
      const timestamp = generateTimestamp();
      expect(timestamp).not.toContain(':');
      expect(timestamp).not.toContain('.');
    });

    it('should be unique for different calls', async () => {
      const timestamp1 = generateTimestamp();
      await new Promise(resolve => setTimeout(resolve, 10));
      const timestamp2 = generateTimestamp();
      expect(timestamp1).not.toBe(timestamp2);
    });
  });

  describe('getTimezoneOffset', () => {
    it('should return timezone offset string', () => {
      const offset = getTimezoneOffset();
      expect(offset).toMatch(/^[+-]\d{2}:\d{2}$/);
    });

    it('should have correct format', () => {
      const offset = getTimezoneOffset();
      const parts = offset.split(':');
      expect(parts).toHaveLength(2);
      expect(parts[0]?.length).toBeGreaterThanOrEqual(3); // +/-HH
      expect(parts[1]?.length).toBe(2); // MM
    });
  });

  describe('isSameDay', () => {
    it('should return true cho same day', () => {
      const date1 = new Date('2024-01-15T10:00:00');
      const date2 = new Date('2024-01-15T20:00:00');
      expect(isSameDay(date1, date2)).toBe(true);
    });

    it('should return false cho different days', () => {
      const date1 = new Date('2024-01-15');
      const date2 = new Date('2024-01-16');
      expect(isSameDay(date1, date2)).toBe(false);
    });

    it('should handle different months', () => {
      const date1 = new Date('2024-01-31');
      const date2 = new Date('2024-02-01');
      expect(isSameDay(date1, date2)).toBe(false);
    });

    it('should handle different years', () => {
      const date1 = new Date('2023-12-31');
      const date2 = new Date('2024-01-01');
      expect(isSameDay(date1, date2)).toBe(false);
    });
  });

  describe('getAgeInDays', () => {
    it('should calculate age in days', () => {
      const date = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
      const age = getAgeInDays(date);
      expect(age).toBe(5);
    });

    it('should return 0 cho today', () => {
      const date = new Date();
      const age = getAgeInDays(date);
      expect(age).toBe(0);
    });

    it('should handle old dates', () => {
      const date = new Date('2020-01-01');
      const age = getAgeInDays(date);
      expect(age).toBeGreaterThan(1000);
    });

    it('should floor the result', () => {
      const date = new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000);
      const age = getAgeInDays(date);
      expect(age).toBe(1);
    });
  });

  describe('publishedAt', () => {
    it('should return current date if status is PUBLISHED và no publishedAt', () => {
      const date = publishedAt('PUBLISHED');
      expect(date).toBeInstanceOf(Date);
      expect(getAgeInDays(date!)).toBe(0);
    });

    it('should return existing publishedAt if provided', () => {
      const existing = new Date('2024-01-01');
      const date = publishedAt('PUBLISHED', existing);
      expect(date).toEqual(existing);
    });

    it('should return undefined if status is not PUBLISHED', () => {
      const date = publishedAt('DRAFT');
      expect(date).toBeUndefined();
    });

    it('should preserve publishedAt for non-PUBLISHED status', () => {
      const existing = new Date('2024-01-01');
      const date = publishedAt('DRAFT', existing);
      expect(date).toEqual(existing);
    });
  });

  describe('Edge Cases', () => {
    it('should handle leap year dates', () => {
      const leapDay = new Date('2024-02-29');
      const nextDay = addDays(leapDay, 1);
      expect(nextDay.getDate()).toBe(1);
      expect(nextDay.getMonth()).toBe(2); // March
    });

    it('should handle daylight saving time transitions', () => {
      const date = new Date('2024-03-10T01:00:00');
      const later = addHours(date, 2);
      expect(later).toBeDefined();
    });

    it('should handle year boundaries', () => {
      const date = new Date('2023-12-31');
      const nextDay = addDays(date, 1);
      expect(nextDay.getFullYear()).toBe(2024);
      expect(nextDay.getMonth()).toBe(0);
      expect(nextDay.getDate()).toBe(1);
    });

    it('should handle very old dates', () => {
      const oldDate = new Date('1900-01-01');
      const age = getAgeInDays(oldDate);
      expect(age).toBeGreaterThan(40000);
    });

    it('should handle future dates in getAgeInDays', () => {
      const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const age = getAgeInDays(futureDate);
      expect(age).toBeLessThan(0);
    });
  });
});
