/**
 * Tag Test Data Factory
 * 
 * Generate test data cho tags
 */

/**
 * Tag creation data
 */
export interface TagFactoryData {
  name?: string;
  slug?: string;
  description?: string;
  organizationId?: string;
  color?: string;
  usageCount?: number;
  isTrending?: boolean;
  createdBy?: string;
}

/**
 * Generate tag slug from name
 * 
 * @param name - Tag name
 * @returns Tag slug
 */
function generateTagSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Generate tag test data
 * 
 * @param overrides - Optional overrides for default values
 * @returns Tag creation data
 */
export function generateTagData(overrides?: Partial<TagFactoryData>): TagFactoryData {
  const name = overrides?.name || `test-tag-${Date.now()}`;
  
  return {
    name,
    slug: overrides?.slug || generateTagSlug(name),
    description: overrides?.description || `Tag for ${name}`,
    organizationId: overrides?.organizationId,
    color: overrides?.color || '#3B82F6',
    usageCount: overrides?.usageCount || 0,
    isTrending: overrides?.isTrending || false,
    createdBy: overrides?.createdBy || 'test-user-id',
    ...overrides
  };
}

/**
 * Generate popular tag (high usage count)
 * 
 * @param usageCount - Number of times tag is used
 * @param overrides - Optional overrides
 * @returns Popular tag data
 */
export function generatePopularTag(usageCount: number = 100, overrides?: Partial<TagFactoryData>): TagFactoryData {
  return generateTagData({
    usageCount,
    ...overrides
  });
}

/**
 * Generate trending tag
 * 
 * @param overrides - Optional overrides
 * @returns Trending tag data
 */
export function generateTrendingTag(overrides?: Partial<TagFactoryData>): TagFactoryData {
  return generateTagData({
    isTrending: true,
    usageCount: 50,
    ...overrides
  });
}

/**
 * Generate organization tag
 * 
 * @param organizationId - Organization ID
 * @param overrides - Optional overrides
 * @returns Organization tag data
 */
export function generateOrganizationTag(
  organizationId: string,
  overrides?: Partial<TagFactoryData>
): TagFactoryData {
  return generateTagData({
    organizationId,
    ...overrides
  });
}

/**
 * Generate global tag (no organization)
 * 
 * @param overrides - Optional overrides
 * @returns Global tag data
 */
export function generateGlobalTag(overrides?: Partial<TagFactoryData>): TagFactoryData {
  return generateTagData({
    organizationId: undefined,
    ...overrides
  });
}

/**
 * Generate multiple tags
 * 
 * @param count - Number of tags
 * @param overrides - Optional overrides
 * @returns Array of tag data
 */
export function generateMultipleTags(count: number, overrides?: Partial<TagFactoryData>): TagFactoryData[] {
  return Array.from({ length: count }, (_, index) => 
    generateTagData({
      name: `tag-${index + 1}`,
      ...overrides
    })
  );
}

/**
 * Generate tags for a specific topic
 * 
 * @param topic - Topic name (e.g., 'programming', 'design')
 * @returns Array of related tags
 */
export function generateTopicTags(topic: string): TagFactoryData[] {
  const tagsByTopic: Record<string, string[]> = {
    programming: ['javascript', 'typescript', 'react', 'nodejs', 'api'],
    design: ['ui', 'ux', 'figma', 'photoshop', 'css'],
    business: ['startup', 'marketing', 'strategy', 'finance', 'management'],
    technology: ['ai', 'blockchain', 'cloud', 'devops', 'security']
  };
  
  const tagNames = tagsByTopic[topic.toLowerCase()] || ['general', 'misc'];
  
  return tagNames.map(name => generateTagData({ name }));
}

/**
 * Generate tags with various usage counts
 * 
 * @returns Array of tags with different popularity levels
 */
export function generateTagsWithVariedPopularity(): TagFactoryData[] {
  return [
    generatePopularTag(500, { name: 'very-popular', isTrending: true }),
    generatePopularTag(200, { name: 'popular' }),
    generatePopularTag(50, { name: 'moderate' }),
    generateTagData({ name: 'new-tag', usageCount: 1 }),
    generateTagData({ name: 'unused', usageCount: 0 })
  ];
}

/**
 * Generate tag colors by category
 * 
 * @param category - Color category
 * @returns Hex color code
 */
export function getTagColorByCategory(category: string): string {
  const colorMap: Record<string, string> = {
    primary: '#3B82F6',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    info: '#06B6D4',
    purple: '#8B5CF6',
    pink: '#EC4899'
  };
  
  return colorMap[category] || '#6B7280';
}

/**
 * Generate colored tags
 * 
 * @param names - Array of tag names
 * @param color - Color for all tags
 * @returns Array of tags with specified color
 */
export function generateColoredTags(names: string[], color: string): TagFactoryData[] {
  return names.map(name => generateTagData({ name, color }));
}

/**
 * Sanitize tag name
 * 
 * @param name - Raw tag name
 * @returns Sanitized tag name
 */
export function sanitizeTagName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .substring(0, 50);
}

/**
 * Generate tag from blog content
 * 
 * @param content - Blog content
 * @returns Array of suggested tags
 */
export function generateTagsFromContent(content: string): TagFactoryData[] {
  // Simple keyword extraction (in real app, use NLP)
  const words = content
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .split(/\s+/)
    .filter(word => word.length > 4);
  
  // Get unique words and limit to 10
  const uniqueWords = [...new Set(words)].slice(0, 10);
  
  return uniqueWords.map(word => generateTagData({ name: word }));
}

