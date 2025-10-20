// ============================================================================
// SIMPLIFIED USER CONTROLLER - Using Simplified UserService
// ============================================================================

import { Request, Response } from 'express';
import { body, param, validationResult } from 'express-validator';
import { UserService } from '../services/user.service.simple';

// ============================================================================
// VALIDATION RULES
// ============================================================================

export const createUserProfileValidation = [
  body('userId')
    .isString()
    .notEmpty()
    .withMessage('User ID is required'),
  body('firstName')
    .optional()
    .isLength({ min: 1, max: 50 })
    .trim()
    .withMessage('First name must be max 50 characters'),
  body('lastName')
    .optional()
    .isLength({ min: 1, max: 50 })
    .trim()
    .withMessage('Last name must be max 50 characters'),
  body('organizationId')
    .optional()
    .isString()
    .withMessage('Organization ID must be a string')
];

export const updateUserProfileValidation = [
  param('userId')
    .isString()
    .notEmpty()
    .withMessage('User ID is required'),
  body('firstName')
    .optional()
    .isLength({ min: 1, max: 50 })
    .trim()
    .withMessage('First name must be max 50 characters'),
  body('lastName')
    .optional()
    .isLength({ min: 1, max: 50 })
    .trim()
    .withMessage('Last name must be max 50 characters'),
  body('displayName')
    .optional()
    .isLength({ min: 1, max: 100 })
    .trim()
    .withMessage('Display name must be max 100 characters'),
  body('bio')
    .optional()
    .isLength({ max: 500 })
    .trim()
    .withMessage('Bio must be max 500 characters'),
  body('phone')
    .optional()
    .isLength({ max: 20 })
    .trim()
    .withMessage('Phone must be max 20 characters'),
  body('dateOfBirth')
    .optional()
    .isISO8601()
    .withMessage('Date of birth must be a valid date'),
  body('address')
    .optional()
    .isLength({ max: 200 })
    .trim()
    .withMessage('Address must be max 200 characters'),
  body('city')
    .optional()
    .isLength({ max: 100 })
    .trim()
    .withMessage('City must be max 100 characters'),
  body('country')
    .optional()
    .isLength({ max: 100 })
    .trim()
    .withMessage('Country must be max 100 characters'),
  body('timezone')
    .optional()
    .isLength({ max: 50 })
    .trim()
    .withMessage('Timezone must be max 50 characters'),
  body('language')
    .optional()
    .isLength({ max: 10 })
    .trim()
    .withMessage('Language must be max 10 characters'),
  body('preferences')
    .optional()
    .isObject()
    .withMessage('Preferences must be an object')
];

export const getUserProfileValidation = [
  param('userId')
    .isString()
    .notEmpty()
    .withMessage('User ID is required')
];

export const assignRoleValidation = [
  body('userId')
    .isString()
    .notEmpty()
    .withMessage('User ID is required'),
  body('roleId')
    .isString()
    .notEmpty()
    .withMessage('Role ID is required'),
  body('assignedBy')
    .isString()
    .notEmpty()
    .withMessage('Assigned by is required'),
  body('organizationId')
    .optional()
    .isString()
    .withMessage('Organization ID must be a string')
];

// ============================================================================
// CONTROLLER METHODS
// ============================================================================

export class UserController {

  // ============================================================================
  // HEALTH CHECK
  // ============================================================================

  static async health(_req: Request, res: Response) {
    try {
      const healthStatus = await UserService.healthCheck();
      
      res.json({
        success: true,
        data: {
          service: 'user-service',
          ...healthStatus
        }
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: 'HEALTH_CHECK_ERROR',
          message: 'Health check failed'
        }
      });
    }
    return;
  }

  // ============================================================================
  // USER PROFILE MANAGEMENT
  // ============================================================================

  static async createUserProfile(req: Request, res: Response) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            details: errors.array()
          }
        });
      }

      const { userId, firstName, lastName, organizationId } = req.body;

      const userProfile = await UserService.createUserProfile({
        userId,
        firstName,
        lastName,
        organizationId
      });

      res.status(201).json({
        success: true,
        data: userProfile,
        message: 'User profile created successfully'
      });

    } catch (error: any) {
      console.error('Create user profile error:', error);
      
      if (error.message.includes('already exists')) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'PROFILE_EXISTS',
            message: error.message
          }
        });
      }

      res.status(500).json({
        success: false,
        error: {
          code: 'CREATE_PROFILE_ERROR',
          message: 'Failed to create user profile'
        }
      });
    }
    return;
  }

  static async getUserProfile(req: Request, res: Response) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            details: errors.array()
          }
        });
      }

      const { userId } = req.params;

      let userProfile = await UserService.getUserProfile(userId);

      // If profile doesn't exist, try to auto-create it
      if (!userProfile) {
        try {
          console.log(`🔄 Profile not found for user ${userId}, attempting to auto-create...`);
          
          // Try to get user info from JWT token
          const authUser = (req as any).user;
          let firstName = undefined;
          let lastName = undefined;
          
          // Try to decode JWT token to get firstName/lastName
          const authHeader = req.headers.authorization;
          const token = authHeader && authHeader.split(' ')[1];
          
          if (token) {
            try {
              const jwt = require('jsonwebtoken');
              const decoded = jwt.decode(token);
              if (decoded && typeof decoded === 'object') {
                firstName = decoded.firstName;
                lastName = decoded.lastName;
              }
            } catch (decodeError) {
              console.log('Could not decode JWT token for firstName/lastName');
            }
          }
          
          if (authUser && authUser.id === userId) {
            // Create profile from JWT token data
            await UserService.createUserProfile({
              userId: authUser.id,
              firstName: firstName,
              lastName: lastName,
              organizationId: authUser.organizationId
            });
            
            console.log(`✅ Auto-created profile for user ${userId} with data:`, {
              firstName,
              lastName,
              organizationId: authUser.organizationId
            });
          } else {
            // Create basic profile without additional info
            await UserService.createUserProfile({
              userId,
              firstName: undefined,
              lastName: undefined,
              organizationId: undefined
            });
            
            console.log(`✅ Auto-created basic profile for user ${userId}`);
          }
          
          // Fetch the profile again with organization included
          userProfile = await UserService.getUserProfile(userId);
        } catch (createError: any) {
          console.error(`❌ Failed to auto-create profile for user ${userId}:`, createError);
          
          // If auto-creation fails, return the original not found error
          return res.status(404).json({
            success: false,
            error: {
              code: 'PROFILE_NOT_FOUND',
              message: 'User profile not found and could not be auto-created'
            }
          });
        }
      }

      res.json({
        success: true,
        data: userProfile
      });

    } catch (error: any) {
      console.error('Get user profile error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'GET_PROFILE_ERROR',
          message: 'Failed to get user profile'
        }
      });
    }
    return;
  }

  static async updateUserProfile(req: Request, res: Response) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            details: errors.array()
          }
        });
      }

      const { userId } = req.params;
      const updateData = req.body;

      const userProfile = await UserService.updateUserProfile(userId, updateData);

      res.json({
        success: true,
        data: userProfile,
        message: 'User profile updated successfully'
      });

    } catch (error: any) {
      console.error('Update user profile error:', error);
      
      if (error.message === 'User profile not found') {
        return res.status(404).json({
          success: false,
          error: {
            code: 'PROFILE_NOT_FOUND',
            message: 'User profile not found'
          }
        });
      }

      res.status(500).json({
        success: false,
        error: {
          code: 'UPDATE_PROFILE_ERROR',
          message: 'Failed to update user profile'
        }
      });
    }
    return;
  }

  static async syncUserProfileFromAuth(req: Request, res: Response) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            details: errors.array()
          }
        });
      }

      const { userId } = req.params;
      const authUser = (req as any).user;
      
      // Check if user can sync their own profile
      if (authUser.id !== userId) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You can only sync your own profile'
          }
        });
      }

      // Get profile to update
      const existingProfile = await UserService.getUserProfile(userId);
      if (!existingProfile) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'PROFILE_NOT_FOUND',
            message: 'User profile not found'
          }
        });
      }

      // Try to decode JWT token to get firstName/lastName
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.split(' ')[1];
      
      let firstName = undefined;
      let lastName = undefined;
      
      if (token) {
        try {
          const jwt = require('jsonwebtoken');
          const decoded = jwt.decode(token);
          if (decoded && typeof decoded === 'object') {
            firstName = decoded.firstName;
            lastName = decoded.lastName;
          }
        } catch (decodeError) {
          console.log('Could not decode JWT token for firstName/lastName');
        }
      }

      // Update profile with Auth Service data
      const updateData: any = {};
      if (firstName !== undefined) updateData.firstName = firstName;
      if (lastName !== undefined) updateData.lastName = lastName;
      if (authUser.organizationId !== undefined) updateData.organizationId = authUser.organizationId;
      
      // Update displayName if we have firstName/lastName
      if (firstName && lastName) {
        updateData.displayName = `${firstName} ${lastName}`;
      }

      const updatedProfile = await UserService.updateUserProfile(userId, updateData);

      console.log(`✅ Synced profile for user ${userId} with data:`, updateData);

      res.json({
        success: true,
        data: updatedProfile,
        message: 'Profile synced successfully'
      });

    } catch (error: any) {
      console.error('Sync user profile error:', error);
      
      res.status(500).json({
        success: false,
        error: {
          code: 'SYNC_PROFILE_ERROR',
          message: 'Failed to sync user profile'
        }
      });
    }
    return;
  }

  // ============================================================================
  // ROLE MANAGEMENT
  // ============================================================================

  static async getDefaultRole(req: Request, res: Response) {
    try {
      const { organizationId } = req.query;

      const defaultRole = await UserService.getDefaultRole(organizationId as string);

      if (!defaultRole) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'DEFAULT_ROLE_NOT_FOUND',
            message: 'Default role not found'
          }
        });
      }

      res.json({
        success: true,
        data: defaultRole
      });

    } catch (error: any) {
      console.error('Get default role error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'GET_DEFAULT_ROLE_ERROR',
          message: 'Failed to get default role'
        }
      });
    }
    return;
  }

  static async assignRole(req: Request, res: Response) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            details: errors.array()
          }
        });
      }

      const { userId, roleId, organizationId, assignedBy } = req.body;

      const userRole = await UserService.assignRole({
        userId,
        roleId,
        organizationId,
        assignedBy
      });

      res.status(201).json({
        success: true,
        data: userRole,
        message: 'Role assigned successfully'
      });

    } catch (error: any) {
      console.error('Assign role error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'ASSIGN_ROLE_ERROR',
          message: 'Failed to assign role'
        }
      });
    }
    return;
  }

  static async getUserRoles(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const { organizationId } = req.query;

      const roles = await UserService.getUserRoles(userId, organizationId as string);

      res.json({
        success: true,
        data: roles
      });

    } catch (error: any) {
      console.error('Get user roles error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'GET_USER_ROLES_ERROR',
          message: 'Failed to get user roles'
        }
      });
    }
    return;
  }

  static async getUserPermissions(req: Request, res: Response) {
    try {
      const { userId } = req.params;

      const permissions = await UserService.getUserPermissions(userId);

      res.json({
        success: true,
        data: permissions
      });

    } catch (error: any) {
      console.error('Get user permissions error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'GET_USER_PERMISSIONS_ERROR',
          message: 'Failed to get user permissions'
        }
      });
    }
    return;
  }

  // ============================================================================
  // ORGANIZATION MANAGEMENT
  // ============================================================================

  static async syncOrganization(req: Request, res: Response) {
    try {
      const organizationData = req.body;

      const organization = await UserService.syncOrganization(organizationData);

      res.json({
        success: true,
        data: organization,
        message: 'Organization synced successfully'
      });

    } catch (error: any) {
      console.error('Sync organization error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SYNC_ORGANIZATION_ERROR',
          message: 'Failed to sync organization'
        }
      });
    }
    return;
  }

  static async getOrganizations(_req: Request, res: Response) {
    try {
      const organizations = await UserService.getOrganizations();

      res.json({
        success: true,
        data: organizations
      });

    } catch (error: any) {
      console.error('Get organizations error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'GET_ORGANIZATIONS_ERROR',
          message: 'Failed to get organizations'
        }
      });
    }
    return;
  }
} 