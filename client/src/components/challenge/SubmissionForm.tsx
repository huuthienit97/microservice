"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import submissionService from "@/lib/submission.service";
import challengeService from "@/lib/challenge.service";
import { authService } from "@/lib/auth.service";
import { storageService } from "@/lib/storage.service";
import { useAuth } from "@/contexts/AuthContext";
import { useNotificationActions } from "@/contexts/NotificationContext";
import { FileText, Upload, X, CheckCircle, Paperclip, Image, Video, File, AlertTriangle } from "lucide-react";

interface SubmissionFormProps {
  challengeId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface Round {
  id: string;
  name: string;
  roundNumber: number;
  status: string;
  startDate: string;
  endDate: string;
  submissionRequirements?: {
    required?: boolean;
    maxFiles?: number;
    maxFileSize?: number;
    allowedFileTypes?: string[];
    description?: string;
  };
}

export default function SubmissionForm({ challengeId, onSuccess, onCancel }: SubmissionFormProps) {
  const t = useTranslations('SubmissionForm');
  const tFields = useTranslations('SubmissionForm.fields');
  const tPlaceholders = useTranslations('SubmissionForm.placeholders');
  const tValidation = useTranslations('SubmissionForm.validation');
  const tUpload = useTranslations('SubmissionForm.upload');
  const tButtons = useTranslations('SubmissionForm.buttons');
  const tWarnings = useTranslations('SubmissionForm.warnings');
  const tSuccess = useTranslations('SubmissionForm.success');
  const tErrors = useTranslations('SubmissionForm.errors');

  const { user } = useAuth();
  const { success, error, warning } = useNotificationActions();
  const [loading, setLoading] = useState(false);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [registrationStatus, setRegistrationStatus] = useState<any>(null);

  const [formData, setFormData] = useState({
    roundId: "",
    title: "",
    description: "",
    submissionData: "",
  });

  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [selectedRound, setSelectedRound] = useState<any>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchData();
  }, [challengeId]);

  // Update selected round when roundId changes
  useEffect(() => {
    if (formData.roundId && rounds.length > 0) {
      const round = rounds.find(r => r.id === formData.roundId);
      console.log('Selected round:', round);
      console.log('Round submissionRequirements:', round?.submissionRequirements);

      // If round doesn't have submissionRequirements, use default ones
      if (round && !round.submissionRequirements) {
        round.submissionRequirements = {
          required: false,
          maxFiles: 5,
          maxFileSize: 50 * 1024 * 1024, // 50MB
          allowedFileTypes: ['jpg', 'jpeg', 'png', 'gif', 'pdf'],
          description: 'Upload các file liên quan đến submission của bạn'
        };
      }

      setSelectedRound(round);
    } else {
      setSelectedRound(null);
    }
  }, [formData.roundId, rounds]);

  const fetchData = async () => {
    try {
      // Fetch rounds separately from rounds API
      const roundsRes = await fetch(`http://localhost:7011/api/v1/challenges/${challengeId}/rounds`, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (roundsRes.ok) {
        const roundsData = await roundsRes.json();
        console.log('SubmissionForm - Rounds API response:', roundsData);

        if (roundsData.success && roundsData.data) {
          // Filter rounds that are active
          const activeRounds = roundsData.data.filter((round: Round) =>
            round.status === 'ACTIVE'
          );
          console.log('SubmissionForm - Active rounds:', activeRounds);
          setRounds(activeRounds);
        }
      } else {
        console.error('SubmissionForm - Failed to fetch rounds:', roundsRes.status);
      }

      // Check registration status
      if (user) {
        const regStatus = await challengeService.getRegistrationStatus(challengeId);
        console.log('SubmissionForm - Registration status:', regStatus);
        console.log('SubmissionForm - Participant:', regStatus?.participant);
        setRegistrationStatus(regStatus);
      }
    } catch (error) {
      console.error('Fetch data error:', error);
    }
  };


  // Helper functions for file handling
  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith('image/')) return <Image className="w-4 h-4" />;
    if (fileType.startsWith('video/')) return <Video className="w-4 h-4" />;
    return <File className="w-4 h-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const validateFile = (file: File): string | null => {
    // Use default requirements if round doesn't have them
    const requirements = selectedRound?.submissionRequirements || {
      maxFiles: 5,
      maxFileSize: 50 * 1024 * 1024, // 50MB
      allowedFileTypes: ['jpg', 'jpeg', 'png', 'gif', 'pdf']
    };

    const { allowedFileTypes, maxFileSize } = requirements;

    // Check file type
    if (allowedFileTypes && !allowedFileTypes.some((type: string) => file.type.match(type.replace('*', '.*')))) {
      return `File type ${file.type} not allowed. Only: ${allowedFileTypes.join(', ')}`;
    }

    // Check file size
    if (maxFileSize && file.size > maxFileSize) {
      return `File too large (${formatFileSize(file.size)}). Limit: ${formatFileSize(maxFileSize)}`;
    }

    return null;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    // Use default requirements if round doesn't have them
    const requirements = selectedRound?.submissionRequirements || {
      maxFiles: 5,
      maxFileSize: 50 * 1024 * 1024,
      allowedFileTypes: ['jpg', 'jpeg', 'png', 'gif', 'pdf']
    };

    const { maxFiles } = requirements;
    const totalFiles = uploadedFiles.length + files.length;

    if (maxFiles && totalFiles > maxFiles) {
      warning('File limit exceeded', `Maximum ${maxFiles} files allowed`);
      return;
    }

    // Validate each file
    const validFiles: File[] = [];
    const errors: string[] = [];

    files.forEach(file => {
      const error = validateFile(file);
      if (error) {
        errors.push(`${file.name}: ${error}`);
      } else {
        validFiles.push(file);
      }
    });

    if (errors.length > 0) {
      warning('Invalid files', 'Some files do not meet requirements:\n' + errors.join('\n'));
    }

    if (validFiles.length > 0) {
      setUploadedFiles(prev => [...prev, ...validFiles]);
    }

    // Reset input
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = tValidation('titleRequired');
    }

    if (!formData.description.trim()) {
      newErrors.description = tValidation('descriptionRequired');
    }

    if (!formData.submissionData.trim()) {
      newErrors.submissionData = tValidation('contentRequired');
    }

    if (rounds.length > 0 && !formData.roundId) {
      newErrors.roundId = tValidation('roundRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setLoading(true);
      setUploadProgress(0);

      // Check authentication
      if (!user) {
        error(tErrors('authRequired'), tErrors('authMessage'));
        return;
      }

      // Check registration and participant
      if (!registrationStatus?.isRegistered || !registrationStatus?.participant?.id) {
        error(tErrors('qualificationRequired'), tErrors('qualificationMessage'));
        return;
      }

      let uploadedFileUrls: string[] = [];

      // Upload files to storage service if any files are selected
      if (uploadedFiles.length > 0) {
        console.log('Uploading files to storage service...');
        setIsUploading(true);
        setUploadProgress(0);

        try {
          // Upload files one by one with retry mechanism
          const totalFiles = uploadedFiles.length;
          let completedUploads = 0;

          for (let i = 0; i < uploadedFiles.length; i++) {
            const file = uploadedFiles[i];
            console.log(`Uploading file ${i + 1}/${totalFiles}: ${file.name}`);

            let uploadSuccess = false;
            let attempts = 0;
            const maxAttempts = 3;

            while (!uploadSuccess && attempts < maxAttempts) {
              try {
                attempts++;
                console.log(`Attempt ${attempts}/${maxAttempts} for file: ${file.name}`);

                // Upload single file with timeout
                const uploadPromise = storageService.uploadFile(file, {
                  onProgress: (progress) => {
                    // Update progress for current file (10% per file)
                    const fileProgress = (completedUploads + progress.percentage / 100) / totalFiles;
                    const overallProgress = 10 + (fileProgress * 90); // 10% base + 90% for uploads
                    setUploadProgress(Math.min(overallProgress, 95));
                  }
                });

                // Add timeout to upload
                const timeoutPromise = new Promise((_, reject) => {
                  setTimeout(() => reject(new Error('Upload timeout')), 120000); // 2 minutes timeout
                });

                const uploadResult = await Promise.race([uploadPromise, timeoutPromise]) as any;

                if (uploadResult.success && uploadResult.data?.url) {
                  uploadedFileUrls.push(uploadResult.data.url);
                  uploadSuccess = true;
                  console.log(`✅ File uploaded successfully: ${file.name} -> ${uploadResult.data.url}`);
                } else {
                  throw new Error('Upload response missing url');
                }

              } catch (error: any) {
                console.error(`❌ Upload attempt ${attempts} failed for ${file.name}:`, error.message);

                if (attempts >= maxAttempts) {
                  throw new Error(`Upload failed for ${file.name} after ${maxAttempts} attempts: ${error.message}`);
                }

                // Wait before retry (exponential backoff)
                const delay = Math.min(1000 * Math.pow(2, attempts - 1), 5000);
                console.log(`⏳ Retrying in ${delay}ms...`);
                await new Promise(resolve => setTimeout(resolve, delay));
              }
            }

            completedUploads++;
          }

          setUploadProgress(95);
          console.log('All files uploaded successfully:', uploadedFileUrls);

        } catch (uploadError: any) {
          console.error('File upload error:', uploadError);
          setIsUploading(false);
          throw new Error(`Upload file thất bại: ${uploadError.message}`);
        } finally {
          setIsUploading(false);
        }
      }

      // Prepare submission data
      const submissionData = {
        challengeId,
        participantId: registrationStatus.participant.id,
        roundId: formData.roundId || undefined,
        title: formData.title.trim(),
        description: formData.description.trim(),
        submissionData: JSON.stringify({
          content: formData.submissionData.trim(),
          files: uploadedFileUrls // Include uploaded file URLs
        })
      };

      console.log('Creating submission with data:', submissionData);

      // Create submission using submission service
      const result = await submissionService.createSubmission(submissionData);

      setUploadProgress(100);

      // Reset form
      setFormData({
        roundId: "",
        title: "",
        description: "",
        submissionData: "",
      });
      setUploadedFiles([]);
      setUploadProgress(0);
      setIsUploading(false);

      success(tSuccess('title'), tSuccess('message'));
      onSuccess?.();
    } catch (error: any) {
      console.error('Submit submission error:', error);
      error(tErrors('submitFailed'), error.message || 'Unable to submit. Please try again.');
      setUploadProgress(0);
      setIsUploading(false);
    } finally {
      setLoading(false);
    }
  };

  // Check if user can submit
  if (!registrationStatus?.isRegistered) {
    return (
      <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-yellow-200 dark:border-yellow-800">
        <div className="p-6 text-center">
          <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
          </div>
          <h4 className="text-lg font-semibold text-yellow-800 dark:text-yellow-200 mb-2">
            {tWarnings('notRegistered')}
          </h4>
          <p className="text-yellow-700 dark:text-yellow-300 mb-4">
            {tWarnings('notRegisteredDesc')}
          </p>
          <div className="flex gap-3 justify-center">
            <Button variant="default" onClick={onCancel}>
              {tWarnings('close')}
            </Button>
            <Button
              variant="default"
              onClick={() => {
                // Scroll to registration section or redirect
                window.location.hash = '#registration';
                onCancel?.();
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {tWarnings('registerFirst')}
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  if (!registrationStatus?.participant?.id) {
    return (
      <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-red-200 dark:border-red-800">
        <div className="p-6 text-center">
          <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <X className="w-6 h-6 text-red-600 dark:text-red-400" />
          </div>
          <h4 className="text-lg font-semibold text-red-800 dark:text-red-200 mb-2">
            {tWarnings('dataError')}
          </h4>
          <p className="text-red-700 dark:text-red-300">
            {tWarnings('dataErrorDesc')}
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl">
      <div className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {t('title')}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {t('description')}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Round Selection */}
          {rounds.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                {tFields('round')} *
              </label>
              <select
                value={formData.roundId}
                onChange={(e) => setFormData(prev => ({ ...prev, roundId: e.target.value }))}
                className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.roundId ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                }`}
              >
                <option value="">{tPlaceholders('round')}</option>
                {rounds.map((round) => (
                  <option key={round.id} value={round.id}>
                    {round.name} (Round {round.roundNumber})
                  </option>
                ))}
              </select>
              {errors.roundId && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.roundId}</p>
              )}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
              {tFields('title')} *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder={tPlaceholders('title')}
              className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                errors.title ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.title}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
              {tFields('description')} *
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder={tPlaceholders('description')}
              rows={4}
              className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none ${
                errors.description ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.description}</p>
            )}
          </div>

          {/* Submission Data */}
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
              {tFields('content')} *
            </label>
            <textarea
              value={formData.submissionData}
              onChange={(e) => setFormData(prev => ({ ...prev, submissionData: e.target.value }))}
              placeholder={tPlaceholders('content')}
              rows={6}
              className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none ${
                errors.submissionData ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {errors.submissionData && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.submissionData}</p>
            )}
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              You can enter file links, detailed descriptions, or any other content.
            </p>
          </div>


          {/* File Upload Section */}
          {(selectedRound?.submissionRequirements || true) && (
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                {tFields('files')} {(selectedRound?.submissionRequirements?.required) ? '*' : '(optional)'}
              </label>

              {selectedRound?.submissionRequirements?.description && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  {selectedRound.submissionRequirements.description}
                </p>
              )}

              {/* File Upload Area */}
              <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 mb-3">
                <div className="text-center">
                  <Paperclip className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    {tUpload('dragDrop')}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-500">
                    {(() => {
                      const requirements = selectedRound?.submissionRequirements || {
                        maxFiles: 5,
                        maxFileSize: 50 * 1024 * 1024,
                        allowedFileTypes: ['jpg', 'jpeg', 'png', 'gif', 'pdf']
                      };

                      return (
                        <>
                          {requirements.allowedFileTypes && (
                            <div>
                              {tUpload('fileTypes', { types: requirements.allowedFileTypes.join(', ') })}
                            </div>
                          )}
                          {requirements.maxFileSize && (
                            <div>
                              {tUpload('fileSize', { size: formatFileSize(requirements.maxFileSize) })}
                            </div>
                          )}
                          {requirements.maxFiles && (
                            <div>
                              {tUpload('maxFiles', { count: requirements.maxFiles })}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                  <input
                    type="file"
                    multiple
                    accept={(() => {
                      const requirements = selectedRound?.submissionRequirements || {
                        allowedFileTypes: ['jpg', 'jpeg', 'png', 'gif', 'pdf']
                      };
                      return requirements.allowedFileTypes?.join(',');
                    })()}
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 cursor-pointer transition-colors"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {tUpload('selectFile')}
                  </label>
                </div>
              </div>

              {/* Uploaded Files List */}
              {uploadedFiles.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                    {tUpload('selectedFiles', { count: uploadedFiles.length })}
                  </h4>
                  <div className="space-y-2">
                    {uploadedFiles.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="text-blue-600 dark:text-blue-400">
                            {getFileIcon(file.type)}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {file.name}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {formatFileSize(file.size)}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 p-1"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Submit Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={loading}
              >
                Hủy
              </Button>
            )}
            <Button
              type="submit"
              variant="default"
              disabled={loading || isUploading}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {loading || isUploading ? (
                <>
                  <div className="w-4 h-4 border border-current border-t-transparent rounded-full animate-spin mr-2" />
                  {isUploading ? tButtons('uploading', { progress: Math.round(uploadProgress) }) : tButtons('submitting')}
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  {tButtons('submit')}
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Upload Progress */}
        {(loading || isUploading) && uploadProgress > 0 && (
          <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <div className="flex items-center gap-3 mb-2">
              <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400 animate-pulse" />
              <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                Đang upload file...
              </span>
            </div>
            <div className="w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2">
              <div
                className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
              {Math.round(uploadProgress)}% hoàn thành
            </div>
          </div>
        )}

        {/* Info */}
        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <div className="flex items-start gap-2">
            <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-blue-800 dark:text-blue-200">
              {t('info.note')}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
