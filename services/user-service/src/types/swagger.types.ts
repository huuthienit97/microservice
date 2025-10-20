// ============================================================================
// SWAGGER TYPE DEFINITIONS FOR USER SERVICE
// ============================================================================

/**
 * @swagger
 * components:
 *   schemas:
 *     UserProfile:
 *       type: object
 *       required:
 *         - id
 *         - userId
 *         - firstName
 *         - lastName
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Unique profile identifier
 *           example: "profile-123e4567-e89b-12d3-a456-426614174000"
 *         userId:
 *           type: string
 *           format: uuid
 *           description: Reference to user in Auth Service
 *           example: "user-123e4567-e89b-12d3-a456-426614174000"
 *         firstName:
 *           type: string
 *           minLength: 2
 *           maxLength: 50
 *           description: User first name
 *           example: "John"
 *         lastName:
 *           type: string
 *           minLength: 2
 *           maxLength: 50
 *           description: User last name
 *           example: "Doe"
 *         displayName:
 *           type: string
 *           maxLength: 100
 *           description: Display name (auto-generated from firstName + lastName)
 *           example: "John Doe"
 *           nullable: true
 *         bio:
 *           type: string
 *           maxLength: 500
 *           description: User biography
 *           example: "Senior Software Developer với 5+ năm kinh nghiệm"
 *           nullable: true
 *         phone:
 *           type: string
 *           maxLength: 20
 *           description: User phone number
 *           example: "0876677771"
 *           nullable: true
 *         dateOfBirth:
 *           type: string
 *           format: date
 *           description: User date of birth
 *           example: "1999-07-12"
 *           nullable: true
 *         address:
 *           type: string
 *           maxLength: 200
 *           description: User address
 *           example: "Q.12"
 *           nullable: true
 *         city:
 *           type: string
 *           maxLength: 100
 *           description: User city
 *           example: "Ho Chi Minh"
 *           nullable: true
 *         country:
 *           type: string
 *           maxLength: 100
 *           description: User country
 *           example: "VN"
 *           nullable: true
 *         timezone:
 *           type: string
 *           maxLength: 50
 *           description: User timezone
 *           example: "Asia/Ho_Chi_Minh"
 *           nullable: true
 *         language:
 *           type: string
 *           maxLength: 10
 *           description: User preferred language
 *           example: "vi"
 *           default: "en"
 *         preferences:
 *           type: object
 *           description: User preferences and settings
 *           example: {"theme": "dark", "notifications": true}
 *           default: {}
 *         avatar:
 *           type: string
 *           format: uri
 *           description: User avatar URL
 *           example: "https://example.com/avatars/john-doe.jpg"
 *           nullable: true
 *         organizationId:
 *           type: string
 *           format: uuid
 *           description: Organization the user belongs to
 *           example: "org-456e7890-e89b-12d3-a456-426614174001"
 *           nullable: true
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Profile creation timestamp
 *           example: "2024-01-15T10:30:00.000Z"
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: Profile last update timestamp
 *           example: "2024-01-15T10:30:00.000Z"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Role:
 *       type: object
 *       required:
 *         - id
 *         - name
 *         - slug
 *         - hierarchyLevel
 *         - scope
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Unique role identifier
 *           example: "role-123e4567-e89b-12d3-a456-426614174000"
 *         name:
 *           type: string
 *           maxLength: 100
 *           description: Role name
 *           example: "Manager"
 *         slug:
 *           type: string
 *           maxLength: 100
 *           description: Role slug (unique identifier)
 *           example: "manager"
 *         displayName:
 *           type: string
 *           maxLength: 100
 *           description: Human-readable role name
 *           example: "Team Manager"
 *           nullable: true
 *         description:
 *           type: string
 *           maxLength: 500
 *           description: Role description
 *           example: "Team management access với user oversight"
 *           nullable: true
 *         hierarchyLevel:
 *           type: integer
 *           minimum: 0
 *           maximum: 100
 *           description: Role hierarchy level (higher = more permissions)
 *           example: 70
 *         scope:
 *           type: string
 *           enum: [system, organization, team, user]
 *           description: Role scope level
 *           example: "team"
 *         isDefault:
 *           type: boolean
 *           description: Whether this is a default role
 *           example: false
 *         isActive:
 *           type: boolean
 *           description: Whether the role is active
 *           example: true
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Role creation timestamp
 *           example: "2024-01-15T10:30:00.000Z"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Permission:
 *       type: object
 *       required:
 *         - id
 *         - name
 *         - slug
 *         - resource
 *         - action
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Unique permission identifier
 *           example: "perm-123e4567-e89b-12d3-a456-426614174000"
 *         name:
 *           type: string
 *           maxLength: 100
 *           description: Permission name
 *           example: "Read User"
 *         slug:
 *           type: string
 *           maxLength: 100
 *           description: Permission slug (unique identifier)
 *           example: "user:read"
 *         description:
 *           type: string
 *           maxLength: 500
 *           description: Permission description
 *           example: "View user information và profiles"
 *           nullable: true
 *         resource:
 *           type: string
 *           maxLength: 50
 *           description: Resource type
 *           example: "user"
 *         action:
 *           type: string
 *           maxLength: 50
 *           description: Action type
 *           example: "read"
 *         isActive:
 *           type: boolean
 *           description: Whether the permission is active
 *           example: true
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Permission creation timestamp
 *           example: "2024-01-15T10:30:00.000Z"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Organization:
 *       type: object
 *       required:
 *         - id
 *         - name
 *         - slug
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Unique organization identifier
 *           example: "org-123e4567-e89b-12d3-a456-426614174000"
 *         name:
 *           type: string
 *           maxLength: 200
 *           description: Organization name
 *           example: "Demo Company"
 *         slug:
 *           type: string
 *           maxLength: 200
 *           description: Organization slug
 *           example: "demo-company"
 *         description:
 *           type: string
 *           maxLength: 1000
 *           description: Organization description
 *           example: "Demo organization for testing purposes"
 *           nullable: true
 *         subscription:
 *           type: string
 *           enum: [free, basic, premium, enterprise]
 *           description: Subscription plan
 *           example: "premium"
 *         isActive:
 *           type: boolean
 *           description: Whether the organization is active
 *           example: true
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Organization creation timestamp
 *           example: "2024-01-15T10:30:00.000Z"
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: Organization last update timestamp
 *           example: "2024-01-15T10:30:00.000Z"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     CreateUserProfileRequest:
 *       type: object
 *       required:
 *         - userId
 *         - firstName
 *         - lastName
 *       properties:
 *         userId:
 *           type: string
 *           format: uuid
 *           description: User ID từ Auth Service
 *           example: "user-123e4567-e89b-12d3-a456-426614174000"
 *         firstName:
 *           type: string
 *           minLength: 2
 *           maxLength: 50
 *           description: User first name
 *           example: "John"
 *         lastName:
 *           type: string
 *           minLength: 2
 *           maxLength: 50
 *           description: User last name
 *           example: "Doe"
 *         organizationId:
 *           type: string
 *           format: uuid
 *           description: Organization ID (optional)
 *           example: "org-456e7890-e89b-12d3-a456-426614174001"
 *           nullable: true
 *         bio:
 *           type: string
 *           maxLength: 500
 *           description: User biography (optional)
 *           example: "Software Developer"
 *           nullable: true
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     UpdateUserProfileRequest:
 *       type: object
 *       properties:
 *         firstName:
 *           type: string
 *           minLength: 2
 *           maxLength: 50
 *           description: User first name
 *           example: "John"
 *         lastName:
 *           type: string
 *           minLength: 2
 *           maxLength: 50
 *           description: User last name
 *           example: "Doe"
 *         displayName:
 *           type: string
 *           maxLength: 100
 *           description: Display name
 *           example: "John D."
 *         bio:
 *           type: string
 *           maxLength: 500
 *           description: User biography
 *           example: "Senior Software Developer với 5+ năm kinh nghiệm"
 *         avatar:
 *           type: string
 *           format: uri
 *           description: Avatar URL
 *           example: "https://example.com/avatars/john-doe.jpg"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     AssignRoleRequest:
 *       type: object
 *       required:
 *         - userId
 *         - roleId
 *         - organizationId
 *       properties:
 *         userId:
 *           type: string
 *           format: uuid
 *           description: User ID
 *           example: "user-123e4567-e89b-12d3-a456-426614174000"
 *         roleId:
 *           type: string
 *           format: uuid
 *           description: Role ID to assign
 *           example: "role-456e7890-e89b-12d3-a456-426614174001"
 *         organizationId:
 *           type: string
 *           format: uuid
 *           description: Organization context
 *           example: "org-789e1234-e89b-12d3-a456-426614174002"
 *         teamId:
 *           type: string
 *           format: uuid
 *           description: Team context (optional)
 *           example: "team-abc1234-e89b-12d3-a456-426614174003"
 *           nullable: true
 *         assignedBy:
 *           type: string
 *           format: uuid
 *           description: Who assigned the role
 *           example: "admin-def5678-e89b-12d3-a456-426614174004"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     UserRoleResponse:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: User role assignment ID
 *           example: "userrole-123e4567-e89b-12d3-a456-426614174000"
 *         role:
 *           $ref: '#/components/schemas/Role'
 *         permissions:
 *           type: array
 *           items:
 *             type: string
 *           description: List of permission slugs
 *           example: ["user:read", "user:write", "role:read"]
 *         context:
 *           type: object
 *           properties:
 *             organizationId:
 *               type: string
 *               format: uuid
 *               example: "org-789e1234-e89b-12d3-a456-426614174002"
 *             teamId:
 *               type: string
 *               format: uuid
 *               example: "team-abc1234-e89b-12d3-a456-426614174003"
 *               nullable: true
 *         assignedAt:
 *           type: string
 *           format: date-time
 *           description: When the role was assigned
 *           example: "2024-01-15T10:30:00.000Z"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     SuccessResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           description: Response data (varies by endpoint)
 *         message:
 *           type: string
 *           example: "Operation completed successfully"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: object
 *           properties:
 *             code:
 *               type: string
 *               description: Error code
 *               enum: [VALIDATION_ERROR, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, CONFLICT, INTERNAL_ERROR]
 *               example: "VALIDATION_ERROR"
 *             message:
 *               type: string
 *               description: Human-readable error message
 *               example: "Invalid input data"
 *             details:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   field:
 *                     type: string
 *                     example: "userId"
 *                   message:
 *                     type: string
 *                     example: "Invalid UUID format"
 *               description: Detailed validation errors
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     HealthResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             service:
 *               type: string
 *               example: "user-service"
 *             status:
 *               type: string
 *               enum: [healthy, unhealthy, degraded]
 *               example: "healthy"
 *             timestamp:
 *               type: string
 *               format: date-time
 *               example: "2024-01-15T10:30:00.000Z"
 *             version:
 *               type: string
 *               example: "1.0.0"
 *             uptime:
 *               type: number
 *               description: Service uptime in seconds
 *               example: 3600
 *             database:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   enum: [connected, disconnected, error]
 *                   example: "connected"
 *                 responseTime:
 *                   type: number
 *                   description: Database response time in milliseconds
 *                   example: 25
 *                 name:
 *                   type: string
 *                   example: "usersdb"
 *             rbacInfo:
 *               type: object
 *               properties:
 *                 roles:
 *                   type: number
 *                   example: 4
 *                 permissions:
 *                   type: number
 *                   example: 5
 *                 roleMappings:
 *                   type: number
 *                   example: 9
 */

// Export TypeScript interfaces for use in controllers
export interface CreateUserProfileRequestBody {
  userId: string;
  firstName: string;
  lastName: string;
  organizationId?: string;
  bio?: string;
}

export interface UpdateUserProfileRequestBody {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  bio?: string;
  avatar?: string;
}

export interface AssignRoleRequestBody {
  userId: string;
  roleId: string;
  organizationId: string;
  teamId?: string;
  assignedBy?: string;
} 