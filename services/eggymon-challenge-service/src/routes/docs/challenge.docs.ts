/**
 * Challenge Routes Swagger Documentation
 * Centralized API documentation for all challenge endpoints
 */

/**
 * @swagger
 * tags:
 *   - name: Public Challenges
 *     description: Public challenge endpoints (no authentication required)
 *   - name: Challenges
 *     description: Challenge CRUD operations (authentication required)
 *   - name: Admin Challenges
 *     description: Admin-only challenge management
 *   - name: Participants
 *     description: User participation and registration
 *   - name: Rounds
 *     description: Multi-round challenge management
 *   - name: Submissions
 *     description: Media upload and submission management
 *   - name: Scoring
 *     description: Scoring and progress tracking
 *   - name: Progress
 *     description: Challenge progress tracking
 *   - name: Round Management
 *     description: Advanced round management
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Challenge:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Unique challenge identifier
 *         title:
 *           type: string
 *           description: Challenge title
 *         description:
 *           type: string
 *           description: Detailed challenge description
 *         shortDescription:
 *           type: string
 *           description: Brief challenge summary
 *         categoryId:
 *           type: string
 *           format: uuid
 *           description: Category ID
 *         difficultyLevel:
 *           type: integer
 *           minimum: 1
 *           maximum: 10
 *           description: Difficulty level (1-10)
 *         maxParticipants:
 *           type: integer
 *           description: Maximum number of participants
 *         minParticipants:
 *           type: integer
 *           description: Minimum participants required
 *         entryFee:
 *           type: number
 *           description: Entry fee amount
 *         isFreeContest:
 *           type: boolean
 *           description: Whether the contest is free
 *         registrationStartDate:
 *           type: string
 *           format: date-time
 *         registrationEndDate:
 *           type: string
 *           format: date-time
 *         submissionStartDate:
 *           type: string
 *           format: date-time
 *         submissionEndDate:
 *           type: string
 *           format: date-time
 *         evaluationEndDate:
 *           type: string
 *           format: date-time
 *         announcementDate:
 *           type: string
 *           format: date-time
 *         submissionRequirements:
 *           type: string
 *           description: Requirements for submissions
 *         judgingCriteria:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               weight:
 *                 type: number
 *               maxScore:
 *                 type: number
 *         rulesAndGuidelines:
 *           type: string
 *           description: Contest rules and guidelines
 *         totalPrizePool:
 *           type: number
 *           description: Total prize pool amount
 *         prizeDistribution:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               rank:
 *                 type: integer
 *               amount:
 *                 type: number
 *               percentage:
 *                 type: number
 *               title:
 *                 type: string
 *         nftRewards:
 *           type: boolean
 *           description: Whether NFT rewards are available
 *         pointRewards:
 *           type: number
 *           description: Point rewards amount
 *         status:
 *           type: string
 *           enum: [DRAFT, PUBLISHED, REGISTRATION_OPEN, REGISTRATION_CLOSED, SUBMISSION_OPEN, SUBMISSION_CLOSED, EVALUATION, COMPLETED, CANCELLED, ARCHIVED]
 *         visibility:
 *           type: string
 *           enum: [PUBLIC, PRIVATE, INVITE_ONLY]
 *         bannerImageUrl:
 *           type: string
 *           description: Banner image URL
 *         thumbnailUrl:
 *           type: string
 *           description: Thumbnail image URL
 *         brandColors:
 *           type: object
 *           properties:
 *             primary:
 *               type: string
 *             secondary:
 *               type: string
 *             accent:
 *               type: string
 *         createdBy:
 *           type: string
 *           format: uuid
 *           description: Creator user ID
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *         viewCount:
 *           type: integer
 *           description: Number of views
 *         participantCount:
 *           type: integer
 *           description: Number of participants
 *         submissionCount:
 *           type: integer
 *           description: Number of submissions
 *         searchTags:
 *           type: array
 *           items:
 *             type: string
 *         featured:
 *           type: boolean
 *           description: Whether the challenge is featured
 *         trendingScore:
 *           type: number
 *           description: Trending score for ranking
 *     
 *     CreateChallengeRequest:
 *       type: object
 *       required:
 *         - title
 *         - description
 *         - categoryId
 *         - difficultyLevel
 *         - registrationStartDate
 *         - registrationEndDate
 *         - submissionStartDate
 *         - submissionEndDate
 *         - evaluationEndDate
 *         - submissionRequirements
 *         - judgingCriteria
 *         - rulesAndGuidelines
 *       properties:
 *         title:
 *           type: string
 *           minLength: 5
 *           maxLength: 200
 *         description:
 *           type: string
 *           minLength: 20
 *           maxLength: 5000
 *         shortDescription:
 *           type: string
 *           maxLength: 300
 *         categoryId:
 *           type: string
 *           format: uuid
 *         difficultyLevel:
 *           type: integer
 *           minimum: 1
 *           maximum: 10
 *         maxParticipants:
 *           type: integer
 *           minimum: 1
 *           maximum: 10000
 *         minParticipants:
 *           type: integer
 *           minimum: 1
 *           maximum: 1000
 *         entryFee:
 *           type: number
 *           minimum: 0
 *         isFreeContest:
 *           type: boolean
 *           default: true
 *         registrationStartDate:
 *           type: string
 *           format: date-time
 *         registrationEndDate:
 *           type: string
 *           format: date-time
 *         submissionStartDate:
 *           type: string
 *           format: date-time
 *         submissionEndDate:
 *           type: string
 *           format: date-time
 *         evaluationEndDate:
 *           type: string
 *           format: date-time
 *         announcementDate:
 *           type: string
 *           format: date-time
 *         submissionRequirements:
 *           type: string
 *           minLength: 10
 *           maxLength: 2000
 *         judgingCriteria:
 *           type: array
 *           minItems: 1
 *           maxItems: 10
 *           items:
 *             type: object
 *             required:
 *               - name
 *               - description
 *               - weight
 *               - maxScore
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *               description:
 *                 type: string
 *                 minLength: 5
 *                 maxLength: 500
 *               weight:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *               maxScore:
 *                 type: number
 *                 minimum: 1
 *                 maximum: 100
 *         rulesAndGuidelines:
 *           type: string
 *           minLength: 20
 *           maxLength: 5000
 *         totalPrizePool:
 *           type: number
 *           minimum: 0
 *         prizeDistribution:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               rank:
 *                 type: integer
 *               amount:
 *                 type: number
 *               percentage:
 *                 type: number
 *               title:
 *                 type: string
 *         nftRewards:
 *           type: boolean
 *           default: false
 *         pointRewards:
 *           type: number
 *           minimum: 0
 *         visibility:
 *           type: string
 *           enum: [PUBLIC, PRIVATE, INVITE_ONLY]
 *           default: PUBLIC
 *         bannerImageUrl:
 *           type: string
 *           format: uri
 *         thumbnailUrl:
 *           type: string
 *           format: uri
 *         brandColors:
 *           type: object
 *           properties:
 *             primary:
 *               type: string
 *               pattern: '^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$'
 *             secondary:
 *               type: string
 *               pattern: '^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$'
 *             accent:
 *               type: string
 *               pattern: '^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$'
 *         searchTags:
 *           type: array
 *           items:
 *             type: string
 *         featured:
 *           type: boolean
 *           default: false
 *     
 *     UpdateChallengeRequest:
 *       type: object
 *       properties:
 *         title:
 *           type: string
 *           minLength: 5
 *           maxLength: 200
 *         description:
 *           type: string
 *           minLength: 20
 *           maxLength: 5000
 *         shortDescription:
 *           type: string
 *           maxLength: 300
 *         status:
 *           type: string
 *           enum: [DRAFT, PUBLISHED, REGISTRATION_OPEN, REGISTRATION_CLOSED, SUBMISSION_OPEN, SUBMISSION_CLOSED, EVALUATION, COMPLETED, CANCELLED, ARCHIVED]
 *         visibility:
 *           type: string
 *           enum: [PUBLIC, PRIVATE, INVITE_ONLY]
 *         featured:
 *           type: boolean
 *         bannerImageUrl:
 *           type: string
 *           format: uri
 *         thumbnailUrl:
 *           type: string
 *           format: uri
 *         brandColors:
 *           type: object
 *           properties:
 *             primary:
 *               type: string
 *             secondary:
 *               type: string
 *             accent:
 *               type: string
 *     
 *     ChallengeStats:
 *       type: object
 *       properties:
 *         challengeId:
 *           type: string
 *         challengeTitle:
 *           type: string
 *         totalParticipants:
 *           type: integer
 *         activeParticipants:
 *           type: integer
 *         totalSubmissions:
 *           type: integer
 *         qualifiedSubmissions:
 *           type: integer
 *         registrationStats:
 *           type: object
 *         submissionStats:
 *           type: object
 *         financialStats:
 *           type: object
 *         timelineStats:
 *           type: object
 *         engagementStats:
 *           type: object
 *     
 *     Pagination:
 *       type: object
 *       properties:
 *         page:
 *           type: integer
 *         limit:
 *           type: integer
 *         total:
 *           type: integer
 *         pages:
 *           type: integer
 *         hasNext:
 *           type: boolean
 *         hasPrev:
 *           type: boolean
 */

// This file contains only Swagger documentation schemas
// Actual route definitions are in the respective sub-router files
export {};
