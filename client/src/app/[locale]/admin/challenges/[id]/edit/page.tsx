"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
// Admin layout is applied at route level
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ImageUpload } from "@/components/challenge/ImageUpload";
import challengeService from "@/lib/challenge.service";

interface EditFormData {
  title: string;
  description: string;
  shortDescription: string;
  status: string;
  visibility: string;
  featured: boolean;
  difficultyLevel: number;
  maxParticipants: number;
  minParticipants: number;
  entryFee: number;
  isFreeContest: boolean;
  searchTags: string[];
  bannerImageUrl: string;
  thumbnailUrl: string;
  rulesAndGuidelines: string;
  // Timeline Management
  registrationStartDate: string;
  registrationEndDate: string;
  submissionStartDate: string;
  submissionEndDate: string;
  evaluationEndDate: string;
  announcementDate: string;
  // Challenge Configuration
  categoryId: string;
  // Rewards System
  totalPrizePool: number;
  nftRewards: boolean;
  pointRewards: number;
  // Advanced Configuration
  submissionRequirements: {
    allowedFileTypes: string[];
    maxFileSize: number;
    maxFiles: number;
    requiredFields: string[];
  };
}

const STATUS_OPTIONS = [
  'DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED',
  'SUBMISSION_OPEN', 'SUBMISSION_CLOSED', 'EVALUATION', 'COMPLETED',
  'CANCELLED', 'ARCHIVED'
];

const VISIBILITY_OPTIONS = ['PUBLIC', 'PRIVATE', 'INVITE_ONLY'];

// Helper function to format date for datetime-local input
const formatDateForInput = (dateString: string): string => {
  try {
    // For datetime-local input, we need YYYY-MM-DDTHH:MM format
    // Take the first 16 characters of ISO string (removes seconds and timezone)
    return dateString.slice(0, 16);
  } catch (error) {
    console.error('Error formatting date:', dateString, error);
    return '';
  }
};

// Helper function to convert datetime-local string to ISO string (UTC)
const convertToISOString = (dateTimeLocal: string): string => {
  try {
    // Create a Date object from the local datetime string
    // datetime-local format is YYYY-MM-DDTHH:MM
    const localDate = new Date(dateTimeLocal + ':00'); // Add seconds
    // Convert to ISO string (UTC)
    return localDate.toISOString();
  } catch (error) {
    console.error('Error converting to ISO string:', dateTimeLocal, error);
    return dateTimeLocal;
  }
};

export default function EditChallengePage() {
  const t = useTranslations("AdminChallenges");
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState<EditFormData>({
    title: "",
    description: "",
    shortDescription: "",
    status: "DRAFT",
    visibility: "PUBLIC",
    featured: false,
    difficultyLevel: 3,
    maxParticipants: 1000,
    minParticipants: 1,
    entryFee: 0,
    isFreeContest: true,
    searchTags: [],
    bannerImageUrl: "",
    thumbnailUrl: "",
    rulesAndGuidelines: "",
    // Timeline Management - set default dates (1 week from now)
    registrationStartDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    registrationEndDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    submissionStartDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    submissionEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    evaluationEndDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    announcementDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    // Challenge Configuration
    categoryId: "",
    // Rewards System
    totalPrizePool: 0,
    nftRewards: false,
    pointRewards: 0,
    // Advanced Configuration
    submissionRequirements: {
      allowedFileTypes: ['jpg', 'jpeg', 'png', 'gif', 'pdf'],
      maxFileSize: 50,
      maxFiles: 5,
      requiredFields: ['title', 'description', 'tags']
    }
  });

  useEffect(() => {
    if (!id) return;
    const run = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await challengeService.getChallengeById(id, { includeCategory: true });
        const c = res.data;
        if (c) {
          setForm({
            title: c.title || "",
            description: c.description || "",
            shortDescription: c.shortDescription || "",
            status: c.status || "DRAFT",
            visibility: c.visibility || "PUBLIC",
            featured: c.featured || false,
            difficultyLevel: c.difficultyLevel || 3,
            maxParticipants: c.maxParticipants || 1000,
            minParticipants: c.minParticipants || 1,
            entryFee: c.entryFee || 0,
            isFreeContest: c.isFreeContest || (c.entryFee === 0),
            searchTags: c.searchTags || [],
            bannerImageUrl: c.bannerImageUrl || "",
            thumbnailUrl: c.thumbnailUrl || "",
            rulesAndGuidelines: c.rulesAndGuidelines || "",
            // Timeline Management
            registrationStartDate: c.registrationStartDate ? formatDateForInput(c.registrationStartDate) : form.registrationStartDate,
            registrationEndDate: c.registrationEndDate ? formatDateForInput(c.registrationEndDate) : form.registrationEndDate,
            submissionStartDate: c.submissionStartDate ? formatDateForInput(c.submissionStartDate) : form.submissionStartDate,
            submissionEndDate: c.submissionEndDate ? formatDateForInput(c.submissionEndDate) : form.submissionEndDate,
            evaluationEndDate: c.evaluationEndDate ? formatDateForInput(c.evaluationEndDate) : form.evaluationEndDate,
            announcementDate: c.announcementDate ? formatDateForInput(c.announcementDate) : form.announcementDate,
            // Challenge Configuration
            categoryId: c.category?.id || "",
            // Rewards System
            totalPrizePool: c.totalPrizePool || 0,
            nftRewards: c.nftRewards || false,
            pointRewards: c.pointRewards || 0,
            // Advanced Configuration
            submissionRequirements: c.submissionRequirements || form.submissionRequirements
          });
        }
      } catch (e: any) {
        setError(e.message || "Failed to load challenge");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [id]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!form.title.trim()) {
      errors.title = "Title is required";
    } else if (form.title.length < 3) {
      errors.title = "Title must be at least 3 characters";
    } else if (form.title.length > 200) {
      errors.title = "Title must be less than 200 characters";
    }

    if (!form.description.trim()) {
      errors.description = "Description is required";
    } else if (form.description.length < 10) {
      errors.description = "Description must be at least 10 characters";
    } else if (form.description.length > 5000) {
      errors.description = "Description must be less than 5000 characters";
    }

    if (form.shortDescription && form.shortDescription.length > 500) {
      errors.shortDescription = "Short description must be less than 500 characters";
    }

    if (form.difficultyLevel < 1 || form.difficultyLevel > 5) {
      errors.difficultyLevel = "Difficulty level must be between 1 and 5";
    }

    if (form.maxParticipants < 1) {
      errors.maxParticipants = "Max participants must be at least 1";
    }

    if (form.minParticipants < 1) {
      errors.minParticipants = "Min participants must be at least 1";
    }

    if (form.minParticipants > form.maxParticipants) {
      errors.minParticipants = "Min participants cannot be greater than max participants";
    }

    if (form.entryFee < 0) {
      errors.entryFee = "Entry fee cannot be negative";
    }

    // Banner and thumbnail validation is now handled by ImageUpload component
    // No need to validate URL format here as files can be uploaded

    if (form.rulesAndGuidelines && form.rulesAndGuidelines.length > 10000) {
      errors.rulesAndGuidelines = "Rules and guidelines must be less than 10000 characters";
    }

    // Timeline validation
    const regStart = new Date(form.registrationStartDate);
    const regEnd = new Date(form.registrationEndDate);
    const subStart = new Date(form.submissionStartDate);
    const subEnd = new Date(form.submissionEndDate);
    const evalEnd = new Date(form.evaluationEndDate);
    const announcement = new Date(form.announcementDate);

    if (regStart >= regEnd) {
      errors.registrationEndDate = "Registration end must be after start";
    }
    // Allow submission to start during registration period (from registration start onwards)
    if (subStart < regStart) {
      errors.submissionStartDate = "Submission start must be after or equal to registration start";
    }
    if (subStart >= subEnd) {
      errors.submissionEndDate = "Submission end must be after start";
    }
    if (subEnd >= evalEnd) {
      errors.evaluationEndDate = "Evaluation end must be after submission end";
    }
    if (evalEnd > announcement) {
      errors.announcementDate = "Announcement must be after evaluation end";
    }

    // Prize pool validation
    if (form.totalPrizePool < 0) {
      errors.totalPrizePool = "Prize pool cannot be negative";
    }

    // Point rewards validation
    if (form.pointRewards < 0) {
      errors.pointRewards = "Point rewards cannot be negative";
    }

    // Submission requirements validation
    if (form.submissionRequirements.maxFileSize < 1) {
      errors.maxFileSize = "Max file size must be at least 1 MB";
    }
    if (form.submissionRequirements.maxFiles < 1) {
      errors.maxFiles = "Max files must be at least 1";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const isValidUrl = (string: string): boolean => {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  };

  const updateForm = (field: keyof EditFormData, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
    // Clear validation error when user starts typing
    if (validationErrors[field]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    try {
      // Filter out empty strings and prepare update data
      // Exclude bannerImageUrl and thumbnailUrl as they are handled separately by ImageUpload components
      const excludedFields = ['bannerImageUrl', 'thumbnailUrl'];
      const updateData = Object.entries(form).reduce((acc, [key, value]) => {
        if (excludedFields.includes(key)) {
          return acc; // Skip image fields as they're handled separately
        }
        if (value !== "" && value !== null && value !== undefined) {
          if (Array.isArray(value) && value.length === 0) {
            // Skip empty arrays
            return acc;
          }
          acc[key as keyof EditFormData] = value;
        }
        return acc;
      }, {} as Partial<EditFormData>);

      // Convert datetime-local strings to ISO strings (UTC) for server
      const processedData = { ...updateData };
      const dateTimeFields = [
        'registrationStartDate',
        'registrationEndDate',
        'submissionStartDate',
        'submissionEndDate',
        'evaluationEndDate',
        'announcementDate'
      ];

      dateTimeFields.forEach(field => {
        const fieldValue = processedData[field as keyof typeof processedData];
        if (fieldValue && typeof fieldValue === 'string') {
          (processedData as any)[field] = convertToISOString(fieldValue);
        }
      });

      await challengeService.updateChallenge(id, processedData);
      router.push("/admin/challenges");
    } catch (e: any) {
      setError(e.message || "Update failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTagsChange = (value: string) => {
    const tags = value.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
    updateForm('searchTags', tags);
  };

  if (loading) {
    return <div className="text-gray-500 dark:text-gray-400">{t("loading")}</div>;
  }

  if (error && !form.title) {
    return <div className="text-red-600 dark:text-red-400">{t("error")}: {error}</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => router.push("/admin/challenges")}
        >
          ← {t("backToChallenges")}
        </Button>
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">{t("editChallenge")}</h1>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-md">
          <div className="text-red-800 dark:text-red-300">{t("error")}: {error}</div>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Basic Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => updateForm('title', e.target.value)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.title ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                  required
                />
                {validationErrors.title && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.title}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => updateForm('description', e.target.value)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.description ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                  rows={6}
                  required
                />
                {validationErrors.description && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.description}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Short Description
                </label>
                <textarea
                  value={form.shortDescription}
                  onChange={(e) => updateForm('shortDescription', e.target.value)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.shortDescription ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                  rows={3}
                  placeholder="Brief summary for listings"
                />
                {validationErrors.shortDescription && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.shortDescription}</p>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Settings */}
        <Card>
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Challenge Settings</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => updateForm('status', e.target.value)}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400"
                >
                  {STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Visibility</label>
                <select
                  value={form.visibility}
                  onChange={(e) => updateForm('visibility', e.target.value)}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400"
                >
                  {VISIBILITY_OPTIONS.map(visibility => (
                    <option key={visibility} value={visibility}>{visibility}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Difficulty Level (1-5)
                </label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={form.difficultyLevel}
                  onChange={(e) => updateForm('difficultyLevel', parseInt(e.target.value) || 1)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.difficultyLevel ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
                {validationErrors.difficultyLevel && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.difficultyLevel}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Entry Fee ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.entryFee}
                  onChange={(e) => {
                    const fee = parseFloat(e.target.value) || 0;
                    updateForm('entryFee', fee);
                    updateForm('isFreeContest', fee === 0);
                  }}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.entryFee ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
                {validationErrors.entryFee && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.entryFee}</p>
                )}
                <label className="flex items-center gap-2 mt-2">
                  <input
                    type="checkbox"
                    checked={form.isFreeContest}
                    onChange={(e) => {
                      updateForm('isFreeContest', e.target.checked);
                      if (e.target.checked) {
                        updateForm('entryFee', 0);
                      }
                    }}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-600 dark:text-gray-400">Free Contest (No Entry Fee)</span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Min Participants</label>
                <input
                  type="number"
                  min="1"
                  value={form.minParticipants}
                  onChange={(e) => updateForm('minParticipants', parseInt(e.target.value) || 1)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.minParticipants ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
                {validationErrors.minParticipants && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.minParticipants}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Max Participants</label>
                <input
                  type="number"
                  min="1"
                  value={form.maxParticipants}
                  onChange={(e) => updateForm('maxParticipants', parseInt(e.target.value) || 1000)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.maxParticipants ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
                {validationErrors.maxParticipants && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.maxParticipants}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => updateForm('featured', e.target.checked)}
                    className="rounded"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Featured Challenge</span>
                </label>
              </div>
            </div>
          </div>
        </Card>

        {/* Media & Content */}
        <Card>
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Media & Content</h2>
            <div className="space-y-6">
              <ImageUpload
                label="Banner Image"
                value={form.bannerImageUrl}
                onChange={(url) => updateForm('bannerImageUrl', url)}
                onFileUpload={async (file) => {
                  const result = await challengeService.uploadBannerImage(id, file);
                  if (result.success && result.data?.bannerImageUrl) {
                    return result.data.bannerImageUrl;
                  }
                  throw new Error(result.error || 'Upload failed');
                }}
                placeholder="Enter banner image URL or upload file"
                maxSize={5}
                showPreview={true}
              />

              <ImageUpload
                label="Thumbnail Image"
                value={form.thumbnailUrl}
                onChange={(url) => updateForm('thumbnailUrl', url)}
                onFileUpload={async (file) => {
                  const result = await challengeService.uploadThumbnailImage(id, file);
                  if (result.success && result.data?.thumbnailUrl) {
                    return result.data.thumbnailUrl;
                  }
                  throw new Error(result.error || 'Upload failed');
                }}
                placeholder="Enter thumbnail image URL or upload file"
                maxSize={2}
                showPreview={true}
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Search Tags</label>
                <input
                  type="text"
                  value={form.searchTags.join(', ')}
                  onChange={(e) => handleTagsChange(e.target.value)}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400"
                  placeholder="nft, challenge, art, creativity (comma separated)"
                />
                <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">Separate tags with commas</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Rules & Guidelines</label>
                <textarea
                  value={form.rulesAndGuidelines}
                  onChange={(e) => updateForm('rulesAndGuidelines', e.target.value)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.rulesAndGuidelines ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                  rows={6}
                  placeholder="Detailed rules and guidelines for participants"
                />
                {validationErrors.rulesAndGuidelines && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.rulesAndGuidelines}</p>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Timeline Management */}
        <Card>
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Timeline Management</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Registration Start <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={form.registrationStartDate}
                  onChange={(e) => updateForm('registrationStartDate', e.target.value)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.registrationStartDate ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                  required
                />
                {validationErrors.registrationStartDate && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.registrationStartDate}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Registration End <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={form.registrationEndDate}
                  onChange={(e) => updateForm('registrationEndDate', e.target.value)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.registrationEndDate ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                  required
                />
                {validationErrors.registrationEndDate && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.registrationEndDate}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Submission Start <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={form.submissionStartDate}
                  onChange={(e) => updateForm('submissionStartDate', e.target.value)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.submissionStartDate ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                  required
                />
                {validationErrors.submissionStartDate && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.submissionStartDate}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Submission End <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={form.submissionEndDate}
                  onChange={(e) => updateForm('submissionEndDate', e.target.value)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.submissionEndDate ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                  required
                />
                {validationErrors.submissionEndDate && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.submissionEndDate}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Evaluation End <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={form.evaluationEndDate}
                  onChange={(e) => updateForm('evaluationEndDate', e.target.value)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.evaluationEndDate ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                  required
                />
                {validationErrors.evaluationEndDate && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.evaluationEndDate}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Announcement Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={form.announcementDate}
                  onChange={(e) => updateForm('announcementDate', e.target.value)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.announcementDate ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                  required
                />
                {validationErrors.announcementDate && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.announcementDate}</p>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Rewards System */}
        <Card>
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Rewards System</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Total Prize Pool ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.totalPrizePool}
                  onChange={(e) => updateForm('totalPrizePool', parseFloat(e.target.value) || 0)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.totalPrizePool ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
                {validationErrors.totalPrizePool && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.totalPrizePool}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Point Rewards
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.pointRewards}
                  onChange={(e) => updateForm('pointRewards', parseInt(e.target.value) || 0)}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.pointRewards ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
                {validationErrors.pointRewards && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.pointRewards}</p>
                )}
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="nftRewards"
                  checked={form.nftRewards}
                  onChange={(e) => updateForm('nftRewards', e.target.checked)}
                  className="mr-2"
                />
                <label htmlFor="nftRewards" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  NFT Rewards for Winners
                </label>
              </div>
            </div>
          </div>
        </Card>

        {/* Submission Requirements */}
        <Card>
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Submission Requirements</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Max File Size (MB)
                </label>
                <input
                  type="number"
                  min="1"
                  max="500"
                  value={form.submissionRequirements.maxFileSize}
                  onChange={(e) => updateForm('submissionRequirements', {
                    ...form.submissionRequirements,
                    maxFileSize: parseInt(e.target.value) || 1
                  })}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.maxFileSize ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
                {validationErrors.maxFileSize && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.maxFileSize}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Max Files
                </label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={form.submissionRequirements.maxFiles}
                  onChange={(e) => updateForm('submissionRequirements', {
                    ...form.submissionRequirements,
                    maxFiles: parseInt(e.target.value) || 1
                  })}
                  className={`w-full border rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400 ${
                    validationErrors.maxFiles ? 'border-red-300 dark:border-red-600' : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
                {validationErrors.maxFiles && (
                  <p className="text-red-600 dark:text-red-400 text-sm mt-1">{validationErrors.maxFiles}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Allowed File Types (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.submissionRequirements.allowedFileTypes.join(', ')}
                  onChange={(e) => updateForm('submissionRequirements', {
                    ...form.submissionRequirements,
                    allowedFileTypes: e.target.value.split(',').map(type => type.trim()).filter(type => type.length > 0)
                  })}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400"
                  placeholder="jpg, jpeg, png, gif, pdf"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Required Fields (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.submissionRequirements.requiredFields.join(', ')}
                  onChange={(e) => updateForm('submissionRequirements', {
                    ...form.submissionRequirements,
                    requiredFields: e.target.value.split(',').map(field => field.trim()).filter(field => field.length > 0)
                  })}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400"
                  placeholder="title, description, tags"
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Submit Actions */}
        <div className="flex items-center justify-between pt-6">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push("/admin/challenges")}
            disabled={submitting}
            className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
          >
            Cancel
          </Button>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.push(`/admin/challenges/${id}`)}
              disabled={submitting}
              className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
            >
              View Challenge
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              {submitting ? t("loading") : "Save Changes"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}


