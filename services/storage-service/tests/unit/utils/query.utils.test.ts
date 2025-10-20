/**
 * Unit Tests for Query Utils
 * 
 * Tests query parsing utilities:
 * - Pagination parsing
 * - Array parameter conversion
 */

import { parsePaginationFromQuery, toArrayParam } from '../../../src/utils/query.utils';

describe('Query Utils', () => {
  describe('parsePaginationFromQuery', () => {
    it('should parse pagination with default values', () => {
      const query = {};
      const result = parsePaginationFromQuery(query, 'createdAt', 'desc');

      expect(result).toEqual({
        page: 1,
        limit: 20,
        sortBy: 'createdAt',
        sortOrder: 'desc'
      });
    });

    it('should parse pagination from query string', () => {
      const query = {
        page: '2',
        limit: '50',
        sortBy: 'name',
        sortOrder: 'asc'
      };

      const result = parsePaginationFromQuery(query, 'createdAt', 'desc');

      expect(result).toEqual({
        page: 2,
        limit: 50,
        sortBy: 'name',
        sortOrder: 'asc'
      });
    });

    it('should limit max page size to 100', () => {
      const query = {
        limit: '500' // Exceeds max
      };

      const result = parsePaginationFromQuery(query, 'createdAt', 'desc');

      expect(result.limit).toBe(100);
    });

    it('should handle invalid page number', () => {
      const query = {
        page: 'invalid'
      };

      const result = parsePaginationFromQuery(query, 'createdAt', 'desc');

      expect(result.page).toBeNaN(); // parseInt returns NaN for invalid
    });

    it('should handle invalid limit', () => {
      const query = {
        limit: 'invalid'
      };

      const result = parsePaginationFromQuery(query, 'createdAt', 'desc');

      expect(result.limit).toBeNaN(); // Math.min with NaN returns NaN
    });

    it('should handle negative page number', () => {
      const query = {
        page: '-1'
      };

      const result = parsePaginationFromQuery(query, 'createdAt', 'desc');

      expect(result.page).toBe(-1); // parseInt returns -1
    });

    it('should handle zero limit', () => {
      const query = {
        limit: '0'
      };

      const result = parsePaginationFromQuery(query, 'createdAt', 'desc');

      expect(result.limit).toBe(0); // Math.min returns 0
    });

    it('should use default sortBy when not provided', () => {
      const query = {};
      const result = parsePaginationFromQuery(query, 'updatedAt', 'asc');

      expect(result.sortBy).toBe('updatedAt');
      expect(result.sortOrder).toBe('asc');
    });

    it('should override defaults with query values', () => {
      const query = {
        page: '3',
        limit: '15',
        sortBy: 'size',
        sortOrder: 'desc'
      };

      const result = parsePaginationFromQuery(query, 'name', 'asc');

      expect(result).toEqual({
        page: 3,
        limit: 15,
        sortBy: 'size',
        sortOrder: 'desc'
      });
    });

    it('should handle numeric values (not strings)', () => {
      const query = {
        page: 5,
        limit: 25
      };

      const result = parsePaginationFromQuery(query, 'createdAt', 'desc');

      expect(result.page).toBe(5);
      expect(result.limit).toBe(25);
    });
  });

  describe('toArrayParam', () => {
    it('should return undefined for undefined input', () => {
      const result = toArrayParam(undefined);
      expect(result).toBeUndefined();
    });

    it('should convert single value to array', () => {
      const result = toArrayParam('value1');
      expect(result).toEqual(['value1']);
    });

    it('should keep array as array', () => {
      const result = toArrayParam(['value1', 'value2', 'value3']);
      expect(result).toEqual(['value1', 'value2', 'value3']);
    });

    it('should handle empty array', () => {
      const result = toArrayParam([]);
      expect(result).toEqual([]);
    });

    it('should handle single element array', () => {
      const result = toArrayParam(['single']);
      expect(result).toEqual(['single']);
    });

    it('should handle numeric values', () => {
      const result = toArrayParam(123);
      expect(result).toEqual([123]); // Keeps type, doesn't convert to string
    });

    it('should handle boolean values', () => {
      const result = toArrayParam(true);
      expect(result).toEqual([true]); // Keeps type
    });

    it('should handle null value', () => {
      const result = toArrayParam(null);
      expect(result).toEqual([null]); // Keeps type
    });

    it('should handle empty string', () => {
      const result = toArrayParam('');
      expect(result).toEqual(['']);
    });

    it('should handle array of different types', () => {
      const result = toArrayParam(['string', 123, true]);
      expect(result).toEqual(['string', 123, true]);
    });
  });
});

