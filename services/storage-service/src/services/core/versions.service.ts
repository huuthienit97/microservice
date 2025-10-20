import path from 'path';
import crypto from 'crypto';
import { StorageProvider } from '../../types/storage.types';
import config from '../../config';
import {
  CreateVersionRequest,
  FileVersion,
  RestoreVersionRequest,
  ServiceResponse,
  VersionCleanupResult,
  VersionHistoryResponse,
} from '../../types/storage.types';
import { prisma } from '../../utils/prisma';

export class VersionsService {
  constructor(
    private storageProvider: StorageProvider,
  ) {}

  async createFileVersion(fileId: string, userId: string, file: Express.Multer.File, options: CreateVersionRequest = {}): Promise<ServiceResponse<FileVersion>> {
    try {
      const { changeLog, changeType = 'updated', keepPreviousVersions = true, autoCleanup = false, maxVersionsToKeep = 10 } = options;

      const existingFile = await (prisma as any).file.findFirst({ where: { id: fileId, ownerId: userId, isDeleted: false }, include: { fileShares: true } });
      if (!existingFile) {
        return { success: false, error: { code: 'FILE_NOT_FOUND', message: 'File not found or access denied' }, timestamp: new Date().toISOString() };
      }

      try {
        const quotaInfo = await this.getUserQuota(userId);
        const availableSpace = quotaInfo.totalQuota - quotaInfo.usedQuota;
        if (availableSpace < file.size) {
          return { success: false, error: { code: 'QUOTA_EXCEEDED', message: `Insufficient storage space. Available: ${availableSpace} bytes, Required: ${file.size} bytes` }, timestamp: new Date().toISOString() };
        }
      } catch (error) {
        return { success: false, error: { code: 'QUOTA_CHECK_ERROR', message: 'Failed to check user quota' }, timestamp: new Date().toISOString() };
      }

      const buffer = (file as any).buffer;
      const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
      if (existingFile.checksum === checksum && changeType === 'updated') {
        return { success: false, error: { code: 'NO_CHANGES_DETECTED', message: 'File content has not changed, no version created' }, timestamp: new Date().toISOString() };
      }

      const latestVersion = await (prisma as any).fileVersion.findFirst({ where: { fileId: existingFile.id }, orderBy: { versionNumber: 'desc' } });
      const currentVersion = latestVersion?.versionNumber || 0;
      const newVersionNumber = currentVersion + 1;

      const fileExtension = path.extname(file.originalname);
      const baseFilename = path.parse(file.originalname).name;
      const versionFilename = `${baseFilename}_v${newVersionNumber}${fileExtension}`;
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const relativePath = `${userId}/${year}/${month}/${versionFilename}`;

      const uploadResult = await this.storageProvider.uploadFile(buffer, relativePath, { contentType: file.mimetype, userId, originalName: file.originalname });
      const versionStoragePath = uploadResult.key;

      const versionId = `cmv${Date.now()}${Math.random().toString(36).substring(2, 8)}`;
      const versionData = {
        id: versionId,
        fileId: existingFile.id,
        versionNumber: newVersionNumber,
        name: file.originalname,
        originalName: file.originalname,
        fileSize: BigInt(file.size),
        checksum,
        mimeType: file.mimetype,
        storagePath: versionStoragePath,
        changeLog: changeLog || '',
        changeType,
        metadata: JSON.stringify({ originalVersion: currentVersion, createdFrom: 'version_upload', uploadedAt: new Date().toISOString() }),
        createdBy: userId,
        createdAt: new Date(),
      };

      const result = await (prisma as any).$transaction(async (tx: any) => {
        const newVersion = await tx.fileVersion.create({ data: versionData });
        await tx.file.update({
          where: { id: existingFile.id },
          data: {
            name: file.originalname,
            originalName: file.originalname,
            fileSize: BigInt(file.size),
            checksum,
            mimeType: file.mimetype,
            storagePath: versionStoragePath,
            updatedAt: new Date(),
            metadata: JSON.stringify({ ...(existingFile.metadata as Record<string, any> || {}), lastVersionUpdate: new Date().toISOString(), currentVersion: newVersionNumber }),
          },
        });
        await tx.storageQuota.update({ where: { userId }, data: { usedQuota: { increment: BigInt(file.size) } } });
        return newVersion;
      });

      if (autoCleanup && keepPreviousVersions) {
        await this.cleanupOldVersions(fileId, userId, maxVersionsToKeep);
      } else if (!keepPreviousVersions) {
        await this.cleanupOldVersions(fileId, userId, 1);
      }

      const versionResponse: FileVersion = {
        id: result.id,
        fileId: result.fileId,
        versionNumber: result.versionNumber,
        name: result.name,
        originalName: result.originalName,
        size: Number(result.fileSize),
        checksum: result.checksum,
        mimeType: result.mimeType,
        storagePath: result.storagePath,
        url: `${config.storageBaseUrl}/api/files/${fileId}/versions/${result.id}/download`,
        isLatest: true,
        changeLog: result.changeLog || undefined,
        changeType: result.changeType as any,
        metadata: JSON.parse((result as any).metadata || '{}'),
        createdAt: result.createdAt,
        createdBy: result.createdBy,
      };

      // No cleanup needed for memory storage

      return { success: true, data: versionResponse, timestamp: new Date().toISOString() };
    } catch (error) {
      console.error('Create file version error:', error);
      return { success: false, error: { code: 'VERSION_CREATION_ERROR', message: 'Failed to create file version' }, timestamp: new Date().toISOString() };
    }
  }

  async getFileVersionHistory(fileId: string, userId: string): Promise<ServiceResponse<VersionHistoryResponse>> {
    try {
      const file = await (prisma as any).file.findFirst({ where: { id: fileId, ownerId: userId, isDeleted: false } });
      if (!file) return { success: false, error: { code: 'FILE_NOT_FOUND', message: 'File not found or access denied' }, timestamp: new Date().toISOString() };

      const versions = await (prisma as any).fileVersion.findMany({ where: { fileId }, orderBy: { versionNumber: 'desc' } });
      const totalSizeAllVersions = versions.reduce((sum: number, v: any) => sum + Number(v.fileSize), 0);
      const oldestVersion = versions[versions.length - 1];
      const newestVersion = versions[0];
      const formatted = versions.map((v: any, index: number) => ({
        id: v.id,
        fileId: v.fileId,
        versionNumber: v.versionNumber,
        name: v.name,
        originalName: v.originalName,
        size: Number(v.fileSize),
        checksum: v.checksum,
        mimeType: v.mimeType,
        storagePath: v.storagePath,
        url: `${config.storageBaseUrl}/api/files/${fileId}/versions/${v.id}/download`,
        isLatest: index === 0,
        changeLog: v.changeLog || undefined,
        changeType: v.changeType as any,
        metadata: JSON.parse((v as any).metadata || '{}'),
        createdAt: v.createdAt,
        createdBy: v.createdBy,
      }));

      return { success: true, data: { fileId, currentVersion: newestVersion?.versionNumber || 1, totalVersions: versions.length, totalSizeAllVersions, versions: formatted, retentionPolicy: { maxVersions: 10, autoCleanup: false, oldestVersionDate: oldestVersion?.createdAt || new Date(), newestVersionDate: newestVersion?.createdAt || new Date() } }, timestamp: new Date().toISOString() };
    } catch (error) {
      console.error('Get version history error:', error);
      return { success: false, error: { code: 'VERSION_HISTORY_ERROR', message: 'Failed to get version history' }, timestamp: new Date().toISOString() };
    }
  }

  async restoreFileVersion(fileId: string, versionId: string, userId: string, options: RestoreVersionRequest = {}): Promise<ServiceResponse<FileVersion>> {
    try {
      const { createNewVersion = true, changeLog } = options;
      const file = await (prisma as any).file.findFirst({ where: { id: fileId, ownerId: userId, isDeleted: false } });
      if (!file) return { success: false, error: { code: 'FILE_NOT_FOUND', message: 'File not found or access denied' }, timestamp: new Date().toISOString() };

      const versionToRestore = await (prisma as any).fileVersion.findFirst({ where: { id: versionId, fileId } });
      if (!versionToRestore) return { success: false, error: { code: 'VERSION_NOT_FOUND', message: 'Version not found' }, timestamp: new Date().toISOString() };
      if (file.checksum === versionToRestore.checksum) return { success: false, error: { code: 'ALREADY_CURRENT_VERSION', message: 'This version is already the current version' }, timestamp: new Date().toISOString() };

      const result = await (prisma as any).$transaction(async (tx: any) => {
        let newVersionRecord: any = null;
        if (createNewVersion) {
          const latestVersion = await tx.fileVersion.findFirst({ where: { fileId }, orderBy: { versionNumber: 'desc' } });
          const newVersionNumber = (latestVersion?.versionNumber || 0) + 1;
          newVersionRecord = await tx.fileVersion.create({
            data: {
              id: `cmv${Date.now()}${Math.random().toString(36).substring(2, 8)}`,
              fileId,
              versionNumber: newVersionNumber,
              name: versionToRestore.name,
              originalName: versionToRestore.originalName,
              fileSize: versionToRestore.fileSize,
              checksum: versionToRestore.checksum,
              mimeType: versionToRestore.mimeType,
              storagePath: versionToRestore.storagePath,
              changeLog: changeLog || `Restored from version ${versionToRestore.versionNumber}`,
              changeType: 'restored',
              metadata: JSON.stringify({ restoredFrom: versionToRestore.id, restoredFromVersion: versionToRestore.versionNumber, restoredAt: new Date().toISOString() }),
              createdBy: userId,
              createdAt: new Date(),
            },
          });
        }

        await tx.file.update({
          where: { id: fileId },
          data: {
            name: versionToRestore.name,
            originalName: versionToRestore.originalName,
            fileSize: versionToRestore.fileSize,
            checksum: versionToRestore.checksum,
            mimeType: versionToRestore.mimeType,
            storagePath: versionToRestore.storagePath,
            updatedAt: new Date(),
            metadata: JSON.stringify({ ...(file.metadata as Record<string, any> || {}), lastRestoreAt: new Date().toISOString(), restoredFrom: versionToRestore.id, restoredFromVersion: versionToRestore.versionNumber }),
          },
        });
        return newVersionRecord || versionToRestore;
      });

      const versionResponse: FileVersion = {
        id: result.id,
        fileId: result.fileId,
        versionNumber: result.versionNumber,
        name: result.name,
        originalName: result.originalName,
        size: Number(result.fileSize),
        checksum: result.checksum,
        mimeType: result.mimeType,
        storagePath: result.storagePath,
        url: `${config.storageBaseUrl}/api/files/${fileId}/versions/${result.id}/download`,
        isLatest: true,
        changeLog: result.changeLog || undefined,
        changeType: result.changeType as any,
        metadata: JSON.parse((result as any).metadata || '{}'),
        createdAt: result.createdAt,
        createdBy: result.createdBy,
      };

      return { success: true, data: versionResponse, timestamp: new Date().toISOString() };
    } catch (error) {
      console.error('Restore file version error:', error);
      return { success: false, error: { code: 'VERSION_RESTORE_ERROR', message: 'Failed to restore file version' }, timestamp: new Date().toISOString() };
    }
  }

  async cleanupOldVersions(fileId: string, userId: string, maxVersionsToKeep: number = 10): Promise<ServiceResponse<VersionCleanupResult>> {
    try {
      const file = await (prisma as any).file.findFirst({ where: { id: fileId, ownerId: userId, isDeleted: false } });
      if (!file) return { success: false, error: { code: 'FILE_NOT_FOUND', message: 'File not found or access denied' }, timestamp: new Date().toISOString() };

      const allVersions = await (prisma as any).fileVersion.findMany({ where: { fileId }, orderBy: { versionNumber: 'desc' } });
      if (allVersions.length <= maxVersionsToKeep) {
        return { success: true, data: { fileId, versionsDeleted: 0, spaceSaved: 0, versionsKept: allVersions.length, cleanupCriteria: `Keeping ${maxVersionsToKeep} versions`, deletedVersions: [] }, timestamp: new Date().toISOString() };
      }

      const versionsToKeep = allVersions.slice(0, maxVersionsToKeep);
      const versionsToDelete = allVersions.slice(maxVersionsToKeep);

      let totalSpaceSaved = 0;
      const deletedVersionInfo: any[] = [];
      for (const version of versionsToDelete) {
        try {
          await this.storageProvider.deleteFile(version.storagePath);
          await (prisma as any).fileVersion.delete({ where: { id: version.id } });
          const versionSize = Number(version.fileSize);
          totalSpaceSaved += versionSize;
          deletedVersionInfo.push({ versionId: version.id, versionNumber: version.versionNumber, size: versionSize, createdAt: version.createdAt });
        } catch (error) {
          console.warn(`Failed to delete version ${version.id}:`, error);
        }
      }

      if (totalSpaceSaved > 0) {
        await (prisma as any).storageQuota.update({ where: { userId }, data: { usedQuota: { decrement: BigInt(totalSpaceSaved) } } });
      }

      return { success: true, data: { fileId, versionsDeleted: deletedVersionInfo.length, spaceSaved: totalSpaceSaved, versionsKept: versionsToKeep.length, cleanupCriteria: `Keeping ${maxVersionsToKeep} most recent versions`, deletedVersions: deletedVersionInfo }, timestamp: new Date().toISOString() };
    } catch (error) {
      console.error('Cleanup versions error:', error);
      return { success: false, error: { code: 'VERSION_CLEANUP_ERROR', message: 'Failed to cleanup old versions' }, timestamp: new Date().toISOString() };
    }
  }

  // Minimal quota helper to remove circular import
  private async getUserQuota(userId: string) {
    const quota = await (prisma as any).storageQuota.findUnique({ where: { userId } });
    if (!quota) return { totalQuota: 0, usedQuota: 0 } as any;
    return { totalQuota: Number(quota.totalQuota), usedQuota: Number(quota.usedQuota) };
  }
}


