// ============================================================================
// USER CONTROLLER UTILITIES
// ============================================================================

import { Request, Response } from 'express';
import { validationResult } from 'express-validator';

// ============================================================================
// ERROR HANDLING UTILITIES
// ============================================================================

export const handleValidationError = (req: Request, res: Response): boolean => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: errors.array()
      }
    });
    return true;
  }
  return false;
};

export const handleError = (res: Response, error: any, defaultCode: string, defaultMessage: string): Response => {
  console.error(`${defaultCode}:`, error);
  
  // Handle specific error types
  if (error.message.includes('already exists')) {
    return res.status(409).json({
      success: false,
      error: {
        code: 'RESOURCE_EXISTS',
        message: error.message
      }
    });
  }
  
  if (error.message.includes('not found')) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'RESOURCE_NOT_FOUND',
        message: error.message
      }
    });
  }
  
  // Default error response (include original message for easier debugging in development)
  return res.status(500).json({
    success: false,
    error: {
      code: defaultCode,
      message: error?.message || defaultMessage
    }
  });
};

// ============================================================================
// JWT TOKEN UTILITIES
// ============================================================================

export const extractUserFromToken = (req: Request): any => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return null;
  
  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.decode(token);
    return decoded && typeof decoded === 'object' ? decoded : null;
  } catch (error) {
    console.log('Could not decode JWT token:', error);
    return null;
  }
};

// ============================================================================
// RESPONSE UTILITIES
// ============================================================================

export const sendSuccessResponse = (res: Response, data: any, message?: string, statusCode: number = 200) => {
  res.status(statusCode).json({
    success: true,
    data,
    ...(message && { message })
  });
};

export const sendErrorResponse = (res: Response, code: string, message: string, statusCode: number = 500) => {
  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message
    }
  });
};

// ============================================================================
// PROFILE UTILITIES
// ============================================================================

export const buildProfileUpdateData = (decoded: any, authUser: any) => {
  const updateData: any = {};
  
  if (decoded?.firstName !== undefined) updateData.firstName = decoded.firstName;
  if (decoded?.lastName !== undefined) updateData.lastName = decoded.lastName;
  if (authUser?.organizationId !== undefined) updateData.organizationId = authUser.organizationId;
  
  // Build displayName if we have firstName/lastName
  if (decoded?.firstName && decoded?.lastName) {
    updateData.displayName = `${decoded.firstName} ${decoded.lastName}`;
  }
  
  return updateData;
}; 