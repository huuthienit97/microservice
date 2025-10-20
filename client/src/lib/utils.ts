import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Utility function to display value or "coming soon" for empty/null values
 */
export function displayValue(
  value: number | string | null | undefined,
  fallbackText: string = "Coming Soon"
): string {
  if (value === null || value === undefined) {
    return fallbackText;
  }

  if (typeof value === 'number' && (isNaN(value) || value === 0)) {
    return fallbackText;
  }

  if (typeof value === 'string' && value.trim() === '') {
    return fallbackText;
  }

  return typeof value === 'number' ? value.toString() : value;
}

/**
 * Utility function to format value with fallback for coming soon
 */
export function formatValueWithFallback(
  value: number | null | undefined,
  formatter: (val: number) => string,
  fallbackText: string = "Coming Soon"
): string {
  if (value === null || value === undefined || isNaN(value)) {
    return fallbackText;
  }

  return formatter(value);
}
