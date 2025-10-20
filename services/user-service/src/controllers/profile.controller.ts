/**
 * Profile Controller
 * Handles user profile operations including avatar management
 */

import { Request, Response } from 'express';
import axios from 'axios';
import FormData from 'form-data';
import { storageServiceUrl } from '../config';
import multer from 'multer';
import { prisma } from '../utils/prisma.client';

// Multer configuration for avatar upload - using memory storage
export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, GIF and WebP are allowed.'));
    }
  }
});

export class ProfileController {
  /**
   * Upload avatar for current user
   */
  static async uploadAvatar(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.params.userId;
      const file = req.file;

      if (!file) {
        res.status(400).json({
          success: false,
          error: {
            code: 'NO_FILE',
            message: 'No avatar file provided'
          }
        });
        return;
      }

      // Verify user exists
      const userProfile = await prisma.userProfile.findUnique({
        where: { userId }
      });

      if (!userProfile) {
        res.status(404).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User profile not found'
          }
        });
        return;
      }

      // Create form data for storage service
      const formData = new FormData();
      formData.append('avatar', file.buffer, {
        filename: file.originalname,
        contentType: file.mimetype
      });

      // Get auth token from request
      const authToken = req.headers.authorization;

      // Upload to storage service
      const storageResponse = await axios.post(
        `${storageServiceUrl}/api/avatars/upload`,
        formData,
        {
          headers: {
            ...formData.getHeaders(),
            'Authorization': authToken
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity
        }
      );

      if (!storageResponse.data.success) {
        throw new Error('Failed to upload avatar to storage service');
      }

      const avatarUrls = storageResponse.data.data.urls;

      // Update user profile with avatar URL
      const updatedProfile = await prisma.userProfile.update({
        where: { userId },
        data: {
          avatarUrl: avatarUrls.medium, // Use medium size as default
          metadata: {
            ...(userProfile.metadata as any || {}),
            avatarUrls: avatarUrls
          }
        }
      });

      res.json({
        success: true,
        data: {
          id: updatedProfile.id,
          userId: updatedProfile.userId,
          firstName: updatedProfile.firstName,
          lastName: updatedProfile.lastName,
          displayName: updatedProfile.displayName,
          bio: updatedProfile.bio,
          avatarUrl: updatedProfile.avatarUrl,
          avatarUrls: avatarUrls,
          phone: updatedProfile.phone,
          dateOfBirth: updatedProfile.dateOfBirth,
          address: updatedProfile.address,
          city: updatedProfile.city,
          country: updatedProfile.country,
          timezone: updatedProfile.timezone,
          language: updatedProfile.language,
          preferences: updatedProfile.preferences,
          createdAt: updatedProfile.createdAt,
          updatedAt: updatedProfile.updatedAt,
          profileCompleteness: calculateProfileCompleteness(updatedProfile)
        }
      });

    } catch (error) {
      console.error('Upload avatar error:', error);
      
      if (error instanceof multer.MulterError) {
        res.status(400).json({
          success: false,
          error: {
            code: 'UPLOAD_ERROR',
            message: error.message
          }
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: {
          code: 'AVATAR_UPLOAD_ERROR',
          message: `Failed to upload avatar: ${(error as Error).message}`
        }
      });
    }
  }

  /**
   * Delete avatar for current user
   */
  static async deleteAvatar(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.params.userId;

      // Verify user exists
      const userProfile = await prisma.userProfile.findUnique({
        where: { userId }
      });

      if (!userProfile) {
        res.status(404).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User profile not found'
          }
        });
        return;
      }

      // Get auth token from request
      const authToken = req.headers.authorization;

      // Delete from storage service
      try {
        await axios.delete(
          `${storageServiceUrl}/api/avatars/my-avatar`,
          {
            headers: {
              'Authorization': authToken
            }
          }
        );
      } catch (storageError) {
        console.warn('Failed to delete avatar from storage:', storageError);
        // Continue even if storage deletion fails
      }

      // Update user profile to remove avatar URL
      const updatedProfile = await prisma.userProfile.update({
        where: { userId },
        data: {
          avatarUrl: null,
          metadata: {
            ...(userProfile.metadata as any || {}),
            avatarUrls: null
          }
        }
      });

      res.json({
        success: true,
        message: 'Avatar deleted successfully',
        data: {
          id: updatedProfile.id,
          userId: updatedProfile.userId,
          avatarUrl: null
        }
      });

    } catch (error) {
      console.error('Delete avatar error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'AVATAR_DELETE_ERROR',
          message: `Failed to delete avatar: ${(error as Error).message}`
        }
      });
    }
  }

  /**
   * Get avatar URLs for a user
   */
  static async getAvatarUrls(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.params.userId;

      // Check if avatar exists in storage service
      try {
        const storageResponse = await axios.get(
          `${storageServiceUrl}/api/avatars/${userId}`,
          {
            validateStatus: (status) => status < 500
          }
        );

        if (storageResponse.status === 200 && storageResponse.data.success) {
          res.json({
            success: true,
            data: storageResponse.data.data
          });
          return;
        }
      } catch (error) {
        // If storage service fails, try to get from user profile
      }

      // Fallback to user profile
      const userProfile = await prisma.userProfile.findUnique({
        where: { userId },
        select: {
          avatarUrl: true,
          metadata: true
        }
      });

      if (!userProfile || !userProfile.avatarUrl) {
        res.status(404).json({
          success: false,
          error: {
            code: 'AVATAR_NOT_FOUND',
            message: 'No avatar found for this user'
          }
        });
        return;
      }

      // Return URLs from metadata if available
      const metadata = userProfile.metadata as any;
      if (metadata?.avatarUrls) {
        res.json({
          success: true,
          data: {
            urls: metadata.avatarUrls
          }
        });
        return;
      }

      // Return single URL as fallback
      res.json({
        success: true,
        data: {
          urls: {
            medium: userProfile.avatarUrl
          }
        }
      });

    } catch (error) {
      console.error('Get avatar URLs error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'GET_AVATAR_ERROR',
          message: `Failed to get avatar URLs: ${(error as Error).message}`
        }
      });
    }
  }
}

/**
 * Helper function to calculate profile completeness
 */
function calculateProfileCompleteness(profile: any): number {
  const fields = [
    'firstName',
    'lastName',
    'displayName',
    'bio',
    'avatarUrl',
    'phone',
    'dateOfBirth',
    'address',
    'city',
    'country',
    'timezone',
    'language'
  ];

  const filledFields = fields.filter(field => profile[field] !== null && profile[field] !== '');
  return Math.round((filledFields.length / fields.length) * 100);
}