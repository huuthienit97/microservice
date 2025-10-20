// ============================================================================
// SHARED UTILITIES FOR MICROSERVICE SYSTEM
// ============================================================================

import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { JWTPayload, ApiResponse, ApiError } from '../types';

// ============================================================================
// JWT UTILITIES
// ============================================================================

export class JWTUtils {
  static generateAccessToken(payload: Omit<JWTPayload, 'iat' | 'exp'>, secret: string, expiresIn: string): string {
    return jwt.sign(payload as object, secret, { expiresIn });
  }

  static generateRefreshToken(userId: string, secret: string, expiresIn: string): string {
    return jwt.sign({ userId, type: 'refresh' } as object, secret, { expiresIn });
  }

  static verifyToken(token: string, secret: string): JWTPayload {
    return jwt.verify(token, secret) as JWTPayload;
  }

  static decodeToken(token: string): JWTPayload | null {
    try {
      return jwt.decode(token) as JWTPayload;
    } catch {
      return null;
    }
  }
}

// ============================================================================
// PASSWORD UTILITIES
// ============================================================================

export class PasswordUtils {
  private static readonly SALT_ROUNDS = 12;

  static async hash(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }

  static async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static validate(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

// ============================================================================
// VALIDATION UTILITIES
// ============================================================================

export class ValidationUtils {
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  static isValidUsername(username: string): boolean {
    const usernameRegex = /^[a-zA-Z0-9_-]{3,20}$/;
    return usernameRegex.test(username);
  }

  static isValidSlug(slug: string): boolean {
    const slugRegex = /^[a-z0-9-]+$/;
    return slugRegex.test(slug);
  }

  static sanitizeInput(input: string): string {
    return input.trim().replace(/[<>]/g, '');
  }

  static isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }
}

// ============================================================================
// API RESPONSE UTILITIES
// ============================================================================

export class ResponseUtils {
  static success<T>(data: T, message?: string): ApiResponse<T> {
    return {
      success: true,
      data,
      message
    };
  }

  static error(error: ApiError): ApiResponse {
    return {
      success: false,
      error
    };
  }

  static paginated<T>(
    data: T[],
    page: number,
    limit: number,
    total: number,
    message?: string
  ): ApiResponse<T[]> {
    return {
      success: true,
      data,
      message,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }
}

// ============================================================================
// ERROR UTILITIES
// ============================================================================

export class ErrorUtils {
  static createApiError(code: string, message: string, details?: any): ApiError {
    return {
      code,
      message,
      details
    };
  }

  static isApiError(error: any): error is ApiError {
    return error && typeof error.code === 'string' && typeof error.message === 'string';
  }
}

// ============================================================================
// STRING UTILITIES
// ============================================================================

export class StringUtils {
  static generateSlug(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9 -]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  static generateRandomString(length: number = 32): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  static truncate(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }

  static capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }

  static camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  }

  static snakeToCamel(str: string): string {
    return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
  }
}

// ============================================================================
// DATE UTILITIES
// ============================================================================

export class DateUtils {
  static addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  static addHours(date: Date, hours: number): Date {
    const result = new Date(date);
    result.setHours(result.getHours() + hours);
    return result;
  }

  static addMinutes(date: Date, minutes: number): Date {
    const result = new Date(date);
    result.setMinutes(result.getMinutes() + minutes);
    return result;
  }

  static isExpired(date: Date): boolean {
    return date < new Date();
  }

  static formatISO(date: Date): string {
    return date.toISOString();
  }

  static parseISO(dateString: string): Date {
    return new Date(dateString);
  }
}

// ============================================================================
// PERMISSION UTILITIES
// ============================================================================

export class PermissionUtils {
  static hasPermission(userPermissions: string[], requiredPermission: string): boolean {
    return userPermissions.includes(requiredPermission);
  }

  static hasAnyPermission(userPermissions: string[], requiredPermissions: string[]): boolean {
    return requiredPermissions.some(permission => userPermissions.includes(permission));
  }

  static hasAllPermissions(userPermissions: string[], requiredPermissions: string[]): boolean {
    return requiredPermissions.every(permission => userPermissions.includes(permission));
  }

  static formatPermission(resource: string, action: string): string {
    return `${resource}:${action}`;
  }

  static parsePermission(permission: string): { resource: string; action: string } {
    const [resource, action] = permission.split(':');
    return { resource, action };
  }
}

// ============================================================================
// ROLE HIERARCHY UTILITIES
// ============================================================================

export class RoleUtils {
  static canAssignRole(assignerLevel: number, targetLevel: number): boolean {
    return assignerLevel > targetLevel;
  }

  static canManageUser(managerLevel: number, userLevel: number): boolean {
    return managerLevel > userLevel;
  }

  static getHighestRoleLevel(roleLevels: number[]): number {
    return Math.max(...roleLevels);
  }

  static isSystemRole(roleLevel: number): boolean {
    return roleLevel >= 90;
  }

  static isAdminRole(roleLevel: number): boolean {
    return roleLevel >= 80;
  }

  static isManagerRole(roleLevel: number): boolean {
    return roleLevel >= 60 && roleLevel < 80;
  }

  static isMemberRole(roleLevel: number): boolean {
    return roleLevel >= 10 && roleLevel < 60;
  }
}

// ============================================================================
// LOGGING UTILITIES
// ============================================================================

export class LogUtils {
  static formatLogMessage(level: string, message: string, meta?: any): string {
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` | ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`;
  }

  static createCorrelationId(): string {
    return StringUtils.generateRandomString(16);
  }
}

// ============================================================================
// EXPORT ALL UTILITIES
// ============================================================================

export * from '../types'; 