import { PrismaClient } from '../../prisma/generated/client';

// Error class for consistent error handling
class AppError extends Error {
  statusCode: number;
  
  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

const prisma = new PrismaClient();

// ============================================================================
// ORGANIZATION REQUEST SERVICE - APPROVAL WORKFLOW
// ============================================================================

export interface OrganizationRequestData {
  // Basic Organization Info
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  
  // Business Classification
  businessType: BusinessType;
  industry: string;
  sizeCategory: SizeCategory;
  establishedYear?: number;
  employeeCount?: number;
  annualRevenue?: number;
  
  // Contact Information
  website?: string;
  phoneNumber?: string;
  email?: string;
  taxId?: string;
  
  // Address
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  
  // Configuration
  timezone?: string;
  businessHours?: Record<string, string>;
  expectedUsers: number;
  customFields?: Record<string, any>;
}

export type BusinessType = 
  | 'small_business' 
  | 'corporation' 
  | 'conglomerate' 
  | 'educational' 
  | 'nonprofit' 
  | 'government'
  | 'startup'
  | 'freelancer';

export type SizeCategory = 'startup' | 'small' | 'medium' | 'large' | 'enterprise';

export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'needs_info';
export type RequestType = 'new' | 'modify';

export class OrganizationRequestService {

  // ============================================================================
  // CREATE ORGANIZATION REQUEST
  // ============================================================================
  
  static async createRequest(requesterId: string, requestData: {
    organizationData: OrganizationRequestData;
    businessJustification: string;
    documents?: string[];
  }) {
    try {
      // Validate slug uniqueness
      const existingOrg = await prisma.organization.findUnique({
        where: { slug: requestData.organizationData.slug }
      });
      
      if (existingOrg) {
        throw new AppError('Organization slug already exists', 400);
      }
      
      // Check if user already has pending request
      const existingRequest = await prisma.organizationRequest.findFirst({
        where: {
          requesterId,
          status: 'pending'
        }
      });
      
      if (existingRequest) {
        throw new AppError('You already have a pending organization request', 400);
      }
      
      // Get business template configuration
      const templateConfig = await this.getBusinessTypeTemplate(requestData.organizationData.businessType);
      
      // Merge template with user data
      const enhancedOrgData = {
        ...requestData.organizationData,
        maxUsers: templateConfig.maxUsers,
        maxTeams: templateConfig.maxTeams,
        subscription: templateConfig.subscription,
        settings: {
          ...templateConfig.settings,
          ...requestData.organizationData.customFields
        }
      };
      
      // Create request
      const request = await prisma.organizationRequest.create({
        data: {
          requesterId,
          organizationData: enhancedOrgData,
          businessType: requestData.organizationData.businessType,
          businessJustification: requestData.businessJustification,
          expectedUsers: requestData.organizationData.expectedUsers,
          documents: requestData.documents || [],
          status: 'pending'
        }
      });
      
      // Send notification to Super Admins
      await this.notifyAdminsOfNewRequest(request.id);
      
      return {
        success: true,
        data: request,
        message: 'Organization request submitted successfully. You will be notified once reviewed.'
      };
      
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to create organization request', 500);
    }
  }
  
  // ============================================================================
  // CREATE MODIFICATION REQUEST (ORG ADMIN)
  // ============================================================================
  
  static async createModificationRequest(requesterId: string, organizationId: string, requestData: {
    organizationData: OrganizationRequestData;
    businessJustification: string;
    documents?: string[];
  }) {
    try {
      // Check if user is admin of this organization
      const userProfile = await prisma.userProfile.findUnique({
        where: { userId: requesterId }
      });
      
      if (!userProfile || userProfile.organizationId !== organizationId) {
        throw new AppError('You are not authorized to modify this organization', 403);
      }
      
      // Check for existing pending modification requests
      const existingRequest = await prisma.organizationRequest.findFirst({
        where: {
          requesterId,
          organizationId,
          requestType: 'modify',
          status: 'pending'
        }
      });
      
      if (existingRequest) {
        throw new AppError('You already have a pending modification request for this organization', 400);
      }
      
      // Get current organization data for comparison
      const currentOrg = await prisma.organization.findUnique({
        where: { id: organizationId }
      });
      
      if (!currentOrg) {
        throw new AppError('Organization not found', 404);
      }
      
      // Create modification request
      const request = await prisma.organizationRequest.create({
        data: {
          requesterId,
          organizationId,
          organizationData: requestData.organizationData as any,
          businessType: requestData.organizationData.businessType,
          requestType: 'modify',
          businessJustification: requestData.businessJustification,
          expectedUsers: requestData.organizationData.expectedUsers || currentOrg.maxUsers || 100,
          documents: requestData.documents || [],
          status: 'pending',
          verificationData: {
            originalData: {
              name: currentOrg.name,
              description: currentOrg.description,
              website: currentOrg.website,
              industry: currentOrg.industry,
              businessType: currentOrg.businessType,
              sizeCategory: currentOrg.sizeCategory,
              employeeCount: currentOrg.employeeCount,
              annualRevenue: currentOrg.annualRevenue?.toString(),
              address: currentOrg.address,
              city: currentOrg.city,
              country: currentOrg.country,
              phoneNumber: currentOrg.phoneNumber,
              email: currentOrg.email
            }
          }
        }
      });
      
      // Send notification to Super Admins
      await this.notifyAdminsOfModificationRequest(request.id, currentOrg.name);
      
      return {
        success: true,
        data: request,
        message: 'Organization modification request submitted successfully. Changes will be applied after Super Admin approval.'
      };
      
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to create modification request', 500);
    }
  }
  
  // ============================================================================
  // GET USER'S REQUESTS
  // ============================================================================
  
  static async getUserRequests(userId: string, options: {
    status?: RequestStatus;
    limit?: number;
    offset?: number;
  } = {}) {
    try {
      const { status, limit = 10, offset = 0 } = options;
      
      const whereClause: any = { requesterId: userId };
      if (status) whereClause.status = status;
      
      const [requests, total] = await Promise.all([
        prisma.organizationRequest.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset,
          include: {
            reviewer: {
              select: {
                userId: true,
                firstName: true,
                lastName: true,
                displayName: true
              }
            }
          }
        }),
        prisma.organizationRequest.count({ where: whereClause })
      ]);
      
      return {
        success: true,
        data: {
          requests,
          total,
          hasMore: offset + limit < total
        }
      };
      
    } catch (error) {
      throw new AppError('Failed to retrieve organization requests', 500);
    }
  }
  
  // ============================================================================
  // ADMIN: GET ALL PENDING REQUESTS
  // ============================================================================
  
  static async getAdminRequests(options: {
    status?: RequestStatus;
    businessType?: BusinessType;
    limit?: number;
    offset?: number;
    sortBy?: 'createdAt' | 'expectedUsers' | 'businessType';
    sortOrder?: 'asc' | 'desc';
  } = {}) {
    try {
      const { 
        status = 'pending', 
        businessType, 
        limit = 20, 
        offset = 0,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = options;
      
      const whereClause: any = {};
      if (status) whereClause.status = status;
      if (businessType) whereClause.businessType = businessType;
      
      const [requests, total] = await Promise.all([
        prisma.organizationRequest.findMany({
          where: whereClause,
          orderBy: { [sortBy]: sortOrder },
          take: limit,
          skip: offset,
          include: {
            requester: {
              select: {
                userId: true,
                firstName: true,
                lastName: true,
                displayName: true
              }
            },
            reviewer: {
              select: {
                userId: true,
                firstName: true,
                lastName: true,
                displayName: true
              }
            }
          }
        }),
        prisma.organizationRequest.count({ where: whereClause })
      ]);
      
      return {
        success: true,
        data: {
          requests,
          total,
          hasMore: offset + limit < total,
          summary: await this.getRequestsSummary()
        }
      };
      
    } catch (error) {
      throw new AppError('Failed to retrieve admin requests', 500);
    }
  }
  
  // ============================================================================
  // ADMIN: APPROVE REQUEST
  // ============================================================================
  
  static async approveRequest(requestId: string, reviewerId: string, options: {
    reviewNotes?: string;
    customizations?: Partial<OrganizationRequestData>;
  } = {}) {
    try {
      const request = await prisma.organizationRequest.findUnique({
        where: { id: requestId },
        include: { requester: true }
      });
      
      if (!request) {
        throw new AppError('Organization request not found', 404);
      }
      
      if (request.status !== 'pending') {
        throw new AppError('Request has already been processed', 400);
      }
      
      // Handle different request types
      const organizationData = {
        ...request.organizationData as any,
        ...options.customizations
      };
      
      let organization;
      
      if (request.requestType === 'modify') {
        // Update existing organization
        if (!request.organizationId) {
          throw new AppError('Organization ID required for modification requests', 400);
        }
        
        organization = await prisma.organization.update({
          where: { id: request.organizationId },
          data: {
            name: organizationData.name,
            description: organizationData.description,
            logo: organizationData.logo,
            businessType: organizationData.businessType,
            industry: organizationData.industry,
            sizeCategory: organizationData.sizeCategory,
            establishedYear: organizationData.establishedYear,
            employeeCount: organizationData.employeeCount,
            annualRevenue: organizationData.annualRevenue,
            website: organizationData.website,
            phoneNumber: organizationData.phoneNumber,
            email: organizationData.email,
            taxId: organizationData.taxId,
            address: organizationData.address,
            city: organizationData.city,
            state: organizationData.state,
            country: organizationData.country,
            postalCode: organizationData.postalCode,
            timezone: organizationData.timezone,
            businessHours: organizationData.businessHours || {},
            maxUsers: organizationData.maxUsers,
            maxTeams: organizationData.maxTeams,
            maxProjects: organizationData.maxProjects,
            subscription: organizationData.subscription,
            settings: organizationData.settings || {},
            customFields: organizationData.customFields || {},
            updatedAt: new Date()
          }
        });
      } else {
        // Create new organization
        organization = await prisma.organization.create({
          data: {
            name: organizationData.name,
            slug: organizationData.slug,
            description: organizationData.description,
            logo: organizationData.logo,
            businessType: organizationData.businessType,
            industry: organizationData.industry,
            sizeCategory: organizationData.sizeCategory,
            establishedYear: organizationData.establishedYear,
            employeeCount: organizationData.employeeCount,
            annualRevenue: organizationData.annualRevenue,
            website: organizationData.website,
            phoneNumber: organizationData.phoneNumber,
            email: organizationData.email,
            taxId: organizationData.taxId,
            address: organizationData.address,
            city: organizationData.city,
            state: organizationData.state,
            country: organizationData.country,
            postalCode: organizationData.postalCode,
            timezone: organizationData.timezone || 'UTC',
            businessHours: organizationData.businessHours || {},
            maxUsers: organizationData.maxUsers || 100,
            maxTeams: organizationData.maxTeams || 10,
            maxProjects: organizationData.maxProjects || 50,
            subscription: organizationData.subscription || 'free',
            settings: organizationData.settings || {},
            customFields: organizationData.customFields || {}
          }
        });
      }
      
      // Assign requester as Organization Admin (only for new organizations)
      if (request.requestType === 'new') {
        await this.assignOrganizationOwner(organization.id, request.requesterId);
      }
      
      // Update request status
      await prisma.organizationRequest.update({
        where: { id: requestId },
        data: {
          status: 'approved',
          reviewerId,
          reviewNotes: options.reviewNotes,
          reviewedAt: new Date()
        }
      });
      
      // Send approval notification
      await this.notifyRequesterOfApproval(
        request.requesterId, 
        organization,
        options.reviewNotes
      );
      
      return {
        success: true,
        data: {
          organization,
          request: await prisma.organizationRequest.findUnique({ where: { id: requestId } })
        },
        message: 'Organization request approved and organization created successfully'
      };
      
    } catch (error) {
      console.error('❌ Error in approveRequest:', error);
      if (error instanceof AppError) throw error;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new AppError(`Failed to approve organization request: ${errorMessage}`, 500);
    }
  }
  
  // ============================================================================
  // ADMIN: REJECT REQUEST
  // ============================================================================
  
  static async rejectRequest(requestId: string, reviewerId: string, options: {
    reviewNotes: string;
    rejectionReason: string;
  }) {
    try {
      const request = await prisma.organizationRequest.findUnique({
        where: { id: requestId },
        include: { requester: true }
      });
      
      if (!request) {
        throw new AppError('Organization request not found', 404);
      }
      
      if (request.status !== 'pending') {
        throw new AppError('Request has already been processed', 400);
      }
      
      // Update request status
      await prisma.organizationRequest.update({
        where: { id: requestId },
        data: {
          status: 'rejected',
          reviewerId,
          reviewNotes: options.reviewNotes,
          reviewedAt: new Date()
        }
      });
      
      // Send rejection notification
      await this.notifyRequesterOfRejection(
        request.requesterId,
        options.reviewNotes,
        options.rejectionReason
      );
      
      return {
        success: true,
        message: 'Organization request rejected successfully'
      };
      
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to reject organization request', 500);
    }
  }
  
  // ============================================================================
  // HELPER METHODS
  // ============================================================================
  
  private static async getBusinessTypeTemplate(businessType: BusinessType) {
    const templates = {
      small_business: {
        maxUsers: 50,
        maxTeams: 5,
        maxProjects: 25,
        subscription: 'basic',
        settings: {
          features: ['basic_user_management', 'simple_team_structure', 'file_storage_5gb']
        }
      },
      corporation: {
        maxUsers: 1000,
        maxTeams: 50,
        maxProjects: 200,
        subscription: 'premium',
        settings: {
          features: ['advanced_user_management', 'complex_hierarchy', 'sso_integration', 'file_storage_100gb']
        }
      },
      educational: {
        maxUsers: 5000,
        maxTeams: 100,
        maxProjects: 500,
        subscription: 'educational',
        settings: {          features: ['student_management', 'faculty_management', 'parent_portal', 'unlimited_storage']
        }
      },
      conglomerate: {
        maxUsers: -1, // unlimited
        maxTeams: -1, // unlimited
        maxProjects: -1, // unlimited
        subscription: 'enterprise',
        settings: {
          features: ['multi_org_management', 'subsidiary_management', 'enterprise_sso', 'white_label']
        }
      },
      nonprofit: {
        maxUsers: 200,
        maxTeams: 15,
        maxProjects: 50,
        subscription: 'nonprofit',
        settings: {
          features: ['donor_management', 'volunteer_coordination', 'grant_tracking']
        }
      },
      government: {
        maxUsers: 1000,
        maxTeams: 50,
        maxProjects: 100,
        subscription: 'government',
        settings: {
          features: ['compliance_tools', 'audit_trail', 'security_enhanced']
        }
      },
      startup: {
        maxUsers: 25,
        maxTeams: 3,
        maxProjects: 10,
        subscription: 'startup',
        settings: {
          features: ['basic_tools', 'file_storage_2gb', 'startup_resources']
        }
      },
      freelancer: {
        maxUsers: 5,
        maxTeams: 1,
        maxProjects: 5,
        subscription: 'freelancer',
        settings: {
          features: ['individual_tools', 'client_portal', 'file_storage_1gb']
        }
      }
    };
    
    return templates[businessType] || templates.small_business;
  }
  
  private static async assignOrganizationOwner(organizationId: string, userId: string) {
    // Update user profile with organization (makes user the owner)
    await prisma.userProfile.update({
      where: { userId },
      data: { organizationId }
    });
    
    // TODO: In the future, we can assign specific organization admin role
    // For now, organization ownership is managed through organizationId in user profile
    console.log(`✅ User ${userId} assigned as owner of organization ${organizationId}`);
  }
  
  private static async getRequestsSummary() {
    const summary = await prisma.organizationRequest.groupBy({
      by: ['status', 'businessType'],
      _count: { id: true }
    });
    
    return summary.reduce((acc: Record<string, Record<string, number>>, item: any) => {
      if (!acc[item.status]) acc[item.status] = {};
      acc[item.status][item.businessType] = item._count.id;
      return acc;
    }, {} as Record<string, Record<string, number>>);
  }
  
  // ============================================================================
  // NOTIFICATION METHODS (Placeholder - implement with your notification system)
  // ============================================================================
  
  private static async notifyAdminsOfNewRequest(requestId: string) {
    // TODO: Implement notification to Super Admins
    console.log(`New organization request ${requestId} requires admin review`);
  }
  
  private static async notifyRequesterOfApproval(userId: string, organization: any, notes?: string) {
    // TODO: Implement approval notification
    console.log(`Organization ${organization.name} approved for user ${userId}`, notes ? `Notes: ${notes}` : '');
  }
  
  private static async notifyRequesterOfRejection(userId: string, notes: string, reason: string) {
    // TODO: Implement rejection notification
    console.log(`Organization request rejected for user ${userId}: ${reason}. Notes: ${notes}`);
  }
  
  private static async notifyAdminsOfModificationRequest(requestId: string, organizationName: string) {
    // TODO: Implement notification to Super Admins about modification request
    console.log(`Organization modification request ${requestId} for "${organizationName}" requires Super Admin review`);
  }
}

export default OrganizationRequestService;