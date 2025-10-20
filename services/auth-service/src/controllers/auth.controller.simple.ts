// ============================================================================
// SIMPLIFIED AUTH CONTROLLER - Using AuthService
// ============================================================================

import { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { PrismaClient } from '../../prisma/generated/client';
import { AuthService } from '../services/auth.service.simple';
import { createGoogleOAuthService, GoogleOAuthService } from '../services/google-oauth.service';

// Type definition for authenticated request
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    organizationId?: string;
    roles: string[];
    permissions: string[];
  };
}

const prisma = new PrismaClient();
const authService = new AuthService(prisma);
const googleOAuthService = createGoogleOAuthService();

// ============================================================================
// VALIDATION RULES
// ============================================================================

export const registerValidation = [
  body('firstName')
    .isLength({ min: 2, max: 50 })
    .trim()
    .withMessage('First name must be 2-50 characters long'),
  body('lastName')
    .isLength({ min: 2, max: 50 })
    .trim()
    .withMessage('Last name must be 2-50 characters long'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must be at least 8 characters with lowercase, uppercase, and number'),
  body('organizationName')
    .optional()
    .isLength({ min: 2, max: 100 })
    .trim()
    .withMessage('Organization name must be 2-100 characters long')
];

export const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 1 })
    .withMessage('Password is required')
];

export const refreshTokenValidation = [
  body('refreshToken')
    .isLength({ min: 1 })
    .withMessage('Refresh token is required')
];

export const changeEmailValidation = [
  body('newEmail')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid new email is required'),
  body('password')
    .isLength({ min: 1 })
    .withMessage('Current password is required for email change')
];

export const changePasswordValidation = [
  body('currentPassword')
    .isLength({ min: 1 })
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must be at least 8 characters with lowercase, uppercase, and number'),
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password confirmation does not match new password');
      }
      return true;
    })
];

export const emailVerificationValidation = [
  body('token')
    .isLength({ min: 1 })
    .withMessage('Verification token is required')
];

export const resendVerificationValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required')
];

export const forgotPasswordValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required')
];

export const resetPasswordValidation = [
  body('token')
    .isLength({ min: 1 })
    .withMessage('Reset token is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must be at least 8 characters with lowercase, uppercase, and number')
];

export const googleCallbackValidation = [
  body('code')
    .isLength({ min: 1 })
    .withMessage('Authorization code is required'),
  body('state')
    .optional()
    .isLength({ min: 1 })
    .withMessage('State parameter must not be empty if provided')
];

export const googleIdTokenValidation = [
  body('idToken')
    .isLength({ min: 1 })
    .withMessage('Google ID token is required')
];

// ============================================================================
// CONTROLLER METHODS
// ============================================================================

export class AuthController {

  // ============================================================================
  // REGISTER
  // ============================================================================

  static async register(req: Request, res: Response) {
    try {
      // Check validation results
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

      const { firstName, lastName, email, password, organizationName } = req.body;

      // Generate unique username from email to prevent conflicts
      // This will be handled by the AuthService.register method
      const baseUsername = email.split('@')[0].replace(/[^a-zA-Z0-9_-]/g, '');
      const username = baseUsername; // AuthService will handle uniqueness if needed

      const result = await authService.register({
        firstName,
        lastName,
        email,
        username,
        password,
        organizationName
      });

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(201).json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Register error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'REGISTRATION_ERROR',
          message: 'Registration failed'
        }
      });
    }
    return;
  }

  // ============================================================================
  // LOGIN
  // ============================================================================

  static async login(req: Request, res: Response) {
    try {
      // Check validation results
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

      const { email, password } = req.body;

      const result = await authService.login({
        email,
        password
      });

      if (!result.success) {
        return res.status(401).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'LOGIN_ERROR',
          message: 'Login failed'
        }
      });
    }
    return;
  }

  // ============================================================================
  // REFRESH TOKEN
  // ============================================================================

  static async refreshToken(req: Request, res: Response) {
    try {
      // Check validation results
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

      const { refreshToken } = req.body;

      const result = await authService.refreshToken(refreshToken);

      if (!result.success) {
        return res.status(401).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Refresh token error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'REFRESH_TOKEN_ERROR',
          message: 'Token refresh failed'
        }
      });
    }
    return;
  }

  // ============================================================================
  // LOGOUT
  // ============================================================================

  static async logout(req: Request, res: Response) {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Refresh token is required'
          }
        });
      }

      const result = await authService.logout(refreshToken);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        message: result.message
      });

    } catch (error: any) {
      console.error('Logout error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'LOGOUT_ERROR',
          message: 'Logout failed'
        }
      });
    }
    return;
  }

  // ============================================================================
  // GET CURRENT USER
  // ============================================================================

  static async me(req: AuthenticatedRequest, res: Response) {
    try {
      // User is available from auth middleware
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated'
          }
        });
      }

      // Get user from database
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          organization: true
        }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found'
          }
        });
      }

      // Remove password from response
      const { password, ...userWithoutPassword } = user;

      res.json({
        success: true,
        data: {
          user: userWithoutPassword
        }
      });

    } catch (error: any) {
      console.error('Get current user error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'GET_USER_ERROR',
          message: 'Failed to get user information'
        }
      });
    }
    return;
  }

  // ============================================================================
  // GET USER BY ID (ADMIN/INTER-SERVICE)
  // ============================================================================

  static async getUserById(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId } = req.params;

      if (!userId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'User ID is required'
          }
        });
      }

      // Check for inter-service authentication
      const isInterServiceCall = req.headers['x-service-name'] === 'user-service' && 
                                 req.headers['x-request-type'] === 'inter-service';

      // Only allow access if:
      // 1. User is requesting their own data, OR
      // 2. User has admin role (for admin panel), OR  
      // 3. Request is from user-service (inter-service call)
      const requestingUserId = req.user?.id;
      const userRoles = req.user?.roles || [];
      const isAdmin = userRoles.includes('admin') || userRoles.includes('super_admin') || userRoles.includes('Manager');
      const isSelfRequest = requestingUserId === userId;

      console.log('🔍 Auth Service - getUserById Authorization Check:', {
        userId,
        requestingUserId,
        userRoles,
        isAdmin,
        isSelfRequest,
        isInterServiceCall,
        serviceName: req.headers['x-service-name'],
        requestType: req.headers['x-request-type']
      });

      if (!isSelfRequest && !isAdmin && !isInterServiceCall) {
        console.warn('❌ Auth Service - Access denied for getUserById:', {
          userId,
          requestingUserId,
          reason: 'Not self request, not admin, not inter-service call'
        });
        
        return res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied. Admin privileges required to access other users.'
          }
        });
      }

      // Log successful authorization
      if (isInterServiceCall) {
        console.log('✅ Auth Service - Inter-service call authorized from user-service');
      } else if (isAdmin) {
        console.log('✅ Auth Service - Admin access authorized');
      } else if (isSelfRequest) {
        console.log('✅ Auth Service - Self request authorized');
      }

      // Get user from database
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          organization: true
        }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found'
          }
        });
      }

      // Remove password from response
      const { password, ...userWithoutPassword } = user;

      res.json({
        success: true,
        data: {
          user: userWithoutPassword
        }
      });

    } catch (error: any) {
      console.error('Get user by ID error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'GET_USER_ERROR',
          message: 'Failed to get user information'
        }
      });
    }
    return;
  }

  // ============================================================================
  // CHANGE EMAIL
  // ============================================================================

  static async changeEmail(req: AuthenticatedRequest, res: Response) {
    try {
      // Check validation results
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

      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated'
          }
        });
      }

      const { newEmail, password } = req.body;

      const result = await authService.changeEmail(userId, newEmail, password);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Change email error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'CHANGE_EMAIL_ERROR',
          message: 'Failed to change email'
        }
      });
    }
    return;
  }

  // ============================================================================
  // CHANGE PASSWORD
  // ============================================================================

  static async changePassword(req: AuthenticatedRequest, res: Response) {
    try {
      // Check validation results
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

      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated'
          }
        });
      }

      const { currentPassword, newPassword } = req.body;

      const result = await authService.changePassword(userId, currentPassword, newPassword);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Change password error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'CHANGE_PASSWORD_ERROR',
          message: 'Failed to change password'
        }
      });
    }
    return;
  }

  // ============================================================================
  // EMAIL VERIFICATION
  // ============================================================================

  static async sendEmailVerification(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated'
          }
        });
      }

      const result = await authService.sendEmailVerification(userId);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Send email verification error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SEND_VERIFICATION_ERROR',
          message: 'Failed to send email verification'
        }
      });
    }
    return;
  }

  static async verifyEmail(req: Request, res: Response) {
    try {
      // Check validation results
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

      const { token } = req.body;

      const result = await authService.verifyEmail(token);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Email verification error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'EMAIL_VERIFICATION_ERROR',
          message: 'Failed to verify email'
        }
      });
    }
    return;
  }

  static async resendEmailVerification(req: Request, res: Response) {
    try {
      // Check validation results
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

      const { email } = req.body;

      const result = await authService.resendEmailVerification(email);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Resend email verification error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'RESEND_VERIFICATION_ERROR',
          message: 'Failed to resend email verification'
        }
      });
    }
    return;
  }

  // ============================================================================
  // PASSWORD RESET
  // ============================================================================

  static async forgotPassword(req: Request, res: Response) {
    try {
      // Check validation results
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

      const { email } = req.body;

      const result = await authService.forgotPassword(email);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Forgot password error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'FORGOT_PASSWORD_ERROR',
          message: 'Failed to process forgot password request'
        }
      });
    }
    return;
  }

  static async resetPassword(req: Request, res: Response) {
    try {
      // Check validation results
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

      const { token, newPassword } = req.body;

      const result = await authService.resetPassword(token, newPassword);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Reset password error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'RESET_PASSWORD_ERROR',
          message: 'Failed to reset password'
        }
      });
    }
    return;
  }

  static async verifyResetToken(req: Request, res: Response) {
    try {
      const { token } = req.params;

      if (!token) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Reset token is required'
          }
        });
      }

      const result = await authService.verifyResetToken(token);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Verify reset token error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'VERIFY_TOKEN_ERROR',
          message: 'Failed to verify reset token'
        }
      });
    }
    return;
  }

  // ============================================================================
  // SESSION MANAGEMENT
  // ============================================================================

  static async getUserSessions(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated'
          }
        });
      }

      const result = await authService.getUserSessions(userId);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Get user sessions error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'GET_SESSIONS_ERROR',
          message: 'Failed to retrieve user sessions'
        }
      });
    }
    return;
  }

  static async revokeSession(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { sessionId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated'
          }
        });
      }

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Session ID is required'
          }
        });
      }

      const result = await authService.revokeSession(userId, sessionId);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Revoke session error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'REVOKE_SESSION_ERROR',
          message: 'Failed to revoke session'
        }
      });
    }
    return;
  }

  static async revokeAllSessions(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { refreshToken } = req.body;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated'
          }
        });
      }

      // Extract refresh token from authorization header if not in body
      const currentToken = refreshToken || req.headers['x-refresh-token'] as string;

      const result = await authService.revokeAllSessions(userId, currentToken);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Revoke all sessions error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'REVOKE_ALL_SESSIONS_ERROR',
          message: 'Failed to revoke all sessions'
        }
      });
    }
    return;
  }

  // ============================================================================
  // GOOGLE OAUTH METHODS
  // ============================================================================

  /**
   * Handle Google OAuth callback redirect (GET request from Google)
   * Redirects to frontend callback page with code and state
   */
  static async googleOAuthCallbackRedirect(req: Request, res: Response) {
    try {
      const { code, state, error } = req.query;
      
      // Get client URL from environment
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:3001';
      
      // Build redirect URL with query parameters
      let redirectUrl = `${clientUrl}/en/auth/google/callback`;
      const params = new URLSearchParams();
      
      if (error) {
        params.append('error', error as string);
      } else if (code) {
        params.append('code', code as string);
        if (state) {
          params.append('state', state as string);
        }
      } else {
        params.append('error', 'missing_code');
      }
      
      redirectUrl += '?' + params.toString();
      
      console.log('🔄 Redirecting to frontend callback:', redirectUrl);
      
      // Redirect to frontend
      res.redirect(redirectUrl);
    } catch (error: any) {
      console.error('❌ Google OAuth callback redirect error:', error);
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:3001';
      res.redirect(`${clientUrl}/en/auth/login?error=oauth_error`);
    }
  }

  static async googleOAuthLogin(req: Request, res: Response) {
    try {
      // Check if Google OAuth is configured
      if (!googleOAuthService.isConfigured()) {
        return res.status(500).json({
          success: false,
          error: {
            code: 'OAUTH_NOT_CONFIGURED',
            message: 'Google OAuth is not properly configured'
          }
        });
      }

      // Generate state for CSRF protection
      const state = googleOAuthService.generateState();
      
      // Store state in session or cache if needed (for now, we'll skip state validation)
      
      // Generate Google OAuth URL
      const authUrl = googleOAuthService.generateAuthUrl(state);

      res.json({
        success: true,
        data: {
          authUrl,
          state
        },
        message: 'Google OAuth URL generated successfully'
      });

    } catch (error: any) {
      console.error('Google OAuth login error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'GOOGLE_OAUTH_ERROR',
          message: 'Failed to initiate Google OAuth'
        }
      });
    }
    return;
  }

  static async googleOAuthCallback(req: Request, res: Response) {
    try {
      // Check validation results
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

      const { code, state } = req.body;

      console.log('🔄 Processing Google OAuth callback with code:', code.substring(0, 20) + '...');

      // Exchange code for tokens
      const tokenResult = await googleOAuthService.exchangeCodeForTokens(code);
      
      if (!tokenResult.success || !tokenResult.data) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'TOKEN_EXCHANGE_FAILED',
            message: 'Failed to exchange authorization code for tokens'
          }
        });
      }

      // Get user profile from Google
      const profileResult = await googleOAuthService.getUserProfile(tokenResult.data.access_token);
      
      if (!profileResult.success || !profileResult.data) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'PROFILE_FETCH_FAILED',
            message: 'Failed to fetch user profile from Google'
          }
        });
      }

      // Validate Google profile
      const validation = googleOAuthService.validateGoogleProfile(profileResult.data);
      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_GOOGLE_PROFILE',
            message: 'Invalid Google profile data',
            details: validation.errors
          }
        });
      }

      // Process OAuth login through AuthService
      const authResult = await authService.googleOAuthLogin(profileResult.data);

      if (!authResult.success) {
        return res.status(400).json(authResult);
      }

      res.json({
        success: true,
        data: authResult.data,
        message: authResult.message
      });

    } catch (error: any) {
      console.error('Google OAuth callback error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'GOOGLE_OAUTH_CALLBACK_ERROR',
          message: 'Failed to process Google OAuth callback'
        }
      });
    }
    return;
  }

  static async googleIdTokenLogin(req: Request, res: Response) {
    try {
      // Check validation results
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

      const { idToken } = req.body;

      console.log('🔄 Processing Google ID token login...');

      // Verify ID token and get profile
      const profileResult = await googleOAuthService.verifyIdToken(idToken);
      
      if (!profileResult.success || !profileResult.data) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'ID_TOKEN_VERIFICATION_FAILED',
            message: 'Failed to verify Google ID token'
          }
        });
      }

      // Validate Google profile
      const validation = googleOAuthService.validateGoogleProfile(profileResult.data);
      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_GOOGLE_PROFILE',
            message: 'Invalid Google profile data',
            details: validation.errors
          }
        });
      }

      // Process OAuth login through AuthService
      const authResult = await authService.googleOAuthLogin(profileResult.data);

      if (!authResult.success) {
        return res.status(400).json(authResult);
      }

      res.json({
        success: true,
        data: authResult.data,
        message: authResult.message
      });

    } catch (error: any) {
      console.error('Google ID token login error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'GOOGLE_ID_TOKEN_ERROR',
          message: 'Failed to process Google ID token login'
        }
      });
    }
    return;
  }

  static async unlinkGoogleAccount(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user?.id;
      
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated'
          }
        });
      }

      const result = await authService.unlinkGoogleAccount(userId);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: result.message
      });

    } catch (error: any) {
      console.error('Unlink Google account error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'UNLINK_GOOGLE_ERROR',
          message: 'Failed to unlink Google account'
        }
      });
    }
    return;
  }

  // ============================================================================
  // HEALTH CHECK
  // ============================================================================

  static async health(req: Request, res: Response) {
    try {
      res.json({
        success: true,
        data: {
          service: 'auth-service',
          status: 'healthy',
          timestamp: new Date().toISOString(),
          version: '1.0.0'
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
} 