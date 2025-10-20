// ============================================================================
// USER SERVICE - Simplified version với comprehensive features
// ============================================================================

import { authServiceClient } from './auth-service.client';
import { prisma } from '../utils/prisma.client';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface CreateUserProfileData {
  userId: string;
  firstName?: string;
  lastName?: string;
  organizationId?: string;
}

interface UpdateUserProfileData {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  bio?: string;
  phone?: string;
  dateOfBirth?: Date;
  address?: string;
  city?: string;
  country?: string;
  timezone?: string;
  language?: string;
  preferences?: any;
}

interface AssignRoleData {
  userId: string;
  roleId: string;
  organizationId?: string;
  assignedBy: string | null;
}

// ============================================================================
// USER PROFILE MANAGEMENT
// ============================================================================

export class UserService {

  // ============================================================================
  // USER PROFILE OPERATIONS
  // ============================================================================

  static async createUserProfile(data: CreateUserProfileData) {
    const { userId, firstName, lastName, organizationId } = data;

    // Check if profile already exists
    const existingProfile = await prisma.userProfile.findUnique({
      where: { userId }
    });

    if (existingProfile) {
      throw new Error('User profile already exists');
    }

    // Validate organizationId if provided
    let validOrganizationId = null;
    if (organizationId) {
      const organization = await prisma.organization.findUnique({
        where: { id: organizationId }
      });
      
      if (organization && organization.isActive) {
        validOrganizationId = organizationId;
      } else {
        // If organization doesn't exist or is inactive, create/use default
        const defaultOrg = await this.getOrCreateDefaultOrganization();
        validOrganizationId = defaultOrg.id;
      }
    }

    const userProfile = await prisma.userProfile.create({
      data: {
        userId,
        firstName,
        lastName,
        displayName: firstName && lastName ? `${firstName} ${lastName}` : undefined,
        organizationId: validOrganizationId
      }
    });

    return userProfile;
  }

  static async getUserProfile(userId: string) {
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        organization: true
      }
    });

    return userProfile;
  }

  static async getBatchUserProfiles(userIds: string[]) {
    const userProfiles = await prisma.userProfile.findMany({
      where: {
        userId: {
          in: userIds
        }
      },
      select: {
        id: true,
        userId: true,
        firstName: true,
        lastName: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        organizationId: true,
        createdAt: true,
        updatedAt: true
      }
    });

    return userProfiles;
  }

  static async updateUserProfile(userId: string, updateData: UpdateUserProfileData) {
    const existingProfile = await prisma.userProfile.findUnique({
      where: { userId }
    });

    if (!existingProfile) {
      throw new Error('User profile not found');
    }

    const updatedProfile = await prisma.userProfile.update({
      where: { userId },
      data: updateData
    });

    return updatedProfile;
  }

  static async deleteUserProfile(userId: string) {
    const existingProfile = await prisma.userProfile.findUnique({
      where: { userId }
    });

    if (!existingProfile) {
      throw new Error('User profile not found');
    }

    const deletedProfile = await prisma.userProfile.update({
      where: { userId },
      data: { 
        deletedAt: new Date()
      }
    });

    return deletedProfile;
  }

  // ============================================================================
  // ROLE MANAGEMENT
  // ============================================================================

  static async getDefaultRole(organizationId?: string) {
    // Try organization-specific default first
    let defaultRole = await prisma.role.findFirst({
      where: {
        name: 'Member',
        organizationId: organizationId || null,
        isActive: true
      },
      orderBy: { level: 'asc' }
    });

    // Fallback to global default role if not found for organization
    if (!defaultRole && organizationId) {
      defaultRole = await prisma.role.findFirst({
        where: { name: 'Member', organizationId: null, isActive: true },
        orderBy: { level: 'asc' }
      });
    }

    return defaultRole;
  }

  static async assignRole(data: AssignRoleData) {
    const { userId, roleId, organizationId, assignedBy } = data;

    // Check if user role already exists
    const existingUserRole = await prisma.userRole.findFirst({
      where: {
        userId,
        roleId,
        organizationId: organizationId || null,
        isActive: true
      }
    });

    if (existingUserRole) {
      return existingUserRole; // Return existing if already assigned
    }

    // For initial setup, allow assignedBy to be null if user doesn't exist
    // Note: User service doesn't have access to auth users, so we allow null assignedBy
    let validAssignedBy = assignedBy;

    // Check if assignedBy exists as a valid user profile
    if (validAssignedBy) {
      const assignedByProfile = await prisma.userProfile.findUnique({
        where: { userId: validAssignedBy }
      });
      if (!assignedByProfile) {
        // assignedBy user doesn't exist in user service, set to null for initial setup
        validAssignedBy = null;
      }
    }

    const userRole = await prisma.userRole.create({
      data: {
        userId,
        roleId,
        organizationId,
        assignedBy: validAssignedBy,
        isActive: true
      },
      include: {
        role: true,
        organization: true
      }
    });

    // Update user permission cache
    await this.updateUserPermissionCache(userId);

    return userRole;
  }

  static async getUserRoles(userId: string, organizationId?: string) {
    console.log(`🔍 getUserRoles called with userId: ${userId}, organizationId: ${organizationId}`);

    const whereClause: any = {
      userId,
      isActive: true
    };

    // Always include system roles AND organization-specific roles if provided
    if (organizationId !== undefined) {
      // We need to get roles where:
      // 1. Role is a system role (role.organizationId = null) - these are global roles like Super Admin
      // 2. OR user role assignment is for the specific organization (user_roles.organizationId = organizationId)
      whereClause.OR = [
        { 
          role: { organizationId: null }  // System roles (like Super Admin)
        },
        { 
          organizationId: organizationId  // User role assignments for specific organization
        }
      ];
    } else {
      // If no organizationId provided, get all roles for the user across all organizations
      // (This includes system roles and all organization roles)
    }

    console.log(`🔍 getUserRoles whereClause:`, JSON.stringify(whereClause, null, 2));

    const userRoles = await prisma.userRole.findMany({
      where: whereClause,
      include: {
        role: true,
        organization: true
      }
    });

    console.log(`✅ Found ${userRoles.length} user roles for userId: ${userId}`);
    console.log(`🔍 User roles details:`, userRoles.map(ur => ({
      roleId: ur.role.id,
      roleName: ur.role.name,
      roleOrgId: ur.role.organizationId,
      userRoleOrgId: ur.organizationId
    })));
    
    return userRoles.map((ur: any) => ur.role);
  }

  static async removeUserRole(userId: string, roleId: string, organizationId?: string) {
    const userRole = await prisma.userRole.findFirst({
      where: {
        userId,
        roleId,
        organizationId: organizationId || null,
        isActive: true
      }
    });

    if (!userRole) {
      throw new Error('User role not found');
    }

    const updatedUserRole = await prisma.userRole.update({
      where: { id: userRole.id },
      data: { isActive: false }
    });

    // Update user permission cache
    await this.updateUserPermissionCache(userId);

    return updatedUserRole;
  }

  // ============================================================================
  // PERMISSION MANAGEMENT
  // ============================================================================

  static async getUserPermissions(userId: string) {
    const userRoles = await prisma.userRole.findMany({
      where: { userId, isActive: true },
      include: {
        role: {
          include: {
            rolePermissions: {
              where: { isActive: true },
              include: {
                permission: true
              }
            }
          }
        }
      }
    });

    const permissions = userRoles.flatMap(userRole =>
      userRole.role.rolePermissions
        .filter(rolePermission => rolePermission.permission.isActive)
        .map(rolePermission => ({
          id: rolePermission.permission.id,
          name: rolePermission.permission.name,
          resource: rolePermission.permission.resource,
          action: rolePermission.permission.action,
          conditions: rolePermission.conditions,
          category: rolePermission.permission.category
        }))
    );

    // Remove duplicates
    const uniquePermissions = permissions.filter((permission, index, self) =>
      index === self.findIndex(p => p.name === permission.name)
    );

    return uniquePermissions;
  }

  // ============================================================================
  // ADMIN ROLE MANAGEMENT
  // ============================================================================

  static async getAllRoles(organizationId?: string) {
    const roles = await prisma.role.findMany({
      where: {
        organizationId: organizationId || null,
        isActive: true
      },
      include: {
        rolePermissions: {
          include: {
            permission: true
          }
        },
        _count: {
          select: {
            userRoles: true
          }
        }
      },
      orderBy: {
        level: 'desc'
      }
    });

    return roles;
  }

  static async assignPermissionToRole(data: { roleId: string; permissionId: string; conditions?: any; isActive?: boolean }) {
    const { roleId, permissionId, conditions = {}, isActive = true } = data;

    // Check if role-permission relationship already exists
    const existingRolePermission = await prisma.rolePermission.findFirst({
      where: {
        roleId,
        permissionId,
        isActive: true
      }
    });

    if (existingRolePermission) {
      return existingRolePermission; // Return existing if already assigned
    }

    const rolePermission = await prisma.rolePermission.create({
      data: {
        roleId,
        permissionId,
        conditions,
        isActive
      },
      include: {
        role: true,
        permission: true
      }
    });

    return rolePermission;
  }

  static async createRole(roleData: any) {
    const { name, description, level, organizationId, permissions } = roleData;

    const role = await prisma.role.create({
      data: {
        name,
        description,
        level,
        organizationId,
        isSystem: false,
        isCustom: true
      }
    });

    // Assign permissions if provided
    if (permissions && permissions.length > 0) {
      await prisma.rolePermission.createMany({
        data: permissions.map((permissionId: string) => ({
          roleId: role.id,
          permissionId
        }))
      });
    }

    return role;
  }

  static async updateRole(roleId: string, updateData: any) {
    const { name, description, level, permissions } = updateData;

    // Update role
    const role = await prisma.role.update({
      where: { id: roleId },
      data: {
        name,
        description,
        level
      }
    });

    // Update permissions if provided
    if (permissions) {
      // Remove existing permissions
      await prisma.rolePermission.deleteMany({
        where: { roleId }
      });

      // Add new permissions
      if (permissions.length > 0) {
        await prisma.rolePermission.createMany({
          data: permissions.map((permissionId: string) => ({
            roleId,
            permissionId
          }))
        });
      }
    }

    return role;
  }

  static async deleteRole(roleId: string) {
    // Check if role is being used
    const userRoleCount = await prisma.userRole.count({
      where: { roleId, isActive: true }
    });

    if (userRoleCount > 0) {
      throw new Error('Cannot delete role that is assigned to users');
    }

    // Soft delete role
    const role = await prisma.role.update({
      where: { id: roleId },
      data: {
        isActive: false,
        deletedAt: new Date()
      }
    });

    return role;
  }

  // ============================================================================
  // ADMIN PERMISSION MANAGEMENT
  // ============================================================================

  static async getAllPermissions(category?: string) {
    const permissions = await prisma.permission.findMany({
      where: {
        category: category || undefined,
        isActive: true
      },
      include: {
        _count: {
          select: {
            rolePermissions: true
          }
        }
      },
      orderBy: [
        { category: 'asc' },
        { name: 'asc' }
      ]
    });

    return permissions;
  }

  static async createPermission(permissionData: any) {
    const { name, resource, action, category, description } = permissionData;

    const permission = await prisma.permission.create({
      data: {
        name,
        resource,
        action,
        category,
        description
      }
    });

    return permission;
  }

  static async updatePermission(permissionId: string, updateData: any) {
    const { name, resource, action, category, description } = updateData;

    const permission = await prisma.permission.update({
      where: { id: permissionId },
      data: {
        name,
        resource,
        action,
        category,
        description
      }
    });

    return permission;
  }

  static async deletePermission(permissionId: string) {
    // Check if permission is being used
    const rolePermissionCount = await prisma.rolePermission.count({
      where: { permissionId, isActive: true }
    });

    if (rolePermissionCount > 0) {
      throw new Error('Cannot delete permission that is assigned to roles');
    }

    // Soft delete permission
    const permission = await prisma.permission.update({
      where: { id: permissionId },
      data: {
        isActive: false
      }
    });

    return permission;
  }

  // ============================================================================
  // ADMIN USER MANAGEMENT
  // ============================================================================

  static async getAllUsers(options: {
    organizationId?: string;
    limit?: number;
    offset?: number;
    search?: string;
  }) {
    const { organizationId, limit = 20, offset = 0, search } = options;

    const where: any = {};

    if (organizationId) {
      where.organizationId = organizationId;
    }

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { displayName: { contains: search, mode: 'insensitive' } },
        { userId: { contains: search, mode: 'insensitive' } }
      ];
    }

    const users = await prisma.userProfile.findMany({
      where,
      include: {
        organization: true,
        userRoles: {
          include: {
            role: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit,
      skip: offset
    });

    const total = await prisma.userProfile.count({ where });

    return {
      users,
      total,
      limit,
      offset
    };
  }

  static async getUserWithRoles(userId: string, authToken?: string) {
    const user = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        organization: true,
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!user) {
      return null;
    }

    // Fetch email from auth-service if auth token is provided
    let email = null;
    let authUserData = null;
    
    if (authToken) {
      try {
        authUserData = await authServiceClient.getUserById(userId, authToken);
        email = authUserData?.email;
        console.log('✅ Email fetched from auth-service for user:', userId, 'email:', email);
      } catch (error) {
        console.warn('⚠️ Failed to fetch email from auth-service:', error);
      }
    }

    // Fallback email if not available from auth-service
    if (!email) {
      email = `${userId}@system.local`;
      console.log('📧 Using fallback email for user:', userId);
    }

    // Calculate profile completeness
    let profileCompleteness = 50; // Base completeness
    if (user.firstName) profileCompleteness += 10;
    if (user.lastName) profileCompleteness += 10;
    if (user.phone) profileCompleteness += 10;
    if (user.address) profileCompleteness += 10;
    if (user.dateOfBirth) profileCompleteness += 10;

    // Merge email and additional fields into user data
    return {
      ...user,
      email,
      emailVerified: authUserData?.isActive || false,
      status: user.deletedAt ? 'INACTIVE' : 'ACTIVE',
      profileCompleteness,
      lastLoginAt: null // This would come from auth-service in production
    };
  }

  static async updateUserStatus(userId: string, status: string) {
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId }
    });

    if (!userProfile) {
      throw new Error('User profile not found');
    }

    // Map status - use deletedAt for inactive/suspended
    const isActive = status === 'ACTIVE';
    const deletedAt = isActive ? null : new Date();

    const updatedProfile = await prisma.userProfile.update({
      where: { userId },
      data: { 
        deletedAt,
        updatedAt: new Date()
      }
    });

    // Also update user roles status
    await prisma.userRole.updateMany({
      where: { userId },
      data: { isActive }
    });

    return updatedProfile;
  }

  static async createUser(userData: {
    firstName: string;
    lastName: string;
    email?: string;
    password?: string;
    organizationId?: string;
    roleId?: string;
  }) {
    const { firstName, lastName, email, password, organizationId, roleId } = userData;
    console.log('👤 [createUser] payload:', { firstName, lastName, hasEmail: !!email, hasPassword: !!password, organizationId, roleId });

    // Check if user already exists (by name as a simple safeguard)
    const existingProfile = await prisma.userProfile.findFirst({
      where: { 
        AND: [
          { firstName },
          { lastName }
        ]
      }
    });

    if (existingProfile) {
      throw new Error('User already exists');
    }

    // If email & password provided, create account in Auth Service first to obtain real userId
    let userId: string;
    try {
      if (email && password) {
        const authUser = await authServiceClient.registerUser({
          email,
          password,
          firstName,
          lastName
        });
        userId = authUser.id;
        console.log('✅ [createUser] Auth account created:', { userId, email });
      } else {
        // Fallback: generate temporary userId (for cases without auth account creation)
        userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        console.log('ℹ️  [createUser] Using temporary userId:', userId);
      }
    } catch (e: any) {
      console.error('❌ [createUser] Auth registration failed:', e?.message || e);
      throw new Error(`Auth registration failed: ${e?.message || 'Unknown error'}`);
    }

    // Resolve organizationId: accept ID or slug; fallback to default organization when not provided or not found
    let resolvedOrganizationId: string | null = null;
    if (organizationId) {
      const orgById = await prisma.organization.findUnique({ where: { id: organizationId } });
      if (orgById?.isActive) {
        resolvedOrganizationId = orgById.id;
      } else {
        const orgBySlug = await prisma.organization.findUnique({ where: { slug: organizationId } as any });
        if (orgBySlug?.isActive) {
          resolvedOrganizationId = orgBySlug.id;
        } else {
          const defaultOrg = await this.getOrCreateDefaultOrganization();
          resolvedOrganizationId = defaultOrg.id;
        }
      }
    } else {
      const defaultOrg = await this.getOrCreateDefaultOrganization();
      resolvedOrganizationId = defaultOrg.id;
    }

    // Ensure idempotency: if profile already exists for this auth user, return it
    const existingByAuthId = await prisma.userProfile.findUnique({ where: { userId } });
    if (existingByAuthId) {
      console.log('ℹ️  [createUser] Profile already exists for userId, returning existing');
      return existingByAuthId;
    }

    // Create user profile
    const userProfile = await prisma.userProfile.create({
      data: {
        userId,
        firstName,
        lastName,
        displayName: `${firstName} ${lastName}`,
        organizationId: resolvedOrganizationId
      }
    });
    console.log('✅ [createUser] UserProfile created:', { userProfileId: userProfile.id, userId });

    // Assign default role if no role specified
    try {
      if (!roleId) {
        const defaultRole = await this.getDefaultRole(resolvedOrganizationId || undefined);
        if (defaultRole) {
          await this.assignRole({
            userId,
            roleId: defaultRole.id,
            organizationId: resolvedOrganizationId || undefined,
            assignedBy: userId
          });
          console.log('✅ [createUser] Default role assigned:', { roleId: defaultRole.id });
        } else {
          console.log('ℹ️  [createUser] No default role found; skipping role assignment');
        }
      } else {
        await this.assignRole({
          userId,
          roleId,
          organizationId: resolvedOrganizationId || undefined,
          assignedBy: userId
        });
        console.log('✅ [createUser] Specific role assigned:', { roleId });
      }
    } catch (e: any) {
      console.error('❌ [createUser] Role assignment failed:', e?.message || e);
      throw new Error(`Role assignment failed: ${e?.message || 'Unknown error'}`);
    }

    return userProfile;
  }

  static async updateUser(userId: string, updateData: any) {
    const existingProfile = await prisma.userProfile.findUnique({
      where: { userId }
    });

    if (!existingProfile) {
      throw new Error('User not found');
    }

    const updatedProfile = await prisma.userProfile.update({
      where: { userId },
      data: {
        ...updateData,
        updatedAt: new Date()
      }
    });

    return updatedProfile;
  }

  static async deleteUser(userId: string) {
    const existingProfile = await prisma.userProfile.findUnique({
      where: { userId }
    });

    if (!existingProfile) {
      throw new Error('User not found');
    }

    // Soft delete - mark as deleted
    const deletedProfile = await prisma.userProfile.update({
      where: { userId },
      data: {
        deletedAt: new Date()
      }
    });

    // Remove all user roles
    await prisma.userRole.updateMany({
      where: { userId },
      data: { isActive: false }
    });

    return deletedProfile;
  }

  // ============================================================================
  // ORGANIZATION MANAGEMENT
  // ============================================================================

  static async getOrCreateDefaultOrganization() {
    let defaultOrg = await prisma.organization.findFirst({
      where: {
        slug: 'default',
        isActive: true
      }
    });

    if (!defaultOrg) {
      defaultOrg = await prisma.organization.create({
        data: {
          name: 'Default Organization',
          slug: 'default',
          description: 'Default organization for users without specific organization',
          isActive: true
        }
      });
    }

    return defaultOrg;
  }

  static async syncOrganization(organizationData: any) {
    const { id, name, slug, settings, subscription } = organizationData;

    // Check if organization already exists
    const existingOrg = await prisma.organization.findUnique({
      where: { id }
    });

    if (existingOrg) {
      // Update existing organization
      const updatedOrg = await prisma.organization.update({
        where: { id },
        data: {
          name,
          slug,
          settings,
          subscription,
          updatedAt: new Date()
        }
      });
      return updatedOrg;
    } else {
      // Create new organization
      const newOrg = await prisma.organization.create({
        data: {
          id,
          name,
          slug,
          settings,
          subscription
        }
      });
      return newOrg;
    }
  }

  static async getOrganizations() {
    const organizations = await prisma.organization.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' }
    });

    return organizations;
  }

  // ============================================================================
  // ORGANIZATION CRUD MANAGEMENT (Super Admin)
  // ============================================================================

  static async adminGetOrganizations(limit = 20, offset = 0, search?: string) {
    const where: any = { isActive: true };
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [organizations, total] = await Promise.all([
      prisma.organization.findMany({
        where,
        include: {
          _count: {
            select: {
              userProfiles: true,
              userRoles: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset
      }),
      prisma.organization.count({ where })
    ]);

    return {
      organizations: organizations.map(org => ({
        ...org,
        memberCount: org._count.userProfiles,
        roleAssignmentCount: org._count.userRoles
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total
      }
    };
  }

  static async adminCreateOrganization(organizationData: any) {
    const { name, slug, description, subscription = 'free', settings = {} } = organizationData;

    // Check if slug already exists
    const existingOrg = await prisma.organization.findUnique({
      where: { slug }
    });

    if (existingOrg) {
      throw new Error('Organization with this slug already exists');
    }

    const organization = await prisma.organization.create({
      data: {
        name,
        slug,
        description,
        subscription,
        settings
      }
    });

    return organization;
  }

  static async adminGetOrganizationById(organizationId: string) {
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId, isActive: true },
      include: {
        userProfiles: {
          include: {
            userRoles: {
              where: { organizationId, isActive: true },
              include: { role: true }
            }
          }
        },
        _count: {
          select: {
            userProfiles: true,
            teams: true,
            roles: true
          }
        }
      }
    });

    if (!organization) {
      throw new Error('Organization not found');
    }

    // Find organization owner (Organization Admin)
    const owner = organization.userProfiles.find(profile => 
      profile.userRoles.some(ur => ur.role.name === 'Organization Admin')
    );

    return {
      ...organization,
      owner: owner ? {
        userId: owner.userId,
        firstName: owner.firstName,
        lastName: owner.lastName,
        displayName: owner.displayName
      } : null,
      statistics: {
        memberCount: organization._count.userProfiles,
        teamCount: organization._count.teams,
        customRoleCount: organization._count.roles
      }
    };
  }

  static async adminUpdateOrganization(organizationId: string, updateData: any) {
    const { name, description, subscription, settings, isActive } = updateData;

    const organization = await prisma.organization.update({
      where: { id: organizationId },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(subscription && { subscription }),
        ...(settings && { settings }),
        ...(isActive !== undefined && { isActive }),
        updatedAt: new Date()
      }
    });

    return organization;
  }

  static async adminDeleteOrganization(organizationId: string) {
    // Check if organization has active members
    const memberCount = await prisma.userProfile.count({
      where: { organizationId, deletedAt: null }
    });

    if (memberCount > 0) {
      throw new Error('Organization has active members and cannot be deleted');
    }

    // Soft delete organization
    const organization = await prisma.organization.update({
      where: { id: organizationId },
      data: {
        isActive: false,
        deletedAt: new Date()
      }
    });

    return organization;
  }

  // ============================================================================
  // ORGANIZATION MEMBER MANAGEMENT
  // ============================================================================

  static async getOrganizationById(organizationId: string) {
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId, isActive: true },
      include: {
        _count: {
          select: { userProfiles: true }
        }
      }
    });

    if (!organization) {
      throw new Error('Organization not found');
    }

    return {
      ...organization,
      memberCount: organization._count.userProfiles
    };
  }

  static async getOrganizationMembers(organizationId: string) {
    const members = await prisma.userProfile.findMany({
      where: { 
        organizationId,
        deletedAt: null
      },
      include: {
        userRoles: {
          where: { 
            organizationId,
            isActive: true 
          },
          include: { role: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return members.map(member => ({
      userId: member.userId,
      firstName: member.firstName,
      lastName: member.lastName,
      displayName: member.displayName,
      roles: member.userRoles.map(ur => ({
        id: ur.role.id,
        name: ur.role.name,
        level: ur.role.level,
        assignedAt: ur.createdAt
      })),
      joinedAt: member.createdAt
    }));
  }

  static async addOrganizationMember(organizationId: string, userId: string, roleId: string, assignedBy: string) {
    // Check if organization exists
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId, isActive: true }
    });

    if (!organization) {
      throw new Error('Organization not found');
    }

    // Check if user already has a profile in this organization
    const existingProfile = await prisma.userProfile.findFirst({
      where: { 
        userId,
        organizationId,
        deletedAt: null
      }
    });

    if (existingProfile) {
      throw new Error('User is already a member of this organization');
    }

    // Create user profile for organization
    const userProfile = await prisma.userProfile.upsert({
      where: { userId },
      update: { organizationId },
      create: {
        userId,
        organizationId
      }
    });

    // Assign role to user in organization
    const userRole = await prisma.userRole.create({
      data: {
        userId,
        roleId,
        organizationId,
        assignedBy
      }
    });

    return { userProfile, userRole };
  }

  static async removeOrganizationMember(organizationId: string, userId: string) {
    // Remove user from organization by updating profile organizationId to null
    const userProfile = await prisma.userProfile.updateMany({
      where: { 
        userId,
        organizationId
      },
      data: { 
        organizationId: null,
        updatedAt: new Date()
      }
    });

    // Deactivate all user roles in this organization
    await prisma.userRole.updateMany({
      where: {
        userId,
        organizationId,
        isActive: true
      },
      data: {
        isActive: false,
        updatedAt: new Date()
      }
    });

    return userProfile;
  }

  static async assignOrganizationOwner(organizationId: string, userId: string, assignedBy: string) {
    // Check if organization exists
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId, isActive: true }
    });

    if (!organization) {
      throw new Error('Organization not found');
    }

    // Get Organization Admin role
    const orgAdminRole = await prisma.role.findFirst({
      where: { 
        name: 'Organization Admin',
        isSystem: true
      }
    });

    if (!orgAdminRole) {
      throw new Error('Organization Admin role not found');
    }

    // Check if organization already has an owner
    const existingOwner = await prisma.userRole.findFirst({
      where: {
        organizationId,
        roleId: orgAdminRole.id,
        isActive: true
      }
    });

    if (existingOwner) {
      throw new Error('Organization already has an owner');
    }

    // Make sure user is a member of organization
    let userProfile = await prisma.userProfile.findFirst({
      where: { userId, organizationId }
    });

    if (!userProfile) {
      // Add user to organization first
      userProfile = await prisma.userProfile.upsert({
        where: { userId },
        update: { organizationId },
        create: {
          userId,
          organizationId
        }
      });
    }

    // Assign Organization Admin role (Owner)
    const ownerRole = await prisma.userRole.create({
      data: {
        userId,
        roleId: orgAdminRole.id,
        organizationId,
        assignedBy
      }
    });

    return { userProfile, ownerRole };
  }

  // ============================================================================
  // PERMISSION CACHE MANAGEMENT
  // ============================================================================

  static async updateUserPermissionCache(userId: string) {
    try {
      // Get all user permissions
      const permissions = await this.getUserPermissions(userId);

      // Get user roles to determine highest role level
      const userRoles = await prisma.userRole.findMany({
        where: { userId, isActive: true },
        include: { role: true }
      });

      const highestRoleLevel = Math.max(...userRoles.map(ur => ur.role.level), 0);

      // Create cache entry with proper structure
      const cacheData = {
        userId,
        permissions: permissions.map(p => `${p.resource}:${p.action}`),
        roleLevel: highestRoleLevel,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000) // 5 minutes cache
      };

      // Delete existing cache for this user
      await prisma.userPermissionCache.deleteMany({
        where: { userId }
      });

      // Create new cache entry
      await prisma.userPermissionCache.create({
        data: cacheData
      });
    } catch (error) {
      console.error('Failed to update user permission cache:', error);
      // Don't throw error, cache update is optional
    }
  }

  static async getUserPermissionCache(userId: string) {
    const cache = await prisma.userPermissionCache.findFirst({
      where: { 
        userId,
        expiresAt: { gt: new Date() }
      }
    });

    return cache;
  }

  // ============================================================================
  // HEALTH CHECK
  // ============================================================================

  static async healthCheck() {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: 'healthy', timestamp: new Date().toISOString() };
    } catch (error) {
      return { status: 'unhealthy', error: (error as Error).message };
    }
  }
} 