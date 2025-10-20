import { PaginationOptions } from '../types/storage.types';

export function parsePaginationFromQuery(
  query: any,
  defaultSortBy: string,
  defaultSortOrder: 'asc' | 'desc'
): PaginationOptions {
  const page = parseInt((query?.page ?? '1') as string, 10);
  const limit = Math.min(parseInt((query?.limit ?? '20') as string, 10), 100);
  const sortBy = (query?.sortBy ?? defaultSortBy) as string;
  const sortOrder = (query?.sortOrder ?? defaultSortOrder) as 'asc' | 'desc';
  return { page, limit, sortBy, sortOrder };
}

export function toArrayParam(value: any): string[] | undefined {
  if (value === undefined) return undefined;
  return Array.isArray(value) ? (value as string[]) : [value as string];
}


