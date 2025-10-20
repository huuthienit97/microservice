import crypto from 'crypto';
import { ServiceResponse } from '../../types/storage.types';
import { prisma } from '../../utils/prisma';

export class SharesService {
  constructor() {
    // Use shared prisma instance
  }

  async getFileShares(fileId: string, userId: string): Promise<ServiceResponse<any[]>> {
    try {
      const file = await (prisma as any).file.findFirst({ where: { id: fileId, ownerId: userId, isDeleted: false } });
      if (!file) return { success: false, error: { code: 'FILE_NOT_FOUND', message: 'File not found or access denied' }, timestamp: new Date().toISOString() };

      const shares = await (prisma as any).fileShare.findMany({ where: { fileId, isActive: true }, orderBy: { createdAt: 'desc' } });
      return { success: true, data: shares, timestamp: new Date().toISOString() };
    } catch (error) {
      console.error('Get file shares error:', error);
      return { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to retrieve file shares' }, timestamp: new Date().toISOString() };
    }
  }

  async updateFilePublicStatus(fileIds: string[], isPublic: boolean, userId: string): Promise<void> {
    for (const fileId of fileIds) {
      const file = await (prisma as any).file.findFirst({ where: { id: fileId, ownerId: userId } });
      if (!file) continue;
      if (isPublic) {
        const existingShare = await (prisma as any).fileShare.findFirst({ where: { fileId, shareType: 'public', isActive: true, isDeleted: false } });
        if (!existingShare) {
          await (prisma as any).fileShare.create({ data: { shareToken: this.generateShareToken(), fileId, sharedBy: userId, shareType: 'public', permissionType: 'read', expiresAt: null } });
        }
      } else {
        await (prisma as any).fileShare.updateMany({ where: { fileId, shareType: 'public', sharedBy: userId }, data: { isActive: false, isDeleted: true, deletedAt: new Date() } });
      }
    }
  }

  private generateShareToken(): string { return crypto.randomBytes(16).toString('hex'); }
}


