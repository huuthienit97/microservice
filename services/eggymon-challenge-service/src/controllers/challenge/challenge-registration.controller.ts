/**
 * Challenge Registration Controller
 * Handles participant registration with admin approval system
 */

import { Request, Response, NextFunction } from 'express';
import { participantRegistrationService } from '../../services/challenge/participants/participant-registration.service';
import Joi from 'joi';

export class ChallengeRegistrationController {
  /**
   * Register for a challenge - admin approval required
   */
  async registerForChallenge(req: Request, res: Response): Promise<Response> {
    try {
      const { challengeId } = req.params;
      
      // Validation schema
      const schema = Joi.object({
        fullName: Joi.string()
          .min(2)
          .max(100)
          .required()
          .messages({
            'string.min': 'Full name must be at least 2 characters',
            'string.max': 'Full name cannot exceed 100 characters',
            'any.required': 'Full name is required',
          }),
        introduction: Joi.string()
          .min(10)
          .max(500)
          .required()
          .messages({
            'string.min': 'Introduction must be at least 10 characters',
            'string.max': 'Introduction cannot exceed 500 characters',
            'any.required': 'Introduction is required',
          }),
        referralCode: Joi.string()
          .max(50)
          .optional(),
      });

      const { error, value } = schema.validate(req.body);
      if (error) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            details: error.details[0].message,
          },
        });
      }

      // Get user info from auth context
      const userId = (req as any).user?.userId || (req as any).user?.id;
      const userEmail = (req as any).user?.email;
      const userName = (req as any).user?.name || (req as any).user?.username;

      // Validate required user data
      if (!userId || !userEmail) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User authentication required with valid email',
          },
        });
      }

      // In production, uncomment this:
      // if (!userId) {
      //   return res.status(401).json({
      //     success: false,
      //     error: {
      //       code: 'UNAUTHORIZED',
      //       message: 'User authentication required',
      //     },
      //   });
      // }

      const result = await participantRegistrationService.registerForChallenge({
        challengeId,
        userId,
        userEmail: userEmail || '',
        userName: userName || 'Unknown User',
        fullName: value.fullName,
        introduction: value.introduction,
        referralCode: value.referralCode,
      });

      if (!result.success) {
        const statusCode = 
          result.error?.code === 'CHALLENGE_NOT_FOUND' ? 404 :
          result.error?.code === 'ALREADY_REGISTERED' ? 409 :
          result.error?.code === 'REGISTRATION_CLOSED' ? 400 :
          400;
        
        return res.status(statusCode).json(result);
      }

      // Return success with registration request
      return res.status(201).json({
        success: true,
        data: {
          participant: result.data?.participant,
          registrationRequest: result.data?.registrationRequest,
          message: 'Registration request submitted successfully. Waiting for admin approval.',
        },
      });
    } catch (error: any) {
      console.error('Registration controller error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to process registration',
        },
      });
    }
  }

  // Payment webhook removed - using admin approval system instead

  /**
   * Cancel registration
   */
  async cancelRegistration(req: Request, res: Response): Promise<Response> {
    try {
      const { challengeId, participantId } = req.params;
      
      // Validate user has permission to cancel
      const userId = (req as any).user?.userId || (req as any).user?.id;
      const userRole = (req as any).user?.role;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User authentication required',
          },
        });
      }

      // TODO: Check if user owns this registration or is admin
      // For now, we'll allow cancellation

      const reason = req.body.reason || 'User requested cancellation';

      const result = await participantRegistrationService.cancelRegistration(
        participantId,
        reason
      );

      if (!result.success) {
        return res.status(400).json(result);
      }

      return res.status(200).json({
        success: true,
        data: result.data,
        message: 'Registration cancelled successfully',
      });
    } catch (error: any) {
      console.error('Cancel registration error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to cancel registration',
        },
      });
    }
  }

  // Payment status methods removed - using admin approval system instead

  /**
   * Get registration status
   */
  async getRegistrationStatus(req: Request, res: Response): Promise<Response> {
    try {
      const { challengeId } = req.params;
      const userId = (req as any).user?.userId || (req as any).user?.id;

      // If no user is authenticated, return not registered (optional auth)
      if (!userId) {
        return res.status(200).json({
          success: true,
          data: {
            isRegistered: false,
            status: null,
            participant: null,
          },
        });
      }

      // Get registration status from service
      const result = await participantRegistrationService.getRegistrationStatus(
        challengeId,
        userId
      );

      return res.status(200).json(result);
    } catch (error: any) {
      console.error('Get registration status error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to get registration status',
        },
      });
    }
  }

  /**
   * Get pending registration requests for admin review
   */
  async getPendingRegistrationRequests(req: Request, res: Response): Promise<Response> {
    try {
      const { challengeId } = req.params;
      const { page = 1, limit = 20 } = req.query;

      const result = await participantRegistrationService.getPendingRegistrationRequests(
        challengeId,
        parseInt(page as string),
        parseInt(limit as string)
      );

      if (!result.success) {
        return res.status(400).json(result);
      }

      return res.status(200).json({
        success: true,
        data: result.data,
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error('Get pending registration requests error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch pending registration requests',
        },
        timestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * Approve or reject registration request (Admin only)
   */
  async processRegistrationRequest(req: Request, res: Response): Promise<Response> {
    try {
      const { participantId } = req.params;
      const { action, adminNotes } = req.body;

      // Validate action
      if (!['approve', 'reject'].includes(action)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ACTION',
            message: 'Action must be either "approve" or "reject"',
          },
        });
      }

      // Get admin user ID from auth context
      const adminUserId = (req as any).user?.userId || (req as any).user?.id;

      const result = await participantRegistrationService.processRegistrationRequest(
        participantId,
        action,
        adminNotes,
        adminUserId
      );

      if (!result.success) {
        return res.status(400).json(result);
      }

      return res.status(200).json({
        success: true,
        data: result.data,
        message: `Registration request ${action}d successfully`,
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error('Process registration request error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to process registration request',
        },
        timestamp: new Date().toISOString(),
      });
    }
  }
}

export const challengeRegistrationController = new ChallengeRegistrationController();
