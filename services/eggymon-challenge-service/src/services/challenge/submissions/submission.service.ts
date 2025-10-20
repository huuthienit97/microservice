/**
 * Submission Service - Enhanced with Round Support, Approval Workflow, Likes & Comments
 */

import { PrismaClient } from '@prisma/client';
import { ServiceResult } from '../../../types/challenge.types';

export interface SubmissionQuery {
  page?: number;
  limit?: number;
  status?: string;
  roundId?: string;
  isPublic?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
  minScore?: number; // Filter by minimum totalScore
  maxScore?: number; // Filter by maximum totalScore
}

export interface CreateSubmissionData {
  challengeId: string;
  participantId: string;
  roundId?: string;
  title: string;
  description: string;
  submissionData: any;
  fileIds?: string[];
}

export interface SubmissionApprovalData {
  status: 'APPROVED' | 'REJECTED';
  moderationNotes?: string;
  reviewedBy: string;
}

export interface CommentData {
  content: string;
  parentCommentId?: string;
}

const prisma = new PrismaClient() as any;

export class SubmissionService {
  /**
   * Create a new submission for a round
   */
  async createSubmission(data: CreateSubmissionData): Promise<ServiceResult<any>> {
    try {
      console.log('🔍 Creating submission with data:', {
        challengeId: data.challengeId,
        participantId: data.participantId,
        roundId: data.roundId,
        title: data.title,
        fileIds: data.fileIds?.length
      });

      // Validate round belongs to challenge and check timing
      if (data.roundId) {
        console.log('🔍 Validating round:', data.roundId);
        const round = await prisma.round.findFirst({
          where: {
            id: data.roundId,
            challengeId: data.challengeId,
            status: 'ACTIVE'
          }
        });

        console.log('🔍 Round found:', round ? 'YES' : 'NO', round);

        if (!round) {
          return {
            success: false,
            error: {
              code: 'INVALID_ROUND',
              message: 'Round not found or not active for this challenge'
            }
          };
        }

        // Validate round timing - ensure submission is within round time window
        const now = new Date();
        if (now < round.startDate || now > round.endDate) {
          return {
            success: false,
            error: {
              code: 'ROUND_TIMING_VIOLATION',
              message: `Submission not allowed. Round active period: ${round.startDate.toISOString()} to ${round.endDate.toISOString()}. Current time: ${now.toISOString()}`
            }
          };
        }

        console.log('🔍 Round timing validation passed');
      }

      // Create submission
      const submissionData = {
        challengeId: data.challengeId,
        participantId: data.participantId,
        roundId: data.roundId,
        title: data.title,
        description: data.description,
        submissionData: data.submissionData,
        status: 'SUBMITTED',
        submittedAt: new Date(),
        // isPublic: false - requires approval
      };

      console.log('🔍 Creating submission with Prisma data:', submissionData);

      const submission = await prisma.submission.create({
        data: submissionData,
        include: {
          participant: {
            select: {
              id: true,
              userId: true,
              registrationDate: true
            }
          },
          round: {
            select: {
              id: true,
              name: true,
              roundNumber: true
            }
          }
        }
      });

      // Update challenge submission count
      await prisma.challenge.update({
        where: { id: data.challengeId },
        data: {
          submissionCount: {
            increment: 1
          }
        }
      });

      // Convert BigInt fields to numbers for JSON serialization
      const sanitizedSubmission = {
        ...submission,
        totalFileSize: submission.totalFileSize ? Number(submission.totalFileSize) : 0,
        // Handle any other BigInt fields if they exist
      };

      return {
        success: true,
        data: sanitizedSubmission,
        message: 'Submission created successfully and pending approval'
      };
    } catch (error: any) {
      console.error('Create submission error:', error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        meta: error.meta,
        stack: error.stack
      });
      return {
        success: false,
        error: {
          code: 'SUBMISSION_ERROR',
          message: error.message || 'Failed to create submission'
        }
      };
    }
  }

  /**
   * Get submissions with filtering and pagination
   */
  async getSubmissions(challengeId: string, query: SubmissionQuery): Promise<ServiceResult<any>> {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        roundId,
        isPublic,
        sortBy = 'submittedAt',
        sortOrder = 'desc',
        search,
        minScore,
        maxScore
      } = query;

      // Build where clause
      const where: any = { challengeId };

      if (status) {
        where.status = status;
      }

      if (roundId) {
        where.roundId = roundId;
      }

      if (isPublic !== undefined) {
        where.isPublic = isPublic;
      }

      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } }
        ];
      }

      // Filter by score range
      if (minScore !== undefined || maxScore !== undefined) {
        where.totalScore = {};
        if (minScore !== undefined) {
          where.totalScore.gte = minScore;
        }
        if (maxScore !== undefined) {
          where.totalScore.lte = maxScore;
        }
      }

      // Calculate pagination
      const skip = (page - 1) * limit;

      // Get submissions with counts
      const [submissions, totalCount] = await Promise.all([
        prisma.submission.findMany({
          where,
          select: {
            id: true,
            title: true,
            description: true,
            submissionData: true,
            status: true,
            isPublic: true,
            submittedAt: true,
            averageScore: true,
            evaluationCount: true,
            viewCount: true,
            likeCount: true,
            commentCount: true,
            totalScore: true,
            createdAt: true,
            updatedAt: true,
            challengeId: true,
            participantId: true,
            roundId: true,
            participant: {
              select: {
                id: true,
                userId: true
              }
            },
            round: {
              select: {
                id: true,
                name: true,
                roundNumber: true
              }
            },
            files: {
              select: {
                id: true,
                originalName: true,
                fileType: true,
                thumbnailUrl: true
              },
              where: {
                isMainFile: true
              },
              take: 1
            },
            reactions: {
              select: {
                reactionType: true
              }
            },
            _count: {
              select: {
                reactions: true,
                comments: {
                  where: {
                    isHidden: false,
                    moderationStatus: 'APPROVED'
                  }
                }
              }
            }
          },
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder }
        }),
        prisma.submission.count({ where })
      ]);

      // Process submissions to calculate reaction counts
      const processedSubmissions = submissions.map((submission: any) => ({
        ...submission,
        likeCount: submission._count.reactions,
        commentCount: submission._count.comments,
        reactions: undefined,
        _count: undefined
      }));

      const totalPages = Math.ceil(totalCount / limit);

      return {
        success: true,
        data: {
          submissions: processedSubmissions,
          pagination: {
            currentPage: page,
            totalPages,
            totalItems: totalCount,
            itemsPerPage: limit,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1
          }
        }
      };
    } catch (error: any) {
      console.error('Get submissions error:', error);
      return {
        success: false,
        error: {
          code: 'FETCH_ERROR',
          message: 'Failed to retrieve submissions'
        }
      };
    }
  }

  /**
   * Get single submission with full details
   */
  async getSubmissionById(submissionId: string): Promise<ServiceResult<any>> {
    try {
      const submission = await prisma.submission.findUnique({
        where: { id: submissionId },
        include: {
          participant: {
            select: {
              id: true,
              userId: true,
              challengeId: true
            }
          },
          round: {
            select: {
              id: true,
              name: true,
              roundNumber: true,
              status: true
            }
          },
          files: {
            select: {
              id: true,
              originalName: true,
              fileType: true,
              fileSize: true,
              thumbnailUrl: true,
              previewUrl: true,
              sortOrder: true
            },
            orderBy: { sortOrder: 'asc' }
          },
          evaluations: {
            select: {
              id: true,
              judgeId: true,
              totalScore: true,
              feedback: true,
              submittedAt: true
            },
            where: {
              status: 'SUBMITTED'
            }
          },
          _count: {
            select: {
              reactions: true,
              comments: {
                where: {
                  isHidden: false,
                  moderationStatus: 'APPROVED'
                }
              }
            }
          }
        }
      });

      if (!submission) {
        return {
          success: false,
          error: {
            code: 'SUBMISSION_NOT_FOUND',
            message: 'Submission not found'
          }
        };
      }

      // Increment view count
      await prisma.submission.update({
        where: { id: submissionId },
        data: {
          viewCount: {
            increment: 1
          }
        }
      });

      return {
        success: true,
        data: {
          ...submission,
          likeCount: submission._count.reactions,
          commentCount: submission._count.comments,
          _count: undefined
        }
      };
    } catch (error: any) {
      console.error('Get submission error:', error);
      return {
        success: false,
        error: {
          code: 'FETCH_ERROR',
          message: 'Failed to retrieve submission'
        }
      };
    }
  }

  /**
   * Approve or reject submission (Admin only)
   */
  async reviewSubmission(
    submissionId: string,
    approvalData: SubmissionApprovalData
  ): Promise<ServiceResult<any>> {
    try {
      const submission = await prisma.submission.findUnique({
        where: { id: submissionId },
        include: {
          challenge: {
            select: {
              id: true,
              title: true
            }
          },
          participant: {
            select: {
              id: true,
              userId: true
            }
          }
        }
      });

      if (!submission) {
        return {
          success: false,
          error: {
            code: 'SUBMISSION_NOT_FOUND',
            message: 'Submission not found'
          }
        };
      }

      const updateData: any = {
        status: approvalData.status,
        reviewedBy: approvalData.reviewedBy,
        reviewedAt: new Date(),
        moderationNotes: approvalData.moderationNotes
      };

      // Update participant submission status based on approval decision
      if (approvalData.status === 'APPROVED') {
        updateData.isPublic = true;
        updateData.evaluationStatus = 'PENDING'; // Ready for evaluation
        // Keep participant status as is (QUALIFIED or SUBMITTED)
      } else {
        updateData.isPublic = false;
        // When rejecting, reset participant status to allow resubmission
        await prisma.participant.update({
          where: { id: submission.participantId },
          data: {
            submissionStatus: 'REGISTERED' // Allow user to submit again
          }
        });
      }

      const updatedSubmission = await prisma.submission.update({
        where: { id: submissionId },
        data: updateData,
        include: {
          participant: {
            select: {
              id: true,
              userId: true
            }
          },
          round: {
            select: {
              id: true,
              name: true
            }
          }
        }
      });

      return {
        success: true,
        data: updatedSubmission,
        message: `Submission ${approvalData.status.toLowerCase()} successfully`
      };
    } catch (error: any) {
      console.error('Review submission error:', error);
      return {
        success: false,
        error: {
          code: 'REVIEW_ERROR',
          message: 'Failed to review submission'
        }
      };
    }
  }

  /**
   * Delete submission (Admin only)
   */
  async deleteSubmission(submissionId: string, adminUserId: string): Promise<ServiceResult<any>> {
    try {
      console.log(`🔄 Starting deletion of submission ${submissionId} by admin ${adminUserId}`);

      // Check if submission exists and get related data
      const submission = await prisma.submission.findUnique({
        where: { id: submissionId },
        include: {
          files: true,
          reactions: true,
          comments: true,
          results: true
        }
      });

      if (!submission) {
        console.log(`❌ Submission ${submissionId} not found`);
        return {
          success: false,
          error: {
            code: 'SUBMISSION_NOT_FOUND',
            message: 'Submission not found'
          }
        };
      }

      console.log(`✅ Found submission ${submissionId} with ${submission.files?.length || 0} files, ${submission.reactions?.length || 0} reactions, ${submission.comments?.length || 0} comments, ${submission.results?.length || 0} results`);

      // Delete related data first (cascade delete)
      // Delete submission files from storage if needed
      if (submission.files && submission.files.length > 0) {
        // TODO: Delete files from storage service
        console.log(`🗂️ Deleting ${submission.files.length} files for submission ${submissionId}`);
      }

      // Delete all related data
      console.log(`🔄 Starting transaction to delete related data for submission ${submissionId}`);
      await prisma.$transaction(async (tx: any) => {
        console.log(`🗑️ Deleting reactions for submission ${submissionId}`);
        const reactionsDeleted = await tx.submissionReaction.deleteMany({
          where: { submissionId }
        });
        console.log(`✅ Deleted ${reactionsDeleted.count} reactions`);

        console.log(`🗑️ Deleting comments for submission ${submissionId}`);
        const commentsDeleted = await tx.submissionComment.deleteMany({
          where: { submissionId }
        });
        console.log(`✅ Deleted ${commentsDeleted.count} comments (comment likes cascade deleted)`);

        console.log(`🗑️ Deleting evaluations for submission ${submissionId}`);
        const evaluationsDeleted = await tx.evaluation.deleteMany({
          where: { submissionId }
        });
        console.log(`✅ Deleted ${evaluationsDeleted.count} evaluations`);

        console.log(`🗑️ Deleting results for submission ${submissionId}`);
        const resultsDeleted = await tx.result.deleteMany({
          where: { submissionId }
        });
        console.log(`✅ Deleted ${resultsDeleted.count} results`);

        console.log(`🗑️ Deleting submission ${submissionId}`);
        await tx.submission.delete({
          where: { id: submissionId }
        });
        console.log(`✅ Successfully deleted submission ${submissionId}`);
      });

      console.log(`🎉 Successfully completed deletion of submission ${submissionId}`);
      return {
        success: true,
        data: {
          message: 'Submission deleted successfully'
        }
      };
    } catch (error: any) {
      console.error(`💥 Error deleting submission ${submissionId}:`, error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        meta: error.meta,
        stack: error.stack
      });

      return {
        success: false,
        error: {
          code: 'DELETE_ERROR',
          message: `Failed to delete submission: ${error.message}`
        }
      };
    }
  }

  /**
   * Toggle like on submission
   */
  async toggleLike(submissionId: string, userId: string): Promise<ServiceResult<any>> {
    try {
      // Check if submission exists, is public, and round is active
      const submission = await prisma.submission.findUnique({
        where: { id: submissionId },
        include: {
          round: {
            select: {
              id: true,
              status: true,
              startDate: true,
              endDate: true
            }
          }
        }
      });

      if (!submission || !submission.isPublic) {
        return {
          success: false,
          error: {
            code: 'SUBMISSION_NOT_FOUND',
            message: 'Submission not found or not public'
          }
        };
      }

      // Check if round is active (for submissions with rounds)
      if (submission.round) {
        const now = new Date();
        if (submission.round.status !== 'ACTIVE' ||
            now < submission.round.startDate ||
            now > submission.round.endDate) {
          return {
            success: false,
            error: {
              code: 'ROUND_NOT_ACTIVE',
              message: 'Round is not currently active for interactions'
            }
          };
        }
      }

      // Check if user already liked
      const existingReaction = await prisma.submissionReaction.findUnique({
        where: {
          submissionId_userId_reactionType: {
            submissionId,
            userId,
            reactionType: 'LIKE'
          }
        }
      });

      if (existingReaction) {
        // Unlike - remove reaction and decrease totalScore by 1 (but not below 0)
        await prisma.submissionReaction.delete({
          where: { id: existingReaction.id }
        });

        // Get current totalScore to prevent negative values
        const currentSubmission = await prisma.submission.findUnique({
          where: { id: submissionId },
          select: { totalScore: true }
        });

        const currentScore = Number(currentSubmission?.totalScore) || 0;
        const newScore = Math.max(0, currentScore - 1);

        // Update submission: decrease likeCount and set totalScore (prevent negative)
        await prisma.submission.update({
          where: { id: submissionId },
          data: {
            likeCount: { decrement: 1 },
            totalScore: newScore
          }
        });

        // Get updated submission data
        const updatedSubmission = await prisma.submission.findUnique({
          where: { id: submissionId },
          select: { likeCount: true, totalScore: true }
        });

        return {
          success: true,
          data: {
            liked: false,
            likeCount: updatedSubmission?.likeCount || 0,
            totalScore: Number(updatedSubmission?.totalScore) || 0
          },
          message: 'Like removed'
        };
      } else {
        // Like - add reaction and increase totalScore by 1
        await prisma.submissionReaction.create({
          data: {
            submissionId,
            userId,
            reactionType: 'LIKE'
          }
        });

        // Update submission: increase likeCount and totalScore
        await prisma.submission.update({
          where: { id: submissionId },
          data: {
            likeCount: { increment: 1 },
            totalScore: { increment: 1 }
          }
        });

        // Get updated submission data
        const updatedSubmission = await prisma.submission.findUnique({
          where: { id: submissionId },
          select: { likeCount: true, totalScore: true }
        });

        return {
          success: true,
          data: {
            liked: true,
            likeCount: updatedSubmission?.likeCount || 1,
            totalScore: Number(updatedSubmission?.totalScore) || 1
          },
          message: 'Submission liked'
        };
      }
    } catch (error: any) {
      console.error('Toggle like error:', error);
      return {
        success: false,
        error: {
          code: 'LIKE_ERROR',
          message: 'Failed to toggle like'
        }
      };
    }
  }

  /**
   * Get like status for submission
   */
  async getLikeStatus(submissionId: string, userId: string): Promise<ServiceResult<any>> {
    try {
      // Check if submission exists and is public
      const submission = await prisma.submission.findUnique({
        where: { id: submissionId },
        select: {
          id: true,
          isPublic: true,
          likeCount: true,
          round: {
            select: {
              id: true,
              status: true,
              startDate: true,
              endDate: true
            }
          }
        }
      });

      if (!submission || !submission.isPublic) {
        return {
          success: false,
          error: {
            code: 'SUBMISSION_NOT_FOUND',
            message: 'Submission not found or not public'
          }
        };
      }

      // Check if round is active (for submissions with rounds)
      if (submission.round) {
        const now = new Date();
        if (submission.round.status !== 'ACTIVE' ||
            now < submission.round.startDate ||
            now > submission.round.endDate) {
          return {
            success: false,
            error: {
              code: 'ROUND_NOT_ACTIVE',
              message: 'Round is not currently active'
            }
          };
        }
      }

      // Check if user already liked
      const existingReaction = await prisma.submissionReaction.findUnique({
        where: {
          submissionId_userId_reactionType: {
            submissionId,
            userId,
            reactionType: 'LIKE'
          }
        }
      });

      return {
        success: true,
        data: {
          liked: !!existingReaction,
          likeCount: submission.likeCount
        },
        message: 'Like status retrieved'
      };
    } catch (error: any) {
      console.error('Get like status error:', error);
      return {
        success: false,
        error: {
          code: 'LIKE_STATUS_ERROR',
          message: 'Failed to get like status'
        }
      };
    }
  }

  /**
   * Add comment to submission
   */
  async addComment(submissionId: string, userId: string, commentData: CommentData): Promise<ServiceResult<any>> {
    try {
      // Check if submission exists, is public, and round is active
      const submission = await prisma.submission.findUnique({
        where: { id: submissionId },
        include: {
          round: {
            select: {
              id: true,
              status: true,
              startDate: true,
              endDate: true
            }
          }
        }
      });

      if (!submission || !submission.isPublic) {
        return {
          success: false,
          error: {
            code: 'SUBMISSION_NOT_FOUND',
            message: 'Submission not found or not public'
          }
        };
      }

      // Check if round is active (for submissions with rounds)
      if (submission.round) {
        const now = new Date();
        if (submission.round.status !== 'ACTIVE' ||
            now < submission.round.startDate ||
            now > submission.round.endDate) {
          return {
            success: false,
            error: {
              code: 'ROUND_NOT_ACTIVE',
              message: 'Round is not currently active for interactions'
            }
          };
        }
      }

      // Validate parent comment if provided
      if (commentData.parentCommentId) {
        const parentComment = await prisma.submissionComment.findUnique({
          where: { id: commentData.parentCommentId },
          select: { id: true, submissionId: true }
        });

        if (!parentComment || parentComment.submissionId !== submissionId) {
          return {
            success: false,
            error: {
              code: 'INVALID_PARENT_COMMENT',
              message: 'Parent comment not found or belongs to different submission'
            }
          };
        }
      }

      const comment = await prisma.submissionComment.create({
        data: {
          submissionId,
          userId,
          parentCommentId: commentData.parentCommentId,
          content: commentData.content,
          moderationStatus: 'APPROVED' // Auto-approve for now, can add moderation later
        }
        // include: {
        //   user: {
        //     select: {
        //       id: true,
        //       username: true,
        //       avatar: true
        //     }
        //   }
        // }
      });

      return {
        success: true,
        data: comment,
        message: 'Comment added successfully'
      };
    } catch (error: any) {
      console.error('Add comment error:', error);
      return {
        success: false,
        error: {
          code: 'COMMENT_ERROR',
          message: 'Failed to add comment'
        }
      };
    }
  }

  /**
   * Get comments for submission
   */
  async getComments(submissionId: string, page: number = 1, limit: number = 20): Promise<ServiceResult<any>> {
    try {
      const skip = (page - 1) * limit;

      // Get top-level comments with replies count
      const [comments, totalCount] = await Promise.all([
        prisma.submissionComment.findMany({
          where: {
            submissionId,
            parentCommentId: null, // Only top-level comments
            isHidden: false,
            moderationStatus: 'APPROVED'
          },
          include: {
            likes: {
              select: {
                userId: true
              }
            },
            _count: {
              select: {
                replies: {
                  where: {
                    isHidden: false,
                    moderationStatus: 'APPROVED'
                  }
                }
              }
            }
          },
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' }
        }),
        prisma.submissionComment.count({
          where: {
            submissionId,
            parentCommentId: null,
            isHidden: false,
            moderationStatus: 'APPROVED'
          }
        })
      ]);

      // Process comments to include like count
      const processedComments = comments.map((comment: any) => ({
        id: comment.id,
        submissionId: comment.submissionId,
        userId: comment.userId, // Frontend will fetch user info from user service
        parentCommentId: comment.parentCommentId,
        content: comment.content,
        isEdited: comment.isEdited,
        editedAt: comment.editedAt,
        likeCount: comment.likes.length,
        isHidden: comment.isHidden,
        moderationStatus: comment.moderationStatus,
        moderatedBy: comment.moderatedBy,
        moderatedAt: comment.moderatedAt,
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt,
        repliesCount: comment._count.replies
      }));

      const totalPages = Math.ceil(totalCount / limit);

      return {
        success: true,
        data: {
          comments: processedComments,
          pagination: {
            currentPage: page,
            totalPages,
            totalItems: totalCount,
            itemsPerPage: limit,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1
          }
        }
      };
    } catch (error: any) {
      console.error('Get comments error:', error);
      return {
        success: false,
        error: {
          code: 'FETCH_ERROR',
          message: 'Failed to retrieve comments'
        }
      };
    }
  }

  /**
   * Toggle like on comment
   */
  async toggleCommentLike(commentId: string, userId: string): Promise<ServiceResult<any>> {
    try {
      const comment = await prisma.submissionComment.findUnique({
        where: { id: commentId },
        select: {
          id: true,
          submissionId: true,
          likeCount: true
        }
      });

      if (!comment) {
        return {
          success: false,
          error: {
            code: 'COMMENT_NOT_FOUND',
            message: 'Comment not found'
          }
        };
      }

      // Check if user already liked
      const existingLike = await prisma.commentLike.findUnique({
        where: {
          commentId_userId: {
            commentId,
            userId
          }
        }
      });

      if (existingLike) {
        // Unlike - remove like
        await prisma.commentLike.delete({
          where: { id: existingLike.id }
        });

        // Get updated like count after deletion
        const updatedComment = await prisma.submissionComment.findUnique({
          where: { id: commentId },
          select: { likeCount: true }
        });

        return {
          success: true,
          data: {
            liked: false,
            likeCount: updatedComment?.likeCount || 0
          },
          message: 'Comment unliked'
        };
      } else {
        // Like - add like
        await prisma.commentLike.create({
          data: {
            commentId,
            userId
          }
        });

        // Get updated like count after addition
        const updatedComment = await prisma.submissionComment.findUnique({
          where: { id: commentId },
          select: { likeCount: true }
        });

        return {
          success: true,
          data: {
            liked: true,
            likeCount: updatedComment?.likeCount || 1
          },
          message: 'Comment liked'
        };
      }
    } catch (error: any) {
      console.error('Toggle comment like error:', error);
      return {
        success: false,
        error: {
          code: 'LIKE_ERROR',
          message: 'Failed to toggle comment like'
        }
      };
    }
  }
}

export const submissionService = new SubmissionService();
