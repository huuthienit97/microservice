// ============================================================================
// USER CONTROLLER - REFACTORED VERSION
// ============================================================================

import { Request, Response } from 'express';
import { UserService } from '../services/user.service.simple';
import { 
  handleValidationError, 
  handleError, 
  extractUserFromToken, 
  sendSuccessResponse, 
  sendErrorResponse,
  buildProfileUpdateData
} from './user.controller.utils';

// Export validations for routes
export * from './user.controller.validations';

// Re-export specific validations for backward compatibility
export { 
  createUserProfileValidation, 
  updateUserProfileValidation, 
  getUserProfileValidation, 
  assignRoleValidation,
  getUserRolesValidation,
  getUserPermissionsValidation,
  syncOrganizationValidation
} from './user.controller.validations';

// ============================================================================
// USER CONTROLLER CLASS
// ============================================================================

export class UserController {

  // ============================================================================
  // HEALTH CHECK
  // ============================================================================

  static async health(_req: Request, res: Response) {
    try {
      const healthStatus = await UserService.healthCheck();
      
      sendSuccessResponse(res, {
        service: 'user-service',
        ...healthStatus
      });
    } catch (error: any) {
      sendErrorResponse(res, 'HEALTH_CHECK_ERROR', 'Health check failed', 500);
    }
  }

  // ============================================================================
  // PROFILE MANAGEMENT
  // ============================================================================

  static async createUserProfile(req: Request, res: Response) {
    try {
      if (handleValidationError(req, res)) return;

      const { userId, firstName, lastName, organizationId } = req.body;

      const userProfile = await UserService.createUserProfile({
        userId,
        firstName,
        lastName,
        organizationId
      });

      sendSuccessResponse(res, userProfile, 'User profile created successfully', 201);

    } catch (error: any) {
      handleError(res, error, 'CREATE_PROFILE_ERROR', 'Failed to create user profile');
    }
  }

  static async getUserProfile(req: Request, res: Response) {
    try {
      if (handleValidationError(req, res)) return;

      const { userId } = req.params;
      let userProfile = await UserService.getUserProfile(userId);

      // Auto-create profile if not exists
      if (!userProfile) {
        userProfile = await UserController.autoCreateProfile(req, userId);
        if (!userProfile) {
          return sendErrorResponse(res, 'PROFILE_NOT_FOUND', 'User profile not found and could not be auto-created', 404);
        }
      }

      sendSuccessResponse(res, userProfile);

    } catch (error: any) {
      handleError(res, error, 'GET_PROFILE_ERROR', 'Failed to get user profile');
    }
  }

  static async getBatchUserProfiles(req: Request, res: Response) {
    try {
      const { userIds } = req.body;

      if (!Array.isArray(userIds) || userIds.length === 0) {
        return sendErrorResponse(res, 'VALIDATION_ERROR', 'userIds must be a non-empty array', 400);
      }

      // Limit to 100 users per request to prevent abuse
      if (userIds.length > 100) {
        return sendErrorResponse(res, 'VALIDATION_ERROR', 'Maximum 100 userIds allowed per request', 400);
      }

      const profiles = await UserService.getBatchUserProfiles(userIds);

      sendSuccessResponse(res, profiles, 'User profiles retrieved successfully');

    } catch (error: any) {
      handleError(res, error, 'GET_BATCH_PROFILES_ERROR', 'Failed to get user profiles');
    }
  }

  static async updateUserProfile(req: Request, res: Response) {
    try {
      if (handleValidationError(req, res)) return;

      const { userId } = req.params;
      const updateData = req.body;

      const userProfile = await UserService.updateUserProfile(userId, updateData);

      sendSuccessResponse(res, userProfile, 'User profile updated successfully');

    } catch (error: any) {
      handleError(res, error, 'UPDATE_PROFILE_ERROR', 'Failed to update user profile');
    }
  }

  static async syncUserProfileFromAuth(req: Request, res: Response) {
    try {
      if (handleValidationError(req, res)) return;

      const { userId } = req.params;
      const authUser = (req as any).user;
      
      // Authorization check
      if (authUser.id !== userId) {
        return sendErrorResponse(res, 'FORBIDDEN', 'You can only sync your own profile', 403);
      }

      // Check if profile exists
      const existingProfile = await UserService.getUserProfile(userId);
      if (!existingProfile) {
        return sendErrorResponse(res, 'PROFILE_NOT_FOUND', 'User profile not found', 404);
      }

      // Build update data from JWT token
      const decoded = extractUserFromToken(req);
      const updateData = buildProfileUpdateData(decoded, authUser);

      const updatedProfile = await UserService.updateUserProfile(userId, updateData);

      console.log(`✅ Synced profile for user ${userId} with data:`, updateData);
      sendSuccessResponse(res, updatedProfile, 'Profile synced successfully');

    } catch (error: any) {
      handleError(res, error, 'SYNC_PROFILE_ERROR', 'Failed to sync user profile');
    }
  }

  // ============================================================================
  // ROLE MANAGEMENT
  // ============================================================================

  static async getDefaultRole(req: Request, res: Response) {
    try {
      const { organizationId } = req.query;
      const defaultRole = await UserService.getDefaultRole(organizationId as string);

      if (!defaultRole) {
        return sendErrorResponse(res, 'DEFAULT_ROLE_NOT_FOUND', 'Default role not found', 404);
      }

      sendSuccessResponse(res, defaultRole);

    } catch (error: any) {
      handleError(res, error, 'GET_DEFAULT_ROLE_ERROR', 'Failed to get default role');
    }
  }

  static async assignRole(req: Request, res: Response) {
    try {
      if (handleValidationError(req, res)) return;

      const { userId, roleId, organizationId, assignedBy } = req.body;

      const userRole = await UserService.assignRole({
        userId,
        roleId,
        organizationId,
        assignedBy
      });

      sendSuccessResponse(res, userRole, 'Role assigned successfully', 201);

    } catch (error: any) {
      handleError(res, error, 'ASSIGN_ROLE_ERROR', 'Failed to assign role');
    }
  }

  static async getUserRoles(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const { organizationId } = req.query;

      const roles = await UserService.getUserRoles(userId, organizationId as string);

      sendSuccessResponse(res, roles);

    } catch (error: any) {
      handleError(res, error, 'GET_USER_ROLES_ERROR', 'Failed to get user roles');
    }
  }

  static async getUserPermissions(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const permissions = await UserService.getUserPermissions(userId);

      sendSuccessResponse(res, permissions);

    } catch (error: any) {
      handleError(res, error, 'GET_USER_PERMISSIONS_ERROR', 'Failed to get user permissions');
    }
  }

  static async removeUserRole(req: Request, res: Response) {
    try {
      const { userId, roleId } = req.params;
      const { organizationId } = req.query;

      const result = await UserService.removeUserRole(userId, roleId, organizationId as string);

      sendSuccessResponse(res, result, 'Role removed successfully');

    } catch (error: any) {
      handleError(res, error, 'REMOVE_USER_ROLE_ERROR', 'Failed to remove user role');
    }
  }

  // ============================================================================
  // ADMIN ROLE MANAGEMENT
  // ============================================================================

  static async getAllRoles(req: Request, res: Response) {
    try {
      const { organizationId } = req.query;
      const roles = await UserService.getAllRoles(organizationId as string);

      sendSuccessResponse(res, roles);

    } catch (error: any) {
      handleError(res, error, 'GET_ALL_ROLES_ERROR', 'Failed to get all roles');
    }
  }

  static async createRole(req: Request, res: Response) {
    try {
      if (handleValidationError(req, res)) return;

      const roleData = req.body;
      const role = await UserService.createRole(roleData);

      sendSuccessResponse(res, role, 'Role created successfully', 201);

    } catch (error: any) {
      handleError(res, error, 'CREATE_ROLE_ERROR', 'Failed to create role');
    }
  }

  static async updateRole(req: Request, res: Response) {
    try {
      if (handleValidationError(req, res)) return;

      const { roleId } = req.params;
      const updateData = req.body;

      const role = await UserService.updateRole(roleId, updateData);

      sendSuccessResponse(res, role, 'Role updated successfully');

    } catch (error: any) {
      handleError(res, error, 'UPDATE_ROLE_ERROR', 'Failed to update role');
    }
  }

  static async deleteRole(req: Request, res: Response) {
    try {
      const { roleId } = req.params;

      const result = await UserService.deleteRole(roleId);

      sendSuccessResponse(res, result, 'Role deleted successfully');

    } catch (error: any) {
      handleError(res, error, 'DELETE_ROLE_ERROR', 'Failed to delete role');
    }
  }

  static async assignPermissionToRole(req: Request, res: Response) {
    try {
      const { roleId } = req.params;
      const { permissionId, conditions, isActive } = req.body;

      const rolePermission = await UserService.assignPermissionToRole({
        roleId,
        permissionId,
        conditions,
        isActive
      });

      sendSuccessResponse(res, rolePermission, 'Permission assigned to role successfully', 201);

    } catch (error: any) {
      handleError(res, error, 'ASSIGN_PERMISSION_TO_ROLE_ERROR', 'Failed to assign permission to role');
    }
  }

  // ============================================================================
  // ADMIN PERMISSION MANAGEMENT
  // ============================================================================

  static async getAllPermissions(req: Request, res: Response) {
    try {
      const { category } = req.query;
      const permissions = await UserService.getAllPermissions(category as string);

      sendSuccessResponse(res, permissions);

    } catch (error: any) {
      handleError(res, error, 'GET_ALL_PERMISSIONS_ERROR', 'Failed to get all permissions');
    }
  }

  static async createPermission(req: Request, res: Response) {
    try {
      if (handleValidationError(req, res)) return;

      const permissionData = req.body;
      const permission = await UserService.createPermission(permissionData);

      sendSuccessResponse(res, permission, 'Permission created successfully', 201);

    } catch (error: any) {
      handleError(res, error, 'CREATE_PERMISSION_ERROR', 'Failed to create permission');
    }
  }

  static async updatePermission(req: Request, res: Response) {
    try {
      if (handleValidationError(req, res)) return;

      const { permissionId } = req.params;
      const updateData = req.body;

      const permission = await UserService.updatePermission(permissionId, updateData);

      sendSuccessResponse(res, permission, 'Permission updated successfully');

    } catch (error: any) {
      handleError(res, error, 'UPDATE_PERMISSION_ERROR', 'Failed to update permission');
    }
  }

  static async deletePermission(req: Request, res: Response) {
    try {
      const { permissionId } = req.params;

      const result = await UserService.deletePermission(permissionId);

      sendSuccessResponse(res, result, 'Permission deleted successfully');

    } catch (error: any) {
      handleError(res, error, 'DELETE_PERMISSION_ERROR', 'Failed to delete permission');
    }
  }

  // ============================================================================
  // ADMIN USER MANAGEMENT
  // ============================================================================

  static async getAllUsers(req: Request, res: Response) {
    try {
      const { organizationId, limit, offset, search } = req.query;
      const users = await UserService.getAllUsers({
        organizationId: organizationId as string,
        limit: limit ? parseInt(limit as string) : 20,
        offset: offset ? parseInt(offset as string) : 0,
        search: search as string
      });

      sendSuccessResponse(res, users);

    } catch (error: any) {
      handleError(res, error, 'GET_ALL_USERS_ERROR', 'Failed to get all users');
    }
  }

  static async getUserWithRoles(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      
      // Extract auth token from request header
      const authHeader = req.headers.authorization;
      const authToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : undefined;
      
      const user = await UserService.getUserWithRoles(userId, authToken);

      if (!user) {
        return sendErrorResponse(res, 'USER_NOT_FOUND', 'User not found', 404);
      }

      sendSuccessResponse(res, user);

    } catch (error: any) {
      handleError(res, error, 'GET_USER_WITH_ROLES_ERROR', 'Failed to get user with roles');
    }
  }

  static async updateUserStatus(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const { status } = req.body;

      const result = await UserService.updateUserStatus(userId, status);

      sendSuccessResponse(res, result, 'User status updated successfully');

    } catch (error: any) {
      handleError(res, error, 'UPDATE_USER_STATUS_ERROR', 'Failed to update user status');
    }
  }

  static async createUser(req: Request, res: Response) {
    try {
      if (handleValidationError(req, res)) return;

      const userData = req.body;
      const user = await UserService.createUser(userData);

      sendSuccessResponse(res, user, 'User created successfully', 201);

    } catch (error: any) {
      handleError(res, error, 'CREATE_USER_ERROR', 'Failed to create user');
    }
  }

  static async updateUser(req: Request, res: Response) {
    try {
      if (handleValidationError(req, res)) return;

      const { userId } = req.params;
      const updateData = req.body;

      const user = await UserService.updateUser(userId, updateData);

      sendSuccessResponse(res, user, 'User updated successfully');

    } catch (error: any) {
      handleError(res, error, 'UPDATE_USER_ERROR', 'Failed to update user');
    }
  }

  static async deleteUser(req: Request, res: Response) {
    try {
      const { userId } = req.params;

      const result = await UserService.deleteUser(userId);

      sendSuccessResponse(res, result, 'User deleted successfully');

    } catch (error: any) {
      handleError(res, error, 'DELETE_USER_ERROR', 'Failed to delete user');
    }
  }

  // ============================================================================
  // ORGANIZATION MANAGEMENT
  // ============================================================================

  static async syncOrganization(req: Request, res: Response) {
    try {
      const organizationData = req.body;
      const organization = await UserService.syncOrganization(organizationData);

      sendSuccessResponse(res, organization, 'Organization synced successfully');

    } catch (error: any) {
      handleError(res, error, 'SYNC_ORGANIZATION_ERROR', 'Failed to sync organization');
    }
  }

  static async getOrganizations(_req: Request, res: Response) {
    try {
      const organizations = await UserService.getOrganizations();

      sendSuccessResponse(res, organizations);

    } catch (error: any) {
      handleError(res, error, 'GET_ORGANIZATIONS_ERROR', 'Failed to get organizations');
    }
  }

  // ============================================================================
  // ORGANIZATION CRUD METHODS (Super Admin)
  // ============================================================================

  static async adminGetOrganizations(req: Request, res: Response) {
    try {
      const { limit = 20, offset = 0, search } = req.query;
      
      const result = await UserService.adminGetOrganizations(
        Number(limit),
        Number(offset),
        search as string
      );

      sendSuccessResponse(res, result);

    } catch (error: any) {
      handleError(res, error, 'ADMIN_GET_ORGANIZATIONS_ERROR', 'Failed to get organizations');
    }
  }

  static async adminCreateOrganization(req: Request, res: Response) {
    try {
      const organization = await UserService.adminCreateOrganization(req.body);

      sendSuccessResponse(res, organization, 'Organization created successfully', 201);

    } catch (error: any) {
      if (error.message.includes('already exists')) {
        return sendErrorResponse(res, 'ORGANIZATION_EXISTS', error.message, 409);
      }
      handleError(res, error, 'ADMIN_CREATE_ORGANIZATION_ERROR', 'Failed to create organization');
    }
  }

  static async adminGetOrganizationById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const organization = await UserService.adminGetOrganizationById(id);

      sendSuccessResponse(res, organization);

    } catch (error: any) {
      if (error.message === 'Organization not found') {
        return sendErrorResponse(res, 'ORGANIZATION_NOT_FOUND', error.message, 404);
      }
      handleError(res, error, 'ADMIN_GET_ORGANIZATION_ERROR', 'Failed to get organization');
    }
  }

  static async adminUpdateOrganization(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const organization = await UserService.adminUpdateOrganization(id, req.body);

      sendSuccessResponse(res, organization, 'Organization updated successfully');

    } catch (error: any) {
      handleError(res, error, 'ADMIN_UPDATE_ORGANIZATION_ERROR', 'Failed to update organization');
    }
  }

  static async adminDeleteOrganization(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const organization = await UserService.adminDeleteOrganization(id);

      sendSuccessResponse(res, organization, 'Organization deleted successfully');

    } catch (error: any) {
      if (error.message.includes('has active members')) {
        return sendErrorResponse(res, 'ORGANIZATION_HAS_MEMBERS', error.message, 400);
      }
      handleError(res, error, 'ADMIN_DELETE_ORGANIZATION_ERROR', 'Failed to delete organization');
    }
  }

  // ============================================================================
  // ORGANIZATION MEMBER MANAGEMENT
  // ============================================================================

  static async getOrganizationById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const organization = await UserService.getOrganizationById(id);

      sendSuccessResponse(res, organization);

    } catch (error: any) {
      if (error.message === 'Organization not found') {
        return sendErrorResponse(res, 'ORGANIZATION_NOT_FOUND', error.message, 404);
      }
      handleError(res, error, 'GET_ORGANIZATION_ERROR', 'Failed to get organization');
    }
  }

  static async getOrganizationMembers(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const members = await UserService.getOrganizationMembers(id);

      sendSuccessResponse(res, { members });

    } catch (error: any) {
      handleError(res, error, 'GET_ORGANIZATION_MEMBERS_ERROR', 'Failed to get organization members');
    }
  }

  static async addOrganizationMember(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { userId, roleId } = req.body;
      const authUser = (req as any).user;

      const result = await UserService.addOrganizationMember(
        id,
        userId,
        roleId,
        authUser.id
      );

      sendSuccessResponse(res, result, 'Member added to organization successfully', 201);

    } catch (error: any) {
      if (error.message === 'Organization not found') {
        return sendErrorResponse(res, 'ORGANIZATION_NOT_FOUND', error.message, 404);
      }
      if (error.message.includes('already a member')) {
        return sendErrorResponse(res, 'ORGANIZATION_MEMBER_EXISTS', error.message, 409);
      }
      handleError(res, error, 'ADD_ORGANIZATION_MEMBER_ERROR', 'Failed to add member to organization');
    }
  }

  static async removeOrganizationMember(req: Request, res: Response) {
    try {
      const { id, userId } = req.params;
      const result = await UserService.removeOrganizationMember(id, userId);

      sendSuccessResponse(res, result, 'Member removed from organization successfully');

    } catch (error: any) {
      handleError(res, error, 'REMOVE_ORGANIZATION_MEMBER_ERROR', 'Failed to remove member from organization');
    }
  }

  static async assignOrganizationOwner(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { userId } = req.body;
      const authUser = (req as any).user;

      const result = await UserService.assignOrganizationOwner(
        id,
        userId,
        authUser.id
      );

      sendSuccessResponse(res, result, 'Organization owner assigned successfully');

    } catch (error: any) {
      if (error.message === 'Organization not found') {
        return sendErrorResponse(res, 'ORGANIZATION_NOT_FOUND', error.message, 404);
      }
      if (error.message.includes('already has an owner')) {
        return sendErrorResponse(res, 'ORGANIZATION_OWNER_EXISTS', error.message, 409);
      }
      handleError(res, error, 'ASSIGN_ORGANIZATION_OWNER_ERROR', 'Failed to assign organization owner');
    }
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  private static async autoCreateProfile(req: Request, userId: string): Promise<any> {
    try {
      console.log(`🔄 Profile not found for user ${userId}, attempting to auto-create...`);
      
      const authUser = (req as any).user;
      const decoded = extractUserFromToken(req);
      
      let createData = {
        userId,
        firstName: decoded?.firstName,
        lastName: decoded?.lastName,
        organizationId: authUser?.organizationId
      };

      // Use auth user data if available
      if (authUser && authUser.id === userId) {
        await UserService.createUserProfile(createData);
        console.log(`✅ Auto-created profile for user ${userId} with data:`, createData);
      } else {
        // Create basic profile
        await UserService.createUserProfile({
          userId,
          firstName: undefined,
          lastName: undefined,
          organizationId: undefined
        });
        console.log(`✅ Auto-created basic profile for user ${userId}`);
      }
      
      // Fetch the profile again
      return await UserService.getUserProfile(userId);
      
    } catch (createError: any) {
      console.error(`❌ Failed to auto-create profile for user ${userId}:`, createError);
      return null;
    }
  }
} 