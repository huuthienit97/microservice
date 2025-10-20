/**
 * Blog-related utility functions
 */

/**
 * Generate URL-friendly slug from title
 */
export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    // Replace special characters with spaces
    .replace(/[^\w\s-]/g, ' ')
    // Replace multiple spaces/dashes with single dash
    .replace(/[\s-]+/g, '-')
    // Remove leading/trailing dashes
    .replace(/^-+|-+$/g, '')
    // Limit length to 100 characters
    .substring(0, 100)
    // Remove trailing dash if truncated
    .replace(/-+$/, '');
}

/**
 * Validate slug format
 */
export function validateSlug(slug: string): boolean {
  // Allow lowercase letters, numbers, hyphens
  // Must not start or end with hyphen
  // Length between 1-100 characters
  const slugRegex = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;
  return slugRegex.test(slug) && slug.length >= 1 && slug.length <= 100;
}

/**
 * Generate unique slug by adding numeric suffix if needed
 */
export function generateUniqueSlug(baseSlug: string, existingSlugs: string[]): string {
  let slug = baseSlug;
  let counter = 1;

  while (existingSlugs.includes(slug)) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return slug;
}

/**
 * Calculate estimated reading time in minutes
 * Based on average reading speed of 200-250 words per minute
 */
export function calculateReadingTime(content: string, wordsPerMinute = 225): number {
  // Remove HTML tags
  const plainText = content.replace(/<[^>]*>/g, '');
  
  // Count words (split by whitespace and filter empty strings)
  const words = plainText.trim().split(/\s+/).filter(word => word.length > 0);
  const wordCount = words.length;
  
  // Calculate reading time in minutes (minimum 1 minute)
  return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
}

/**
 * Extract and clean text content from HTML
 */
export function extractTextFromHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ') // Remove HTML tags
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .trim();
}

/**
 * Generate SEO-friendly meta title
 */
export function generateMetaTitle(title: string, siteName?: string): string {
  const cleanTitle = title.trim();
  
  if (siteName) {
    const combined = `${cleanTitle} | ${siteName}`;
    // Keep under 60 characters for SEO
    return combined.length <= 60 ? combined : cleanTitle.substring(0, 57) + '...';
  }
  
  return cleanTitle.length <= 60 ? cleanTitle : cleanTitle.substring(0, 57) + '...';
}

/**
 * Generate meta description from content
 */
export function generateMetaDescription(content: string, maxLength = 160): string {
  const plainText = extractTextFromHtml(content);
  
  if (plainText.length <= maxLength) {
    return plainText;
  }
  
  // Find last complete sentence within limit
  const truncated = plainText.substring(0, maxLength);
  const lastPeriodIndex = truncated.lastIndexOf('.');
  const lastSpaceIndex = truncated.lastIndexOf(' ');
  
  if (lastPeriodIndex > maxLength * 0.8) {
    return truncated.substring(0, lastPeriodIndex + 1);
  }
  
  if (lastSpaceIndex > 0) {
    return truncated.substring(0, lastSpaceIndex) + '...';
  }
  
  return truncated + '...';
}

/**
 * Extract keywords from content
 */
export function extractKeywords(content: string, maxKeywords = 10): string[] {
  const plainText = extractTextFromHtml(content).toLowerCase();
  
  // Common stop words to exclude
  const stopWords = new Set([
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
    'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
    'to', 'was', 'will', 'with', 'would', 'you', 'your', 'have', 'had',
    'this', 'they', 'them', 'their', 'can', 'could', 'should', 'may',
    'might', 'must', 'shall', 'all', 'any', 'both', 'each', 'few',
    'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not',
    'only', 'own', 'same', 'so', 'than', 'too', 'very'
  ]);
  
  // Extract words (3+ characters, alphanumeric only)
  const words = plainText
    .match(/\b[a-z]{3,}\b/g) || [];
  
  // Count word frequency
  const wordCount = new Map<string, number>();
  words.forEach(word => {
    if (!stopWords.has(word)) {
      wordCount.set(word, (wordCount.get(word) || 0) + 1);
    }
  });
  
  // Sort by frequency and take top keywords
  return Array.from(wordCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxKeywords)
    .map(([word]) => word);
}

/**
 * Validate blog content structure
 */
export interface ContentValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateBlogContent(
  title: string,
  content: string,
  excerpt?: string
): ContentValidation {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Title validation
  if (!title?.trim()) {
    errors.push('Title is required');
  } else {
    if (title.length < 5) {
      warnings.push('Title is very short (less than 5 characters)');
    }
    if (title.length > 100) {
      errors.push('Title is too long (maximum 100 characters)');
    }
  }

  // Content validation
  if (!content?.trim()) {
    errors.push('Content is required');
  } else {
    const wordCount = extractTextFromHtml(content).split(/\s+/).length;
    if (wordCount < 50) {
      warnings.push('Content is very short (less than 50 words)');
    }
    if (wordCount > 10000) {
      warnings.push('Content is very long (more than 10,000 words)');
    }
  }

  // Excerpt validation
  if (excerpt) {
    if (excerpt.length > 300) {
      errors.push('Excerpt is too long (maximum 300 characters)');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Generate table of contents from HTML content
 */
export interface TocItem {
  id: string;
  text: string;
  level: number;
  children?: TocItem[];
}

export function generateTableOfContents(content: string): TocItem[] {
  const headingRegex = /<h([1-6])[^>]*>([^<]*)<\/h[1-6]>/gi;
  const headings: TocItem[] = [];
  let match;

  while ((match = headingRegex.exec(content)) !== null) {
    if (!match[1] || !match[2]) continue; // Skip invalid matches
    
    const level = parseInt(match[1]);
    const text = match[2].trim();
    const id = generateSlug(text);

    headings.push({
      id,
      text,
      level
    });
  }

  return buildTocHierarchy(headings);
}

/**
 * Build hierarchical table of contents
 */
function buildTocHierarchy(headings: TocItem[]): TocItem[] {
  const result: TocItem[] = [];
  const stack: TocItem[] = [];

  for (const heading of headings) {
    // Remove items from stack that are at same or deeper level
    while (stack.length > 0) {
      const lastItem = stack[stack.length - 1];
      if (lastItem && lastItem.level >= heading.level) {
        stack.pop();
      } else {
        break;
      }
    }

    if (stack.length === 0) {
      // Top level heading
      result.push(heading);
    } else {
      // Nested heading
      const parent = stack[stack.length - 1];
      if (parent) {
        if (!parent.children) {
          parent.children = [];
        }
        parent.children.push(heading);
      }
    }

    stack.push(heading);
  }

  return result;
}

/**
 * Sanitize HTML content for security
 */
export function sanitizeHtmlContent(content: string): string {
  // Basic HTML sanitization - in production, use a library like DOMPurify
  return content
    .replace(/<script[^>]*>.*?<\/script>/gi, '') // Remove script tags
    .replace(/<iframe[^>]*>.*?<\/iframe>/gi, '') // Remove iframe tags
    .replace(/<object[^>]*>.*?<\/object>/gi, '') // Remove object tags
    .replace(/<embed[^>]*>.*?<\/embed>/gi, '') // Remove embed tags
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '') // Remove event handlers
    .replace(/javascript:/gi, ''); // Remove javascript: URLs
}

/**
 * Generate blog preview from content
 */
export function generateBlogPreview(
  content: string,
  maxLength = 300,
  preserveFormatting = false
): string {
  let preview: string;

  if (preserveFormatting) {
    // Keep some basic HTML formatting
    preview = content
      .replace(/<(?!\/?(p|br|strong|b|em|i|u|a|ul|ol|li)\b)[^>]+>/gi, '')
      .trim();
  } else {
    preview = extractTextFromHtml(content);
  }

  if (preview.length <= maxLength) {
    return preview;
  }

  const truncated = preview.substring(0, maxLength);
  const lastSpaceIndex = truncated.lastIndexOf(' ');

  return lastSpaceIndex > 0
    ? truncated.substring(0, lastSpaceIndex) + '...'
    : truncated + '...';
}

export default {
  generateSlug,
  validateSlug,
  generateUniqueSlug,
  calculateReadingTime,
  extractTextFromHtml,
  generateMetaTitle,
  generateMetaDescription,
  extractKeywords,
  validateBlogContent,
  generateTableOfContents,
  sanitizeHtmlContent,
  generateBlogPreview
};