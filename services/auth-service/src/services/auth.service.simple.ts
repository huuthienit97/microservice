// ============================================================================
// SIMPLIFIED AUTHENTICATION SERVICE - With Inter-Service Communication
// ============================================================================

import { PrismaClient } from '../../prisma/generated/client';
import { 
  User, 
  LoginRequest, 
  RegisterRequest, 
  AuthTokens, 
  JWTPayload,
  ApiResponse,
  ErrorUtils,
  JWTUtils,
  PasswordUtils,
  ValidationUtils,
  StringUtils,
  DateUtils
} from '@microservice/shared';
import { config, authConfig } from '../config';
import { UserServiceClient } from './user-service.client';
import { emailService } from './email.service';
import { GoogleOAuthService, GoogleProfile } from './google-oauth.service';
import crypto from 'crypto';

export class AuthService {
  private prisma: PrismaClient;
  private userServiceClient: UserServiceClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
    this.userServiceClient = new UserServiceClient();
  }

  // ============================================================================
  // CORE AUTHENTICATION METHODS
  // ============================================================================

  async register(data: RegisterRequest): Promise<ApiResponse<{ user: User; tokens: AuthTokens }>> {
    try {
      // Validate input
      const validationErrors = this.validateRegistrationData(data);
      if (validationErrors.length > 0) {
        return {
          success: false,
          error: ErrorUtils.createApiError('VALIDATION_ERROR', 'Invalid registration data', validationErrors)
        };
      }

      // Check if user already exists
      const existingUser = await this.prisma.user.findFirst({
        where: {
          OR: [
            { email: data.email },
            { username: data.username }
          ]
        }
      });

      if (existingUser) {
        return {
          success: false,
          error: ErrorUtils.createApiError('USER_EXISTS', 'User with this email or username already exists')
        };
      }

      // Hash password
      const hashedPassword = await PasswordUtils.hash(data.password);

      // Create organization if provided
      let organizationId: string | undefined;
      if (data.organizationName) {
        const organization = await this.createOrganization(data.organizationName);
        organizationId = organization.id;
      }

      // Generate unique username to prevent conflicts
      const uniqueUsername = await this.generateUniqueUsername(data.username);

      // Create user in Auth Service
      const user = await this.prisma.user.create({
        data: {
          email: data.email,
          username: uniqueUsername,
          firstName: data.firstName,
          lastName: data.lastName,
          password: hashedPassword,
          organizationId,
          isActive: true,
          isVerified: false
        }
      });

      // Create user profile in User Service
      try {
        await this.userServiceClient.createUserProfile({
          userId: user.id,
          firstName: data.firstName,
          lastName: data.lastName,
          organizationId
        });

        // Assign default role in User Service
        await this.assignDefaultRole(user.id, organizationId);
      } catch (error: any) {
        console.error('Failed to create user profile or assign role:', error.message);
        // Continue with auth flow even if User Service fails
      }

      // Send email verification automatically
      try {
        const verificationToken = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + authConfig.emailVerificationExpiresHours * 60 * 60 * 1000);

        await this.prisma.emailVerification.create({
          data: {
            email: user.email,
            token: verificationToken,
            expiresAt,
            isUsed: false
          }
        });

        await emailService.sendEmailVerification(user.email, user.firstName, verificationToken);
        console.log('✅ Email verification sent to:', user.email);
      } catch (error: any) {
        console.error('Failed to send email verification:', error.message);
        // Continue even if email verification fails
      }

      // Generate auth tokens
      const tokens = await this.generateAuthTokens(user);

      // For new users, roles and permissions will be empty until assigned
      // They will get default role assignment from User Service
      const roles: string[] = [];
      const permissions: string[] = [];

      return {
        success: true,
        data: {
          user: {
            ...this.sanitizeUser(user),
            roles,
            permissions
          },
          tokens
        },
        message: 'User registered successfully. Please check your email to verify your account.'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('REGISTRATION_FAILED', 'Registration failed', error)
      };
    }
  }

  async login(data: LoginRequest): Promise<ApiResponse<{ user: User; tokens: AuthTokens }>> {
    try {
      // Validate input
      if (!ValidationUtils.isValidEmail(data.email) || !data.password) {
        return {
          success: false,
          error: ErrorUtils.createApiError('VALIDATION_ERROR', 'Invalid email or password')
        };
      }

      // Find user
      const user = await this.prisma.user.findUnique({
        where: { email: data.email },
        include: {
          organization: true
        }
      });

      if (!user || !user.isActive) {
        return {
          success: false,
          error: ErrorUtils.createApiError('INVALID_CREDENTIALS', 'Invalid email or password')
        };
      }

      // Check if user has password (for OAuth users)
      if (!user.password && user.isOAuthUser) {
        return {
          success: false,
          error: ErrorUtils.createApiError('OAUTH_ONLY_ACCOUNT', 'This account can only be accessed via OAuth. Please use Google Sign-In.')
        };
      }

      if (!user.password) {
        return {
          success: false,
          error: ErrorUtils.createApiError('INVALID_CREDENTIALS', 'Invalid email or password')
        };
      }

      // Verify password
      const isPasswordValid = await PasswordUtils.compare(data.password, user.password);
      if (!isPasswordValid) {
        return {
          success: false,
          error: ErrorUtils.createApiError('INVALID_CREDENTIALS', 'Invalid email or password')
        };
      }

      // Update last login
      await this.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() }
      });

      // Generate auth tokens (this also fetches roles and permissions)
      const tokens = await this.generateAuthTokens(user);

      // Soft integration: trigger PPoint daily-claim in background (non-blocking)
      // NOTE: PPoint service not yet implemented - commented out for now
      // import('./ppoint-service.client').then(({ ppointServiceClient }) => {
      //   ppointServiceClient.claimDailyPoints(tokens.accessToken).catch(() => {});
      // }).catch(() => {});

      // Get roles and permissions for user response
      const userRoles = await this.userServiceClient.getUserRoles(user.id, user.organizationId || undefined);
      const userPermissions = await this.userServiceClient.getUserPermissions(user.id, user.organizationId || undefined);

      const roles = userRoles ? userRoles.map(role => role.name) : [];
      const permissions = userPermissions ? userPermissions.map(p => `${p.resource}:${p.action}`) : [];

      return {
        success: true,
        data: {
          user: {
            ...this.sanitizeUser(user),
            roles,
            permissions
          },
          tokens
        },
        message: 'Login successful'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('LOGIN_FAILED', 'Login failed', error)
      };
    }
  }

  async refreshToken(refreshTokenJWT: string): Promise<ApiResponse<AuthTokens>> {
    try {
      // Verify JWT refresh token
      let decoded: JWTPayload;
      try {
        decoded = JWTUtils.verifyToken(refreshTokenJWT, authConfig.jwtRefreshSecret);
      } catch (error) {
        return {
          success: false,
          error: ErrorUtils.createApiError('INVALID_TOKEN', 'Invalid refresh token')
        };
      }

      // Find user
      const user = await this.prisma.user.findUnique({
        where: { id: decoded.userId }
      });

      if (!user) {
        return {
          success: false,
          error: ErrorUtils.createApiError('INVALID_TOKEN', 'User not found')
        };
      }

      // Generate new tokens
      const tokens = await this.generateAuthTokens(user);

      // Revoke old refresh tokens for security
      await this.prisma.refreshToken.updateMany({
        where: {
          userId: decoded.userId,
          isRevoked: false
        },
        data: { isRevoked: true }
      });

      return {
        success: true,
        data: tokens,
        message: 'Token refreshed successfully'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('TOKEN_REFRESH_FAILED', 'Token refresh failed', error)
      };
    }
  }

  async logout(refreshTokenJWT: string): Promise<ApiResponse<void>> {
    try {
      // Verify JWT refresh token to get userId
      let decoded: JWTPayload;
      try {
        decoded = JWTUtils.verifyToken(refreshTokenJWT, authConfig.jwtRefreshSecret);
      } catch (error) {
        return {
          success: false,
          error: ErrorUtils.createApiError('INVALID_TOKEN', 'Invalid refresh token')
        };
      }

      // Revoke all refresh tokens for this user
      await this.prisma.refreshToken.updateMany({
        where: { userId: decoded.userId },
        data: { isRevoked: true }
      });

      return {
        success: true,
        message: 'Logged out successfully'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('LOGOUT_FAILED', 'Logout failed', error)
      };
    }
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  private async generateAuthTokens(user: any): Promise<AuthTokens> {
    try {
      // Get user permissions from User Service
      let permissions: string[] = [];
      let roles: string[] = [];

      console.log(`🔍 GenerateAuthTokens for user: ${user.id}, org: ${user.organizationId}`);

      try {
        console.log('📞 Calling user-service for roles and permissions...');
        const userRoles = await this.userServiceClient.getUserRoles(user.id, user.organizationId);
        const userPermissions = await this.userServiceClient.getUserPermissions(user.id, user.organizationId);
        
        console.log('✅ User roles fetched:', userRoles);
        console.log('✅ User permissions fetched:', userPermissions);

        roles = userRoles ? userRoles.map(role => role.name) : [];
        permissions = userPermissions ? userPermissions.map(p => `${p.resource}:${p.action}`) : [];
        
        console.log('🎯 Mapped roles:', roles);
        console.log('🎯 Mapped permissions:', permissions);
      } catch (error: any) {
        console.error('❌ Failed to get user roles/permissions:', error.message);
        console.error('❌ Error details:', error);
        // Continue with empty permissions if User Service fails
      }

      // Create JWT payload
      const payload: Omit<JWTPayload, 'iat' | 'exp'> = {
        userId: user.id,
        email: user.email,
        organizationId: user.organizationId,
        roles,
        permissions
      };

      console.log('🎫 Final JWT payload:', payload);

      // Generate tokens
      const accessToken = JWTUtils.generateAccessToken(payload, config.jwt.secret, config.jwt.expiresIn);

      // Generate unique refresh token for database (random string, not JWT)
      const refreshTokenValue = StringUtils.generateRandomString(64);

      // Delete existing refresh tokens for this user
      await this.prisma.refreshToken.deleteMany({
        where: { userId: user.id }
      });

      // Store new refresh token
      await this.prisma.refreshToken.create({
        data: {
          token: refreshTokenValue,
          userId: user.id,
          expiresAt: DateUtils.addDays(new Date(), 7) // 7 days
        }
      });

      // Generate JWT refresh token for client
      const refreshTokenJWT = JWTUtils.generateRefreshToken(user.id, authConfig.jwtRefreshSecret, config.jwt.refreshExpiresIn);

      return {
        accessToken,
        refreshToken: refreshTokenJWT,
        expiresIn: 15 * 60 // 15 minutes in seconds
      };
    } catch (error) {
      console.error('Failed to generate auth tokens:', error);
      throw error;
    }
  }

  private async createOrganization(name: string): Promise<any> {
    const slug = StringUtils.generateSlug(name);
    
    const organization = await this.prisma.organization.create({
      data: {
        name,
        slug,
        settings: {
          allowInvitations: true,
          requireApproval: false,
          maxUsers: 10,
          features: ['basic']
        },
        subscription: 'free'
      }
    });

    // Sync organization to User Service
    try {
      await this.userServiceClient.syncOrganization(organization);
    } catch (error: any) {
      console.error('Failed to sync organization to User Service:', error.message);
    }

    return organization;
  }

  // ============================================================================
  // CHANGE EMAIL & PASSWORD METHODS
  // ============================================================================

  async changeEmail(userId: string, newEmail: string, password: string): Promise<ApiResponse<{ user: User }>> {
    try {
      // Validate input
      if (!ValidationUtils.isValidEmail(newEmail)) {
        return {
          success: false,
          error: ErrorUtils.createApiError('VALIDATION_ERROR', 'Invalid email format')
        };
      }

      // Get current user
      const user = await this.prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        return {
          success: false,
          error: ErrorUtils.createApiError('USER_NOT_FOUND', 'User not found')
        };
      }

      // Check if user has password
      if (!user.password) {
        return {
          success: false,
          error: ErrorUtils.createApiError('NO_PASSWORD', 'OAuth users must set a password first before changing email')
        };
      }

      // Verify current password
      const isPasswordValid = await PasswordUtils.compare(password, user.password);
      if (!isPasswordValid) {
        return {
          success: false,
          error: ErrorUtils.createApiError('INVALID_PASSWORD', 'Current password is incorrect')
        };
      }

      // Check if new email already exists
      const existingUser = await this.prisma.user.findUnique({
        where: { email: newEmail }
      });

      if (existingUser && existingUser.id !== userId) {
        return {
          success: false,
          error: ErrorUtils.createApiError('EMAIL_ALREADY_EXISTS', 'Email already in use by another account')
        };
      }

      // Update email
      const updatedUser = await this.prisma.user.update({
        where: { id: userId },
        data: { 
          email: newEmail,
          username: await this.generateUniqueUsername(newEmail.split('@')[0]),
          isVerified: false, // Reset verification status
          updatedAt: new Date()
        }
      });

      return {
        success: true,
        data: {
          user: this.sanitizeUser(updatedUser)
        },
        message: 'Email updated successfully'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('CHANGE_EMAIL_FAILED', 'Failed to change email', error)
      };
    }
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<ApiResponse<{ message: string }>> {
    try {
      // Validate new password
      const passwordValidation = PasswordUtils.validate(newPassword);
      if (!passwordValidation.isValid) {
        return {
          success: false,
          error: ErrorUtils.createApiError('VALIDATION_ERROR', 'Invalid new password', passwordValidation.errors)
        };
      }

      // Get current user
      const user = await this.prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        return {
          success: false,
          error: ErrorUtils.createApiError('USER_NOT_FOUND', 'User not found')
        };
      }

      // Check if user has current password
      if (!user.password) {
        return {
          success: false,
          error: ErrorUtils.createApiError('NO_PASSWORD', 'OAuth users must set a password first')
        };
      }

      // Verify current password
      const isCurrentPasswordValid = await PasswordUtils.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        return {
          success: false,
          error: ErrorUtils.createApiError('INVALID_PASSWORD', 'Current password is incorrect')
        };
      }

      // Check if new password is same as current
      const isSamePassword = await PasswordUtils.compare(newPassword, user.password);
      if (isSamePassword) {
        return {
          success: false,
          error: ErrorUtils.createApiError('SAME_PASSWORD', 'New password must be different from current password')
        };
      }

      // Hash new password
      const hashedNewPassword = await PasswordUtils.hash(newPassword);

      // Update password
      await this.prisma.user.update({
        where: { id: userId },
        data: { 
          password: hashedNewPassword,
          updatedAt: new Date()
        }
      });

      // Invalidate all refresh tokens for security
      await this.prisma.refreshToken.updateMany({
        where: { userId },
        data: { isRevoked: true }
      });

      return {
        success: true,
        data: {
          message: 'Password updated successfully. Please login again with your new password.'
        },
        message: 'Password updated successfully'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('CHANGE_PASSWORD_FAILED', 'Failed to change password', error)
      };
    }
  }

  // ============================================================================
  // EMAIL VERIFICATION METHODS
  // ============================================================================

  async sendEmailVerification(userId: string): Promise<ApiResponse<{ message: string }>> {
    try {
      // Get user
      const user = await this.prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        return {
          success: false,
          error: ErrorUtils.createApiError('USER_NOT_FOUND', 'User not found')
        };
      }

      if (user.isVerified) {
        return {
          success: false,
          error: ErrorUtils.createApiError('ALREADY_VERIFIED', 'Email is already verified')
        };
      }

      // Generate verification token
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + authConfig.emailVerificationExpiresHours * 60 * 60 * 1000);

      // Save verification token
      await this.prisma.emailVerification.create({
        data: {
          email: user.email,
          token: verificationToken,
          expiresAt,
          isUsed: false
        }
      });

      // Send verification email
      const emailSent = await emailService.sendEmailVerification(user.email, user.firstName, verificationToken);

      if (!emailSent) {
        return {
          success: false,
          error: ErrorUtils.createApiError('EMAIL_SEND_FAILED', 'Failed to send verification email')
        };
      }

      return {
        success: true,
        data: {
          message: 'Verification email sent successfully'
        },
        message: 'Email verification sent'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('SEND_VERIFICATION_FAILED', 'Failed to send verification email', error)
      };
    }
  }

  async verifyEmail(token: string): Promise<ApiResponse<{ user: User }>> {
    try {
      // Find verification record
      const verification = await this.prisma.emailVerification.findUnique({
        where: { token },
        include: { user: true }
      });

      if (!verification) {
        return {
          success: false,
          error: ErrorUtils.createApiError('INVALID_TOKEN', 'Invalid or expired verification token')
        };
      }

      if (verification.isUsed) {
        return {
          success: false,
          error: ErrorUtils.createApiError('TOKEN_ALREADY_USED', 'Verification token has already been used')
        };
      }

      if (verification.expiresAt < new Date()) {
        return {
          success: false,
          error: ErrorUtils.createApiError('TOKEN_EXPIRED', 'Verification token has expired')
        };
      }

      // Update user as verified
      const updatedUser = await this.prisma.user.update({
        where: { email: verification.email },
        data: {
          isVerified: true,
          emailVerifiedAt: new Date()
        }
      });

      // Mark verification as used
      await this.prisma.emailVerification.update({
        where: { token },
        data: { isUsed: true }
      });

      // Send success email
      await emailService.sendEmailVerificationSuccess(updatedUser.email, updatedUser.firstName);

      return {
        success: true,
        data: {
          user: this.sanitizeUser(updatedUser)
        },
        message: 'Email verified successfully'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('EMAIL_VERIFICATION_FAILED', 'Email verification failed', error)
      };
    }
  }

  async resendEmailVerification(email: string): Promise<ApiResponse<{ message: string }>> {
    try {
      // Find user
      const user = await this.prisma.user.findUnique({
        where: { email }
      });

      if (!user) {
        return {
          success: false,
          error: ErrorUtils.createApiError('USER_NOT_FOUND', 'User not found')
        };
      }

      if (user.isVerified) {
        return {
          success: false,
          error: ErrorUtils.createApiError('ALREADY_VERIFIED', 'Email is already verified')
        };
      }

      // Delete existing verification tokens
      await this.prisma.emailVerification.deleteMany({
        where: { email }
      });

      // Generate new verification token
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + authConfig.emailVerificationExpiresHours * 60 * 60 * 1000);

      // Save new verification token
      await this.prisma.emailVerification.create({
        data: {
          email: user.email,
          token: verificationToken,
          expiresAt,
          isUsed: false
        }
      });

      // Send verification email
      const emailSent = await emailService.sendEmailVerification(user.email, user.firstName, verificationToken);

      if (!emailSent) {
        return {
          success: false,
          error: ErrorUtils.createApiError('EMAIL_SEND_FAILED', 'Failed to send verification email')
        };
      }

      return {
        success: true,
        data: {
          message: 'Verification email resent successfully'
        },
        message: 'Email verification resent'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('RESEND_VERIFICATION_FAILED', 'Failed to resend verification email', error)
      };
    }
  }

  // ============================================================================
  // PASSWORD RESET METHODS
  // ============================================================================

  async forgotPassword(email: string): Promise<ApiResponse<{ message: string }>> {
    try {
      // Find user
      const user = await this.prisma.user.findUnique({
        where: { email }
      });

      if (!user) {
        // Don't reveal if user exists or not for security
        return {
          success: true,
          data: {
            message: 'If the email exists, a password reset link has been sent'
          },
          message: 'Password reset email sent'
        };
      }

      // Delete existing password reset tokens
      await this.prisma.passwordReset.deleteMany({
        where: { email }
      });

      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + authConfig.passwordResetExpiresHours * 60 * 60 * 1000);

      // Save reset token
      await this.prisma.passwordReset.create({
        data: {
          email: user.email,
          token: resetToken,
          expiresAt,
          isUsed: false
        }
      });

      // Send reset email
      const emailSent = await emailService.sendPasswordReset(user.email, user.firstName, resetToken);

      if (!emailSent) {
        console.error('Failed to send password reset email to:', user.email);
      }

      return {
        success: true,
        data: {
          message: 'If the email exists, a password reset link has been sent'
        },
        message: 'Password reset email sent'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('FORGOT_PASSWORD_FAILED', 'Failed to process password reset request', error)
      };
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<ApiResponse<{ message: string }>> {
    try {
      // Validate new password
      const passwordValidation = PasswordUtils.validate(newPassword);
      if (!passwordValidation.isValid) {
        return {
          success: false,
          error: ErrorUtils.createApiError('VALIDATION_ERROR', 'Invalid new password', passwordValidation.errors)
        };
      }

      // Find reset record
      const reset = await this.prisma.passwordReset.findUnique({
        where: { token },
        include: { user: true }
      });

      if (!reset) {
        return {
          success: false,
          error: ErrorUtils.createApiError('INVALID_TOKEN', 'Invalid or expired reset token')
        };
      }

      if (reset.isUsed) {
        return {
          success: false,
          error: ErrorUtils.createApiError('TOKEN_ALREADY_USED', 'Reset token has already been used')
        };
      }

      if (reset.expiresAt < new Date()) {
        return {
          success: false,
          error: ErrorUtils.createApiError('TOKEN_EXPIRED', 'Reset token has expired')
        };
      }

      // Hash new password
      const hashedPassword = await PasswordUtils.hash(newPassword);

      // Update user password
      const updatedUser = await this.prisma.user.update({
        where: { email: reset.email },
        data: { 
          password: hashedPassword,
          updatedAt: new Date()
        }
      });

      // Mark reset token as used
      await this.prisma.passwordReset.update({
        where: { token },
        data: { isUsed: true }
      });

      // Invalidate all refresh tokens for security
      await this.prisma.refreshToken.updateMany({
        where: { userId: updatedUser.id },
        data: { isRevoked: true }
      });

      // Send success email
      await emailService.sendPasswordResetSuccess(updatedUser.email, updatedUser.firstName);

      return {
        success: true,
        data: {
          message: 'Password reset successfully. Please login with your new password.'
        },
        message: 'Password reset successfully'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('PASSWORD_RESET_FAILED', 'Failed to reset password', error)
      };
    }
  }

  async verifyResetToken(token: string): Promise<ApiResponse<{ isValid: boolean; email?: string }>> {
    try {
      // Find reset record
      const reset = await this.prisma.passwordReset.findUnique({
        where: { token }
      });

      if (!reset || reset.isUsed || reset.expiresAt < new Date()) {
        return {
          success: true,
          data: {
            isValid: false
          },
          message: 'Token is invalid or expired'
        };
      }

      return {
        success: true,
        data: {
          isValid: true,
          email: reset.email
        },
        message: 'Token is valid'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('TOKEN_VERIFICATION_FAILED', 'Failed to verify reset token', error)
      };
    }
  }

  // ============================================================================
  // SESSION MANAGEMENT METHODS
  // ============================================================================

  async getUserSessions(userId: string): Promise<ApiResponse<{ sessions: any[] }>> {
    try {
      const sessions = await this.prisma.refreshToken.findMany({
        where: { 
          userId: userId,
          isRevoked: false,
          expiresAt: { gt: new Date() } // Only active sessions
        },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          token: true,
          createdAt: true,
          expiresAt: true,
          updatedAt: true
        }
      });

      // Transform sessions data
      const sessionList = sessions.map(session => ({
        id: session.id,
        tokenId: session.token.substring(0, 8) + '...', // Show only first 8 chars for security
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
        lastUsedAt: session.updatedAt,
        userAgent: 'Web Browser', // Default value since field doesn't exist yet
        ipAddress: 'Unknown Location', // Default value since field doesn't exist yet
        isCurrent: false // Will be determined by comparing with current token
      }));

      return {
        success: true,
        data: {
          sessions: sessionList
        },
        message: 'Sessions retrieved successfully'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('GET_SESSIONS_FAILED', 'Failed to retrieve user sessions', error)
      };
    }
  }

  async revokeSession(userId: string, sessionId: string): Promise<ApiResponse<{ message: string }>> {
    try {
      // Find and revoke the specific session
      const session = await this.prisma.refreshToken.findFirst({
        where: { 
          id: sessionId,
          userId: userId,
          isRevoked: false
        }
      });

      if (!session) {
        return {
          success: false,
          error: ErrorUtils.createApiError('SESSION_NOT_FOUND', 'Session not found or already revoked')
        };
      }

      // Revoke the session
      await this.prisma.refreshToken.update({
        where: { id: sessionId },
        data: { 
          isRevoked: true
        }
      });

      return {
        success: true,
        data: {
          message: 'Session revoked successfully'
        },
        message: 'Session revoked successfully'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('REVOKE_SESSION_FAILED', 'Failed to revoke session', error)
      };
    }
  }

  async revokeAllSessions(userId: string, exceptTokenJWT?: string): Promise<ApiResponse<{ message: string; revokedCount: number }>> {
    try {
      // Build where clause
      const whereClause: any = {
        userId: userId,
        isRevoked: false
      };

      // Exclude current token if provided (find database token by JWT)
      if (exceptTokenJWT) {
        try {
          const decoded = JWTUtils.verifyToken(exceptTokenJWT, authConfig.jwtRefreshSecret);
          // Find the most recent active refresh token for this user
          const currentTokenRecord = await this.prisma.refreshToken.findFirst({
            where: {
              userId: decoded.userId,
              isRevoked: false,
              expiresAt: { gt: new Date() }
            },
            orderBy: { createdAt: 'desc' }
          });

          if (currentTokenRecord) {
            whereClause.id = { not: currentTokenRecord.id };
          }
        } catch (error) {
          // If JWT is invalid, revoke all tokens
        }
      }

      // Count sessions to be revoked
      const sessionCount = await this.prisma.refreshToken.count({
        where: whereClause
      });

      // Revoke all sessions except current one
      await this.prisma.refreshToken.updateMany({
        where: whereClause,
        data: {
          isRevoked: true
        }
      });

      return {
        success: true,
        data: {
          message: `Successfully revoked ${sessionCount} session(s)`,
          revokedCount: sessionCount
        },
        message: 'All sessions revoked successfully'
      };

    } catch (error) {
      return {
        success: false,
        error: ErrorUtils.createApiError('REVOKE_ALL_SESSIONS_FAILED', 'Failed to revoke all sessions', error)
      };
    }
  }

  async updateSessionInfo(tokenId: string, userAgent?: string, ipAddress?: string): Promise<void> {
    try {
      // Update the token's updatedAt timestamp to track last usage
      await this.prisma.refreshToken.updateMany({
        where: { token: tokenId },
        data: {
          updatedAt: new Date()
        }
      });
    } catch (error) {
      console.error('Failed to update session info:', error);
      // Don't throw error for session info update failure
    }
  }

  private async assignDefaultRole(userId: string, organizationId?: string): Promise<void> {
    try {
      // Get default role from User Service
      const defaultRole = await this.userServiceClient.getDefaultRole(organizationId);
      
      if (defaultRole) {
        await this.userServiceClient.assignRole({
          userId,
          roleId: defaultRole.id,
          organizationId,
          assignedBy: userId // Self-assigned for registration
        });
      }
    } catch (error: any) {
      console.error('Failed to assign default role:', error.message);
      throw error;
    }
  }

  private validateRegistrationData(data: RegisterRequest): string[] {
    const errors: string[] = [];

    if (!ValidationUtils.isValidEmail(data.email)) {
      errors.push('Invalid email address');
    }

    if (!data.firstName || data.firstName.length < 2) {
      errors.push('First name must be at least 2 characters long');
    }

    if (!data.lastName || data.lastName.length < 2) {
      errors.push('Last name must be at least 2 characters long');
    }

    const passwordValidation = PasswordUtils.validate(data.password);
    if (!passwordValidation.isValid) {
      errors.push(...passwordValidation.errors);
    }

    return errors;
  }

  private sanitizeUser(user: any): User {
    const { password, ...sanitizedUser } = user;
    return sanitizedUser;
  }

  /**
   * Generate a unique username by checking existing usernames in database
   * @param baseUsername - Base username (usually from email prefix)
   * @returns Promise<string> - Unique username
   */
  private async generateUniqueUsername(baseUsername: string): Promise<string> {
    // Clean base username to only allow alphanumeric, underscore, dash
    let cleanUsername = baseUsername.replace(/[^a-zA-Z0-9_-]/g, '');
    
    // Ensure minimum length
    if (cleanUsername.length < 3) {
      cleanUsername = 'user_' + cleanUsername;
    }
    
    // Check if base username is already available
    const existingUser = await this.prisma.user.findUnique({
      where: { username: cleanUsername },
      select: { id: true }
    });
    
    if (!existingUser) {
      console.log('✅ Username available:', cleanUsername);
      return cleanUsername;
    }
    
    // If base username exists, try with incremental suffixes
    let counter = 1;
    let uniqueUsername = cleanUsername;
    
    while (counter <= 999) { // Limit to prevent infinite loop
      uniqueUsername = `${cleanUsername}_${counter}`;
      
      const conflictUser = await this.prisma.user.findUnique({
        where: { username: uniqueUsername },
        select: { id: true }
      });
      
      if (!conflictUser) {
        console.log('✅ Unique username generated:', uniqueUsername);
        return uniqueUsername;
      }
      
      counter++;
    }
    
    // If all numeric suffixes are taken, use timestamp-based suffix
    const timestamp = Date.now().toString().slice(-6);
    uniqueUsername = `${cleanUsername}_${timestamp}`;
    
    console.log('✅ Timestamp-based username generated:', uniqueUsername);
    return uniqueUsername;
  }

  // ============================================================================
  // GOOGLE OAUTH METHODS
  // ============================================================================

  async googleOAuthLogin(googleProfile: GoogleProfile): Promise<ApiResponse<{ user: User; tokens: AuthTokens; isNewUser: boolean }>> {
    try {
      console.log('🔄 Processing Google OAuth login for:', googleProfile.email);

      // Check if user exists by Google ID
      let user = await this.prisma.user.findUnique({
        where: { googleId: googleProfile.id },
        include: { organization: true }
      });

      let isNewUser = false;

      if (!user) {
        // Check if user exists by email
        user = await this.prisma.user.findUnique({
          where: { email: googleProfile.email },
          include: { organization: true }
        });

        if (user) {
          // Link existing account with Google
          console.log('🔗 Linking existing account with Google OAuth...');
          user = await this.prisma.user.update({
            where: { id: user.id },
            data: {
              googleId: googleProfile.id,
              authProvider: 'google',
              isOAuthUser: true,
              isVerified: true, // Google emails are pre-verified
              emailVerifiedAt: new Date(),
              avatar: googleProfile.picture || user.avatar,
              lastLoginAt: new Date()
            },
            include: { organization: true }
          });
        } else {
          // Create new user with Google OAuth
          console.log('👤 Creating new user with Google OAuth...');
          isNewUser = true;

          // Generate unique username from email to prevent conflicts
          const baseUsername = googleProfile.email.split('@')[0];
          const username = await this.generateUniqueUsername(baseUsername);

          user = await this.prisma.user.create({
            data: {
              email: googleProfile.email,
              username: username,
              firstName: googleProfile.given_name,
              lastName: googleProfile.family_name,
              googleId: googleProfile.id,
              authProvider: 'google',
              isOAuthUser: true,
              isActive: true,
              isVerified: true, // Google emails are pre-verified
              emailVerifiedAt: new Date(),
              avatar: googleProfile.picture
            },
            include: { organization: true }
          });

          // Create user profile in User Service
          try {
            await this.userServiceClient.createUserProfile({
              userId: user.id,
              firstName: googleProfile.given_name,
              lastName: googleProfile.family_name,
              organizationId: user.organizationId || undefined
            });

            // Assign default role
            await this.assignDefaultRole(user.id, user.organizationId || undefined);
            
            console.log('✅ Created user profile in User Service');
          } catch (error: any) {
            console.error('❌ Failed to create user profile in User Service:', error.message);
            // Continue with auth flow even if User Service fails
          }
        }
      } else {
        // Update existing OAuth user
        console.log('🔄 Updating existing Google OAuth user...');
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: {
            firstName: googleProfile.given_name,
            lastName: googleProfile.family_name,
            avatar: googleProfile.picture || user.avatar,
            lastLoginAt: new Date()
          },
          include: { organization: true }
        });
      }

      // Generate auth tokens
      const tokens = await this.generateAuthTokens(user);

      // Soft integration: trigger PPoint daily-claim in background
      // NOTE: PPoint service not yet implemented - commented out for now
      // import('./ppoint-service.client').then(({ ppointServiceClient }) => {
      //   ppointServiceClient.claimDailyPoints(tokens.accessToken).catch(() => {});
      // }).catch(() => {});

      console.log('✅ Google OAuth login successful for user:', user.id);

      return {
        success: true,
        data: {
          user: this.sanitizeUser(user),
          tokens,
          isNewUser
        },
        message: isNewUser ? 'Account created and logged in successfully' : 'Logged in successfully'
      };

    } catch (error: any) {
      console.error('❌ Google OAuth login failed:', error);
      return {
        success: false,
        error: ErrorUtils.createApiError('GOOGLE_OAUTH_FAILED', 'Google OAuth authentication failed', error)
      };
    }
  }

  async unlinkGoogleAccount(userId: string): Promise<ApiResponse<{ message: string }>> {
    try {
      console.log('🔄 Unlinking Google account for user:', userId);

      // Get user
      const user = await this.prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        return {
          success: false,
          error: ErrorUtils.createApiError('USER_NOT_FOUND', 'User not found')
        };
      }

      // Check if user has a password (for security)
      if (!user.password && user.authProvider === 'google') {
        return {
          success: false,
          error: ErrorUtils.createApiError('SECURITY_ERROR', 'Cannot unlink Google account without setting a password first')
        };
      }

      // Unlink Google account
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          googleId: null,
          authProvider: user.password ? 'local' : 'google', // Keep as Google if no password
          isOAuthUser: user.password ? false : true
        }
      });

      console.log('✅ Successfully unlinked Google account for user:', userId);

      return {
        success: true,
        data: {
          message: 'Google account unlinked successfully'
        },
        message: 'Google account unlinked successfully'
      };

    } catch (error: any) {
      console.error('❌ Failed to unlink Google account:', error);
      return {
        success: false,
        error: ErrorUtils.createApiError('UNLINK_FAILED', 'Failed to unlink Google account', error)
      };
    }
  }
} 