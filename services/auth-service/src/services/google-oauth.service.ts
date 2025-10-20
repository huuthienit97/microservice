// ============================================================================
// GOOGLE OAUTH SERVICE - Google Authentication Integration
// ============================================================================

import { google } from 'googleapis';
import { 
  ApiResponse,
  ErrorUtils,
  ValidationUtils
} from '@microservice/shared';

export interface GoogleProfile {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
  locale: string;
}

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scope: string[];
}

export class GoogleOAuthService {
  private oauth2Client: any;
  private config: GoogleOAuthConfig;

  constructor(config: GoogleOAuthConfig) {
    this.config = config;
    this.oauth2Client = new google.auth.OAuth2(
      config.clientId,
      config.clientSecret,
      config.redirectUri
    );
  }

  // ============================================================================
  // GOOGLE OAUTH METHODS
  // ============================================================================

  /**
   * Generate Google OAuth authorization URL
   */
  generateAuthUrl(state?: string): string {
    try {
      const scopes = this.config.scope;
      
      const authUrl = this.oauth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: scopes,
        state: state || '',
        prompt: 'select_account'
      });

      console.log('✅ Generated Google OAuth URL:', authUrl);
      return authUrl;

    } catch (error: any) {
      console.error('❌ Failed to generate Google OAuth URL:', error);
      throw new Error('Failed to generate authorization URL');
    }
  }

  /**
   * Exchange authorization code for tokens
   */
  async exchangeCodeForTokens(code: string): Promise<ApiResponse<any>> {
    try {
      if (!code) {
        return {
          success: false,
          error: ErrorUtils.createApiError('VALIDATION_ERROR', 'Authorization code is required')
        };
      }

      console.log('🔄 Exchanging authorization code for tokens...');
      
      const { tokens } = await this.oauth2Client.getToken(code);
      this.oauth2Client.setCredentials(tokens);

      console.log('✅ Successfully exchanged code for tokens');
      
      return {
        success: true,
        data: tokens,
        message: 'Successfully exchanged authorization code'
      };

    } catch (error: any) {
      console.error('❌ Failed to exchange code for tokens:', error);
      return {
        success: false,
        error: ErrorUtils.createApiError('TOKEN_EXCHANGE_FAILED', 'Failed to exchange authorization code', error)
      };
    }
  }

  /**
   * Get user profile from Google
   */
  async getUserProfile(accessToken: string): Promise<ApiResponse<GoogleProfile>> {
    try {
      if (!accessToken) {
        return {
          success: false,
          error: ErrorUtils.createApiError('VALIDATION_ERROR', 'Access token is required')
        };
      }

      console.log('🔄 Fetching user profile from Google...');

      // Set access token
      this.oauth2Client.setCredentials({ access_token: accessToken });

      // Get user profile
      const people = google.people({ version: 'v1', auth: this.oauth2Client });
      const response = await people.people.get({
        resourceName: 'people/me',
        personFields: 'emailAddresses,names,photos,metadata'
      });

      if (!response.data) {
        return {
          success: false,
          error: ErrorUtils.createApiError('PROFILE_FETCH_FAILED', 'Failed to fetch user profile from Google')
        };
      }

      // Transform Google profile to our format
      const profile: GoogleProfile = {
        id: response.data.metadata?.sources?.[0]?.id || '',
        email: response.data.emailAddresses?.[0]?.value || '',
        verified_email: response.data.emailAddresses?.[0]?.metadata?.verified || false,
        name: response.data.names?.[0]?.displayName || '',
        given_name: response.data.names?.[0]?.givenName || '',
        family_name: response.data.names?.[0]?.familyName || '',
        picture: response.data.photos?.[0]?.url || '',
        locale: 'en'
      };

      // Validate required fields
      if (!profile.email || !profile.id) {
        return {
          success: false,
          error: ErrorUtils.createApiError('INVALID_PROFILE', 'Invalid Google profile data')
        };
      }

      console.log('✅ Successfully fetched Google profile:', {
        id: profile.id,
        email: profile.email,
        name: profile.name
      });

      return {
        success: true,
        data: profile,
        message: 'User profile retrieved successfully'
      };

    } catch (error: any) {
      console.error('❌ Failed to fetch Google profile:', error);
      return {
        success: false,
        error: ErrorUtils.createApiError('PROFILE_FETCH_FAILED', 'Failed to fetch user profile from Google', error)
      };
    }
  }

  /**
   * Verify Google ID token (alternative method for client-side auth)
   */
  async verifyIdToken(idToken: string): Promise<ApiResponse<GoogleProfile>> {
    try {
      if (!idToken) {
        return {
          success: false,
          error: ErrorUtils.createApiError('VALIDATION_ERROR', 'ID token is required')
        };
      }

      console.log('🔄 Verifying Google ID token...');

      const ticket = await this.oauth2Client.verifyIdToken({
        idToken: idToken,
        audience: this.config.clientId
      });

      const payload = ticket.getPayload();
      
      if (!payload) {
        return {
          success: false,
          error: ErrorUtils.createApiError('INVALID_TOKEN', 'Invalid Google ID token')
        };
      }

      // Transform payload to GoogleProfile
      const profile: GoogleProfile = {
        id: payload.sub || '',
        email: payload.email || '',
        verified_email: payload.email_verified || false,
        name: payload.name || '',
        given_name: payload.given_name || '',
        family_name: payload.family_name || '',
        picture: payload.picture || '',
        locale: payload.locale || 'en'
      };

      console.log('✅ Successfully verified Google ID token:', {
        id: profile.id,
        email: profile.email,
        name: profile.name
      });

      return {
        success: true,
        data: profile,
        message: 'Google ID token verified successfully'
      };

    } catch (error: any) {
      console.error('❌ Failed to verify Google ID token:', error);
      return {
        success: false,
        error: ErrorUtils.createApiError('TOKEN_VERIFICATION_FAILED', 'Failed to verify Google ID token', error)
      };
    }
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Check if Google OAuth is properly configured
   */
  isConfigured(): boolean {
    return !!(
      this.config.clientId && 
      this.config.clientSecret && 
      this.config.redirectUri &&
      this.config.scope.length > 0
    );
  }

  /**
   * Generate random state for CSRF protection
   */
  generateState(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  /**
   * Validate Google profile data
   */
  validateGoogleProfile(profile: GoogleProfile): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!profile.id) {
      errors.push('Google ID is required');
    }

    if (!profile.email || !ValidationUtils.isValidEmail(profile.email)) {
      errors.push('Valid email is required');
    }

    if (!profile.verified_email) {
      errors.push('Email must be verified by Google');
    }

    if (!profile.given_name || profile.given_name.length < 1) {
      errors.push('First name is required');
    }

    if (!profile.family_name || profile.family_name.length < 1) {
      errors.push('Last name is required');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

export function createGoogleOAuthService(): GoogleOAuthService {
  const config: GoogleOAuthConfig = {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI || '',
    scope: (process.env.GOOGLE_SCOPE || 'profile email').split(' ')
  };

  if (!config.clientId || !config.clientSecret) {
    throw new Error('Google OAuth configuration is missing. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET environment variables.');
  }

  return new GoogleOAuthService(config);
}
