import { Request, Response } from 'express';
import { challengeParticipantService } from '../../services/challenge/participants/participant.service';
import { challengeIdStringSchema } from '../../validators/challenge.validators';
import { participantQuerySchema, participantUpdateSchema } from '../../validators/participant.validators';
import Joi from 'joi';

export class ChallengeParticipantController {
  /**
   * Get all participants for a challenge
   */
  async getParticipants(req: Request, res: Response) {
    try {
      const { challengeId } = req.params;
      
      // Validate challenge ID
      const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
      if (challengeIdError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_CHALLENGE_ID',
            message: challengeIdError.details[0].message,
          },
        });
      }

      // Validate query parameters
      const { error: queryError, value: queryParams } = participantQuerySchema.validate(req.query);
      if (queryError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_QUERY_PARAMS',
            message: queryError.details[0].message,
          },
        });
      }

      const result = await challengeParticipantService.getParticipants(challengeId, queryParams);
      
      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(200).json(result);
    } catch (error: any) {
      console.error('Error getting challenge participants:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while retrieving participants',
        },
      });
    }
  }

  /**
   * Get participant statistics for a challenge
   */
  async getParticipantStats(req: Request, res: Response) {
    try {
      const { challengeId } = req.params;
      
      // Validate challenge ID
      const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
      if (challengeIdError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_CHALLENGE_ID',
            message: challengeIdError.details[0].message,
          },
        });
      }

      const result = await challengeParticipantService.getParticipantStats(challengeId);
      
      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(200).json(result);
    } catch (error: any) {
      console.error('Error getting participant stats:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while retrieving participant statistics',
        },
      });
    }
  }

  /**
   * Get single participant details
   */
  async getParticipantById(req: Request, res: Response) {
    try {
      const { challengeId, participantId } = req.params;
      
      // Validate IDs
      const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
      if (challengeIdError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_CHALLENGE_ID',
            message: challengeIdError.details[0].message,
          },
        });
      }

      const { error: participantIdError } = challengeIdStringSchema.validate(participantId);
      if (participantIdError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_PARTICIPANT_ID',
            message: 'Participant ID must be a valid CUID format',
          },
        });
      }

      const result = await challengeParticipantService.getParticipantById(challengeId, participantId);
      
      if (!result.success) {
        return res.status(404).json(result);
      }

      res.status(200).json(result);
    } catch (error: any) {
      console.error('Error getting participant by ID:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while retrieving participant details',
        },
      });
    }
  }

  /**
   * Update participant status or details
   */
  async updateParticipant(req: Request, res: Response) {
    try {
      const { challengeId, participantId } = req.params;
      
      // Validate IDs
      const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
      if (challengeIdError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_CHALLENGE_ID',
            message: challengeIdError.details[0].message,
          },
        });
      }

      const { error: participantIdError } = challengeIdStringSchema.validate(participantId);
      if (participantIdError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_PARTICIPANT_ID',
            message: 'Participant ID must be a valid CUID format',
          },
        });
      }

      // Validate update data
      const { error: updateError, value: updateData } = participantUpdateSchema.validate(req.body);
      if (updateError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_UPDATE_DATA',
            message: updateError.details[0].message,
          },
        });
      }

      const result = await challengeParticipantService.updateParticipant(challengeId, participantId, updateData);
      
      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(200).json(result);
    } catch (error: any) {
      console.error('Error updating participant:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while updating participant',
        },
      });
    }
  }

  /**
   * Remove participant from challenge
   */
  async removeParticipant(req: Request, res: Response) {
    try {
      const { challengeId, participantId } = req.params;
      
      // Validate IDs
      const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
      if (challengeIdError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_CHALLENGE_ID',
            message: challengeIdError.details[0].message,
          },
        });
      }

      const { error: participantIdError } = challengeIdStringSchema.validate(participantId);
      if (participantIdError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_PARTICIPANT_ID',
            message: 'Participant ID must be a valid CUID format',
          },
        });
      }

      const result = await challengeParticipantService.removeParticipant(challengeId, participantId);
      
      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(200).json(result);
    } catch (error: any) {
      console.error('Error removing participant:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while removing participant',
        },
      });
    }
  }

  /**
   * Bulk update participants
   */
  async bulkUpdateParticipants(req: Request, res: Response) {
    try {
      const { challengeId } = req.params;
      
      // Validate challenge ID
      const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
      if (challengeIdError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_CHALLENGE_ID',
            message: challengeIdError.details[0].message,
          },
        });
      }

      // Validate bulk update data
      const bulkUpdateSchema = Joi.object({
        participantIds: Joi.array().items(Joi.string().pattern(/^[a-z0-9]{25}$/)).min(1).required(),
        updateData: participantUpdateSchema.required(),
      });

      const { error: bulkError, value: bulkData } = bulkUpdateSchema.validate(req.body);
      if (bulkError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_BULK_UPDATE_DATA',
            message: bulkError.details[0].message,
          },
        });
      }

      const result = await challengeParticipantService.bulkUpdateParticipants(
        challengeId, 
        bulkData.participantIds, 
        bulkData.updateData
      );
      
      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(200).json(result);
    } catch (error: any) {
      console.error('Error bulk updating participants:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while bulk updating participants',
        },
      });
    }
  }

  /**
   * Export participants data
   */
  async exportParticipants(req: Request, res: Response) {
    try {
      const { challengeId } = req.params;
      const { format = 'json' } = req.query;
      
      // Validate challenge ID
      const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
      if (challengeIdError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_CHALLENGE_ID',
            message: challengeIdError.details[0].message,
          },
        });
      }

      const result = await challengeParticipantService.exportParticipants(challengeId, format as string);
      
      if (!result.success) {
        return res.status(400).json(result);
      }

      // Set appropriate headers for download
      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="challenge-${challengeId}-participants.csv"`);
      } else {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="challenge-${challengeId}-participants.json"`);
      }

      res.status(200).send(result.data);
    } catch (error: any) {
      console.error('Error exporting participants:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while exporting participants',
        },
      });
    }
  }
}

export const challengeParticipantController = new ChallengeParticipantController();