import { Request } from 'express';

// Extend Express Request interface to include user and permissions
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        firstName?: string;
        lastName?: string;
        organizationId?: string;
        permissions?: {
          level: number;
          roles: string[];
          organizationId?: string;
        };
      };
      userPermissions?: {
        level: number;
        roles: string[];
        organizationId?: string;
        canAccess: (resource: string, action: string) => boolean;
      };
    }
  }
}

export {};