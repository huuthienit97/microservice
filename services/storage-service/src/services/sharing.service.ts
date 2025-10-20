import { prisma } from '../utils/prisma';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { ShareResponse, ServiceResponse, PaginationOptions, PaginatedResponse } from '../types/storage.types';

export interface CreateShareOptions {
  fileId?: string;
  folderId?: string;
  shareType: 'public' | 'private' | 'password';
  permissionType: 'view' | 'download' | 'edit';
  password?: string;
  expiresAt?: Date;
  maxDownloads?: number;
  allowedIps?: string[];
  shareTitle?: string;
  shareDescription?: string;
  canReshare?: boolean;
  canComment?: boolean;
}

export class SharingService {
  constructor() {
    // Use shared prisma instance
  }

  async createShare(
    userId: string,
    options: CreateShareOptions
  ): Promise<ServiceResponse<ShareResponse>> {
    try {
      // Validate that either fileId or folderId is provided, but not both
      if ((!options.fileId && !options.folderId) || (options.fileId && options.folderId)) {
        return {
          success: false,
          error: {
            code: 'INVALID_SHARE_TARGET',
            message: 'Either fileId or folderId must be provided, but not both'
          },
          timestamp: new Date().toISOString()
        };
      }

      // Verify user owns the file/folder
      if (options.fileId) {
        const file = await (prisma as any).file.findFirst({
          where: {
            id: options.fileId,
            ownerId: userId,
            isDeleted: false
          }
        });

        if (!file) {
          return {
            success: false,
            error: {
              code: 'FILE_NOT_FOUND',
              message: 'File not found or access denied'
            },
            timestamp: new Date().toISOString()
          };
        }
      }

      if (options.folderId) {
        const folder = await (prisma as any).folder.findFirst({
          where: {
            id: options.folderId,
            ownerId: userId,
            isDeleted: false
          }
        });

        if (!folder) {
          return {
            success: false,
            error: {
              code: 'FOLDER_NOT_FOUND',
              message: 'Folder not found or access denied'
            },
            timestamp: new Date().toISOString()
          };
        }
      }

      // Generate unique share token
      const shareToken = this.generateShareToken();

      // Hash password if provided
      let hashedPassword = null;
      if (options.password) {
        hashedPassword = await bcrypt.hash(options.password, 10);
      }

      // Create share record
      const share = await (prisma as any).fileShare.create({
        data: {
          fileId: options.fileId || null,
          folderId: options.folderId || null,
          sharedBy: userId,
          shareType: options.shareType,
          permissionType: options.permissionType,
          shareToken,
          sharePassword: hashedPassword,
          shareTitle: options.shareTitle,
          shareDescription: options.shareDescription,
          expiresAt: options.expiresAt,
          maxDownloads: options.maxDownloads,
          allowedIps: options.allowedIps ? JSON.stringify(options.allowedIps) : undefined,
          canReshare: options.canReshare || false,
          canComment: options.canComment || false
        }
      });

      return {
        success: true,
        data: {
          id: share.id,
          shareToken: share.shareToken!,
          shareType: share.shareType as 'public' | 'private' | 'password',
          permissionType: share.permissionType as 'view' | 'download' | 'edit',
          expiresAt: share.expiresAt || undefined,
          shareTitle: share.shareTitle || undefined,
          shareDescription: share.shareDescription || undefined,
          isActive: share.isActive,
          createdAt: share.createdAt
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Create share error:', error);
      return {
        success: false,
        error: {
          code: 'CREATE_SHARE_ERROR',
          message: 'Failed to create share'
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  async getMyShares(
    userId: string,
    options: PaginationOptions = { page: 1, limit: 20 }
  ): Promise<PaginatedResponse<ShareResponse & { resourceName: string; resourceType: 'file' | 'folder' }>> {
    try {
      const { page, limit, sortBy = 'createdAt', sortOrder = 'desc' } = options;
      const skip = (page - 1) * limit;

      const where = {
        sharedBy: userId,
        isDeleted: false
      };

      const [shares, total] = await Promise.all([
        (prisma as any).fileShare.findMany({
          where,
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
          include: {
            file: {
              select: {
                id: true,
                name: true,
                originalName: true
              }
            },
            folder: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }),
        (prisma as any).fileShare.count({ where })
      ]);

      const shareResponses = shares.map((share: any) => ({
        id: share.id,
        shareToken: share.shareToken!,
        shareType: share.shareType as 'public' | 'private' | 'password',
        permissionType: share.permissionType as 'view' | 'download' | 'edit',
        expiresAt: share.expiresAt || undefined,
        shareTitle: share.shareTitle || undefined,
        shareDescription: share.shareDescription || undefined,
        isActive: share.isActive,
        createdAt: share.createdAt,
        resourceName: share.file?.originalName || share.folder?.name || 'Unknown',
        resourceType: share.file ? 'file' as const : 'folder' as const
      }));

      return {
        success: true,
        data: shareResponses,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Get my shares error:', error);
      return {
        success: false,
        data: [],
        pagination: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
          hasNext: false,
          hasPrev: false
        },
        error: {
          code: 'FETCH_SHARES_ERROR',
          message: 'Failed to fetch shares'
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  async getFileShares(fileId: string, userId: string): Promise<ServiceResponse<any[]>> {
    try {
      // Verify user owns the file
      const file = await (prisma as any).file.findFirst({
        where: {
          id: fileId,
          ownerId: userId,
          isDeleted: false
        }
      });

      if (!file) {
        return {
          success: false,
          error: {
            code: 'FILE_NOT_FOUND',
            message: 'File not found or access denied'
          },
          timestamp: new Date().toISOString()
        };
      }

      // Get all shares for this file
      const shares = await (prisma as any).fileShare.findMany({
        where: {
          fileId: fileId,
          isDeleted: false
        },
        orderBy: { createdAt: 'desc' }
      });

      const shareResponses = shares.map((share: any) => ({
        id: share.id,
        shareToken: share.shareToken,
        shareType: share.shareType,
        permissionType: share.permissionType,
        expiresAt: share.expiresAt,
        shareTitle: share.shareTitle,
        shareDescription: share.shareDescription,
        metadata: share.metadata,
        isActive: share.isActive,
        createdAt: share.createdAt
      }));

      return {
        success: true,
        data: shareResponses,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Get file shares error:', error);
      return {
        success: false,
        error: {
          code: 'FETCH_SHARES_ERROR',
          message: 'Failed to retrieve file shares'
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  async getSharedContent(
    shareToken: string,
    password?: string,
    userIp?: string
  ): Promise<ServiceResponse<{ 
    share: ShareResponse; 
    content: any; 
    accessUrl: string 
  }>> {
    try {
      // Find share by token
      const share = await (prisma as any).fileShare.findFirst({
        where: {
          shareToken,
          isActive: true,
          isDeleted: false
        },
        include: {
          file: true,
          folder: true
        }
      });

      if (!share) {
        return {
          success: false,
          error: {
            code: 'SHARE_NOT_FOUND',
            message: 'Share not found or has been disabled'
          },
          timestamp: new Date().toISOString()
        };
      }

      // Check if share has expired
      if (share.expiresAt && share.expiresAt < new Date()) {
        return {
          success: false,
          error: {
            code: 'SHARE_EXPIRED',
            message: 'This share has expired'
          },
          timestamp: new Date().toISOString()
        };
      }

      // Check download limit
      if (share.maxDownloads && share.currentDownloads >= share.maxDownloads) {
        return {
          success: false,
          error: {
            code: 'DOWNLOAD_LIMIT_REACHED',
            message: 'Maximum download limit reached for this share'
          },
          timestamp: new Date().toISOString()
        };
      }

      // Check IP restrictions
      if (share.allowedIps && userIp) {
        const allowedIps = JSON.parse(share.allowedIps as string) as string[];
        if (!allowedIps.includes(userIp)) {
          return {
            success: false,
            error: {
              code: 'IP_NOT_ALLOWED',
              message: 'Access denied from this IP address'
            },
            timestamp: new Date().toISOString()
          };
        }
      }

      // Check password for password-protected shares
      if (share.shareType === 'password') {
        if (!password) {
          return {
            success: false,
            error: {
              code: 'PASSWORD_REQUIRED',
              message: 'Password is required to access this share'
            },
            timestamp: new Date().toISOString()
          };
        }

        if (!share.sharePassword || !(await bcrypt.compare(password, share.sharePassword))) {
          return {
            success: false,
            error: {
              code: 'INVALID_PASSWORD',
              message: 'Invalid password'
            },
            timestamp: new Date().toISOString()
          };
        }
      }

      // Convert BigInt fields to Numbers for JSON serialization
      let content: any = share.file || share.folder;
      if (content && 'fileSize' in content) {
        content = {
          ...content,
          fileSize: Number(content.fileSize)
        };
      }

      const accessUrl = share.file 
        ? `/api/shares/${shareToken}/download`
        : `/api/shares/${shareToken}/browse`;

      return {
        success: true,
        data: {
          share: {
            id: share.id,
            shareToken: share.shareToken!,
            shareType: share.shareType as 'public' | 'private' | 'password',
            permissionType: share.permissionType as 'view' | 'download' | 'edit',
            expiresAt: share.expiresAt || undefined,
            shareTitle: share.shareTitle || undefined,
            shareDescription: share.shareDescription || undefined,
            isActive: share.isActive,
            createdAt: share.createdAt
          },
          content,
          accessUrl
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Get shared content error:', error);
      return {
        success: false,
        error: {
          code: 'ACCESS_SHARE_ERROR',
          message: `Failed to access shared content: ${(error as Error).message}`
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  async updateShare(
    userId: string,
    shareId: string,
    updates: Partial<CreateShareOptions>
  ): Promise<ServiceResponse<ShareResponse>> {
    try {
      // Check if user owns the share
      const share = await (prisma as any).fileShare.findFirst({
        where: {
          id: shareId,
          sharedBy: userId,
          isDeleted: false
        }
      });

      if (!share) {
        return {
          success: false,
          error: {
            code: 'SHARE_NOT_FOUND',
            message: 'Share not found or access denied'
          },
          timestamp: new Date().toISOString()
        };
      }

      // Prepare update data
      const updateData: any = {};
      
      if (updates.shareType) updateData.shareType = updates.shareType;
      if (updates.permissionType) updateData.permissionType = updates.permissionType;
      if (updates.shareTitle !== undefined) updateData.shareTitle = updates.shareTitle;
      if (updates.shareDescription !== undefined) updateData.shareDescription = updates.shareDescription;
      if (updates.expiresAt !== undefined) updateData.expiresAt = updates.expiresAt;
      if (updates.maxDownloads !== undefined) updateData.maxDownloads = updates.maxDownloads;
      if (updates.canReshare !== undefined) updateData.canReshare = updates.canReshare;
      if (updates.canComment !== undefined) updateData.canComment = updates.canComment;
      
      if (updates.allowedIps !== undefined) {
        updateData.allowedIps = updates.allowedIps ? JSON.stringify(updates.allowedIps) : undefined;
      }

      // Hash new password if provided
      if (updates.password) {
        updateData.sharePassword = await bcrypt.hash(updates.password, 10);
      }

      // Update share
      const updatedShare = await (prisma as any).fileShare.update({
        where: { id: shareId },
        data: updateData
      });

      return {
        success: true,
        data: {
          id: updatedShare.id,
          shareToken: updatedShare.shareToken!,
          shareType: updatedShare.shareType as 'public' | 'private' | 'password',
          permissionType: updatedShare.permissionType as 'view' | 'download' | 'edit',
          expiresAt: updatedShare.expiresAt || undefined,
          shareTitle: updatedShare.shareTitle || undefined,
          shareDescription: updatedShare.shareDescription || undefined,
          isActive: updatedShare.isActive,
          createdAt: updatedShare.createdAt
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Update share error:', error);
      return {
        success: false,
        error: {
          code: 'UPDATE_SHARE_ERROR',
          message: 'Failed to update share'
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  async deleteShare(userId: string, shareId: string): Promise<ServiceResponse<void>> {
    try {
      // Check if user owns the share
      const share = await (prisma as any).fileShare.findFirst({
        where: {
          id: shareId,
          sharedBy: userId,
          isDeleted: false
        }
      });

      if (!share) {
        return {
          success: false,
          error: {
            code: 'SHARE_NOT_FOUND',
            message: 'Share not found or access denied'
          },
          timestamp: new Date().toISOString()
        };
      }

      // Soft delete the share
      await (prisma as any).fileShare.update({
        where: { id: shareId },
        data: {
          isDeleted: true,
          deletedAt: new Date()
        }
      });

      return {
        success: true,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Delete share error:', error);
      return {
        success: false,
        error: {
          code: 'DELETE_SHARE_ERROR',
          message: 'Failed to delete share'
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  async recordAccess(
    shareId: string,
    action: string,
    userIp: string,
    userAgent?: string,
    userId?: string
  ): Promise<void> {
    try {
      const share = await (prisma as any).fileShare.findUnique({
        where: { id: shareId },
        include: { file: true }
      });

      if (!share) return;

      // Record access log
      await (prisma as any).fileAccessLog.create({
        data: {
          fileId: share.fileId,
          shareId,
          userId,
          action,
          accessType: 'share',
          ipAddress: userIp,
          userAgent,
          fileName: share.file?.originalName,
          fileSize: share.file?.fileSize,
          responseStatus: 200
        }
      });

      // Update download counter if it's a download action
      if (action === 'download') {
        await (prisma as any).fileShare.update({
          where: { id: shareId },
          data: {
            currentDownloads: {
              increment: 1
            }
          }
        });
      }

    } catch (error) {
      console.error('Record access error:', error);
      // Don't throw error for logging failures
    }
  }

  private generateShareToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }
} 