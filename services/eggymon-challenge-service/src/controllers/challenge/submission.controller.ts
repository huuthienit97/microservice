import { Request, Response } from 'express';
import { submissionService } from '../../services/challenge/submissions/submission.service';
import Joi from 'joi';

export class SubmissionController {
  /**
   * Create a new submission for a round
   */
  async createSubmission(req: Request, res: Response) {
    try {
      const { challengeId } = req.params;
      const userId = (req as any).user?.userId || (req as any).user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated'
          }
        });
      }

      // Detect content type and parse accordingly
      const contentType = req.headers['content-type'] || '';

      let parsedData: any;
      let uploadedFileIds: string[] = [];

      if (contentType.includes('application/json')) {
        // Handle JSON request (new approach with pre-uploaded files)
        console.log('📋 Processing JSON submission request');

        try {
          parsedData = req.body;

          // Validate required fields
          if (!parsedData.participantId) {
            return res.status(400).json({
              success: false,
              error: { code: 'VALIDATION_ERROR', message: '"participantId" is required' }
            });
          }

          if (!parsedData.title || parsedData.title.trim().length === 0) {
            return res.status(400).json({
              success: false,
              error: { code: 'VALIDATION_ERROR', message: '"title" is required' }
            });
          }

          if (!parsedData.description || parsedData.description.trim().length === 0) {
            return res.status(400).json({
              success: false,
              error: { code: 'VALIDATION_ERROR', message: '"description" is required' }
            });
          }

          // Parse submissionData if it's a string
          let submissionData = parsedData.submissionData;
          if (typeof submissionData === 'string') {
            try {
              submissionData = JSON.parse(submissionData);
            } catch (e) {
              return res.status(400).json({
                success: false,
                error: { code: 'VALIDATION_ERROR', message: '"submissionData" must be valid JSON' }
              });
            }
          }

          parsedData.submissionData = submissionData;

          console.log('✅ JSON data parsed successfully');

        } catch (error) {
          console.error('❌ JSON parsing error:', error);
          return res.status(400).json({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'Invalid JSON data' }
          });
        }

      } else if (contentType.includes('multipart/form-data')) {
        // Handle multipart/form-data request (legacy approach)
        console.log('📋 Processing multipart/form-data submission request');

        const Busboy = require('busboy');
        const textFields: { [key: string]: string } = {};
        const files: Express.Multer.File[] = [];

        return new Promise<void>((resolve, reject) => {
          const busboy = Busboy({
            headers: req.headers,
            limits: {
              fileSize: 10 * 1024 * 1024, // 10MB
              files: 5
            }
          });

          busboy.on('field', (fieldname: string, val: string) => {
            textFields[fieldname] = val;
          });

          busboy.on('file', (fieldname: string, file: NodeJS.ReadableStream, filename: string, encoding: string, mimetype: string) => {
            console.log('📁 File received:', fieldname, filename, mimetype);
            const chunks: Buffer[] = [];
            file.on('data', (chunk: Buffer) => chunks.push(chunk));
            file.on('end', () => {
              const buffer = Buffer.concat(chunks);
              console.log('📁 File processed:', filename, 'size:', buffer.length);
              files.push({
                fieldname,
                originalname: filename,
                encoding,
                mimetype,
                buffer,
                size: buffer.length,
                destination: '',
                filename: filename,
                path: '',
                stream: null as any
              });
            });
          });

          busboy.on('finish', async () => {
            try {
              await processSubmission(res, challengeId, userId, textFields, files);
              resolve();
            } catch (error) {
              reject(error);
            }
          });

          busboy.on('error', (error: any) => {
            console.error('Busboy error:', error);
            reject(error);
          });

          req.pipe(busboy);
        });
      } else {
        // Handle unsupported content type
        return res.status(400).json({
          success: false,
          error: {
            code: 'UNSUPPORTED_CONTENT_TYPE',
            message: 'Unsupported content type. Use application/json or multipart/form-data'
          }
        });
      }

      // Process submission (shared logic for both JSON and multipart)
      async function processSubmission(
        res: Response,
        challengeId: string,
        userId: string,
        textFields: { [key: string]: string },
        files: Express.Multer.File[]
      ) {
        try {
          let participantId: string;
          let roundId: string | undefined;
          let title: string;
          let description: string;
          let submissionData: any;
          let uploadedFileIds: string[] = [];

          if (contentType.includes('multipart/form-data')) {
            // Get parsed fields from multipart
            participantId = textFields.participantId;
            roundId = textFields.roundId;
            title = textFields.title;
            description = textFields.description;
            const submissionDataStr = textFields.submissionData;

            console.log('🔍 Parsed multipart fields:', { participantId, roundId, title, description, submissionDataStr });
            console.log('📁 Parsed files:', files.length);

            // Parse submissionData
            try {
              submissionData = JSON.parse(submissionDataStr || '{}');
            } catch (e) {
              throw new Error('"submissionData" must be valid JSON');
            }

            // Upload files if any
            if (files.length > 0) {
              console.log('🔍 Processing multipart files:', files.length, 'files');
              const { storageClient } = await import('../../utils/storage.client');

              for (const file of files) {
                const uploadResult = await storageClient.uploadFile(
                  file.buffer,
                  file.originalname,
                  file.mimetype,
                  '', // userToken - empty for now, using internal auth
                  undefined, // folderPath
                  {
                    size: file.size,
                    uploadedBy: userId,
                    challengeId,
                    roundId: roundId,
                    source: 'challenge_submission'
                  }
                );

                if (uploadResult.success) {
                  uploadedFileIds.push(uploadResult.data.id);
                }
              }
            }
          } else {
            // JSON case - data already parsed above
            participantId = parsedData.participantId;
            roundId = parsedData.roundId;
            title = parsedData.title;
            description = parsedData.description;
            submissionData = parsedData.submissionData;

            console.log('🔍 Using parsed JSON data:', { participantId, roundId, title, description });
            console.log('📁 File URLs from storage:', submissionData?.files || []);
          }

          // Validate required fields
          if (!participantId) {
            res.status(400).json({
              success: false,
              error: { code: 'VALIDATION_ERROR', message: '"participantId" is required' }
            });
            return;
          }

          if (!title || title.trim().length === 0) {
            res.status(400).json({
              success: false,
              error: { code: 'VALIDATION_ERROR', message: '"title" is required' }
            });
            return;
          }

          if (!description || description.trim().length === 0) {
            res.status(400).json({
              success: false,
              error: { code: 'VALIDATION_ERROR', message: '"description" is required' }
            });
            return;
          }

          // Create submission
          try {
            const result = await submissionService.createSubmission({
              challengeId,
              participantId,
              roundId,
              title: title.trim(),
              description: description.trim(),
              submissionData,
              fileIds: uploadedFileIds.length > 0 ? uploadedFileIds : undefined
            });

            if (!result.success) {
              res.status(400).json(result);
            } else {
              res.status(201).json(result);
            }
          } catch (submissionError) {
            console.error('Submission creation error:', submissionError);
            res.status(500).json({
              success: false,
              error: { code: 'INTERNAL_ERROR', message: 'Failed to create submission' }
            });
          }
        } catch (error: any) {
          console.error('Process submission error:', error);
          res.status(400).json({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: error.message }
          });
        }
      }

      // For JSON requests, process immediately
      if (contentType.includes('application/json')) {
        processSubmission(res, challengeId, userId, {}, []);
      }
    } catch (error: any) {
      console.error('Create submission error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to create submission'
        }
      });
    }
  }

  /**
   * Get submissions for a challenge
   */
  async getSubmissions(req: Request, res: Response) {
    try {
      const { challengeId } = req.params;

      // Validate query parameters
      const schema = Joi.object({
        page: Joi.number().integer().min(1).default(1),
        limit: Joi.number().integer().min(1).max(100).default(20),
        status: Joi.string().valid('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'DISQUALIFIED'),
        roundId: Joi.string().optional(),
        isPublic: Joi.boolean().optional(),
        sortBy: Joi.string().valid('submittedAt', 'createdAt', 'likeCount', 'commentCount', 'totalScore').default('submittedAt'),
        sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
        search: Joi.string().optional(),
        minScore: Joi.number().min(0).optional(),
        maxScore: Joi.number().min(0).optional()
      });

      const { error, value } = schema.validate(req.query);
      if (error) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: error.details[0].message
          }
        });
      }

      const result = await submissionService.getSubmissions(challengeId, value);

      if (!result.success) {
        return res.status(400).json(result);
      }

      // Sanitize BigInt fields for JSON serialization
      const sanitizedResult = {
        ...result,
        data: {
          ...result.data,
          submissions: result.data.submissions.map((submission: any) => ({
            ...submission,
            totalFileSize: submission.totalFileSize ? Number(submission.totalFileSize) : 0
          }))
        }
      };

      res.status(200).json(sanitizedResult);
    } catch (error: any) {
      console.error('Get submissions error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to retrieve submissions'
        }
      });
    }
  }

  /**
   * Get single submission details
   */
  async getSubmissionById(req: Request, res: Response) {
    try {
      const { submissionId } = req.params;

      const result = await submissionService.getSubmissionById(submissionId);

      if (!result.success) {
        return res.status(404).json(result);
      }

      // Sanitize BigInt fields for JSON serialization
      const sanitizedResult = {
        ...result,
        data: {
          ...result.data,
          totalFileSize: result.data.totalFileSize ? Number(result.data.totalFileSize) : 0,
          files: result.data.files?.map((file: any) => ({
            ...file,
            fileSize: file.fileSize ? Number(file.fileSize) : 0
          })) || []
        }
      };

      res.status(200).json(sanitizedResult);
    } catch (error: any) {
      console.error('Get submission error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to retrieve submission'
        }
      });
    }
  }

  /**
   * Approve or reject submission (Admin only)
   */
  async reviewSubmission(req: Request, res: Response) {
    try {
      const { submissionId } = req.params;
      const adminUserId = (req as any).user?.userId || (req as any).user?.id;

      if (!adminUserId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Admin authentication required'
          }
        });
      }

      // Validate input
      const schema = Joi.object({
        status: Joi.string().valid('APPROVED', 'REJECTED').required(),
        moderationNotes: Joi.string().optional()
      });

      const { error, value } = schema.validate(req.body);
      if (error) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: error.details[0].message
          }
        });
      }

      const result = await submissionService.reviewSubmission(submissionId, {
        ...value,
        reviewedBy: adminUserId
      });

      if (!result.success) {
        return res.status(400).json(result);
      }

      // Sanitize BigInt fields for JSON serialization
      const sanitizedResult = {
        ...result,
        data: {
          ...result.data,
          totalFileSize: result.data.totalFileSize ? Number(result.data.totalFileSize) : 0
        }
      };

      res.status(200).json(sanitizedResult);
    } catch (error: any) {
      console.error('Review submission error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to review submission'
        }
      });
    }
  }

  /**
   * Delete submission (Admin only)
   */
  async deleteSubmission(req: Request, res: Response) {
    try {
      const { submissionId } = req.params;
      const adminUserId = (req as any).user?.userId || (req as any).user?.id;

      if (!adminUserId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Admin authentication required'
          }
        });
      }

      const result = await submissionService.deleteSubmission(submissionId, adminUserId);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(200).json({
        success: true,
        data: {
          message: 'Submission deleted successfully'
        }
      });
    } catch (error: any) {
      console.error('Delete submission error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to delete submission'
        }
      });
    }
  }

  /**
   * Toggle like on submission
   */
  async toggleLike(req: Request, res: Response) {
    try {
      const { submissionId } = req.params;
      const userId = (req as any).user?.userId || (req as any).user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required'
          }
        });
      }

      const result = await submissionService.toggleLike(submissionId, userId);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(200).json(result);
    } catch (error: any) {
      console.error('Toggle like error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to toggle like'
        }
      });
    }
  }

  /**
   * Get like status for submission
   */
  async getLikeStatus(req: Request, res: Response) {
    try {
      const { submissionId } = req.params;
      const userId = (req as any).user?.userId || (req as any).user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required'
          }
        });
      }

      const result = await submissionService.getLikeStatus(submissionId, userId);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({
        success: true,
        data: result.data,
        message: 'Like status retrieved successfully'
      });
    } catch (error: any) {
      console.error('Get like status error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to get like status'
        }
      });
    }
  }

  /**
   * Add comment to submission
   */
  async addComment(req: Request, res: Response) {
    try {
      const { submissionId } = req.params;
      const userId = (req as any).user?.userId || (req as any).user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required'
          }
        });
      }

      // Validate input
      const schema = Joi.object({
        content: Joi.string().min(1).max(1000).required(),
        parentCommentId: Joi.string().optional()
      });

      const { error, value } = schema.validate(req.body);
      if (error) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: error.details[0].message
          }
        });
      }

      const result = await submissionService.addComment(submissionId, userId, value);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(201).json(result);
    } catch (error: any) {
      console.error('Add comment error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to add comment'
        }
      });
    }
  }

  /**
   * Get comments for submission
   */
  async getComments(req: Request, res: Response) {
    try {
      const { submissionId } = req.params;

      // Validate query parameters
      const schema = Joi.object({
        page: Joi.number().integer().min(1).default(1),
        limit: Joi.number().integer().min(1).max(100).default(20)
      });

      const { error, value } = schema.validate(req.query);
      if (error) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: error.details[0].message
          }
        });
      }

      const result = await submissionService.getComments(submissionId, value.page, value.limit);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(200).json(result);
    } catch (error: any) {
      console.error('Get comments error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to retrieve comments'
        }
      });
    }
  }

  /**
   * Toggle like on comment
   */
  async toggleCommentLike(req: Request, res: Response) {
    try {
      const { commentId } = req.params;
      const userId = (req as any).user?.userId || (req as any).user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required'
          }
        });
      }

      const result = await submissionService.toggleCommentLike(commentId, userId);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(200).json(result);
    } catch (error: any) {
      console.error('Toggle comment like error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to toggle comment like'
        }
      });
    }
  }
}

export const submissionController = new SubmissionController();
