'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { blogService, Blog, CreateBlogData, UpdateBlogData, Category, Tag, BlogMediaUploadData, BlogStatus, BlogVisibility, MediaType, UsageType } from '@/lib/blog.service';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import CKEditorIntegration from './CKEditorIntegration';
import { FeaturedImagePicker } from './FeaturedImagePicker';
import toast from 'react-hot-toast';

interface CreateBlogFormProps {
  blog?: Blog; // For editing existing blog
  onSuccess?: (blog: Blog) => void;
  onCancel?: () => void;
  className?: string;
}

export default function CreateBlogForm({
  blog,
  onSuccess,
  onCancel,
  className = ''
}: CreateBlogFormProps) {
  const router = useRouter();
  const t = useTranslations('Blog');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [loadingTags, setLoadingTags] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: blog?.title || '',
    content: blog?.content || '',
    excerpt: blog?.excerpt || '',
    categoryId: blog?.categoryId || '',
    featuredImageId: blog?.featuredImageId || '',
    status: blog?.status || 'DRAFT',
    visibility: blog?.visibility || 'PRIVATE',
    metaTitle: blog?.metaTitle || '',
    metaDescription: blog?.metaDescription || '',
    metaKeywords: blog?.metaKeywords || [],
    isFeatured: blog?.isFeatured || false,
    isPinned: blog?.isPinned || false,
    scheduledAt: blog?.scheduledAt ? new Date(blog.scheduledAt).toISOString().slice(0, 16) : '',
    tagIds: blog?.tags?.map(tag => tag.id) || [],
  });

  const [selectedTags, setSelectedTags] = useState<Tag[]>(blog?.tags || []);
  const [newTagName, setNewTagName] = useState('');
  const [tempFeaturedImage, setTempFeaturedImage] = useState<{ url: string; mediaId: string } | null>(null);

  useEffect(() => {
    loadCategories();
    loadTags();
  }, []);

  const loadCategories = async () => {
    try {
      setLoadingCategories(true);
      const response = await blogService.getCategories();
      setCategories(response);
    } catch (error) {
      console.error('Error loading categories:', error);
      toast.error(t('errorLoadingCategories') || 'Failed to load categories');
    } finally {
      setLoadingCategories(false);
    }
  };

  const loadTags = async () => {
    try {
      setLoadingTags(true);
      const response = await blogService.getTags();
      setTags(response);
    } catch (error) {
      console.error('Error loading tags:', error);
      toast.error(t('errorLoadingTags') || 'Failed to load tags');
    } finally {
      setLoadingTags(false);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleContentChange = (content: string) => {
    setFormData(prev => ({
      ...prev,
      content
    }));
  };

  const handleFeaturedImageSelect = (imageUrl: string, mediaId: string) => {
    setFormData(prev => ({
      ...prev,
      featuredImageId: mediaId
    }));
  };

  const handleFeaturedImageRemove = () => {
    setFormData(prev => ({
      ...prev,
      featuredImageId: ''
    }));
  };

  const handleTagSelect = (tag: Tag) => {
    if (!selectedTags.find(t => t.id === tag.id)) {
      const newSelectedTags = [...selectedTags, tag];
      setSelectedTags(newSelectedTags);
      setFormData(prev => ({
        ...prev,
        tagIds: newSelectedTags.map(t => t.id)
      }));
    }
  };

  const handleTagRemove = (tagId: string) => {
    const newSelectedTags = selectedTags.filter(t => t.id !== tagId);
    setSelectedTags(newSelectedTags);
    setFormData(prev => ({
      ...prev,
      tagIds: newSelectedTags.map(t => t.id)
    }));
  };

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;

    try {
      const newTag = await blogService.createTag({
        name: newTagName.trim(),
        description: '',
        color: '#3B82F6' // Default blue color
      });

      setTags(prev => [...prev, newTag]);
      handleTagSelect(newTag);
      setNewTagName('');
      toast.success(t('tagCreated') || 'Tag created successfully');
    } catch (error) {
      console.error('Error creating tag:', error);
      toast.error(t('errorCreatingTag') || 'Failed to create tag');
    }
  };

  const validateForm = (): boolean => {
    if (!formData.title.trim()) {
      toast.error(t('titleRequired') || 'Title is required');
      return false;
    }

    if (!formData.content.trim()) {
      toast.error(t('contentRequired') || 'Content is required');
      return false;
    }

    if (formData.metaTitle && formData.metaTitle.length > 60) {
      toast.error(t('metaTitleTooLong') || 'Meta title should be less than 60 characters');
      return false;
    }

    if (formData.metaDescription && formData.metaDescription.length > 160) {
      toast.error(t('metaDescriptionTooLong') || 'Meta description should be less than 160 characters');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent, isDraft = false) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setSaving(true);

      const submitData: CreateBlogData | UpdateBlogData = {
        title: formData.title.trim(),
        content: formData.content,
        excerpt: formData.excerpt.trim() || undefined,
        categoryId: formData.categoryId || undefined,
        featuredImageId: formData.featuredImageId || undefined,
        status: isDraft ? BlogStatus.DRAFT : (formData.status as BlogStatus),
        visibility: formData.visibility as BlogVisibility,
        metaTitle: formData.metaTitle.trim() || undefined,
        metaDescription: formData.metaDescription.trim() || undefined,
        metaKeywords: formData.metaKeywords,
        isFeatured: formData.isFeatured,
        isPinned: formData.isPinned,
        scheduledAt: formData.scheduledAt || undefined,
        tagIds: formData.tagIds,
      };

      let savedBlog: Blog;

      if (blog) {
        // Update existing blog
        savedBlog = await blogService.updateBlog(blog.id, submitData);
        toast.success(t('blogUpdated') || 'Blog updated successfully');
      } else {
        // Create new blog
        savedBlog = await blogService.createBlog(submitData as CreateBlogData);
        toast.success(t('blogCreated') || 'Blog created successfully');
      }

      if (onSuccess) {
        onSuccess(savedBlog);
      } else {
        router.push(`/blog/${savedBlog.slug}`);
      }

    } catch (error) {
      console.error('Error saving blog:', error);
      toast.error(t('errorSavingBlog') || 'Failed to save blog');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      router.back();
    }
  };

  const generateExcerpt = () => {
    // Simple excerpt generation from content
    const textContent = formData.content.replace(/<[^>]*>/g, '').trim();
    const excerpt = textContent.substring(0, 200);
    const lastSpace = excerpt.lastIndexOf(' ');
    const finalExcerpt = lastSpace > 0 ? excerpt.substring(0, lastSpace) : excerpt;

    setFormData(prev => ({
      ...prev,
      excerpt: finalExcerpt + (textContent.length > 200 ? '...' : '')
    }));
  };

  const handleCKEditorImageUpload = async (file: File): Promise<string> => {
    try {
      if (!blog?.id) {
        throw new Error('Blog ID is required for image upload');
      }

      const uploadData: BlogMediaUploadData = {
        file,
        mediaType: MediaType.IMAGE,
        usageType: UsageType.CONTENT,
        altText: file.name,
      };

      const media = await blogService.uploadBlogMedia(blog.id, uploadData);

      // Get the media URL
      const mediaUrl = await blogService.getMediaUrl(media.id);

      return mediaUrl.url;
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error(t('errorUploadingImage') || 'Failed to upload image');
      throw error;
    }
  };

  const handleFeaturedImageUpload = async (file: File): Promise<{ url: string; mediaId: string }> => {
    try {
      if (blog?.id) {
        // For existing blog, upload directly
        const uploadData: BlogMediaUploadData = {
          file,
          mediaType: MediaType.IMAGE,
          usageType: UsageType.FEATURED,
          altText: `Featured image for blog`,
        };

        const media = await blogService.uploadBlogMedia(blog.id, uploadData);
        const mediaUrl = await blogService.getMediaUrl(media.id);

        return { url: mediaUrl.url, mediaId: media.id };
      } else {
        // For new blog, we'll handle this after blog creation
        // For now, we'll store it temporarily and update after blog is created
        // This is a temporary solution - ideally we'd upload to temp storage
        throw new Error('Featured image upload for new blogs not yet implemented');
      }
    } catch (error) {
      console.error('Error uploading featured image:', error);
      toast.error(t('errorUploadingImage') || 'Failed to upload image');
      throw error;
    }
  };

  const generateSlug = (title: string): string => {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  return (
    <div className={`space-y-8 ${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            {blog ? (t('editBlog') || 'Edit Blog') : (t('createBlog') || 'Create Blog')}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            {blog ? (t('editBlogDescription') || 'Update your blog post') : (t('createBlogDescription') || 'Create a new blog post')}
          </p>
        </div>

        <div className="flex space-x-3">
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={saving}
          >
            {t('cancel') || 'Cancel'}
          </Button>
          <Button
            variant="outline"
            onClick={(e) => handleSubmit(e, true)}
            disabled={saving}
            loading={saving}
          >
            {t('saveDraft') || 'Save Draft'}
          </Button>
          <Button
            onClick={(e) => handleSubmit(e, false)}
            disabled={saving}
            loading={saving}
          >
            {blog ? (t('update') || 'Update') : (t('publish') || 'Publish')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('basicInformation') || 'Basic Information'}
            </h2>

            <div className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('title')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  placeholder={t('enterTitle') || 'Enter blog title...'}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                  required
                />
              </div>

              {/* Slug (auto-generated from title) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('slug') || 'Slug'}
                </label>
                <input
                  type="text"
                  value={generateSlug(formData.title)}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-400"
                  placeholder={t('slugAutoGenerated') || 'Auto-generated from title'}
                />
              </div>

              {/* Excerpt */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t('excerpt') || 'Excerpt'}
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={generateExcerpt}
                  >
                    {t('generateExcerpt') || 'Generate'}
                  </Button>
                </div>
                <textarea
                  value={formData.excerpt}
                  onChange={(e) => handleInputChange('excerpt', e.target.value)}
                  placeholder={t('enterExcerpt') || 'Brief description of your blog post...'}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                />
              </div>
            </div>
          </Card>

          {/* Featured Image */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('featuredImage') || 'Featured Image'}
            </h2>

            <FeaturedImagePicker
              blogId={blog?.id}
              currentImageUrl={formData.featuredImageId ? `/api/placeholder/400/225` : undefined}
              onImageSelect={handleFeaturedImageSelect}
              onImageRemove={handleFeaturedImageRemove}
              onImageUpload={handleFeaturedImageUpload}
            />
          </Card>

          {/* Content */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('content')} <span className="text-red-500">*</span>
            </h2>

            <CKEditorIntegration
              blogId={blog?.id}
              initialData={formData.content}
              onChange={handleContentChange}
              onImageUpload={handleCKEditorImageUpload}
              placeholder={t('writeContent') || 'Write your blog content here...'}
            />
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Publishing Settings */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('publishing') || 'Publishing'}
            </h2>

            <div className="space-y-4">
              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('status') || 'Status'}
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => handleInputChange('status', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                >
                  <option value="DRAFT">{t('draft') || 'Draft'}</option>
                  <option value="PENDING">{t('pending') || 'Pending Review'}</option>
                  <option value="PUBLISHED">{t('published') || 'Published'}</option>
                  <option value="SCHEDULED">{t('scheduled') || 'Scheduled'}</option>
                </select>
              </div>

              {/* Visibility */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('visibility') || 'Visibility'}
                </label>
                <select
                  value={formData.visibility}
                  onChange={(e) => handleInputChange('visibility', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                >
                  <option value="PRIVATE">{t('private') || 'Private'}</option>
                  <option value="ORGANIZATION">{t('organization') || 'Organization'}</option>
                  <option value="PUBLIC">{t('public') || 'Public'}</option>
                </select>
              </div>

              {/* Schedule */}
              {formData.status === 'SCHEDULED' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('scheduleDate') || 'Schedule Date'}
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.scheduledAt}
                    onChange={(e) => handleInputChange('scheduledAt', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                  />
                </div>
              )}

              {/* Featured & Pinned */}
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.isFeatured}
                    onChange={(e) => handleInputChange('isFeatured', e.target.checked)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {t('featured') || 'Featured'}
                  </span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.isPinned}
                    onChange={(e) => handleInputChange('isPinned', e.target.checked)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {t('pinned') || 'Pinned'}
                  </span>
                </label>
              </div>
            </div>
          </Card>

          {/* Categories */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('categories') || 'Categories'}
            </h2>

            {loadingCategories ? (
              <div className="animate-pulse space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-4 bg-gray-200 rounded w-3/4"></div>
                ))}
              </div>
            ) : (
              <select
                value={formData.categoryId}
                onChange={(e) => handleInputChange('categoryId', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
              >
                <option value="">{t('selectCategory') || 'Select Category'}</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            )}
          </Card>

          {/* Tags */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('tags') || 'Tags'}
            </h2>

            {/* Selected Tags */}
            {selectedTags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {selectedTags.map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                  >
                    {tag.name}
                    <button
                      type="button"
                      onClick={() => handleTagRemove(tag.id)}
                      className="ml-2 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Tag Selection */}
            {loadingTags ? (
              <div className="animate-pulse space-y-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-4 bg-gray-200 rounded w-full"></div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">
                  {tags.filter(tag => !selectedTags.find(t => t.id === tag.id)).slice(0, 10).map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => handleTagSelect(tag)}
                      className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                      {tag.name}
                    </button>
                  ))}
                </div>

                {/* Create New Tag */}
                <div className="flex space-x-2 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <input
                    type="text"
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    placeholder={t('createNewTag') || 'Create new tag...'}
                    className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                    onKeyPress={(e) => e.key === 'Enter' && handleCreateTag()}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCreateTag}
                    disabled={!newTagName.trim()}
                  >
                    {t('add') || 'Add'}
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* SEO Settings */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('seo') || 'SEO Settings'}
            </h2>

            <div className="space-y-4">
              {/* Meta Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('metaTitle') || 'Meta Title'} ({formData.metaTitle.length}/60)
                </label>
                <input
                  type="text"
                  value={formData.metaTitle}
                  onChange={(e) => handleInputChange('metaTitle', e.target.value)}
                  placeholder={t('enterMetaTitle') || 'SEO title...'}
                  maxLength={60}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                />
              </div>

              {/* Meta Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('metaDescription') || 'Meta Description'} ({formData.metaDescription.length}/160)
                </label>
                <textarea
                  value={formData.metaDescription}
                  onChange={(e) => handleInputChange('metaDescription', e.target.value)}
                  placeholder={t('enterMetaDescription') || 'SEO description...'}
                  maxLength={160}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                />
              </div>

              {/* Meta Keywords */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('metaKeywords') || 'Meta Keywords'}
                </label>
                <input
                  type="text"
                  value={formData.metaKeywords.join(', ')}
                  onChange={(e) => handleInputChange('metaKeywords', e.target.value.split(',').map(k => k.trim()).filter(k => k))}
                  placeholder={t('enterMetaKeywords') || 'keyword1, keyword2, keyword3'}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
