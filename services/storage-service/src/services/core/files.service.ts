import path from 'path';
import config from '../../config';
import { StorageProvider } from '../../types/storage.types';
import { FileCopyRequest, FileMoveRequest, FileResponse, PaginatedResponse, PaginationOptions, ServiceResponse, FileSearchRequest } from '../../types/storage.types';
import { prisma } from '../../utils/prisma';

export class FilesService {
  constructor(private storageProvider: StorageProvider) {}

  async downloadFile(userId: string, fileId: string): Promise<{ file: Buffer; fileInfo: any } | null> {
    try {
      const file = await (prisma as any).file.findFirst({ where: { id: fileId, ownerId: userId, isDeleted: false } });
      if (!file) return null;
      const fileBuffer = await this.storageProvider.downloadFile(file.storagePath);
      return {
        file: fileBuffer,
        fileInfo: { id: file.id, name: file.originalName, mimeType: file.mimeType, size: Number(file.fileSize) },
      };
    } catch (error) {
      return null;
    }
  }

  async getFileById(fileId: string): Promise<any | null> {
    try {
      const file = await (prisma as any).file.findFirst({
        where: { id: fileId, isDeleted: false },
        include: {
          fileShares: { where: { isActive: true, isDeleted: false } },
        },
      });
      if (!file) return null;
      const hasPublicShare = file.fileShares.some((s: any) => s.shareType === 'public' && s.isActive && !s.isDeleted);
      return {
        id: file.id,
        name: file.name,
        originalName: file.originalName,
        mimeType: file.mimeType,
        fileSize: file.fileSize,
        storagePath: file.storagePath,
        ownerId: file.ownerId,
        isPublic: hasPublicShare,
        createdAt: file.createdAt,
        updatedAt: file.updatedAt,
        fileShares: file.fileShares,
      };
    } catch (error) {
      return null;
    }
  }

  async searchFiles(userId: string, searchParams: FileSearchRequest, options: PaginationOptions): Promise<PaginatedResponse<FileResponse>> {
    const { q, type, mimeType, folderId, tags, dateFrom, dateTo, sizeMin, sizeMax } = searchParams;
    const { page = 1, limit = 20, sortBy = 'name', sortOrder = 'asc' } = options;
    const whereClause: any = { ownerId: userId, isDeleted: false };
    if (q && q.trim()) {
      const term = q.trim();
      whereClause.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { originalName: { contains: term, mode: 'insensitive' } },
        { metadata: { path: ['description'], string_contains: term } },
      ];
    }
    if (type) whereClause.fileType = { equals: type, mode: 'insensitive' };
    if (mimeType) whereClause.mimeType = { equals: mimeType, mode: 'insensitive' };
    if (folderId !== undefined) whereClause.folderId = folderId || null;
    if (sizeMin !== undefined || sizeMax !== undefined) {
      whereClause.fileSize = {} as any;
      if (sizeMin !== undefined) whereClause.fileSize.gte = sizeMin;
      if (sizeMax !== undefined) whereClause.fileSize.lte = sizeMax;
    }
    if (dateFrom || dateTo) {
      whereClause.createdAt = {} as any;
      if (dateFrom) whereClause.createdAt.gte = dateFrom;
      if (dateTo) whereClause.createdAt.lte = dateTo;
    }
    if (tags && tags.length > 0) {
      whereClause.metadata = { path: ['tags'], array_contains: tags };
    }
    const orderBy: any = {};
    switch (sortBy) {
      case 'size': orderBy.fileSize = sortOrder; break;
      case 'created':
      case 'uploadedAt': orderBy.createdAt = sortOrder; break;
      case 'modified': orderBy.updatedAt = sortOrder; break;
      case 'type': orderBy.fileType = sortOrder; break;
      case 'name':
      default: orderBy.name = sortOrder; break;
    }
    const [files, total] = await Promise.all([
      (prisma as any).file.findMany({ where: whereClause, include: { folder: true }, orderBy, skip: (page - 1) * limit, take: limit }),
      (prisma as any).file.count({ where: whereClause }),
    ]);
    const results: FileResponse[] = files.map((file: any) => ({
      id: file.id,
      name: file.name,
      originalName: file.originalName,
      size: Number(file.fileSize),
      type: file.fileType,
      mimeType: file.mimeType,
      url: `${config.storageBaseUrl}/api/files/download/${file.id}`,
      ...(file as any).hasThumbnail ? { thumbnailUrl: `${config.storageBaseUrl}/api/previews/${file.id}/thumbnail/300` } : {},
      ...(file as any).hasPreview ? { previewUrl: `${config.storageBaseUrl}/api/previews/${file.id}` } : {},
      ...(file.folder ? { folder: { id: file.folder.id, name: file.folder.name, path: file.folder.path } } : {}),
      metadata: (file.metadata as Record<string, any>) || {},
      createdAt: file.createdAt,
      updatedAt: file.updatedAt,
    } as any));
    return { success: true, data: results, pagination: { page, limit, total, totalPages: Math.ceil(total / limit), hasNext: page < Math.ceil(total / limit), hasPrev: page > 1 }, timestamp: new Date().toISOString() };
  }

  async getRecentFiles(userId: string, options: PaginationOptions): Promise<PaginatedResponse<FileResponse>> {
    const { page = 1, limit = 20 } = options;
    const [files, total] = await Promise.all([
      (prisma as any).file.findMany({ where: { ownerId: userId, isDeleted: false }, include: { folder: true }, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      (prisma as any).file.count({ where: { ownerId: userId, isDeleted: false } }),
    ]);
    const results: FileResponse[] = files.map((file: any) => ({
      id: file.id,
      name: file.name,
      originalName: file.originalName,
      size: Number(file.fileSize),
      type: file.fileType,
      mimeType: file.mimeType,
      url: `${config.storageBaseUrl}/api/files/download/${file.id}`,
      ...(file as any).hasThumbnail ? { thumbnailUrl: `${config.storageBaseUrl}/api/previews/${file.id}/thumbnail/300` } : {},
      ...(file as any).hasPreview ? { previewUrl: `${config.storageBaseUrl}/api/previews/${file.id}` } : {},
      ...(file.folder ? { folder: { id: file.folder.id, name: file.folder.name, path: file.folder.path } } : {}),
      metadata: (file.metadata as Record<string, any>) || {},
      createdAt: file.createdAt,
      updatedAt: file.updatedAt,
    } as any));
    return { success: true, data: results, pagination: { page, limit, total, totalPages: Math.ceil(total / limit), hasNext: page < Math.ceil(total / limit), hasPrev: page > 1 }, timestamp: new Date().toISOString() };
  }

  async getUserFiles(userId: string, folderId?: string, options: PaginationOptions = { page: 1, limit: 20 }): Promise<PaginatedResponse<FileResponse>> {
    const { page, limit, sortBy = 'createdAt', sortOrder = 'desc' } = options; const skip = (page - 1) * limit; const sortField = this.mapSortField(sortBy);
    const where = { ownerId: userId, isDeleted: false, ...(folderId !== undefined ? { folderId } : {}) } as any;
    const [files, total] = await Promise.all([
      (prisma as any).file.findMany({ where, skip, take: limit, orderBy: { [sortField]: sortOrder }, include: { folder: { select: { id: true, name: true, path: true } } } }),
      (prisma as any).file.count({ where })
    ]);
    const fileResponses: FileResponse[] = files.map((file: any) => ({
      id: file.id, name: file.name, originalName: file.originalName, size: Number(file.fileSize), type: file.fileType, mimeType: file.mimeType,
      url: `${config.storageBaseUrl}/api/files/download/${file.id}`,
      thumbnailUrl: (file as any).thumbnailPath ? `${config.storageBaseUrl}/api/previews/${file.id}/thumbnail/300` : undefined,
      previewUrl: (file as any).previewPath ? `${config.storageBaseUrl}/api/files/preview/${file.id}` : undefined,
      folder: file.folder ? { id: file.folder.id, name: file.folder.name, path: file.folder.path } : undefined,
      metadata: file.metadata as Record<string, any>, createdAt: file.createdAt, updatedAt: file.updatedAt,
    }));
    return { success: true, data: fileResponses, pagination: { page, limit, total, totalPages: Math.ceil(total / limit), hasNext: page < Math.ceil(total / limit), hasPrev: page > 1 }, timestamp: new Date().toISOString() };
  }

  async deleteFile(userId: string, fileId: string): Promise<ServiceResponse<void>> {
    const file = await (prisma as any).file.findFirst({ where: { id: fileId, ownerId: userId, isDeleted: false } });
    if (!file) return { success: false, error: { code: 'FILE_NOT_FOUND', message: 'File not found or access denied' }, timestamp: new Date().toISOString() };

    // Get file size before deletion for quota update
    const fileSize = Number(file.fileSize);

    await (prisma as any).file.update({ where: { id: fileId }, data: { isDeleted: true, deletedAt: new Date() } });
    try { await this.storageProvider.deleteFile(file.storagePath); } catch {}

    // Update user quota by freeing up space
    await (prisma as any).storageQuota.upsert({
      where: { userId },
      update: {
        usedQuota: { decrement: fileSize },
        lastCalculated: new Date(),
        updatedAt: new Date(),
      },
      create: {
        userId,
        totalQuota: config.defaultUserQuota,
        usedQuota: 0, // Should be 0 since we're deleting a file
        lastCalculated: new Date(),
      },
    });

    return { success: true, timestamp: new Date().toISOString() };
  }

  async updateFile(userId: string, fileId: string, updates: any): Promise<ServiceResponse<FileResponse>> {
    const file = await (prisma as any).file.findFirst({ where: { id: fileId, ownerId: userId, isDeleted: false }, include: { folder: true } });
    if (!file) return { success: false, error: { code: 'FILE_NOT_FOUND', message: 'File not found or access denied' }, timestamp: new Date().toISOString() };
    if (updates.folderId && updates.folderId !== file.folderId) {
      const targetFolder = await (prisma as any).folder.findFirst({ where: { id: updates.folderId, ownerId: userId, isDeleted: false } });
      if (!targetFolder) return { success: false, error: { code: 'TARGET_FOLDER_NOT_FOUND', message: 'Target folder not found or access denied' }, timestamp: new Date().toISOString() };
    }
    if (updates.name && updates.name !== file.name) {
      const conflict = await (prisma as any).file.findFirst({ where: { name: updates.name, folderId: updates.folderId || file.folderId, ownerId: userId, isDeleted: false, NOT: { id: fileId } } });
      if (conflict) return { success: false, error: { code: 'FILE_NAME_CONFLICT', message: 'A file with this name already exists in the target folder' }, timestamp: new Date().toISOString() };
    }
    const updateData: any = { updatedAt: new Date() };
    if (updates.name) { updateData.name = updates.name.trim(); updateData.slug = this.generateSlug(updates.name); }
    if (updates.folderId !== undefined) updateData.folderId = updates.folderId || null;
    if (updates.metadata) updateData.metadata = { ...(file.metadata as any) || {}, ...updates.metadata };
    if (updates.description !== undefined) updateData.metadata = { ...(updateData.metadata || file.metadata || {}), description: updates.description };
    if (updates.tags) updateData.metadata = { ...(updateData.metadata || file.metadata || {}), tags: updates.tags };

    const updated = await (prisma as any).file.update({ where: { id: fileId }, data: updateData, include: { folder: true } });
    const response: FileResponse = {
      id: updated.id, name: updated.name, originalName: updated.originalName, size: Number(updated.fileSize), type: updated.fileType, mimeType: updated.mimeType,
      url: `${config.storageBaseUrl}/api/files/download/${updated.id}`,
      thumbnailUrl: (updated as any).thumbnailPath ? `${config.storageBaseUrl}/api/previews/${updated.id}/thumbnail/300` : undefined,
      ...(updated as any).hasPreview ? { previewUrl: `${config.storageBaseUrl}/api/previews/${updated.id}` } : {},
      ...(updated.folder ? { folder: { id: updated.folder.id, name: updated.folder.name, path: updated.folder.path } } : {}),
      metadata: (updated.metadata as Record<string, any>) || {}, createdAt: updated.createdAt, updatedAt: updated.updatedAt,
    } as any;
    return { success: true, data: response, timestamp: new Date().toISOString() };
  }

  async copyFile(userId: string, fileId: string, copyData: FileCopyRequest): Promise<ServiceResponse<FileResponse>> {
    const source = await (prisma as any).file.findFirst({ where: { id: fileId, ownerId: userId, isDeleted: false }, include: { folder: true } });
    if (!source) return { success: false, error: { code: 'FILE_NOT_FOUND', message: 'Source file not found or access denied' }, timestamp: new Date().toISOString() };
    const quota = await (prisma as any).storageQuota.findUnique({ where: { userId } });
    const available = Number(quota?.totalQuota || 0) - Number(quota?.usedQuota || 0);
    const size = Number(source.fileSize);
    if (available < size) return { success: false, error: { code: 'QUOTA_EXCEEDED', message: `Copy operation would exceed available quota` }, timestamp: new Date().toISOString() };
    let targetFolder: any = null;
    if (copyData.folderId) {
      targetFolder = await (prisma as any).folder.findFirst({ where: { id: copyData.folderId, ownerId: userId, isDeleted: false } });
      if (!targetFolder) return { success: false, error: { code: 'TARGET_FOLDER_NOT_FOUND', message: 'Target folder not found or access denied' }, timestamp: new Date().toISOString() };
    }
    let finalName = copyData.name || `Copy of ${source.name}`;
    const conflict = await (prisma as any).file.findFirst({ where: { name: finalName, folderId: copyData.folderId || null, ownerId: userId, isDeleted: false } });
    if (conflict) { let c = 1; while (true) { const t = `${finalName} (${c})`; const cf = await (prisma as any).file.findFirst({ where: { name: t, folderId: copyData.folderId || null, ownerId: userId, isDeleted: false } }); if (!cf) { finalName = t; break; } c++; } }
    const newFileId = (globalThis.crypto?.randomUUID?.() || require('crypto').randomUUID());
    const ext = path.extname(source.originalName); const newFileName = `${newFileId}${ext}`; const newStoragePath = path.join('users', userId, new Date().getFullYear().toString(), newFileName);
    await this.storageProvider.copyFile(source.storagePath, newStoragePath);
    const copyMetadata = { ...(source.metadata as any) || {}, ...(copyData.metadata || {}), copiedFrom: source.id, copiedAt: new Date().toISOString(), originalPath: source.storagePath };
    if (copyData.description !== undefined) (copyMetadata as any).description = copyData.description; if (copyData.tags) (copyMetadata as any).tags = copyData.tags;
    const copied = await (prisma as any).file.create({ data: { id: newFileId as string, name: finalName, originalName: source.originalName, slug: this.generateSlug(finalName), folderId: copyData.folderId || null, ownerId: userId, fileType: source.fileType, mimeType: source.mimeType, fileExtension: source.fileExtension, fileSize: source.fileSize, storageProvider: source.storageProvider, storagePath: newStoragePath, storageBucket: source.storageBucket, thumbnailPath: source.thumbnailPath, previewPath: source.previewPath, hasThumbnail: (source as any).hasThumbnail, hasPreview: (source as any).hasPreview, previewGenerated: (source as any).previewGenerated, thumbnailSizes: (source as any).thumbnailSizes, previewMetadata: (source as any).previewMetadata, metadata: copyMetadata, checksum: source.checksum, virusScanStatus: 'pending', version: 1, status: 'active', processingStatus: 'completed', uploadIp: '127.0.0.1', uploadUserAgent: 'Storage Service Copy Operation' }, include: { folder: true } });
    const response: FileResponse = { id: copied.id, name: copied.name, originalName: copied.originalName, size: Number(copied.fileSize), type: copied.fileType, mimeType: copied.mimeType, url: `${config.storageBaseUrl}/api/files/download/${copied.id}`, ...(copied as any).hasThumbnail ? { thumbnailUrl: `${config.storageBaseUrl}/api/previews/${copied.id}/thumbnail/300` } : {}, ...(copied as any).hasPreview ? { previewUrl: `${config.storageBaseUrl}/api/previews/${copied.id}` } : {}, ...(targetFolder ? { folder: { id: targetFolder.id, name: targetFolder.name, path: targetFolder.path } } : {}), metadata: (copied.metadata as any) || {}, createdAt: copied.createdAt, updatedAt: copied.updatedAt } as any;
    await (prisma as any).storageQuota.update({ where: { userId }, data: { usedQuota: { increment: BigInt(size) } } });
    return { success: true, data: response, timestamp: new Date().toISOString() };
  }

  async moveFile(userId: string, fileId: string, moveData: FileMoveRequest): Promise<ServiceResponse<FileResponse>> {
    const file = await (prisma as any).file.findFirst({ where: { id: fileId, ownerId: userId, isDeleted: false }, include: { folder: true } });
    if (!file) return { success: false, error: { code: 'FILE_NOT_FOUND', message: 'File not found or access denied' }, timestamp: new Date().toISOString() };
    let targetFolder: any = null;
    if (moveData.folderId) {
      targetFolder = await (prisma as any).folder.findFirst({ where: { id: moveData.folderId, ownerId: userId, isDeleted: false } });
      if (!targetFolder) return { success: false, error: { code: 'TARGET_FOLDER_NOT_FOUND', message: 'Target folder not found or access denied' }, timestamp: new Date().toISOString() };
    }
    if (file.folderId === (moveData.folderId || null)) return { success: false, error: { code: 'ALREADY_IN_FOLDER', message: 'File is already in the target folder' }, timestamp: new Date().toISOString() };
    const conflict = await (prisma as any).file.findFirst({ where: { name: file.name, folderId: moveData.folderId || null, ownerId: userId, isDeleted: false, NOT: { id: fileId } } });
    if (conflict) return { success: false, error: { code: 'FILE_NAME_CONFLICT', message: 'A file with this name already exists in the target folder' }, timestamp: new Date().toISOString() };
    const moved = await (prisma as any).file.update({ where: { id: fileId }, data: { folderId: moveData.folderId || null, updatedAt: new Date() }, include: { folder: true } });
    const response: FileResponse = { id: moved.id, name: moved.name, originalName: moved.originalName, size: Number(moved.fileSize), type: moved.fileType, mimeType: moved.mimeType, url: `${config.storageBaseUrl}/api/files/download/${moved.id}`, ...(moved as any).hasThumbnail ? { thumbnailUrl: `${config.storageBaseUrl}/api/previews/${moved.id}/thumbnail/300` } : {}, ...(moved as any).hasPreview ? { previewUrl: `${config.storageBaseUrl}/api/previews/${moved.id}` } : {}, ...(moved.folder ? { folder: { id: moved.folder.id, name: moved.folder.name, path: moved.folder.path } } : {}), metadata: (moved.metadata as any) || {}, createdAt: moved.createdAt, updatedAt: moved.updatedAt } as any;
    return { success: true, data: response, timestamp: new Date().toISOString() };
  }

  private generateSlug(filename: string): string {
    const name = path.parse(filename).name;
    return name.toLowerCase().trim().replace(/[\s_]+/g, '-').replace(/[^a-z0-9\-]/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '').substring(0, 100);
  }

  private mapSortField(sortBy: string): string {
    const fieldMap: Record<string, string> = { uploadedAt: 'createdAt', created: 'createdAt', modified: 'updatedAt', size: 'fileSize', type: 'fileType', name: 'name', filename: 'name' };
    return fieldMap[sortBy] || sortBy;
  }
}


