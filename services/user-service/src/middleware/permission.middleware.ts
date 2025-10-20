import { Request, Response, NextFunction } from 'express';

// ============================================================================
// PERMISSION MIDDLEWARE
// ============================================================================

// @ts-ignore
export const requirePermission = (permission: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // For now, we'll just check if user is authenticated and has admin role
      // In the future, this can be expanded to check specific permissions
      
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required'
          }
        });
      }

      // Check if user has the required permission
      const userPermissions = req.user.permissions || [];
      
      // Check for exact permission match or wildcard permission
      const hasPermission = userPermissions.includes(permission) || 
                           userPermissions.includes('*') || 
                           userPermissions.includes(permission.split(':')[0] + ':*');
      
      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: `Permission '${permission}' required`
          }
        });
      }

      return next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'PERMISSION_CHECK_ERROR',
          message: 'Error checking permissions'
        }
      });
    }
  };
};

export default requirePermission;