// ============================================================================
// SWAGGER TYPE DEFINITIONS FOR AUTH SERVICE
// ============================================================================

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       required:
 *         - id
 *         - email
 *         - firstName
 *         - lastName
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Unique user identifier
 *           example: "123e4567-e89b-12d3-a456-426614174000"
 *         email:
 *           type: string
 *           format: email
 *           description: User email address (unique)
 *           example: "john.doe@example.com"
 *         username:
 *           type: string
 *           description: Username generated from email (unique)
 *           example: "john.doe"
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
 *           description: Organization the user belongs to
 *           example: "456e7890-e89b-12d3-a456-426614174001"
 *           nullable: true
 *         isActive:
 *           type: boolean
 *           description: Whether the user account is active
 *           example: true
 *         isVerified:
 *           type: boolean
 *           description: Whether the user email is verified
 *           example: true
 *         lastLoginAt:
 *           type: string
 *           format: date-time
 *           description: Last login timestamp
 *           example: "2024-01-15T14:30:00.000Z"
 *           nullable: true
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: User creation timestamp
 *           example: "2024-01-15T10:30:00.000Z"
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: User last update timestamp
 *           example: "2024-01-15T10:30:00.000Z"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     RegisterRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *         - firstName
 *         - lastName
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           description: User email address (must be unique)
 *           example: "john.doe@example.com"
 *         password:
 *           type: string
 *           minLength: 8
 *           maxLength: 128
 *           pattern: "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)"
 *           description: User password - minimum 8 characters with at least one lowercase letter, one uppercase letter, and one number
 *           example: "securePassword123"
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
 *         organizationName:
 *           type: string
 *           minLength: 2
 *           maxLength: 100
 *           description: Organization name (optional, will create new organization if provided)
 *           example: "My Company"
 *           nullable: true
 *       additionalProperties: false
 *       example:
 *         email: "john.doe@example.com"
 *         password: "securePassword123"
 *         firstName: "John"
 *         lastName: "Doe"
 *         organizationName: "My Company"
 *       x-notes: |
 *         🔑 **Authentication Notes:**
 *         - Username is automatically generated from email (part before @)
 *         - Password must contain: lowercase, uppercase, and number (minimum 8 characters)
 *         - Special characters are NOT required
 *         - Email must be unique across the system
 *         - Organization will be created if organizationName is provided
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     LoginRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           description: User email address
 *           example: "john.doe@example.com"
 *         password:
 *           type: string
 *           description: User password
 *           example: "securePassword123"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     RefreshTokenRequest:
 *       type: object
 *       required:
 *         - refreshToken
 *       properties:
 *         refreshToken:
 *           type: string
 *           description: Valid refresh token từ login response
 *           example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     LogoutRequest:
 *       type: object
 *       properties:
 *         refreshToken:
 *           type: string
 *           description: Refresh token to invalidate (optional)
 *           example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     TokenPair:
 *       type: object
 *       properties:
 *         accessToken:
 *           type: string
 *           description: JWT access token (expires in 15 minutes)
 *           example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
 *         refreshToken:
 *           type: string
 *           description: JWT refresh token (expires in 7 days)
 *           example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
 *         expiresIn:
 *           type: number
 *           description: Access token expiration time in seconds
 *           example: 900
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     AuthResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           description: Request success status
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             user:
 *               $ref: '#/components/schemas/User'
 *             tokens:
 *               $ref: '#/components/schemas/TokenPair'
 *             profile:
 *               type: object
 *               description: User profile từ User Service
 *               nullable: true
 *               properties:
 *                 id:
 *                   type: string
 *                 displayName:
 *                   type: string
 *                 bio:
 *                   type: string
 *                 avatar:
 *                   type: string
 *         message:
 *           type: string
 *           description: Response message
 *           example: "User registered successfully"
 *       example:
 *         success: true
 *         data:
 *           user:
 *             id: "cmcon52pc00009azr1ic2i88z"
 *             email: "john.doe@example.com"
 *             username: "john.doe"
 *             firstName: "John"
 *             lastName: "Doe"
 *             organizationId: null
 *             isActive: true
 *             isVerified: false
 *             lastLoginAt: null
 *             createdAt: "2025-07-04T09:57:34.321Z"
 *             updatedAt: "2025-07-04T09:57:34.321Z"
 *           tokens:
 *             accessToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *             refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *             expiresIn: 900
 *           profile: null
 *         message: "User registered successfully"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     TokenRefreshResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           $ref: '#/components/schemas/TokenPair'
 *         message:
 *           type: string
 *           example: "Token refreshed successfully"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     CurrentUserResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             user:
 *               $ref: '#/components/schemas/User'
 *             profile:
 *               type: object
 *               description: Extended user profile từ User Service
 *               nullable: true
 *               properties:
 *                 id:
 *                   type: string
 *                 displayName:
 *                   type: string
 *                 bio:
 *                   type: string
 *                 avatar:
 *                   type: string
 *                 organizationId:
 *                   type: string
 *             roles:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   roleId:
 *                     type: string
 *                   roleName:
 *                     type: string
 *                   permissions:
 *                     type: array
 *                     items:
 *                       type: string
 *               description: User roles và permissions từ User Service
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
 *                     example: "email"
 *                   message:
 *                     type: string
 *                     example: "Invalid email format"
 *               description: Detailed validation errors
 *       examples:
 *         ValidationError:
 *           summary: Validation error example
 *           value:
 *             success: false
 *             error:
 *               code: "VALIDATION_ERROR"
 *               message: "Validation failed"
 *               details:
 *                 - field: "email"
 *                   message: "Valid email is required"
 *                 - field: "password"
 *                   message: "Password must be at least 8 characters with lowercase, uppercase, and number"
 *         ConflictError:
 *           summary: User already exists
 *           value:
 *             success: false
 *             error:
 *               code: "CONFLICT"
 *               message: "User with this email already exists"
 *         UnauthorizedError:
 *           summary: Invalid credentials
 *           value:
 *             success: false
 *             error:
 *               code: "UNAUTHORIZED"
 *               message: "Invalid email or password"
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
 *               example: "auth-service"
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
 *                   example: "auth-services"
 *             userService:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   enum: [connected, disconnected, error]
 *                   example: "connected"
 *                 responseTime:
 *                   type: number
 *                   description: User Service response time in milliseconds
 *                   example: 45
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ChangeEmailRequest:
 *       type: object
 *       required:
 *         - newEmail
 *         - password
 *       properties:
 *         newEmail:
 *           type: string
 *           format: email
 *           description: New email address to change to
 *           example: "newemail@example.com"
 *         password:
 *           type: string
 *           description: Current password for verification
 *           example: "currentPassword123"
 *       additionalProperties: false
 *       example:
 *         newEmail: "newemail@example.com"
 *         password: "currentPassword123"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ChangeEmailResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             user:
 *               $ref: '#/components/schemas/User'
 *         message:
 *           type: string
 *           example: "Email updated successfully"
 *       example:
 *         success: true
 *         data:
 *           user:
 *             id: "cmcon52pc00009azr1ic2i88z"
 *             email: "newemail@example.com"
 *             username: "newemail"
 *             firstName: "John"
 *             lastName: "Doe"
 *             isActive: true
 *             isVerified: false
 *             createdAt: "2025-07-04T09:57:34.321Z"
 *             updatedAt: "2025-07-04T10:15:22.123Z"
 *         message: "Email updated successfully"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ChangePasswordRequest:
 *       type: object
 *       required:
 *         - currentPassword
 *         - newPassword
 *         - confirmPassword
 *       properties:
 *         currentPassword:
 *           type: string
 *           description: Current password for verification
 *           example: "currentPassword123"
 *         newPassword:
 *           type: string
 *           minLength: 8
 *           pattern: "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)"
 *           description: New password - minimum 8 characters with at least one lowercase letter, one uppercase letter, and one number
 *           example: "newSecurePassword456"
 *         confirmPassword:
 *           type: string
 *           description: Confirmation of new password (must match newPassword)
 *           example: "newSecurePassword456"
 *       additionalProperties: false
 *       example:
 *         currentPassword: "currentPassword123"
 *         newPassword: "newSecurePassword456"
 *         confirmPassword: "newSecurePassword456"
 *       x-notes: |
 *         🔑 **Security Notes:**
 *         - Current password is required for verification
 *         - New password must be different from current password
 *         - All refresh tokens will be invalidated after password change
 *         - User will need to login again with new password
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ChangePasswordResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             message:
 *               type: string
 *               example: "Password updated successfully. Please login again with your new password."
 *         message:
 *           type: string
 *           example: "Password updated successfully"
 *       example:
 *         success: true
 *         data:
 *           message: "Password updated successfully. Please login again with your new password."
 *         message: "Password updated successfully"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     SendVerificationResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             message:
 *               type: string
 *               example: "Verification email sent successfully"
 *         message:
 *           type: string
 *           example: "Email verification sent"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     VerifyEmailRequest:
 *       type: object
 *       required:
 *         - token
 *       properties:
 *         token:
 *           type: string
 *           description: Email verification token from email
 *           example: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6"
 *       additionalProperties: false
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     VerifyEmailResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             user:
 *               $ref: '#/components/schemas/User'
 *         message:
 *           type: string
 *           example: "Email verified successfully"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ResendVerificationRequest:
 *       type: object
 *       required:
 *         - email
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           description: Email address to resend verification
 *           example: "user@example.com"
 *       additionalProperties: false
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ResendVerificationResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             message:
 *               type: string
 *               example: "Verification email resent successfully"
 *         message:
 *           type: string
 *           example: "Email verification resent"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ForgotPasswordRequest:
 *       type: object
 *       required:
 *         - email
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           description: Email address to send password reset
 *           example: "user@example.com"
 *       additionalProperties: false
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ForgotPasswordResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             message:
 *               type: string
 *               example: "If the email exists, a password reset link has been sent"
 *         message:
 *           type: string
 *           example: "Password reset email sent"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ResetPasswordRequest:
 *       type: object
 *       required:
 *         - token
 *         - newPassword
 *       properties:
 *         token:
 *           type: string
 *           description: Password reset token from email
 *           example: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6"
 *         newPassword:
 *           type: string
 *           minLength: 8
 *           pattern: "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)"
 *           description: New password - minimum 8 characters with at least one lowercase letter, one uppercase letter, and one number
 *           example: "newSecurePassword456"
 *       additionalProperties: false
 *       x-notes: |
 *         🔑 **Security Notes:**
 *         - Reset token is valid for 1 hour only
 *         - All refresh tokens will be invalidated after password reset
 *         - User will need to login again with new password
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ResetPasswordResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             message:
 *               type: string
 *               example: "Password reset successfully. Please login with your new password."
 *         message:
 *           type: string
 *           example: "Password reset successfully"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     VerifyResetTokenResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             isValid:
 *               type: boolean
 *               description: Whether the reset token is valid
 *               example: true
 *             email:
 *               type: string
 *               format: email
 *               description: Email associated with the token (only if valid)
 *               example: "user@example.com"
 *         message:
 *           type: string
 *           example: "Token is valid"
 *       examples:
 *         ValidToken:
 *           summary: Valid reset token
 *           value:
 *             success: true
 *             data:
 *               isValid: true
 *               email: "user@example.com"
 *             message: "Token is valid"
 *         InvalidToken:
 *           summary: Invalid or expired reset token
 *           value:
 *             success: true
 *             data:
 *               isValid: false
 *             message: "Token is invalid or expired"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     SessionInfo:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: Session ID
 *           example: "ckxxx1234567890"
 *         tokenId:
 *           type: string
 *           description: Truncated token ID for security
 *           example: "a1b2c3d4..."
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Session creation time
 *           example: "2024-01-15T10:30:00Z"
 *         expiresAt:
 *           type: string
 *           format: date-time
 *           description: Session expiration time
 *           example: "2024-01-22T10:30:00Z"
 *         lastUsedAt:
 *           type: string
 *           format: date-time
 *           description: Last time session was used
 *           example: "2024-01-16T14:20:00Z"
 *         userAgent:
 *           type: string
 *           description: User agent string
 *           example: "Web Browser"
 *         ipAddress:
 *           type: string
 *           description: IP address
 *           example: "Unknown Location"
 *         isCurrent:
 *           type: boolean
 *           description: Whether this is the current session
 *           example: false
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     GetSessionsResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             sessions:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/SessionInfo'
 *         message:
 *           type: string
 *           example: "Sessions retrieved successfully"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     RevokeSessionResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             message:
 *               type: string
 *               example: "Session revoked successfully"
 *         message:
 *           type: string
 *           example: "Session revoked successfully"
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     RevokeAllSessionsRequest:
 *       type: object
 *       properties:
 *         refreshToken:
 *           type: string
 *           description: Current refresh token to preserve (optional)
 *           example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *       additionalProperties: false
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     RevokeAllSessionsResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             message:
 *               type: string
 *               example: "Successfully revoked 3 session(s)"
 *             revokedCount:
 *               type: integer
 *               description: Number of sessions that were revoked
 *               example: 3
 *         message:
 *           type: string
 *           example: "All sessions revoked successfully"
 */

// Export TypeScript interfaces for use in controllers
export interface RegisterRequestBody {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  organizationName?: string;
}

export interface LoginRequestBody {
  email: string;
  password: string;
}

export interface RefreshTokenRequestBody {
  refreshToken: string;
}

export interface LogoutRequestBody {
  refreshToken?: string;
}

export interface ChangeEmailRequestBody {
  newEmail: string;
  password: string;
}

export interface ChangePasswordRequestBody {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface VerifyEmailRequestBody {
  token: string;
}

export interface ResendVerificationRequestBody {
  email: string;
}

export interface ForgotPasswordRequestBody {
  email: string;
}

export interface ResetPasswordRequestBody {
  token: string;
  newPassword: string;
}

export interface RevokeAllSessionsRequestBody {
  refreshToken?: string;
} 