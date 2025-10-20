/**
 * Unit Tests for blog.utils
 * 
 * Tests slug generation, content validation, SEO utilities, và other blog-related functions
 */

import {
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
} from '../../../src/utils/blog.utils';

describe('blog.utils', () => {
  describe('generateSlug', () => {
    it('should convert title to lowercase slug', () => {
      const slug = generateSlug('Hello World');
      expect(slug).toBe('hello-world');
    });

    it('should replace spaces với hyphens', () => {
      const slug = generateSlug('This is a test');
      expect(slug).toBe('this-is-a-test');
    });

    it('should remove special characters', () => {
      const slug = generateSlug('Hello @#$ World!!!');
      expect(slug).toBe('hello-world');
    });

    it('should replace multiple spaces with single hyphen', () => {
      const slug = generateSlug('Hello    World');
      expect(slug).toBe('hello-world');
    });

    it('should remove leading and trailing hyphens', () => {
      const slug = generateSlug('---hello-world---');
      expect(slug).toBe('hello-world');
    });

    it('should limit length to 100 characters', () => {
      const longTitle = 'a'.repeat(150);
      const slug = generateSlug(longTitle);
      expect(slug.length).toBeLessThanOrEqual(100);
    });

    it('should handle empty string', () => {
      const slug = generateSlug('');
      expect(slug).toBe('');
    });

    it('should handle unicode characters', () => {
      const slug = generateSlug('Tiếng Việt');
      expect(slug).toBeTruthy();
    });

    it('should handle numbers in title', () => {
      const slug = generateSlug('10 Best Tips for 2024');
      expect(slug).toBe('10-best-tips-for-2024');
    });
  });

  describe('validateSlug', () => {
    it('should validate correct slug format', () => {
      expect(validateSlug('hello-world')).toBe(true);
      expect(validateSlug('test-123')).toBe(true);
      expect(validateSlug('a')).toBe(true);
    });

    it('should reject slug starting với hyphen', () => {
      expect(validateSlug('-hello')).toBe(false);
    });

    it('should reject slug ending với hyphen', () => {
      expect(validateSlug('hello-')).toBe(false);
    });

    it('should reject slug với uppercase letters', () => {
      expect(validateSlug('Hello-World')).toBe(false);
    });

    it('should reject slug với special characters', () => {
      expect(validateSlug('hello@world')).toBe(false);
      expect(validateSlug('hello_world')).toBe(false);
      expect(validateSlug('hello world')).toBe(false);
    });

    it('should reject empty slug', () => {
      expect(validateSlug('')).toBe(false);
    });

    it('should reject slug longer than 100 characters', () => {
      const longSlug = 'a'.repeat(101);
      expect(validateSlug(longSlug)).toBe(false);
    });

    it('should accept slug with single character', () => {
      expect(validateSlug('a')).toBe(true);
    });
  });

  describe('generateUniqueSlug', () => {
    it('should return base slug if not exists', () => {
      const slug = generateUniqueSlug('hello-world', []);
      expect(slug).toBe('hello-world');
    });

    it('should add counter if slug exists', () => {
      const existingSlugs = ['hello-world'];
      const slug = generateUniqueSlug('hello-world', existingSlugs);
      expect(slug).toBe('hello-world-1');
    });

    it('should increment counter if multiple exist', () => {
      const existingSlugs = ['hello-world', 'hello-world-1', 'hello-world-2'];
      const slug = generateUniqueSlug('hello-world', existingSlugs);
      expect(slug).toBe('hello-world-3');
    });

    it('should handle empty existing slugs array', () => {
      const slug = generateUniqueSlug('test', []);
      expect(slug).toBe('test');
    });
  });

  describe('calculateReadingTime', () => {
    it('should calculate reading time cho plain text', () => {
      const content = 'word '.repeat(225); // 225 words
      const time = calculateReadingTime(content);
      expect(time).toBe(1);
    });

    it('should remove HTML tags before counting', () => {
      const content = '<p>' + 'word '.repeat(225) + '</p>';
      const time = calculateReadingTime(content);
      expect(time).toBe(1);
    });

    it('should return minimum 1 minute', () => {
      const content = 'short content';
      const time = calculateReadingTime(content);
      expect(time).toBe(1);
    });

    it('should handle long content', () => {
      const content = 'word '.repeat(450); // 450 words
      const time = calculateReadingTime(content);
      expect(time).toBe(2);
    });

    it('should accept custom words per minute', () => {
      const content = 'word '.repeat(400);
      const time = calculateReadingTime(content, 200);
      expect(time).toBe(2);
    });

    it('should handle empty content', () => {
      const time = calculateReadingTime('');
      expect(time).toBe(1); // Minimum
    });
  });

  describe('extractTextFromHtml', () => {
    it('should remove HTML tags', () => {
      const html = '<p>Hello <strong>world</strong></p>';
      const text = extractTextFromHtml(html);
      expect(text).toBe('Hello world');
    });

    it('should replace multiple spaces với single space', () => {
      const html = '<div>Hello     world</div>';
      const text = extractTextFromHtml(html);
      expect(text).toBe('Hello world');
    });

    it('should trim result', () => {
      const html = '  <p>Hello</p>  ';
      const text = extractTextFromHtml(html);
      expect(text).toBe('Hello');
    });

    it('should handle nested tags', () => {
      const html = '<div><p>Hello <span>world</span></p></div>';
      const text = extractTextFromHtml(html);
      expect(text).toBe('Hello world');
    });

    it('should handle empty HTML', () => {
      const text = extractTextFromHtml('');
      expect(text).toBe('');
    });
  });

  describe('generateMetaTitle', () => {
    it('should return title if under 60 characters', () => {
      const title = generateMetaTitle('Short Title');
      expect(title).toBe('Short Title');
    });

    it('should add site name if provided', () => {
      const title = generateMetaTitle('My Post', 'Blog Site');
      expect(title).toBe('My Post | Blog Site');
    });

    it('should truncate long title', () => {
      const longTitle = 'a'.repeat(70);
      const title = generateMetaTitle(longTitle);
      expect(title.length).toBeLessThanOrEqual(60);
      expect(title).toContain('...');
    });

    it('should truncate combined title with site name', () => {
      const longTitle = 'a'.repeat(60);
      const title = generateMetaTitle(longTitle, 'Site');
      expect(title.length).toBeLessThanOrEqual(60);
    });

    it('should trim input title', () => {
      const title = generateMetaTitle('  Title  ');
      expect(title).toBe('Title');
    });
  });

  describe('generateMetaDescription', () => {
    it('should return content if under max length', () => {
      const content = '<p>Short description</p>';
      const desc = generateMetaDescription(content);
      expect(desc).toBe('Short description');
    });

    it('should truncate long content', () => {
      const content = '<p>' + 'word '.repeat(100) + '</p>';
      const desc = generateMetaDescription(content, 100);
      expect(desc.length).toBeLessThanOrEqual(103); // +3 for '...'
    });

    it('should truncate at sentence boundary if possible', () => {
      const content = 'First sentence. Second sentence is very long and needs truncation.';
      // maxLength = 17, lastPeriodIndex = 14, threshold = 13.6 (80% of 17)
      // Since 14 > 13.6, should return 'First sentence.'
      const desc = generateMetaDescription(content, 17);
      expect(desc).toBe('First sentence.');
    });

    it('should add ellipsis to truncated text', () => {
      const content = 'a'.repeat(200);
      const desc = generateMetaDescription(content, 100);
      expect(desc).toContain('...');
    });

    it('should handle empty content', () => {
      const desc = generateMetaDescription('');
      expect(desc).toBe('');
    });
  });

  describe('extractKeywords', () => {
    it('should extract common words', () => {
      const content = 'javascript javascript typescript nodejs nodejs';
      const keywords = extractKeywords(content);
      expect(keywords).toContain('javascript');
      expect(keywords).toContain('typescript');
      expect(keywords).toContain('nodejs');
    });

    it('should exclude stop words', () => {
      const content = 'the and is are programming development';
      const keywords = extractKeywords(content);
      expect(keywords).not.toContain('the');
      expect(keywords).not.toContain('and');
      expect(keywords).toContain('programming');
    });

    it('should limit to max keywords', () => {
      const content = 'word1 word2 word3 word4 word5 word6 word7 word8 word9 word10 word11';
      const keywords = extractKeywords(content, 5);
      expect(keywords.length).toBeLessThanOrEqual(5);
    });

    it('should handle empty content', () => {
      const keywords = extractKeywords('');
      expect(keywords).toEqual([]);
    });

    it('should convert to lowercase', () => {
      const content = 'JavaScript TypeScript NodeJS';
      const keywords = extractKeywords(content);
      expect(keywords.every(k => k === k.toLowerCase())).toBe(true);
    });

    it('should ignore words shorter than 3 characters', () => {
      const content = 'a ab abc abcd programming';
      const keywords = extractKeywords(content);
      expect(keywords).not.toContain('a');
      expect(keywords).not.toContain('ab');
      expect(keywords).toContain('abc');
    });
  });

  describe('validateBlogContent', () => {
    it('should validate correct blog content', () => {
      const result = validateBlogContent(
        'Test Title',
        '<p>' + 'word '.repeat(100) + '</p>'
      );
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should require title', () => {
      const result = validateBlogContent('', '<p>content</p>');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Title is required');
    });

    it('should require content', () => {
      const result = validateBlogContent('Title', '');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Content is required');
    });

    it('should warn về short title', () => {
      const result = validateBlogContent('Test', '<p>content</p>'.repeat(50));
      expect(result.warnings).toContain('Title is very short (less than 5 characters)');
    });

    it('should error on long title', () => {
      const longTitle = 'a'.repeat(101);
      const result = validateBlogContent(longTitle, '<p>content</p>');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Title is too long (maximum 100 characters)');
    });

    it('should warn về short content', () => {
      const result = validateBlogContent('Title', '<p>short</p>');
      expect(result.warnings).toContain('Content is very short (less than 50 words)');
    });

    it('should warn về long content', () => {
      const result = validateBlogContent('Title', '<p>' + 'word '.repeat(11000) + '</p>');
      expect(result.warnings).toContain('Content is very long (more than 10,000 words)');
    });

    it('should validate excerpt length', () => {
      const longExcerpt = 'a'.repeat(301);
      const result = validateBlogContent('Title', '<p>content</p>'.repeat(50), longExcerpt);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Excerpt is too long (maximum 300 characters)');
    });

    it('should handle undefined excerpt', () => {
      const result = validateBlogContent('Title', '<p>content</p>'.repeat(50));
      expect(result.isValid).toBe(true);
    });
  });

  describe('generateTableOfContents', () => {
    it('should extract headings from content', () => {
      const content = '<h1>Title</h1><h2>Section 1</h2><h2>Section 2</h2>';
      const toc = generateTableOfContents(content);
      expect(toc.length).toBeGreaterThan(0);
    });

    it('should generate IDs from heading text', () => {
      const content = '<h1>Hello World</h1>';
      const toc = generateTableOfContents(content);
      expect(toc[0]?.id).toBe('hello-world');
    });

    it('should extract heading levels', () => {
      const content = '<h1>Title</h1><h2>Subtitle</h2><h3>Subsubtitle</h3>';
      const toc = generateTableOfContents(content);
      expect(toc[0]?.level).toBe(1);
    });

    it('should handle empty content', () => {
      const toc = generateTableOfContents('');
      expect(toc).toEqual([]);
    });

    it('should build hierarchical structure', () => {
      const content = '<h1>Title</h1><h2>Section 1</h2><h3>Subsection 1.1</h3>';
      const toc = generateTableOfContents(content);
      expect(toc[0]?.children).toBeDefined();
    });
  });

  describe('sanitizeHtmlContent', () => {
    it('should remove script tags', () => {
      const html = '<p>Safe</p><script>alert("xss")</script>';
      const sanitized = sanitizeHtmlContent(html);
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).toContain('Safe');
    });

    it('should remove iframe tags', () => {
      const html = '<p>Content</p><iframe src="evil.com"></iframe>';
      const sanitized = sanitizeHtmlContent(html);
      expect(sanitized).not.toContain('<iframe');
    });

    it('should remove event handlers', () => {
      const html = '<div onclick="alert()">Click</div>';
      const sanitized = sanitizeHtmlContent(html);
      expect(sanitized).not.toContain('onclick');
    });

    it('should remove javascript: URLs', () => {
      const html = '<a href="javascript:alert()">Link</a>';
      const sanitized = sanitizeHtmlContent(html);
      expect(sanitized).not.toContain('javascript:');
    });

    it('should preserve safe HTML', () => {
      const html = '<p><strong>Bold</strong> <em>italic</em></p>';
      const sanitized = sanitizeHtmlContent(html);
      expect(sanitized).toContain('<strong>');
      expect(sanitized).toContain('<em>');
    });

    it('should handle empty HTML', () => {
      const sanitized = sanitizeHtmlContent('');
      expect(sanitized).toBe('');
    });
  });

  describe('generateBlogPreview', () => {
    it('should generate preview from content', () => {
      const content = '<p>' + 'word '.repeat(100) + '</p>';
      const preview = generateBlogPreview(content, 50);
      expect(preview.length).toBeLessThanOrEqual(53); // +3 for ellipsis
    });

    it('should remove HTML by default', () => {
      const content = '<p><strong>Bold</strong> text</p>';
      const preview = generateBlogPreview(content);
      expect(preview).not.toContain('<strong>');
      expect(preview).toContain('Bold');
    });

    it('should preserve formatting if requested', () => {
      const content = '<p><strong>Bold</strong> text</p>';
      const preview = generateBlogPreview(content, 300, true);
      expect(preview).toContain('<strong>');
    });

    it('should add ellipsis to truncated content', () => {
      const content = 'a'.repeat(500);
      const preview = generateBlogPreview(content, 100);
      expect(preview).toContain('...');
    });

    it('should not truncate short content', () => {
      const content = 'Short content';
      const preview = generateBlogPreview(content, 100);
      expect(preview).toBe('Short content');
    });

    it('should truncate at word boundary', () => {
      const content = 'This is a very long sentence that needs to be truncated properly';
      const preview = generateBlogPreview(content, 20);
      expect(preview).not.toContain('entence'); // Should not break words
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle empty string input', () => {
      const slug = generateSlug('');
      expect(slug).toBe('');
      const text = extractTextFromHtml('');
      expect(text).toBe('');
    });

    it('should handle HTML entities', () => {
      const html = '<p>&lt;script&gt;alert()&lt;/script&gt;</p>';
      const text = extractTextFromHtml(html);
      expect(text).toContain('&lt;');
    });

    it('should handle malformed HTML', () => {
      const html = '<p>Unclosed <strong>tag';
      expect(() => extractTextFromHtml(html)).not.toThrow();
    });

    it('should handle very long slugs correctly', () => {
      const veryLongTitle = 'word-'.repeat(50);
      const slug = generateSlug(veryLongTitle);
      expect(slug.length).toBeLessThanOrEqual(100);
    });
  });
});
