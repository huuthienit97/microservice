/**
 * @swagger
 * components:
 *   schemas:
 *     Participant:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: cuid
 *           description: Participant unique identifier
 *         challengeId:
 *           type: string
 *           format: cuid
 *           description: Challenge ID
 *         userId:
 *           type: string
 *           format: cuid
 *           description: User ID
 *         registrationDate:
 *           type: string
 *           format: date-time
 *           description: Registration timestamp
 *         submissionStatus:
 *           type: string
 *           enum: [REGISTERED, PAYMENT_PENDING, QUALIFIED, SUBMITTED, ELIMINATED, WINNER, DISQUALIFIED]
 *           description: Current submission status
 *         entryFeePaid:
 *           type: boolean
 *           description: Whether entry fee has been paid
 *         paymentRequired:
 *           type: boolean
 *           description: Whether payment is required
 *         paymentTransactionId:
 *           type: string
 *           nullable: true
 *           description: Payment transaction ID
 *         paymentDueDate:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: Payment due date
 *         paymentMethod:
 *           type: string
 *           nullable: true
 *           description: Payment method used
 *         totalScore:
 *           type: number
 *           format: decimal
 *           nullable: true
 *           minimum: 0
 *           maximum: 100
 *           description: Total score across all rounds
 *         currentRound:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *           description: Current round number
 *         isEliminated:
 *           type: boolean
 *           default: false
 *           description: Whether participant is eliminated
 *         eliminationRound:
 *           type: integer
 *           nullable: true
 *           description: Round where participant was eliminated
 *         notificationPrefs:
 *           type: object
 *           nullable: true
 *           description: Notification preferences
 *         lastNotificationSent:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: Last notification sent timestamp
 *         notes:
 *           type: string
 *           nullable: true
 *           description: Admin notes about participant
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Creation timestamp
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: Last update timestamp
 *       required:
 *         - id
 *         - challengeId
 *         - userId
 *         - registrationDate
 *         - submissionStatus
 *         - entryFeePaid
 *         - paymentRequired
 *         - currentRound
 *         - isEliminated
 *         - createdAt
 *         - updatedAt
 *       example:
 *         id: "cm0abc1234567890123456789"
 *         challengeId: "cm0def1234567890123456789"
 *         userId: "cm0ghi1234567890123456789"
 *         registrationDate: "2024-01-15T10:30:00Z"
 *         submissionStatus: "SUBMITTED"
 *         entryFeePaid: true
 *         paymentRequired: true
 *         paymentTransactionId: "txn_abc123"
 *         paymentDueDate: "2024-01-20T23:59:59Z"
 *         paymentMethod: "credit_card"
 *         totalScore: 85.5
 *         currentRound: 2
 *         isEliminated: false
 *         eliminationRound: null
 *         notes: "Strong performance in round 1"
 *         createdAt: "2024-01-15T10:30:00Z"
 *         updatedAt: "2024-01-16T14:20:00Z"
 *
 *     ParticipantWithDetails:
 *       allOf:
 *         - $ref: '#/components/schemas/Participant'
 *         - type: object
 *           properties:
 *             submissions:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Submission'
 *               description: Participant submissions
 *             results:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Result'
 *               description: Participant results
 *             userDetails:
 *               type: object
 *               description: User profile information
 *
 *     ParticipantListResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             participants:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ParticipantWithDetails'
 *             pagination:
 *               $ref: '#/components/schemas/PaginationResponse'
 *         message:
 *           type: string
 *           example: "Participants retrieved successfully"
 *         timestamp:
 *           type: string
 *           format: date-time
 *       required:
 *         - success
 *         - data
 *         - timestamp
 *
 *     ParticipantStatsResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             total:
 *               type: integer
 *               description: Total number of participants
 *             statusStats:
 *               type: object
 *               properties:
 *                 REGISTERED:
 *                   type: integer
 *                 PAYMENT_PENDING:
 *                   type: integer
 *                 QUALIFIED:
 *                   type: integer
 *                 SUBMITTED:
 *                   type: integer
 *                 ELIMINATED:
 *                   type: integer
 *                 WINNER:
 *                   type: integer
 *                 DISQUALIFIED:
 *                   type: integer
 *             paymentStats:
 *               type: object
 *               properties:
 *                 paid:
 *                   type: integer
 *                 unpaid:
 *                   type: integer
 *                 pending:
 *                   type: integer
 *                 notRequired:
 *                   type: integer
 *             performanceStats:
 *               type: object
 *               properties:
 *                 averageScore:
 *                   type: number
 *                   format: decimal
 *                 highestScore:
 *                   type: number
 *                   format: decimal
 *                 lowestScore:
 *                   type: number
 *                   format: decimal
 *                 eliminated:
 *                   type: integer
 *                 active:
 *                   type: integer
 *             roundStats:
 *               type: object
 *               properties:
 *                 currentRoundDistribution:
 *                   type: object
 *                   additionalProperties:
 *                     type: integer
 *         message:
 *           type: string
 *           example: "Participant statistics retrieved successfully"
 *         timestamp:
 *           type: string
 *           format: date-time
 *       required:
 *         - success
 *         - data
 *         - timestamp
 *
 *     ParticipantUpdateRequest:
 *       type: object
 *       properties:
 *         submissionStatus:
 *           type: string
 *           enum: [REGISTERED, PAYMENT_PENDING, QUALIFIED, SUBMITTED, ELIMINATED, WINNER, DISQUALIFIED]
 *           description: New submission status
 *         entryFeePaid:
 *           type: boolean
 *           description: Payment status
 *         paymentRequired:
 *           type: boolean
 *           description: Whether payment is required
 *         totalScore:
 *           type: number
 *           format: decimal
 *           minimum: 0
 *           maximum: 100
 *           description: Updated total score
 *         currentRound:
 *           type: integer
 *           minimum: 1
 *           description: Current round number
 *         isEliminated:
 *           type: boolean
 *           description: Elimination status
 *         notes:
 *           type: string
 *           description: Admin notes
 *       example:
 *         submissionStatus: "QUALIFIED"
 *         entryFeePaid: true
 *         totalScore: 92.5
 *         currentRound: 3
 *         isEliminated: false
 *         notes: "Excellent performance, advanced to final round"
 *
 *     BulkParticipantUpdateRequest:
 *       type: object
 *       properties:
 *         participantIds:
 *           type: array
 *           items:
 *             type: string
 *             format: cuid
 *           description: List of participant IDs to update
 *         updateData:
 *           $ref: '#/components/schemas/ParticipantUpdateRequest'
 *       required:
 *         - participantIds
 *         - updateData
 *       example:
 *         participantIds: ["cm0abc1234567890123456789", "cm0def1234567890123456789"]
 *         updateData:
 *           submissionStatus: "QUALIFIED"
 *           currentRound: 2
 */

// This file contains only Swagger schema definitions for Participant entities
// No executable code - schemas are used by swagger-jsdoc to generate API documentation
