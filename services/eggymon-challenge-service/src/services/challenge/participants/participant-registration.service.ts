/**
 * Participant Registration Service
 * Handles participant registration with admin approval system
 */

import { PrismaClient } from '@prisma/client';
import { emailService } from '../../email.service';

// Service Result type
export interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

const prisma = new PrismaClient() as any;

export interface RegisterParticipantRequest {
  challengeId: string;
  userId: string;
  userEmail: string;
  userName: string;
  fullName: string;
  introduction: string;
  referralCode?: string;
}

export interface RegistrationStatus {
  isRegistered: boolean;
  status: 'REGISTERED' | 'PENDING_ADMIN_APPROVAL' | 'QUALIFIED' | 'SUBMITTED' | 'ELIMINATED' | 'WINNER' | 'DISQUALIFIED' | null;
  participant: any | null;
}

export class ParticipantRegistrationService {
  /**
   * Register participant for a challenge - admin approval required
   */
  async registerForChallenge(
    data: RegisterParticipantRequest
  ): Promise<ServiceResult<{
    participant: any;
    registrationRequest: any;
  }>> {
    try {
      // 1. Validate challenge exists and is open for registration
      const challenge = await prisma.challenge.findUnique({
        where: { id: data.challengeId },
        include: {
          rounds: {
            orderBy: { roundNumber: 'asc' },
            take: 1,
          },
        },
      });

      if (!challenge) {
        return {
          success: false,
          error: {
            code: 'CHALLENGE_NOT_FOUND',
            message: 'Challenge not found',
          },
        };
      }

      // Check if registration is open
      const now = new Date();
      if (challenge.registrationStartDate > now) {
        return {
          success: false,
          error: {
            code: 'REGISTRATION_NOT_STARTED',
            message: 'Registration has not started yet',
          },
        };
      }

      if (challenge.registrationEndDate < now) {
        return {
          success: false,
          error: {
            code: 'REGISTRATION_CLOSED',
            message: 'Registration has ended',
          },
        };
      }

      // 2. Check if user already registered
      const existingParticipant = await prisma.participant.findFirst({
        where: {
          challengeId: data.challengeId,
          userId: data.userId,
        },
      });

      if (existingParticipant) {
        return {
          success: false,
          error: {
            code: 'ALREADY_REGISTERED',
            message: 'User already registered for this challenge',
          },
        };
      }

      // 3. Create participant with pending admin approval status
      const participantStatus = 'PENDING_ADMIN_APPROVAL';

      const participant = await prisma.participant.create({
        data: {
          challengeId: data.challengeId,
          userId: data.userId,
          submissionStatus: participantStatus,
          registrationDate: new Date(),
          paymentRequired: challenge.entryFee > 0,
          entryFeePaid: false,
          notificationPrefs: {
            email: data.userEmail,
            userName: data.userName,
            fullName: data.fullName,
            introduction: data.introduction,
            referralCode: data.referralCode,
            registrationRequestDate: new Date().toISOString(),
            adminApprovalStatus: 'PENDING',
          },
        },
      });

      // 4. Create registration request record
      const registrationRequest = {
        id: `reg-${participant.id}`,
        participantId: participant.id,
        challengeId: data.challengeId,
        fullName: data.fullName,
        email: data.userEmail,
        introduction: data.introduction,
        submittedAt: new Date().toISOString(),
        status: 'PENDING',
        adminNotes: null,
        approvedAt: null,
        rejectedAt: null,
      };

      // 5. Return success with registration request
      return {
        success: true,
        data: {
          participant,
          registrationRequest,
        },
      };
    } catch (error: any) {
      console.error('Register participant error:', error);
      return {
        success: false,
        error: {
          code: 'REGISTRATION_ERROR',
          message: error.message || 'Failed to register participant',
        },
      };
    }
  }

  /**
   * Get registration status for a user in a challenge
   */
  async getRegistrationStatus(
    challengeId: string,
    userId: string
  ): Promise<ServiceResult<RegistrationStatus>> {
    try {
      // Find participant record
      console.log('🔍 Finding participant for:', { challengeId, userId });
      const participant = await prisma.participant.findFirst({
        where: {
          challengeId,
          userId,
        },
      });
      console.log('📊 Found participant:', participant ? 'Yes' : 'No');

      if (!participant) {
        return {
          success: true,
          data: {
            isRegistered: false,
            status: null,
            participant: null,
          },
        };
      }

      // Map submission status to registration status
      let status: 'REGISTERED' | 'PENDING_ADMIN_APPROVAL' | 'QUALIFIED' | 'SUBMITTED' | 'ELIMINATED' | 'WINNER' | 'DISQUALIFIED' = 'REGISTERED';

      if (participant.submissionStatus === 'PENDING_ADMIN_APPROVAL') {
        status = 'PENDING_ADMIN_APPROVAL';
      } else if (participant.entryFeePaid) {
        status = 'QUALIFIED';
      } else if (participant.submissionStatus === 'SUBMITTED') {
        status = 'SUBMITTED';
      } else if (participant.isEliminated) {
        status = 'ELIMINATED';
      }

      return {
        success: true,
        data: {
          isRegistered: true,
          status,
          participant,
        },
      };
    } catch (error: any) {
      console.error('Get registration status error:', error);
      return {
        success: false,
        error: {
          code: 'STATUS_ERROR',
          message: error.message || 'Failed to get registration status',
        },
      };
    }
  }

  /**
   * Get all pending registration requests for admin review
   */
  async getPendingRegistrationRequests(
    challengeId?: string,
    page: number = 1,
    limit: number = 20
  ): Promise<ServiceResult<{
    requests: any[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasMore: boolean;
    };
  }>> {
    try {
      const skip = (page - 1) * limit;

      // Build where clause
      const where: any = {
        submissionStatus: 'PENDING_ADMIN_APPROVAL',
      };

      if (challengeId) {
        where.challengeId = challengeId;
      }

      // Get participants with pending admin approval
      const [participants, total] = await Promise.all([
        prisma.participant.findMany({
          where,
          include: {
            challenge: {
              select: {
                id: true,
                title: true,
                entryFee: true,
              },
            },
          },
          skip,
          take: limit,
          orderBy: {
            registrationDate: 'desc',
          },
        }),
        prisma.participant.count({ where }),
      ]);

      // Transform to registration requests
      const requests = participants.map((participant: any) => ({
        id: `reg-${participant.id}`,
        participantId: participant.id,
        challengeId: participant.challengeId,
        challengeTitle: participant.challenge.title,
        entryFee: Number(participant.challenge.entryFee) || 0,
        fullName: (participant.notificationPrefs as any)?.fullName || '',
        email: (participant.notificationPrefs as any)?.email || '',
        introduction: (participant.notificationPrefs as any)?.introduction || '',
        submittedAt: participant.registrationDate.toISOString(),
        status: 'PENDING',
        adminNotes: null,
      }));

      const totalPages = Math.ceil(total / limit);
      const hasMore = page < totalPages;

      return {
        success: true,
        data: {
          requests,
          pagination: {
            page,
            limit,
            total,
            totalPages,
            hasMore,
          },
        },
      };
    } catch (error: any) {
      console.error('Get pending registration requests error:', error);
      return {
        success: false,
        error: {
          code: 'FETCH_REQUESTS_ERROR',
          message: error.message || 'Failed to fetch pending registration requests',
        },
      };
    }
  }

  /**
   * Approve or reject registration request
   */
  async processRegistrationRequest(
    participantId: string,
    action: 'approve' | 'reject',
    adminNotes?: string,
    adminUserId?: string
  ): Promise<ServiceResult<any>> {
    try {
      // Get participant
      const participant = await prisma.participant.findUnique({
        where: { id: participantId },
        include: {
          challenge: true,
        },
      });

      if (!participant) {
        return {
          success: false,
          error: {
            code: 'PARTICIPANT_NOT_FOUND',
            message: 'Participant not found',
          },
        };
      }

      if (participant.submissionStatus !== 'PENDING_ADMIN_APPROVAL') {
        return {
          success: false,
          error: {
            code: 'INVALID_STATUS',
            message: 'Participant is not pending admin approval',
          },
        };
      }

      const updateData: any = {
        notificationPrefs: {
          ...(participant.notificationPrefs as any || {}),
          adminApprovalStatus: action.toUpperCase(),
          adminNotes: adminNotes,
          processedBy: adminUserId,
          processedAt: new Date().toISOString(),
        },
      };

      if (action === 'approve') {
        // Approve registration
        updateData.submissionStatus = 'REGISTERED';
        // Note: approvedAt field doesn't exist in schema, using notificationPrefs instead
      } else {
        // Reject registration
        updateData.submissionStatus = 'DISQUALIFIED';
        // Note: rejectedAt field doesn't exist in schema, using notificationPrefs instead
      }

      const updatedParticipant = await prisma.participant.update({
        where: { id: participantId },
        data: updateData,
      });

      // Update challenge participant count
      if (action === 'approve') {
        // Increment participant count when approving registration
        await prisma.challenge.update({
          where: { id: participant.challengeId },
          data: {
            participantCount: {
              increment: 1,
            },
          },
        });
      }

      // Send email notification
      try {
        const participantEmail = (participant.notificationPrefs as any)?.email;
        const participantName = (participant.notificationPrefs as any)?.fullName || (participant.notificationPrefs as any)?.userName || 'Participant';

        if (participantEmail) {
          if (action === 'approve') {
            // Send approval email
            await emailService.sendRegistrationApprovalEmail({
              to: participantEmail,
              participantName,
              challengeTitle: participant.challenge.title,
              challengeId: participant.challenge.id,
              adminNotes,
            });

            // If challenge has entry fee, send payment request email
            if (participant.challenge.entryFee > 0) {
              const paymentInstructions = `
                Please send $${participant.challenge.entryFee} to our designated payment address.
                Payment methods: USDC/USDT on Polygon network
                Contact: support@nextvisions.ai for payment details
                Reference: Challenge ${participant.challenge.title} - Participant ${participantId}
              `;

              await emailService.sendPaymentRequestEmail({
                to: participantEmail,
                participantName,
                challengeTitle: participant.challenge.title,
                challengeId: participant.challenge.id,
                entryFee: participant.challenge.entryFee,
                paymentInstructions,
              });
            }
          } else {
            // Send rejection email
            await emailService.sendRegistrationRejectionEmail({
              to: participantEmail,
              participantName,
              challengeTitle: participant.challenge.title,
              challengeId: participant.challenge.id,
              adminNotes,
            });
          }
        }
      } catch (emailError) {
        console.error('Failed to send notification email:', emailError);
        // Don't fail the registration process if email fails
      }

      return {
        success: true,
        data: {
          participant: updatedParticipant,
          action,
          adminNotes,
          processedAt: new Date().toISOString(),
        },
      };
    } catch (error: any) {
      console.error('Process registration request error:', error);
      return {
        success: false,
        error: {
          code: 'PROCESS_REQUEST_ERROR',
          message: error.message || 'Failed to process registration request',
        },
      };
    }
  }

  /**
   * Cancel registration and request refund if applicable
   */
  async cancelRegistration(
    participantId: string,
    reason?: string
  ): Promise<ServiceResult<any>> {
    try {
      const participant = await prisma.participant.findUnique({
        where: { id: participantId },
      });

      if (!participant) {
        return {
          success: false,
          error: {
            code: 'PARTICIPANT_NOT_FOUND',
            message: 'Participant not found',
          },
        };
      }

      // Update participant status
      const updatedParticipant = await prisma.participant.update({
        where: { id: participantId },
        data: {
          submissionStatus: 'DISQUALIFIED',
          notificationPrefs: {
            ...(participant.notificationPrefs as any || {}),
            cancellationReason: reason,
            cancelledAt: new Date().toISOString(),
          },
        },
      });

      return {
        success: true,
        data: updatedParticipant,
      };
    } catch (error: any) {
      console.error('Cancel registration error:', error);
      return {
        success: false,
        error: {
          code: 'CANCELLATION_ERROR',
          message: error.message || 'Failed to cancel registration',
        },
      };
    }
  }
}

export const participantRegistrationService = new ParticipantRegistrationService();