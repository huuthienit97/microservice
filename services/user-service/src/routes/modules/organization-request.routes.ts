import { Router } from 'express';
import OrganizationRequestService from '../../services/organization-request.service';
import { authenticateToken } from '../../middleware/auth.middleware';
import { requirePermission } from '../../middleware/permission.middleware';

const router = Router();

// ============================================================================
// ORGANIZATION REQUEST ROUTES - APPROVAL WORKFLOW
// ============================================================================

/**
 * @swagger
 * components:
 *   schemas:
 *     OrganizationRequestData:
 *       type: object
 *       required:
 *         - name
 *         - slug
 *         - businessType
 *         - industry
 *         - sizeCategory
 *         - expectedUsers
 *       properties:
 *         name:
 *           type: string
 *           description: Organization name
 *         slug:
 *           type: string
 *           description: URL-friendly organization identifier
 *         description:
 *           type: string
 *         businessType:
 *           type: string
 *           enum: [small_business, corporation, conglomerate, educational, nonprofit, government, startup, freelancer]
 *         industry:
 *           type: string
 *         sizeCategory:
 *           type: string
 *           enum: [startup, small, medium, large, enterprise]
 *         establishedYear:
 *           type: integer
 *         employeeCount:
 *           type: integer
 *         expectedUsers:
 *           type: integer
 *         website:
 *           type: string
 *         email:
 *           type: string
 *         phoneNumber:
 *           type: string
 *         address:
 *           type: string
 *         city:
 *           type: string
 *         country:
 *           type: string
 */

/**
 * @swagger
 * /organization-requests:
 *   post:
 *     summary: Submit organization creation request
 *     description: Users can request to create a new organization that requires admin approval
 *     tags: [Organization Requests]
 *     security: [bearerAuth: []]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - organizationData
 *               - businessJustification
 *             properties:
 *               organizationData:
 *                 $ref: '#/components/schemas/OrganizationRequestData'
 *               businessJustification:
 *                 type: string
 *                 description: Business justification for creating the organization
 *               documents:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: URLs to supporting documents
 *     responses:
 *       201:
 *         description: Organization request submitted successfully
 *       400:
 *         description: Invalid request data or duplicate slug
 *       401:
 *         description: Unauthorized
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;
    const result = await OrganizationRequestService.createRequest(userId, req.body);
    res.status(201).json(result);
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /organization-requests:
 *   get:
 *     summary: Get user's organization requests
 *     description: Retrieve all organization requests submitted by the current user
 *     tags: [Organization Requests]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected, needs_info]
 *         description: Filter by request status
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of requests to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Number of requests to skip
 *     responses:
 *       200:
 *         description: User's organization requests retrieved successfully
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { status, limit, offset } = req.query;
    
    const result = await OrganizationRequestService.getUserRequests(userId, {
      status: status as any,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined
    });
    
    res.json(result);
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /organization-requests/{id}:
 *   get:
 *     summary: Get organization request details
 *     description: Get details of a specific organization request
 *     tags: [Organization Requests]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Request ID
 *     responses:
 *       200:
 *         description: Request details retrieved successfully
 *       404:
 *         description: Request not found
 */
router.get('/:id', authenticateToken, async (_req, res) => {
  try {
    // Implementation for getting specific request
    // This would need to be added to the service
    res.json({ success: true, message: 'Feature to be implemented' });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================================
// ORGANIZATION MODIFICATION REQUESTS
// ============================================================================

/**
 * @swagger
 * /organization-requests/modify/{organizationId}:
 *   post:
 *     summary: Create organization modification request
 *     description: Organization admins can request modifications to their organization details
 *     tags: [Organization Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the organization to modify
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - organizationData
 *               - businessJustification
 *             properties:
 *               organizationData:
 *                 $ref: '#/components/schemas/OrganizationRequestData'
 *               businessJustification:
 *                 type: string
 *                 description: Reason for the modification request
 *               documents:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Supporting documents (optional)
 *     responses:
 *       201:
 *         description: Modification request created successfully
 *       400:
 *         description: Invalid request or already has pending request
 *       403:
 *         description: Not authorized to modify this organization
 *       404:
 *         description: Organization not found
 */
router.post('/modify/:organizationId', authenticateToken, async (req, res) => {
  try {
    const { organizationId } = req.params;
    const userId = req.user!.id;
    const { organizationData, businessJustification, documents } = req.body;

    const result = await OrganizationRequestService.createModificationRequest(userId, organizationId, {
      organizationData,
      businessJustification,
      documents
    });

    res.status(201).json(result);
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================================================
// ADMIN ROUTES FOR REQUEST MANAGEMENT
// ============================================================================

/**
 * @swagger
 * /admin/organization-requests:
 *   get:
 *     summary: Get all organization requests (Admin only)
 *     description: Super Admins can view all organization requests for review
 *     tags: [Admin - Organization Requests]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected, needs_info]
 *           default: pending
 *         description: Filter by request status
 *       - in: query
 *         name: businessType
 *         schema:
 *           type: string
 *           enum: [small_business, corporation, conglomerate, educational, nonprofit, government, startup, freelancer]
 *         description: Filter by business type
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of requests to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Number of requests to skip
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, expectedUsers, businessType]
 *           default: createdAt
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: Organization requests retrieved successfully
 *       403:
 *         description: Access denied - Super Admin required
 */
router.get('/admin', 
  authenticateToken, 
  requirePermission('organizations:write'), 
  async (req, res) => {
    try {
      const {
        status,
        businessType,
        limit,
        offset,
        sortBy,
        sortOrder
      } = req.query;
      
      const result = await OrganizationRequestService.getAdminRequests({
        status: status as any,
        businessType: businessType as any,
        limit: limit ? parseInt(limit as string) : undefined,
        offset: offset ? parseInt(offset as string) : undefined,
        sortBy: sortBy as any,
        sortOrder: sortOrder as any
      });
      
      res.json(result);
    } catch (error: any) {
      res.status(error.statusCode || 500).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @swagger
 * /admin/organization-requests/{id}/approve:
 *   put:
 *     summary: Approve organization request (Super Admin only)
 *     description: Approve a pending organization request and create the organization
 *     tags: [Admin - Organization Requests]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Request ID
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reviewNotes:
 *                 type: string
 *                 description: Admin review notes
 *               customizations:
 *                 type: object
 *                 description: Any customizations to the original request
 *     responses:
 *       200:
 *         description: Request approved and organization created successfully
 *       400:
 *         description: Request already processed or invalid
 *       403:
 *         description: Access denied - Super Admin required
 *       404:
 *         description: Request not found
 */
router.put('/:id/approve',
  authenticateToken,
  requirePermission('organizations:write'),
  async (req, res) => {
    try {
      const { id } = req.params;
      const reviewerId = req.user!.id;
      const { reviewNotes, customizations } = req.body;
      
      const result = await OrganizationRequestService.approveRequest(id, reviewerId, {
        reviewNotes,
        customizations
      });
      
      res.json(result);
    } catch (error: any) {
      res.status(error.statusCode || 500).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @swagger
 * /admin/organization-requests/{id}/reject:
 *   put:
 *     summary: Reject organization request (Super Admin only)
 *     description: Reject a pending organization request with reason
 *     tags: [Admin - Organization Requests]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - reviewNotes
 *               - rejectionReason
 *             properties:
 *               reviewNotes:
 *                 type: string
 *                 description: Detailed review notes
 *               rejectionReason:
 *                 type: string
 *                 description: Reason for rejection
 *     responses:
 *       200:
 *         description: Request rejected successfully
 *       400:
 *         description: Request already processed or invalid data
 *       403:
 *         description: Access denied - Super Admin required
 *       404:
 *         description: Request not found
 */
router.put('/:id/reject',
  authenticateToken,
  requirePermission('organizations:write'),
  async (req, res): Promise<any> => {
    try {
      const { id } = req.params;
      const reviewerId = req.user!.id;
      const { reviewNotes, rejectionReason } = req.body;
      
      if (!reviewNotes || !rejectionReason) {
        return res.status(400).json({
          success: false,
          error: 'Review notes and rejection reason are required'
        });
      }
      
      const result = await OrganizationRequestService.rejectRequest(id, reviewerId, {
        reviewNotes,
        rejectionReason
      });
      
      res.json(result);
    } catch (error: any) {
      res.status(error.statusCode || 500).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @swagger
 * /admin/organization-requests/{id}/request-info:
 *   put:
 *     summary: Request additional information (Super Admin only)
 *     description: Request more information from the requester
 *     tags: [Admin - Organization Requests]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - reviewNotes
 *               - requestedInfo
 *             properties:
 *               reviewNotes:
 *                 type: string
 *                 description: What additional information is needed
 *               requestedInfo:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: List of specific information requested
 *     responses:
 *       200:
 *         description: Additional information requested successfully
 *       400:
 *         description: Request already processed or invalid data
 *       403:
 *         description: Access denied - Super Admin required
 *       404:
 *         description: Request not found
 */
router.put('/:id/request-info',
  authenticateToken,
  requirePermission('organizations:write'),
  async (req, res): Promise<any> => {
    try {
      const { reviewNotes, requestedInfo } = req.body;
      
      if (!reviewNotes || !requestedInfo) {
        return res.status(400).json({
          success: false,
          error: 'Review notes and requested information are required'
        });
      }
      
      // Implementation for requesting additional info
      // This would need to be added to the service
      res.json({ 
        success: true, 
        message: 'Additional information requested - feature to be implemented' 
      });
    } catch (error: any) {
      res.status(error.statusCode || 500).json({
        success: false,
        error: error.message
      });
    }
  }
);

/**
 * @swagger
 * /business-types:
 *   get:
 *     summary: Get available business types and their configurations
 *     description: Get list of supported business types with their default configurations
 *     tags: [Organization Configuration]
 *     responses:
 *       200:
 *         description: Business types retrieved successfully
 */
router.get('/business-types', async (_req, res) => {
  try {
    const businessTypes = {
      small_business: {
        displayName: 'Small Business',
        description: 'Small businesses and local companies',
        maxUsers: 50,
        maxTeams: 5,
        features: ['basic_user_management', 'simple_team_structure', 'file_storage_5gb']
      },
      corporation: {
        displayName: 'Corporation',
        description: 'Large corporations and enterprises',
        maxUsers: 1000,
        maxTeams: 50,
        features: ['advanced_user_management', 'complex_hierarchy', 'sso_integration']
      },
      educational: {
        displayName: 'Educational Institution',
        description: 'Schools, universities, and educational organizations',
        maxUsers: 5000,
        maxTeams: 100,
        features: ['student_management', 'faculty_management', 'parent_portal']
      },
      conglomerate: {
        displayName: 'Conglomerate',
        description: 'Large business groups with multiple subsidiaries',
        maxUsers: 'unlimited',
        maxTeams: 'unlimited',
        features: ['multi_org_management', 'subsidiary_management', 'enterprise_sso']
      },
      nonprofit: {
        displayName: 'Non-Profit Organization',
        description: 'Non-profit organizations and charities',
        maxUsers: 200,
        maxTeams: 15,
        features: ['donor_management', 'volunteer_coordination', 'grant_tracking']
      },
      government: {
        displayName: 'Government Agency',
        description: 'Government departments and public sector',
        maxUsers: 1000,
        maxTeams: 50,
        features: ['compliance_tools', 'audit_trail', 'security_enhanced']
      },
      startup: {
        displayName: 'Startup',
        description: 'Early-stage startups and new ventures',
        maxUsers: 25,
        maxTeams: 3,
        features: ['basic_tools', 'startup_resources', 'file_storage_2gb']
      },
      freelancer: {
        displayName: 'Freelancer/Individual',
        description: 'Individual freelancers and consultants',
        maxUsers: 5,
        maxTeams: 1,
        features: ['individual_tools', 'client_portal', 'file_storage_1gb']
      }
    };
    
    res.json({
      success: true,
      data: businessTypes
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;