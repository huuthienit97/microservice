// ============================================================================
// PROFILE ROUTES MODULE
// ============================================================================

import { Router } from 'express';
import { UserController } from '../../controllers/user.controller.simple';
import { 
  createUserProfileValidation, 
  updateUserProfileValidation, 
  getUserProfileValidation 
} from '../../controllers/user.controller.simple';
import { UserService } from '../../services/user.service.simple';
import { ROUTE_PATHS } from '../constants/route.constants';
import { ResponseFormatter } from '../utils/route.utils';
import { prisma } from '../../utils/prisma.client';
import { authenticateToken } from '../../middleware/auth.middleware';

const router = Router();

/**
 * @swagger
 * /profiles:
 *   post:
 *     summary: Create user profile (Inter-service)
 *     description: Tạo user profile mới thông qua inter-service communication từ Auth Service
 *     tags:
 *       - Inter-Service
 *       - User Profiles
 *     security:
 *       - serviceAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *             properties:
 *               userId:
 *                 type: string
 *                 format: uuid
 *                 example: "user-123e4567-e89b-12d3-a456-426614174000"
 *               firstName:
 *                 type: string
 *                 example: "John"
 *               lastName:
 *                 type: string
 *                 example: "Doe"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "john.doe@example.com"
 *               organizationId:
 *                 type: string
 *                 format: uuid
 *                 example: "org-123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       201:
 *         description: User profile created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/UserProfile'
 *                 message:
 *                   type: string
 *                   example: "User profile created successfully"
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: Profile already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post(ROUTE_PATHS.PROFILES, createUserProfileValidation, UserController.createUserProfile);

/**
 * @swagger
 * /profiles/batch:
 *   post:
 *     summary: Get multiple user profiles (batch)
 *     description: Lấy thông tin nhiều user profiles cùng lúc - dùng cho inter-service communication
 *     tags:
 *       - User Profiles
 *       - Inter-Service
 *     security:
 *       - bearerAuth: []
 *       - serviceAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userIds
 *             properties:
 *               userIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: uuid
 *                 maxItems: 100
 *                 example: ["user-123", "user-456", "user-789"]
 *     responses:
 *       200:
 *         description: User profiles retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/UserProfile'
 *                 message:
 *                   type: string
 *                   example: "User profiles retrieved successfully"
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/batch', UserController.getBatchUserProfiles);

/**
 * @swagger
 * /profiles/{userId}:
 *   get:
 *     summary: Get user profile by ID
 *     description: Lấy thông tin profile của user theo ID
 *     tags:
 *       - User Profiles
 *     security:
 *       - bearerAuth: []
 *       - serviceAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User ID
 *         example: "user-123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/UserProfile'
 *       404:
 *         description: User profile not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *   put:
 *     summary: Update user profile
 *     description: Cập nhật thông tin profile của user
 *     tags:
 *       - User Profiles
 *     security:
 *       - bearerAuth: []
 *       - serviceAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 50
 *                 example: "John"
 *               lastName:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 50
 *                 example: "Doe"
 *               displayName:
 *                 type: string
 *                 maxLength: 100
 *                 example: "John D."
 *               bio:
 *                 type: string
 *                 maxLength: 500
 *                 example: "Senior Software Developer"
 *               phone:
 *                 type: string
 *                 maxLength: 20
 *                 example: "0876677771"
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *                 example: "1999-07-12"
 *               address:
 *                 type: string
 *                 maxLength: 200
 *                 example: "Q.12"
 *               city:
 *                 type: string
 *                 maxLength: 100
 *                 example: "Ho Chi Minh"
 *               country:
 *                 type: string
 *                 maxLength: 100
 *                 example: "VN"
 *               timezone:
 *                 type: string
 *                 maxLength: 50
 *                 example: "Asia/Ho_Chi_Minh"
 *               language:
 *                 type: string
 *                 maxLength: 10
 *                 example: "vi"
 *               preferences:
 *                 type: object
 *                 example: {"theme": "dark", "notifications": true}
 *               avatar:
 *                 type: string
 *                 format: uri
 *                 example: "https://example.com/avatar.jpg"
 *     responses:
 *       200:
 *         description: User profile updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/UserProfile'
 *                 message:
 *                   type: string
 *                   example: "Profile updated successfully"
 *       404:
 *         description: User profile not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(ROUTE_PATHS.PROFILE_BY_ID, getUserProfileValidation, UserController.getUserProfile);
router.put(ROUTE_PATHS.PROFILE_BY_ID, updateUserProfileValidation, UserController.updateUserProfile);

/**
 * @swagger
 * /profiles/{userId}/test:
 *   put:
 *     summary: Test update user profile
 *     description: Test endpoint để cập nhật profile với debugging
 *     tags:
 *       - User Profiles
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       500:
 *         description: Update failed
 */
router.put(ROUTE_PATHS.PROFILE_TEST, async (req, res) => {
  try {
    const { userId } = req.params;
    const updateData = req.body;
    
    console.log('Test update profile for user:', userId, 'with data:', updateData);
    
    // Convert dateOfBirth to Date if it's a string
    if (updateData.dateOfBirth) {
      updateData.dateOfBirth = new Date(updateData.dateOfBirth);
    }
    
    const updatedProfile = await UserService.updateUserProfile(userId, updateData);
    
    ResponseFormatter.success(res, updatedProfile, 'Profile updated successfully');
    
  } catch (error: any) {
    console.error('Test update profile error:', error);
    ResponseFormatter.error(res, 'UPDATE_PROFILE_ERROR', error.message, 500);
  }
});

/**
 * @swagger
 * /profiles/{userId}/sync-from-auth:
 *   put:
 *     summary: Sync user profile from Auth Service data
 *     description: Đồng bộ thông tin profile từ Auth Service
 *     tags:
 *       - User Profiles
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User ID
 *     responses:
 *       200:
 *         description: User profile synced successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/UserProfile'
 *                 message:
 *                   type: string
 *                   example: "Profile synced successfully"
 *       404:
 *         description: User profile not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put(ROUTE_PATHS.PROFILE_SYNC, getUserProfileValidation, UserController.syncUserProfileFromAuth);

// ============================================================================
// GET USER'S ORGANIZATION INFO
// ============================================================================

/**
 * @swagger
 * /users/me/organization:
 *   get:
 *     summary: Get current user's organization information
 *     description: Lấy thông tin tổ chức của user hiện tại (nếu có)
 *     tags:
 *       - User Profiles
 *       - Organizations
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Organization information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Organization'
 *                 message:
 *                   type: string
 *                   example: "Organization information retrieved successfully"
 *       404:
 *         description: User not found or not part of any organization
 *       401:
 *         description: Unauthorized
 */
router.get('/me/organization', authenticateToken, async (req, res) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'User ID not found in token'
        }
      });
    }

    // Get user profile with organization
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            logo: true,
            website: true,
            email: true,
            phoneNumber: true,
            address: true,
            city: true,
            country: true,
            industry: true,
            businessType: true,
            sizeCategory: true,
            employeeCount: true,
            annualRevenue: true,
            subscription: true,
            isActive: true,
            maxUsers: true,
            maxTeams: true,
            maxProjects: true,
            createdAt: true,
            updatedAt: true
          }
        }
      }
    });

    if (!userProfile) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'User profile not found'
        }
      });
    }

    if (!userProfile.organization) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NO_ORGANIZATION',
          message: 'User is not part of any organization'
        }
      });
    }

    return res.json({
      success: true,
      data: userProfile.organization,
      message: 'Organization information retrieved successfully'
    });

  } catch (error) {
    console.error('Error fetching user organization:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch organization information'
      }
    });
  }
});

/**
 * @swagger
 * /profiles/{userId}/avatar:
 *   post:
 *     summary: Upload user avatar
 *     description: Upload avatar cho user. Avatar sẽ được resize và lưu trong Storage Service.
 *     tags:
 *       - User Profiles
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *                 description: Image file (jpg, png, gif, webp)
 *     responses:
 *       200:
 *         description: Avatar uploaded successfully
 *       404:
 *         description: User profile not found
 */
import { ProfileController, avatarUpload } from '../../controllers/profile.controller';

router.post(
  ROUTE_PATHS.PROFILE_BY_ID + '/avatar',
  authenticateToken,
  avatarUpload.single('avatar'),
  ProfileController.uploadAvatar
);

/**
 * @swagger
 * /profiles/{userId}/avatar:
 *   delete:
 *     summary: Delete user avatar
 *     description: Xóa avatar của user
 *     tags:
 *       - User Profiles
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: Avatar deleted successfully
 *       404:
 *         description: User profile not found
 */
router.delete(
  ROUTE_PATHS.PROFILE_BY_ID + '/avatar',
  authenticateToken,
  ProfileController.deleteAvatar
);

/**
 * @swagger
 * /profiles/{userId}/avatar:
 *   get:
 *     summary: Get user avatar URLs
 *     description: Lấy URLs của avatar user (public endpoint)
 *     tags:
 *       - User Profiles
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: Avatar URLs retrieved successfully
 *       404:
 *         description: Avatar not found
 */
router.get(
  ROUTE_PATHS.PROFILE_BY_ID + '/avatar',
  ProfileController.getAvatarUrls
);

export default router; 