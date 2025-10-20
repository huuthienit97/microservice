# JSDoc Comments Template for User Service

## 📋 Overview

Template và examples cho JSDoc comments trong User Service.

## 🎯 Service Methods

### UserService Methods

#### createUserProfile

```typescript
/**
 * Create new user profile
 * 
 * @param data - User profile creation data
 * @param data.userId - Unique user ID từ Auth Service
 * @param data.firstName - User's first name (optional)
 * @param data.lastName - User's last name (optional)
 * @param data.organizationId - Organization ID (optional, uses default if invalid)
 * 
 * @returns Created user profile với organization details
 * 
 * @throws {Error} When profile already exists cho userId
 * 
 * @example
 * ```typescript
 * const profile = await UserService.createUserProfile({
 *   userId: 'user-123',
 *   firstName: 'John',
 *   lastName: 'Doe',
 *   organizationId: 'org-456'
 * });
 * ```
 */
static async createUserProfile(data: CreateUserProfileData): Promise<UserProfile>
```

#### assignRole

```typescript
/**
 * Assign role to user
 * 
 * @param data - Role assignment data
 * @param data.userId - ID của user nhận role
 * @param data.roleId - ID của role được assign
 * @param data.organizationId - Organization scope (optional, null = system-wide)
 * @param data.assignedBy - ID của user performing assignment
 * 
 * @returns UserRole object với role và organization details
 * 
 * @throws {Error} When user doesn't exist
 * @throws {Error} When role doesn't exist
 * 
 * @remarks
 * - Duplicate assignments return existing UserRole
 * - Updates user permission cache automatically
 * - Organization scope limits role to specific organization
 * 
 * @example
 * ```typescript
 * await UserService.assignRole({
 *   userId: 'user-123',
 *   roleId: 'role-456',
 *   organizationId: 'org-789',
 *   assignedBy: 'admin-user-id'
 * });
 * ```
 */
static async assignRole(data: AssignRoleData): Promise<UserRole>
```

#### getUserPermissions

```typescript
/**
 * Get all permissions for user từ all assigned roles
 * 
 * @param userId - User ID to get permissions for
 * 
 * @returns Array of unique permissions với resource, action, category
 * 
 * @remarks
 * - Aggregates permissions từ all active roles
 * - Removes duplicate permissions
 * - Only includes active permissions
 * - Used for authorization checks
 * 
 * @example
 * ```typescript
 * const permissions = await UserService.getUserPermissions('user-123');
 * // Returns: [
 * //   { name: 'users:read', resource: 'users', action: 'read' },
 * //   { name: 'teams:write', resource: 'teams', action: 'write' }
 * // ]
 * ```
 */
static async getUserPermissions(userId: string): Promise<Permission[]>
```

#### adminCreateOrganization

```typescript
/**
 * Create new organization (Super Admin only)
 * 
 * @param organizationData - Organization data
 * @param organizationData.name - Organization name
 * @param organizationData.slug - URL-friendly slug (must be unique)
 * @param organizationData.description - Organization description (optional)
 * @param organizationData.subscription - Subscription tier (default: 'free')
 * @param organizationData.settings - Organization settings JSON (optional)
 * 
 * @returns Created organization
 * 
 * @throws {Error} When slug already exists
 * 
 * @example
 * ```typescript
 * const org = await UserService.adminCreateOrganization({
 *   name: 'My Company',
 *   slug: 'my-company',
 *   description: 'My company description',
 *   subscription: 'premium',
 *   settings: { feature1: true }
 * });
 * ```
 */
static async adminCreateOrganization(organizationData: any): Promise<Organization>
```

## 🎮 Controller Methods

### UserController Methods

```typescript
/**
 * Create user profile endpoint
 * 
 * @param req - Express request với body: { userId, firstName, lastName, organizationId }
 * @param res - Express response
 * 
 * @returns 201 Created với profile data
 * @returns 400 Bad Request nếu validation fails
 * @returns 500 Internal Server Error nếu creation fails
 * 
 * @example
 * POST /api/profiles
 * Body: {
 *   "userId": "user-123",
 *   "firstName": "John",
 *   "lastName": "Doe"
 * }
 */
static async createUserProfile(req: Request, res: Response): Promise<void>
```

## 🛡️ Middleware Functions

### authenticateToken

```typescript
/**
 * JWT token authentication middleware
 * 
 * @description
 * Verifies JWT token từ Authorization header, fetches user profile và roles,
 * và attaches user object to request.
 * 
 * @middleware
 * 
 * @param req - Express request với Authorization: Bearer <token>
 * @param res - Express response
 * @param next - Next middleware function
 * 
 * @returns 401 Unauthorized if no token hoặc invalid token
 * @returns Calls next() if authentication successful
 * 
 * @remarks
 * - Verifies token with Auth Service
 * - Fetches user profile từ database
 * - Loads user roles và permissions
 * - Attaches req.user với user data
 * 
 * @example
 * ```typescript
 * router.get('/protected',
 *   authenticateToken,
 *   (req, res) => {
 *     // req.user available here
 *     res.json({ user: req.user });
 *   }
 * );
 * ```
 */
export const authenticateToken: RequestHandler
```

### requirePermission

```typescript
/**
 * Permission-based authorization middleware
 * 
 * @param permission - Required permission string (format: 'resource:action')
 * 
 * @returns Middleware function that checks if user has permission
 * 
 * @remarks
 * Supports wildcard permissions:
 * - '*' grants all permissions
 * - 'users:*' grants all user permissions
 * 
 * @example
 * ```typescript
 * router.delete('/users/:id',
 *   authenticateToken,
 *   requirePermission('users:delete'),
 *   UserController.deleteUser
 * );
 * ```
 */
export function requirePermission(permission: string): RequestHandler
```

## 📚 Type Definitions

### CreateUserProfileData

```typescript
/**
 * Data structure for creating user profile
 * 
 * @interface CreateUserProfileData
 * 
 * @property {string} userId - Unique user ID from Auth Service (required)
 * @property {string} [firstName] - User's first name (optional)
 * @property {string} [lastName] - User's last name (optional)
 * @property {string} [organizationId] - Organization ID (optional)
 * 
 * @example
 * ```typescript
 * const data: CreateUserProfileData = {
 *   userId: 'user-123',
 *   firstName: 'John',
 *   lastName: 'Doe',
 *   organizationId: 'org-456'
 * };
 * ```
 */
interface CreateUserProfileData {
  userId: string;
  firstName?: string;
  lastName?: string;
  organizationId?: string;
}
```

## 📋 Implementation Checklist

### For Each Service Method:

- [ ] Add description
- [ ] Document all parameters với @param
- [ ] Document return type với @returns
- [ ] Document errors với @throws
- [ ] Add @remarks for important notes
- [ ] Provide @example với realistic code
- [ ] Mention side effects (cache updates, etc.)

### For Each Controller:

- [ ] Document request parameters
- [ ] Document response format
- [ ] List possible HTTP status codes
- [ ] Provide curl example

### For Each Middleware:

- [ ] Explain purpose
- [ ] Document when it's used
- [ ] Show usage example
- [ ] Document behavior

## 🎯 Priority Order

1. **High Priority** (Public APIs):
   - UserService methods (60+ methods)
   - OrganizationRequestService methods
   - AuthServiceClient methods

2. **Medium Priority**:
   - Controller methods
   - Middleware functions

3. **Low Priority**:
   - Internal helpers
   - Utility functions

## 📝 Notes

- JSDoc comments help IDE autocomplete
- Improves developer experience
- Serves as inline documentation
- Can generate API documentation automatically

