import path from 'path';
import crypto from 'crypto';
import { StorageProvider } from '../../types/storage.types';
import { BulkCopyRequest, BulkDeleteRequest, BulkMoveRequest, BulkOperationResult, DuplicateDetectionOptions, DuplicateDetectionResult, ServiceResponse } from '../../types/storage.types';
import config from '../../config';
import { prisma } from '../../utils/prisma';

export class BulkService {
  constructor(private storageProvider: StorageProvider) {}

  async bulkDeleteFiles(userId: string, bulkRequest: BulkDeleteRequest): Promise<ServiceResponse<BulkOperationResult>> {
    const { fileIds, permanent = false } = bulkRequest;
    if (!fileIds || fileIds.length === 0) return { success: false, error: { code: 'INVALID_REQUEST', message: 'No file IDs provided for bulk deletion' }, timestamp: new Date().toISOString() };
    const maxBulkSize = 100; if (fileIds.length > maxBulkSize) return { success: false, error: { code: 'BULK_LIMIT_EXCEEDED', message: `Maximum ${maxBulkSize} files allowed per bulk operation` }, timestamp: new Date().toISOString() };
    const result: BulkOperationResult = { success: [], failed: [], totalProcessed: 0, totalSuccessful: 0, totalFailed: 0 };
    const userFiles = await (prisma as any).file.findMany({ where: { id: { in: fileIds }, ownerId: userId, isDeleted: false }, select: { id: true, name: true, fileSize: true, storagePath: true } });
    const foundFileIds = userFiles.map((f: any) => f.id);
    const notFound = fileIds.filter((id) => !foundFileIds.includes(id));
    notFound.forEach((fileId) => result.failed.push({ fileId, reason: 'File not found or access denied' }));
    let totalFreedQuota = 0;
    for (const file of userFiles) {
      try {
        result.totalProcessed++;
        if (permanent) {
          await (prisma as any).file.delete({ where: { id: file.id } });
          try { await this.storageProvider.deleteFile(file.storagePath); } catch {}
        } else {
          await (prisma as any).file.update({ where: { id: file.id }, data: { isDeleted: true, deletedAt: new Date() } });
          try { await this.storageProvider.deleteFile(file.storagePath); } catch {}
        }
        result.success.push(file.id); totalFreedQuota += Number(file.fileSize);
      } catch (error) {
        result.failed.push({ fileId: file.id, reason: `Deletion failed: ${(error as Error).message}` });
      }
    }
    if (totalFreedQuota > 0) { 
      try {
        await (prisma as any).storageQuota.update({ 
          where: { userId }, 
          data: { usedQuota: { decrement: BigInt(totalFreedQuota) } } 
        });
      } catch (error) {
        // Quota record might not exist, skip quota update
        console.warn(`Failed to update quota for user ${userId}:`, (error as Error).message);
      }
    }
    result.totalSuccessful = result.success.length; result.totalFailed = result.failed.length; result.totalProcessed = result.totalSuccessful + result.totalFailed;
    return { success: true, data: result, timestamp: new Date().toISOString() };
  }

  async bulkMoveFiles(userId: string, bulkRequest: BulkMoveRequest): Promise<ServiceResponse<BulkOperationResult>> {
    const { fileIds, targetFolderId } = bulkRequest;
    if (!fileIds || fileIds.length === 0) return { success: false, error: { code: 'INVALID_REQUEST', message: 'No file IDs provided for bulk move' }, timestamp: new Date().toISOString() };
    const maxBulkSize = 100; if (fileIds.length > maxBulkSize) return { success: false, error: { code: 'BULK_LIMIT_EXCEEDED', message: `Maximum ${maxBulkSize} files allowed per bulk operation` }, timestamp: new Date().toISOString() };
    if (targetFolderId) {
      const targetFolder = await (prisma as any).folder.findFirst({ where: { id: targetFolderId, ownerId: userId, isDeleted: false } });
      if (!targetFolder) return { success: false, error: { code: 'TARGET_FOLDER_NOT_FOUND', message: 'Target folder not found or access denied' }, timestamp: new Date().toISOString() };
    }
    const result: BulkOperationResult = { success: [], failed: [], totalProcessed: 0, totalSuccessful: 0, totalFailed: 0 };
    const userFiles = await (prisma as any).file.findMany({ where: { id: { in: fileIds }, ownerId: userId, isDeleted: false }, select: { id: true, name: true, folderId: true } });
    const foundFileIds = userFiles.map((f: any) => f.id); const notFound = fileIds.filter((id) => !foundFileIds.includes(id));
    notFound.forEach((fileId) => result.failed.push({ fileId, reason: 'File not found or access denied' }));
    const existingTarget = await (prisma as any).file.findMany({ where: { folderId: targetFolderId || null, ownerId: userId, isDeleted: false, name: { in: userFiles.map((f: any) => f.name) } }, select: { name: true } });
    const conflictNames = existingTarget.map((f: any) => f.name);
    for (const file of userFiles) {
      try {
        result.totalProcessed++;
        if (file.folderId === (targetFolderId || null)) { result.failed.push({ fileId: file.id, reason: 'File is already in the target folder' }); continue; }
        if (conflictNames.includes(file.name)) { result.failed.push({ fileId: file.id, reason: 'A file with this name already exists in the target folder' }); continue; }
        await (prisma as any).file.update({ where: { id: file.id }, data: { folderId: targetFolderId || null, updatedAt: new Date() } });
        result.success.push(file.id);
      } catch (error) {
        result.failed.push({ fileId: file.id, reason: `Move failed: ${(error as Error).message}` });
      }
    }
    result.totalSuccessful = result.success.length; result.totalFailed = result.failed.length;
    return { success: true, data: result, timestamp: new Date().toISOString() };
  }

  async bulkCopyFiles(userId: string, bulkRequest: BulkCopyRequest): Promise<ServiceResponse<BulkOperationResult>> {
    const { fileIds, targetFolderId, namePrefix = 'Copy of' } = bulkRequest;
    if (!fileIds || fileIds.length === 0) return { success: false, error: { code: 'INVALID_REQUEST', message: 'No file IDs provided for bulk copy' }, timestamp: new Date().toISOString() };
    const maxBulkSize = 100; if (fileIds.length > maxBulkSize) return { success: false, error: { code: 'BULK_LIMIT_EXCEEDED', message: `Maximum ${maxBulkSize} files allowed per bulk operation` }, timestamp: new Date().toISOString() };
    let targetFolder: any = null;
    if (targetFolderId) { targetFolder = await (prisma as any).folder.findFirst({ where: { id: targetFolderId, ownerId: userId, isDeleted: false } }); if (!targetFolder) return { success: false, error: { code: 'TARGET_FOLDER_NOT_FOUND', message: 'Target folder not found or access denied' }, timestamp: new Date().toISOString() }; }
    const sourceFiles = await (prisma as any).file.findMany({ where: { id: { in: fileIds }, ownerId: userId, isDeleted: false }, include: { folder: true } });
    const quota = await (prisma as any).storageQuota.findUnique({ where: { userId } }); const available = Number(quota?.totalQuota || 0) - Number(quota?.usedQuota || 0);
    const totalCopySize = sourceFiles.reduce((sum: number, f: any) => sum + Number(f.fileSize), 0); if (available < totalCopySize) return { success: false, error: { code: 'QUOTA_EXCEEDED', message: `Bulk copy operation would exceed available quota (${this.formatBytes(available)} remaining)` }, timestamp: new Date().toISOString() };
    const result: BulkOperationResult = { success: [], failed: [], totalProcessed: 0, totalSuccessful: 0, totalFailed: 0 };
    const existingNames = (await (prisma as any).file.findMany({ where: { folderId: targetFolderId || null, ownerId: userId, isDeleted: false }, select: { name: true } })).map((f: any) => f.name);
    let totalCopiedSize = 0;
    for (const source of sourceFiles) {
      try {
        result.totalProcessed++;
        let copyName = `${namePrefix} ${source.name}`; let finalName = copyName;
        if (existingNames.includes(copyName)) { let c = 1; while (true) { const t = `${copyName} (${c})`; if (!existingNames.includes(t)) { finalName = t; break; } c++; } }
        existingNames.push(finalName);
        const newFileId = (globalThis.crypto?.randomUUID?.() || require('crypto').randomUUID());
        const ext = path.extname(source.originalName); const newFileName = `${newFileId}${ext}`; const newStoragePath = path.join('users', userId, new Date().getFullYear().toString(), newFileName);
        await this.storageProvider.copyFile(source.storagePath, newStoragePath);
        const copyMetadata: Record<string, any> = { ...(source.metadata as any) || {}, copiedFrom: source.id, copiedAt: new Date().toISOString(), originalPath: source.storagePath, bulkOperation: true, namePrefix };
        const copied = await (prisma as any).file.create({ data: { id: newFileId as string, name: finalName, originalName: source.originalName, slug: this.generateSlug(finalName), folderId: targetFolderId || null, ownerId: userId, fileType: source.fileType, mimeType: source.mimeType, fileExtension: source.fileExtension, fileSize: source.fileSize, storageProvider: source.storageProvider, storagePath: newStoragePath, storageBucket: source.storageBucket, thumbnailPath: source.thumbnailPath, previewPath: source.previewPath, hasThumbnail: (source as any).hasThumbnail, hasPreview: (source as any).hasPreview, previewGenerated: (source as any).previewGenerated, thumbnailSizes: (source as any).thumbnailSizes, previewMetadata: (source as any).previewMetadata, metadata: copyMetadata, checksum: source.checksum, virusScanStatus: 'pending', version: 1, status: 'active', processingStatus: 'completed', uploadIp: '127.0.0.1', uploadUserAgent: 'Storage Service Bulk Copy Operation' } });
        result.success.push(source.id); totalCopiedSize += Number(source.fileSize);
      } catch (error) {
        result.failed.push({ fileId: source.id, reason: `Copy failed: ${(error as Error).message}` });
      }
    }
    if (totalCopiedSize > 0) { 
      try {
        await (prisma as any).storageQuota.update({ 
          where: { userId }, 
          data: { usedQuota: { increment: BigInt(totalCopiedSize) } } 
        });
      } catch (error) {
        // Quota record might not exist, skip quota update
        console.warn(`Failed to update quota for user ${userId}:`, (error as Error).message);
      }
    }
    result.totalSuccessful = result.success.length; result.totalFailed = result.failed.length;
    return { success: true, data: result, timestamp: new Date().toISOString() };
  }

  async findDuplicateFiles(userId: string, options: DuplicateDetectionOptions = {}): Promise<ServiceResponse<DuplicateDetectionResult>> {
    const { minFileSize = 1024, includeHidden = false, fileTypes, folderIds, sortBy = 'savings', sortOrder = 'desc' } = options;
    const whereClause: any = { ownerId: userId, isDeleted: false, fileSize: { gte: minFileSize } };
    if (fileTypes && fileTypes.length > 0) whereClause.fileType = { in: fileTypes };
    if (folderIds && folderIds.length > 0) whereClause.folderId = { in: folderIds };
    if (!includeHidden) whereClause.OR = [{ folder: { AND: [{ name: { not: { startsWith: '.' } } }, { name: { not: { startsWith: '_' } } }] } }, { folderId: null }];
    const files = await (prisma as any).file.findMany({ where: whereClause, include: { folder: { select: { id: true, name: true, path: true } } }, orderBy: { fileSize: 'desc' } });
    const checksumGroups = new Map<string, any[]>();
    files.forEach((f: any) => { if (f.checksum) { const arr = checksumGroups.get(f.checksum) || []; arr.push(f); checksumGroups.set(f.checksum, arr); } });
    const duplicateGroups: any[] = []; let totalWastedSpace = 0; let totalDuplicateFiles = 0; let largestGroupSize = 0;
    for (const [checksum, groupFiles] of checksumGroups.entries()) {
      if (groupFiles.length > 1) {
        const fileSize = Number(groupFiles[0].fileSize); const duplicateCount = groupFiles.length; const totalSize = fileSize * duplicateCount; const potentialSavings = fileSize * (duplicateCount - 1);
        const duplicateFiles = groupFiles.map((file: any) => ({ id: file.id, name: file.name, originalName: file.originalName, size: Number(file.fileSize), type: file.fileType, mimeType: file.mimeType, url: `${config.storageBaseUrl}/api/files/download/${file.id}`, ...(file.folder ? { folder: { id: file.folder.id, name: file.folder.name, path: file.folder.path } } : {}), createdAt: file.createdAt, updatedAt: file.updatedAt }));
        duplicateGroups.push({ checksum, fileSize, totalSize, duplicateCount, potentialSavings, files: duplicateFiles });
        totalWastedSpace += potentialSavings; totalDuplicateFiles += duplicateCount; largestGroupSize = Math.max(largestGroupSize, duplicateCount);
      }
    }
    duplicateGroups.sort((a, b) => { let cmp = 0; switch (sortBy) { case 'size': cmp = a.fileSize - b.fileSize; break; case 'count': cmp = a.duplicateCount - b.duplicateCount; break; case 'savings': default: cmp = a.potentialSavings - b.potentialSavings; break; } return sortOrder === 'desc' ? -cmp : cmp; });
    const result: DuplicateDetectionResult = { duplicateGroups, summary: { totalDuplicateGroups: duplicateGroups.length, totalDuplicateFiles, totalWastedSpace, totalPotentialSavings: totalWastedSpace, largestDuplicateGroup: largestGroupSize, averageDuplicatesPerGroup: duplicateGroups.length > 0 ? Math.round((totalDuplicateFiles / duplicateGroups.length) * 100) / 100 : 0 } };
    return { success: true, data: result, timestamp: new Date().toISOString() };
  }

  private generateSlug(filename: string): string {
    const name = path.parse(filename).name;
    return name.toLowerCase().trim().replace(/[\s_]+/g, '-').replace(/[^a-z0-9\-]/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '').substring(0, 100);
  }
  private formatBytes(bytes: number): string { if (bytes === 0) return '0 Bytes'; const k = 1024; const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']; const i = Math.floor(Math.log(bytes) / Math.log(k)); return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]; }
}


