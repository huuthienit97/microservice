import multer from 'multer';
import { AlibabaOSSProvider } from './alibaba-oss.provider';
import { AnalyticsService } from './core/analytics.service';
import { VersionsService } from './core/versions.service';
import { UploadsService } from './core/uploads.service';
import { FilesService } from './core/files.service';
import { BulkService } from './core/bulk.service';
import { SharesService } from './core/shares.service';
import { QuotaService } from './core/quota.service';
import {
  AnalyticsFilters,
  BulkCopyRequest,
  BulkDeleteRequest,
  BulkMoveRequest,
  BulkOperationResult,
  CreateVersionRequest,
  DuplicateDetectionOptions,
  DuplicateDetectionResult,
  FileCopyRequest,
  FileMoveRequest,
  FileResponse,
  FileSearchRequest,
  FileUpdateRequest,
  PaginatedResponse,
  PaginationOptions,
  QuotaInfo,
  ServiceResponse,
  StorageAnalytics,
  VersionCleanupResult,
  VersionHistoryResponse,
  FileVersion,
} from '../types/storage.types';
import config from '../config';
import path from 'path';
import crypto from 'crypto';
import { prisma } from '../utils/prisma';

export class StorageFacade {
  private provider: AlibabaOSSProvider;
  private upload!: multer.Multer;

  private analytics: AnalyticsService;
  private versions: VersionsService;
  private uploads: UploadsService;
  private files: FilesService;
  private bulk: BulkService;
  private shares: SharesService;
  private quota: QuotaService;

  constructor() {

    // Initialize Alibaba Cloud OSS provider
    this.provider = new AlibabaOSSProvider();
    console.log('🔄 Using Alibaba Cloud OSS as storage provider');

    this.analytics = new AnalyticsService(this.provider);
    this.versions = new VersionsService(this.provider);
    this.uploads = new UploadsService(this.provider);
    this.files = new FilesService(this.provider);
    this.bulk = new BulkService(this.provider);
    this.shares = new SharesService();
    this.quota = new QuotaService();
    this.setupMulter();
  }

  // === Uploads (delegated to UploadsService for multer instance) ===
  private setupMulter(): void {
    // Keep a local reference for backward compatibility if any legacy callers use getMulterInstance()
    this.upload = this.uploads.getMulterInstance();
  }

  // === Versions delegation ===
  createFileVersion(fileId: string, userId: string, file: Express.Multer.File, options?: CreateVersionRequest) {
    return this.versions.createFileVersion(fileId, userId, file, options);
  }
  getFileVersionHistory(fileId: string, userId: string) { return this.versions.getFileVersionHistory(fileId, userId); }
  restoreFileVersion(fileId: string, versionId: string, userId: string, options?: any) { return this.versions.restoreFileVersion(fileId, versionId, userId, options); }
  cleanupOldVersions(fileId: string, userId: string, maxVersionsToKeep?: number) { return this.versions.cleanupOldVersions(fileId, userId, maxVersionsToKeep); }

  // === Analytics delegation ===
  getStorageStats() { return this.analytics.getStorageStats(); }
  getStorageAnalytics(filters?: AnalyticsFilters) { return this.analytics.getStorageAnalytics(filters); }

  // === Uploads delegation ===
  uploadFile(...args: Parameters<UploadsService['uploadFile']>) { return this.uploads.uploadFile(...args); }
  uploadFiles(...args: Parameters<UploadsService['uploadFiles']>) { return this.uploads.uploadFiles(...args); }
  getMulterInstance() { return this.uploads.getMulterInstance(); }

  // === Files delegation ===
  getUserFiles(...args: Parameters<FilesService['getUserFiles']>) { return this.files.getUserFiles(...args); }
  getFileById(...args: Parameters<FilesService['getFileById']>) { return this.files.getFileById(...args); }
  searchFiles(...args: Parameters<FilesService['searchFiles']>) { return this.files.searchFiles(...args); }
  getRecentFiles(...args: Parameters<FilesService['getRecentFiles']>) { return this.files.getRecentFiles(...args); }
  deleteFile(...args: Parameters<FilesService['deleteFile']>) { return this.files.deleteFile(...args); }
  updateFile(...args: Parameters<FilesService['updateFile']>) { return this.files.updateFile(...args); }
  copyFile(...args: Parameters<FilesService['copyFile']>) { return this.files.copyFile(...args); }
  moveFile(...args: Parameters<FilesService['moveFile']>) { return this.files.moveFile(...args); }
  downloadFile(...args: Parameters<FilesService['downloadFile']>) { return this.files.downloadFile(...args); }

  // === Bulk delegation ===
  bulkDeleteFiles(...args: Parameters<BulkService['bulkDeleteFiles']>) { return this.bulk.bulkDeleteFiles(...args); }
  bulkMoveFiles(...args: Parameters<BulkService['bulkMoveFiles']>) { return this.bulk.bulkMoveFiles(...args); }
  bulkCopyFiles(...args: Parameters<BulkService['bulkCopyFiles']>) { return this.bulk.bulkCopyFiles(...args); }
  findDuplicateFiles(...args: Parameters<BulkService['findDuplicateFiles']>) { return this.bulk.findDuplicateFiles(...args); }

  // === Shares delegation ===
  getFileShares(...args: Parameters<SharesService['getFileShares']>) { return this.shares.getFileShares(...args); }
  updateFilePublicStatus(...args: Parameters<SharesService['updateFilePublicStatus']>) { return this.shares.updateFilePublicStatus(...args); }

  // === Quota delegation ===
  getUserQuota(...args: Parameters<QuotaService['getUserQuota']>) { return this.quota.getUserQuota(...args); }
  recalculateUserQuota(...args: Parameters<QuotaService['recalculateUserQuota']>) { return this.quota.recalculateUserQuota(...args); }

  // === Provider access for special cases ===
  getSignedUrl(key: string, expiresIn?: number) { return this.provider.getFileUrl(key, expiresIn); }
}

// Backward-compatible export name
export { StorageFacade as StorageService };


