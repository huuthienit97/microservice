import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import config from '../../config';
import { StorageProvider } from '../../types/storage.types';
import { FileResponse, PaginationOptions, PaginatedResponse, ServiceResponse } from '../../types/storage.types';
import { prisma } from '../../utils/prisma';

export class UploadsService {
  private upload!: multer.Multer;

  constructor(private storageProvider: StorageProvider) {
    this.setupMulter();
  }

  private setupMulter(): void {
    const storage = multer.memoryStorage();
    this.upload = multer({
      storage,
      limits: { fileSize: config.maxFileSize, files: config.maxFilesPerUpload },
      fileFilter: (req, file, cb) => {
        const isAllowed = this.isFileTypeAllowed(file.mimetype, file.originalname);
        if (isAllowed) cb(null, true);
        else cb(new Error(`File type not allowed: ${file.mimetype}`));
      },
    });
  }

  getMulterInstance(): multer.Multer { return this.upload; }

  private isFileTypeAllowed(mimeType: string, filename: string): boolean {
    const extension = path.extname(filename).toLowerCase();
    return config.allowedFileTypes.some((allowedType) => {
      if (allowedType.includes('*')) return mimeType.startsWith(allowedType.split('/')[0] + '/');
      if (allowedType.startsWith('.')) return extension === allowedType;
      return mimeType === allowedType;
    });
  }

  async uploadFile(file: Express.Multer.File, userId: string, folderPath?: string, metadata?: Record<string, any>, publicShare = false): Promise<FileResponse> {
    try {
      console.log(`Starting upload for user ${userId}, file: ${file.originalname}, size: ${file.size}`);

      const quota = await this.getUserQuota(userId);
      if (quota.availableQuota < file.size) {
        throw new Error(`Upload size (${this.formatBytes(file.size)}) exceeds available quota (${this.formatBytes(quota.availableQuota)})`);
      }

    const extension = path.extname(file.originalname).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.bmp': 'image/bmp', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.tiff': 'image/tiff',
      '.mp4': 'video/mp4', '.avi': 'video/x-msvideo', '.mov': 'video/quicktime', '.wmv': 'video/x-ms-wmv', '.flv': 'video/x-flv', '.webm': 'video/webm',
      '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.flac': 'audio/flac', '.aac': 'audio/aac', '.ogg': 'audio/ogg',
      '.pdf': 'application/pdf', '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.xls': 'application/vnd.ms-excel', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.ppt': 'application/vnd.ms-powerpoint', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      '.txt': 'text/plain', '.csv': 'text/csv', '.json': 'application/json', '.xml': 'application/xml', '.zip': 'application/zip', '.rar': 'application/x-rar-compressed', '.7z': 'application/x-7z-compressed'
    };
    const detectedMimeType = mimeTypes[extension] || file.mimetype || 'application/octet-stream';

    let folderId: string | undefined;
    if (folderPath) {
      const folderResult = await this.createFolderStructure(userId, folderPath);
      folderId = folderResult.id;
    }

    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const safeOriginalName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueFilename = `${timestamp}_${randomSuffix}_${safeOriginalName}`;

    // Upload file to OSS first
    const ossKey = `users/${userId}/${uniqueFilename}`;

    // Upload to OSS - no fallback, OSS is required
    console.log(`📤 Starting upload to OSS: ${ossKey}, size: ${this.formatBytes(file.size)}`);

    const uploadResult = await this.storageProvider.uploadFile(
      file.buffer,
      ossKey,
      {
        contentType: detectedMimeType,
        userId,
        originalName: file.originalname,
        metadata: metadata || {}
      }
    );

    console.log(`✅ OSS upload completed: ${uploadResult.key}, URL: ${uploadResult.url}`);

    console.log(`Creating database record for file: ${uniqueFilename}`);
    const fileData = {
      name: uniqueFilename,
      originalName: file.originalname,
      slug: uniqueFilename.toLowerCase().replace(/[^a-z0-9.-]/g, '-'),
      fileType: detectedMimeType.split('/')[0] || 'unknown',
      mimeType: detectedMimeType,
      fileExtension: path.extname(file.originalname).toLowerCase(),
      fileSize: BigInt(file.size),
      storageProvider: 'oss',
      storagePath: uploadResult.key,
      storageBucket: config.ossBucket,
      ownerId: userId,
      folderId: folderId || null,
      metadata: metadata || {},
      checksum: crypto.createHash('md5').update(file.buffer).digest('hex'),
    };

    console.log(`File data to create:`, JSON.stringify(fileData, (key, value) =>
      typeof value === 'bigint' ? value.toString() : value, 2));

    let dbFile;
    try {
      dbFile = await (prisma as any).file.create({
        data: fileData,
      });
      console.log(`Database record created with ID: ${dbFile.id}`);
    } catch (dbError) {
      console.error(`Database error creating file record:`, dbError);
      throw new Error(`Database error: ${(dbError as Error).message}`);
    }

    if (publicShare) {
      await (prisma as any).fileShare.create({
        data: { shareToken: this.generateShareToken(), fileId: dbFile.id, sharedBy: userId, shareType: 'public', permissionType: 'read', expiresAt: null },
      });
    }

    return {
      id: dbFile.id,
      name: dbFile.name,
      originalName: dbFile.originalName,
      size: Number(dbFile.fileSize),
      type: dbFile.fileType,
      mimeType: dbFile.mimeType,
      url: uploadResult.url || `${config.storageBaseUrl}/api/files/download/${dbFile.id}`,
      thumbnailUrl: (dbFile as any).hasThumbnail ? `${config.storageBaseUrl}/api/previews/${dbFile.id}/thumbnail/300` : undefined,
      previewUrl: (dbFile as any).hasPreview ? `${config.storageBaseUrl}/api/previews/${dbFile.id}` : undefined,
      folder: dbFile.folderId ? { id: dbFile.folderId, name: '', path: '' } : undefined,
      metadata: dbFile.metadata as Record<string, any>,
      createdAt: dbFile.createdAt,
      updatedAt: dbFile.updatedAt,
    };
    } catch (error) {
      console.error('Upload file error:', error);
      console.error('Error details:', error instanceof Error ? error.stack : error);
      console.error('Error type:', typeof error);
      console.error('Error message:', error instanceof Error ? error.message : String(error));
      throw new Error(`Upload failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async uploadFiles(userId: string, files: Express.Multer.File[], folderId?: string, metadata?: Record<string, any>): Promise<ServiceResponse<FileResponse[]>> {
    try {
      const quota = await this.getUserQuota(userId);
      const totalSize = files.reduce((sum, f) => sum + f.size, 0);
      if (quota.availableQuota < totalSize) {
        return { success: false, error: { code: 'QUOTA_EXCEEDED', message: `Upload size (${this.formatBytes(totalSize)}) exceeds available quota (${this.formatBytes(quota.availableQuota)})` }, timestamp: new Date().toISOString() };
      }

      if (folderId) {
        const folder = await (prisma as any).folder.findFirst({ where: { id: folderId, ownerId: userId, isDeleted: false } });
        if (!folder) return { success: false, error: { code: 'FOLDER_NOT_FOUND', message: 'Folder not found or access denied' }, timestamp: new Date().toISOString() };
      }

      const uploadedFiles: FileResponse[] = [];
      for (const file of files) {
        try {
          const extension = path.extname(file.originalname).toLowerCase();
          const mimeTypes: Record<string, string> = {
            '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp', '.svg': 'image/svg+xml',
            '.pdf': 'application/pdf', '.txt': 'text/plain', '.md': 'text/markdown', '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            '.xls': 'application/vnd.ms-excel', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.ppt': 'application/vnd.ms-powerpoint', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.zip': 'application/zip', '.rar': 'application/x-rar-compressed', '.json': 'application/json', '.xml': 'application/xml', '.css': 'text/css', '.js': 'application/javascript', '.html': 'text/html'
          };
          const fileType = mimeTypes[extension] || file.mimetype || 'application/octet-stream';
          const fileExtension = extension.substring(1) || '';

      // OSS-only: Use simple user-based path structure
      const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
      const storagePath = `users/${userId}/${Date.now()}_${sanitizedName}`;
          const checksum = crypto.createHash('sha256').update(file.buffer).digest('hex');
          const uploadResult = await this.storageProvider.uploadFile(file.buffer, storagePath, { contentType: fileType, userId, originalName: file.originalname, checksum, metadata });

          const sanitizedFilename = this.sanitizeFilename(file.originalname);
          const slug = this.generateSlug(file.originalname);
          const conflictFile = await (prisma as any).file.findFirst({ where: { name: sanitizedFilename, folderId: folderId || null, ownerId: userId, isDeleted: false } });
          let finalFileName = sanitizedFilename;
          if (conflictFile) {
            const parsed = path.parse(sanitizedFilename);
            const baseName = parsed.name; const ext = parsed.ext;
            let counter = 1;
            while (true) {
              const testName = `${baseName}-(${counter})${ext}`;
              const testConflict = await (prisma as any).file.findFirst({ where: { name: testName, folderId: folderId || null, ownerId: userId, isDeleted: false } });
              if (!testConflict) { finalFileName = testName; break; }
              counter++; if (counter > 999) { finalFileName = `${baseName}-${Date.now()}${ext}`; break; }
            }
          }

          const savedFile = await (prisma as any).file.create({
            data: {
              name: finalFileName,
              originalName: file.originalname,
              slug,
              folderId,
              ownerId: userId,
              fileType: fileType.split('/')[0] || 'unknown',
              mimeType: fileType,
              fileExtension,
              fileSize: file.size,
              storagePath: uploadResult.key,
              checksum: uploadResult.checksum,
              metadata: metadata || {},
              uploadIp: '',
              uploadUserAgent: '',
            },
          });

          uploadedFiles.push({
            id: savedFile.id,
            name: savedFile.name,
            originalName: savedFile.originalName,
            size: Number(savedFile.fileSize),
            type: savedFile.fileType,
            mimeType: savedFile.mimeType,
            url: uploadResult.url,
            metadata: savedFile.metadata as Record<string, any>,
            createdAt: savedFile.createdAt,
            updatedAt: savedFile.updatedAt,
          });
        } catch (error) {
          console.error(`Failed to upload file ${file.originalname}:`, error);
          // continue
        }
      }

      if (uploadedFiles.length > 0) {
        const totalUploadedSize = uploadedFiles.reduce((sum, f) => sum + f.size, 0);
        await this.updateUserQuota(userId, totalUploadedSize);
      }

      return { success: true, data: uploadedFiles, timestamp: new Date().toISOString() };
    } catch (error) {
      console.error('File upload error:', error);
      return { success: false, error: { code: 'UPLOAD_ERROR', message: 'Failed to upload files' }, timestamp: new Date().toISOString() };
    }
  }

  // helpers moved here to avoid circular deps
  private async createFolderStructure(userId: string, folderPath: string): Promise<{ id: string }> {
    const parts = folderPath.split('/').filter((p) => p.length > 0);
    let parentId: string | null = null; let currentPath = ''; let depth = 0;
    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      const existingFolder: { id: string } | null = await (prisma as any).folder.findFirst({ where: { name: part, parentId, ownerId: userId, isDeleted: false }, select: { id: true } });
      if (existingFolder) {
        parentId = existingFolder.id;
      } else {
        const createdFolder: { id: string } = await (prisma as any).folder.create({ data: { name: part, parentId, ownerId: userId, path: currentPath, depth, isRoot: depth === 0 }, select: { id: true } });
        parentId = createdFolder.id;
      }
      depth++;
    }
    return { id: parentId! };
  }

  private generateShareToken(): string { return crypto.randomBytes(16).toString('hex'); }

  private generateSlug(filename: string): string {
    const name = path.parse(filename).name;
    return name.toLowerCase().trim().replace(/[\s_]+/g, '-').replace(/[^a-z0-9\-]/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '').substring(0, 100);
  }

  private sanitizeFilename(filename: string): string {
    const parsed = path.parse(filename); const name = parsed.name; const ext = parsed.ext;
    const sanitizedName = name.trim().replace(/\s+/g, '-').replace(/_+/g, '-').replace(/[<>:"/\\|?*]/g, '-').replace(/[^\w\-\.]/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '').substring(0, 200);
    return sanitizedName + ext;
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024; const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']; const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  private async getUserQuota(userId: string) {
    const quota = await (prisma as any).storageQuota.findUnique({ where: { userId } });
    if (!quota) return { totalQuota: 0, usedQuota: 0 } as any;
    return { totalQuota: Number(quota.totalQuota), usedQuota: Number(quota.usedQuota) };
  }

  private async updateUserQuota(userId: string, additionalBytes: number) {
    await (prisma as any).storageQuota.upsert({ where: { userId }, update: { usedQuota: { increment: additionalBytes }, lastCalculated: new Date(), updatedAt: new Date() }, create: { userId, totalQuota: config.defaultUserQuota, usedQuota: additionalBytes, lastCalculated: new Date() } });
  }

}


