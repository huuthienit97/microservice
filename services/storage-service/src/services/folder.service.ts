import path from 'path';
import { FolderResponse, ServiceResponse, PaginationOptions, PaginatedResponse } from '../types/storage.types';
import { prisma } from '../utils/prisma';

export class FolderService {
  constructor() {
    // Use shared prisma instance
  }

  async createFolder(
    userId: string, 
    name: string, 
    parentId?: string, 
    description?: string, 
    color: string = '#3B82F6'
  ): Promise<ServiceResponse<FolderResponse>> {
    try {
      // Validate folder name
      if (!name || name.trim().length === 0) {
        return {
          success: false,
          error: {
            code: 'INVALID_FOLDER_NAME',
            message: 'Folder name cannot be empty'
          },
          timestamp: new Date().toISOString()
        };
      }

      // Check if parent folder exists and user has access
      let parentFolder = null;
      if (parentId) {
        parentFolder = await (prisma as any).folder.findFirst({
          where: {
            id: parentId,
            ownerId: userId,
            isDeleted: false
          }
        });

        if (!parentFolder) {
          return {
            success: false,
            error: {
              code: 'PARENT_FOLDER_NOT_FOUND',
              message: 'Parent folder not found or access denied'
            },
            timestamp: new Date().toISOString()
          };
        }

    }

    // Calculate depth for new folder
    const depth = parentFolder ? parentFolder.depth + 1 : 0;

    // Check depth limit (max 10 levels: 0-9)
    if (depth >= 10) {
      return {
        success: false,
        error: {
          code: 'MAX_DEPTH_EXCEEDED',
          message: 'Maximum folder depth (10 levels) exceeded'
        },
        timestamp: new Date().toISOString()
      };
    }

    // Check if folder with same name already exists in the same parent
    const existingFolder = await (prisma as any).folder.findFirst({
      where: {
        name: name.trim(),
        parentId,
        ownerId: userId,
        isDeleted: false
      }
    });

    if (existingFolder) {
      return {
        success: false,
        error: {
          code: 'FOLDER_NAME_EXISTS',
          message: 'A folder with this name already exists in the current location'
        },
        timestamp: new Date().toISOString()
      };
    }

    // Generate folder path
    const folderPath = await this.generateFolderPath(parentFolder, name);

      // Create folder
      const folder = await (prisma as any).folder.create({
        data: {
          name: name.trim(),
          parentId,
          ownerId: userId,
          path: folderPath,
          depth,
          isRoot: !parentId,
          color,
          description: description?.trim() || null
        }
      });

      // Get folder statistics
      const stats = await this.getFolderStats(folder.id);

      return {
        success: true,
        data: {
          id: folder.id,
          name: folder.name,
          path: folder.path,
          parentId: folder.parentId || undefined,
          ownerId: folder.ownerId,
          depth: folder.depth,
          isRoot: folder.isRoot,
          color: folder.color,
          description: folder.description || undefined,
          filesCount: stats.filesCount,
          foldersCount: stats.foldersCount,
          totalSize: stats.totalSize,
          createdAt: folder.createdAt,
          updatedAt: folder.updatedAt
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Create folder error:', error);
      return {
        success: false,
        error: {
          code: 'CREATE_FOLDER_ERROR',
          message: 'Failed to create folder'
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  async getUserFolders(
    userId: string, 
    parentId?: string, 
    options: PaginationOptions = { page: 1, limit: 50 }
  ): Promise<PaginatedResponse<FolderResponse>> {
    try {
      const { page, limit, sortBy = 'name', sortOrder = 'asc' } = options;
      const skip = (page - 1) * limit;

      const where = {
        ownerId: userId,
        isDeleted: false,
        ...(parentId ? { parentId } : { parentId: null })
      };

      const [folders, total] = await Promise.all([
        (prisma as any).folder.findMany({
          where,
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
          include: {
            _count: {
              select: {
                children: { where: { isDeleted: false } },
                files: { where: { isDeleted: false } }
              }
            }
          }
        }),
        (prisma as any).folder.count({ where })
      ]);

      const folderResponses: FolderResponse[] = await Promise.all(
        folders.map(async (folder: any) => {
          const stats = await this.getFolderStats(folder.id);
          
                  return {
          id: folder.id,
          name: folder.name,
          path: folder.path,
          parentId: folder.parentId || undefined,
          ownerId: folder.ownerId,
          depth: folder.depth,
          isRoot: folder.isRoot,
          color: folder.color,
          description: folder.description || undefined,
          filesCount: stats.filesCount,
          foldersCount: stats.foldersCount,
          totalSize: stats.totalSize,
          createdAt: folder.createdAt,
          updatedAt: folder.updatedAt
        };
        })
      );

      return {
        success: true,
        data: folderResponses,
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
      console.error('Get user folders error:', error);
      return {
        success: false,
        data: [],
        pagination: {
          page: 1,
          limit: 50,
          total: 0,
          totalPages: 0,
          hasNext: false,
          hasPrev: false
        },
        error: {
          code: 'FETCH_FOLDERS_ERROR',
          message: 'Failed to fetch folders'
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  async updateFolder(
    userId: string, 
    folderId: string, 
    updates: { name?: string; description?: string; color?: string }
  ): Promise<ServiceResponse<FolderResponse>> {
    try {
      // Check if folder exists and user has access
      const folder = await (prisma as any).folder.findFirst({
        where: {
          id: folderId,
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

      // Validate new name if provided
      if (updates.name && updates.name.trim().length === 0) {
        return {
          success: false,
          error: {
            code: 'INVALID_FOLDER_NAME',
            message: 'Folder name cannot be empty'
          },
          timestamp: new Date().toISOString()
        };
      }

      // Check if new name conflicts with existing folders
      if (updates.name && updates.name.trim() !== folder.name) {
        const existingFolder = await (prisma as any).folder.findFirst({
          where: {
            name: updates.name.trim(),
            parentId: folder.parentId,
            ownerId: userId,
            isDeleted: false,
            id: { not: folderId }
          }
        });

        if (existingFolder) {
          return {
            success: false,
            error: {
              code: 'FOLDER_NAME_EXISTS',
              message: 'A folder with this name already exists in the current location'
            },
            timestamp: new Date().toISOString()
          };
        }
      }

      // Update folder
      const updatedFolder = await (prisma as any).folder.update({
        where: { id: folderId },
        data: {
          ...(updates.name && { name: updates.name.trim() }),
          ...(updates.description !== undefined && { description: updates.description?.trim() || null }),
          ...(updates.color && { color: updates.color }),
          updatedAt: new Date()
        }
      });

      // If name changed, update path for this folder and all descendants
      if (updates.name && updates.name.trim() !== folder.name) {
        await this.updateFolderPaths(updatedFolder);
      }

      // Get folder statistics
      const stats = await this.getFolderStats(updatedFolder.id);

      return {
        success: true,
        data: {
          id: updatedFolder.id,
          name: updatedFolder.name,
          path: updatedFolder.path,
          parentId: updatedFolder.parentId || undefined,
          ownerId: updatedFolder.ownerId,
          depth: updatedFolder.depth,
          isRoot: updatedFolder.isRoot,
          color: updatedFolder.color,
          description: updatedFolder.description || undefined,
          filesCount: stats.filesCount,
          foldersCount: stats.foldersCount,
          totalSize: stats.totalSize,
          createdAt: updatedFolder.createdAt,
          updatedAt: updatedFolder.updatedAt
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Update folder error:', error);
      return {
        success: false,
        error: {
          code: 'UPDATE_FOLDER_ERROR',
          message: 'Failed to update folder'
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  async deleteFolder(userId: string, folderId: string): Promise<ServiceResponse<void>> {
    try {
      // Check if folder exists and user has access
      const folder = await (prisma as any).folder.findFirst({
        where: {
          id: folderId,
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

      // Use transaction to soft delete folder and all its contents
      await (prisma as any).$transaction(async (prisma: any) => {
        // Get all descendant folders
        const allFolders = await this.getAllDescendantFolders(folderId);
        const folderIds = [folderId, ...allFolders.map(f => f.id)];

        // Soft delete all folders
        await (prisma as any).folder.updateMany({
          where: {
            id: { in: folderIds },
            ownerId: userId
          },
          data: {
            isDeleted: true,
            deletedAt: new Date()
          }
        });

        // Soft delete all files in these folders
        await (prisma as any).file.updateMany({
          where: {
            folderId: { in: folderIds },
            ownerId: userId
          },
          data: {
            isDeleted: true,
            deletedAt: new Date()
          }
        });
      });

      return {
        success: true,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Delete folder error:', error);
      return {
        success: false,
        error: {
          code: 'DELETE_FOLDER_ERROR',
          message: 'Failed to delete folder'
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  async getFolderBreadcrumb(userId: string, folderId: string): Promise<ServiceResponse<FolderResponse[]>> {
    try {
      const breadcrumb: FolderResponse[] = [];
      let currentFolderId: string | null = folderId;

      while (currentFolderId) {
        const folder: any = await (prisma as any).folder.findFirst({
          where: {
            id: currentFolderId,
            ownerId: userId,
            isDeleted: false
          }
        });

        if (!folder) break;

        const stats = await this.getFolderStats(folder.id);

        breadcrumb.unshift({
          id: folder.id,
          name: folder.name,
          path: folder.path,
          parentId: folder.parentId || undefined,
          ownerId: folder.ownerId,
          depth: folder.depth,
          isRoot: folder.isRoot,
          color: folder.color,
          description: folder.description || undefined,
          filesCount: stats.filesCount,
          foldersCount: stats.foldersCount,
          totalSize: stats.totalSize,
          createdAt: folder.createdAt,
          updatedAt: folder.updatedAt
        });

        currentFolderId = folder.parentId;
      }

      return {
        success: true,
        data: breadcrumb,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Get folder breadcrumb error:', error);
      return {
        success: false,
        data: [],
        error: {
          code: 'BREADCRUMB_ERROR',
          message: 'Failed to get folder breadcrumb'
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  // Private helper methods

  private async generateFolderPath(parentFolder: any, folderName: string): Promise<string> {
    if (!parentFolder) {
      return `/${folderName}`;
    }
    return `${parentFolder.path}/${folderName}`;
  }

  private async getFolderStats(folderId: string): Promise<{ filesCount: number; foldersCount: number; totalSize: number }> {
    try {
      const [filesCount, foldersCount, fileSizes] = await Promise.all([
        (prisma as any).file.count({
          where: { folderId, isDeleted: false }
        }),
        (prisma as any).folder.count({
          where: { parentId: folderId, isDeleted: false }
        }),
        (prisma as any).file.aggregate({
          where: { folderId, isDeleted: false },
          _sum: { fileSize: true }
        })
      ]);

      return {
        filesCount,
        foldersCount,
        totalSize: Number(fileSizes._sum.fileSize || 0)
      };
    } catch (error) {
      console.error('Get folder stats error:', error);
      return { filesCount: 0, foldersCount: 0, totalSize: 0 };
    }
  }

  private async getAllDescendantFolders(folderId: string): Promise<any[]> {
    const descendants = [];
    const queue = [folderId];

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const children = await (prisma as any).folder.findMany({
        where: {
          parentId: currentId,
          isDeleted: false
        }
      });

      descendants.push(...children);
      queue.push(...children.map((child: any) => child.id));
    }

    return descendants;
  }

  private async updateFolderPaths(folder: any): Promise<void> {
    try {
      // Get all descendant folders
      const descendants = await this.getAllDescendantFolders(folder.id);
      
      // Update paths for all descendants
      for (const descendant of descendants) {
        const newPath = await this.generateFolderPath(folder, descendant.name);
        await (prisma as any).folder.update({
          where: { id: descendant.id },
          data: { path: newPath }
        });
      }
    } catch (error) {
      console.error('Update folder paths error:', error);
    }
  }

  /**
   * Get all shares for a specific folder
   */
  async getFolderShares(folderId: string, userId: string): Promise<ServiceResponse<any[]>> {
    try {
      // Verify folder exists and user has access
      const folder = await (prisma as any).folder.findFirst({
        where: {
          id: folderId,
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

      // Get all shares for this folder
      const shares = await (prisma as any).fileShare.findMany({
        where: {
          folderId: folderId,
          isActive: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      return {
        success: true,
        data: shares,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Get folder shares error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to retrieve folder shares'
        },
        timestamp: new Date().toISOString()
      };
    }
  }
} 