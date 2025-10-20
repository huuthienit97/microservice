import Joi from 'joi';
import { CHALLENGE_CONSTANTS } from '@/types/challenge.types';

// ===============================
// CHALLENGE VALIDATION SCHEMAS
// ===============================

// Submission Requirements Schema
const submissionRequirementsSchema = Joi.object({
  allowedFileTypes: Joi.array()
    .items(Joi.string().valid(...CHALLENGE_CONSTANTS.ALLOWED_FILE_TYPES))
    .min(1)
    .max(CHALLENGE_CONSTANTS.ALLOWED_FILE_TYPES.length)
    .required()
    .messages({
      'array.min': 'At least one file type must be allowed',
      'any.only': 'Invalid file type specified',
    }),
    
  maxFileSize: Joi.number()
    .integer()
    .min(1)
    .max(CHALLENGE_CONSTANTS.MAX_FILE_SIZE_MB)
    .required()
    .messages({
      'number.min': 'Maximum file size must be at least 1MB',
      'number.max': `Maximum file size cannot exceed ${CHALLENGE_CONSTANTS.MAX_FILE_SIZE_MB}MB`,
    }),
    
  maxFiles: Joi.number()
    .integer()
    .min(1)
    .max(CHALLENGE_CONSTANTS.MAX_FILES_PER_SUBMISSION)
    .required()
    .messages({
      'number.min': 'At least 1 file must be allowed',
      'number.max': `Cannot exceed ${CHALLENGE_CONSTANTS.MAX_FILES_PER_SUBMISSION} files per submission`,
    }),
    
  requiredFields: Joi.array()
    .items(Joi.string().valid('title', 'description', 'category', 'tags', 'collaborators'))
    .min(1)
    .required()
    .messages({
      'array.min': 'At least one required field must be specified',
    }),
    
  additionalInstructions: Joi.string()
    .max(1000)
    .optional()
    .allow('')
});

// Judging Criteria Schema
const judgingCriteriaSchema = Joi.array()
  .items(
    Joi.object({
      criteriaId: Joi.string().uuid().required(),
      name: Joi.string().min(3).max(100).required(),
      description: Joi.string().min(10).max(500).required(),
      weight: Joi.number().min(1).max(100).required()
        .messages({
          'number.min': 'Criteria weight must be at least 1%',
          'number.max': 'Criteria weight cannot exceed 100%',
        }),
      maxScore: Joi.number().min(1).max(100).required()
        .messages({
          'number.min': 'Maximum score must be at least 1',
          'number.max': 'Maximum score cannot exceed 100',
        }),
    })
  )
  .min(1)
  .max(10)
  .custom((value, helpers) => {
    // Validate total weight equals 100%
    const totalWeight = value.reduce((sum: number, criteria: any) => sum + criteria.weight, 0);
    if (totalWeight !== 100) {
      return helpers.error('judging.criteria.weight.total', { totalWeight });
    }
    return value;
  })
  .required()
  .messages({
    'array.min': 'At least one judging criterion is required',
    'array.max': 'Cannot have more than 10 judging criteria',
    'judging.criteria.weight.total': 'Total weight of all criteria must equal 100%, currently {{#totalWeight}}%',
  });

// Prize Distribution Schema
const prizeDistributionSchema = Joi.array()
  .items(
    Joi.object({
      rank: Joi.number().integer().min(1).max(100).required(),
      amount: Joi.number().min(0).max(CHALLENGE_CONSTANTS.MAX_PRIZE_POOL).required(),
      percentage: Joi.number().min(0).max(100).required(),
      title: Joi.string().min(3).max(50).required(),
    })
  )
  .min(1)
  .max(20)
  .custom((value, helpers) => {
    // Validate total percentage doesn't exceed 100%
    const totalPercentage = value.reduce((sum: number, prize: any) => sum + prize.percentage, 0);
    if (totalPercentage > 100) {
      return helpers.error('prize.distribution.percentage.total', { totalPercentage });
    }
    
    // Validate ranks are unique and sequential
    const ranks = value.map((prize: any) => prize.rank).sort((a: number, b: number) => a - b);
    for (let i = 0; i < ranks.length; i++) {
      if (ranks[i] !== i + 1) {
        return helpers.error('prize.distribution.ranks.sequential');
      }
    }
    
    return value;
  })
  .optional()
  .messages({
    'prize.distribution.percentage.total': 'Total prize percentage cannot exceed 100%, currently {{#totalPercentage}}%',
    'prize.distribution.ranks.sequential': 'Prize ranks must be sequential starting from 1',
  });

// Brand Colors Schema
const brandColorsSchema = Joi.object({
  primary: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).required()
    .messages({
      'string.pattern.base': 'Primary color must be a valid hex color (e.g., #FF5733)',
    }),
  secondary: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).required()
    .messages({
      'string.pattern.base': 'Secondary color must be a valid hex color (e.g., #FF5733)',
    }),
  accent: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).required()
    .messages({
      'string.pattern.base': 'Accent color must be a valid hex color (e.g., #FF5733)',
    }),
}).optional();

// Timeline validation with business rules
const timelineValidation = Joi.object({
  registrationStartDate: Joi.date().iso().min('now').required()
    .messages({
      'date.min': 'Registration start date cannot be in the past',
    }),
    
  registrationEndDate: Joi.date().iso().greater(Joi.ref('registrationStartDate')).required()
    .messages({
      'date.greater': 'Registration end date must be after start date',
    }),
    
  submissionStartDate: Joi.date().iso().min(Joi.ref('registrationStartDate')).required()
    .messages({
      'date.min': 'Submission start date must be after or equal to registration start date',
    }),
    
  submissionEndDate: Joi.date().iso().greater(Joi.ref('submissionStartDate')).required()
    .messages({
      'date.greater': 'Submission end date must be after start date',
    }),
    
  evaluationEndDate: Joi.date().iso().greater(Joi.ref('submissionEndDate')).required()
    .messages({
      'date.greater': 'Evaluation end date must be after submission ends',
    }),
    
  announcementDate: Joi.date().iso().min(Joi.ref('evaluationEndDate')).required()
    .messages({
      'date.min': 'Announcement date must be after evaluation ends',
    }),
}).custom((value, helpers) => {
  // Validate minimum time periods
  const regStart = new Date(value.registrationStartDate);
  const regEnd = new Date(value.registrationEndDate);
  const subStart = new Date(value.submissionStartDate);
  const subEnd = new Date(value.submissionEndDate);
  const evalEnd = new Date(value.evaluationEndDate);
  
  // Check minimum registration period (24 hours)
  const regPeriodHours = (regEnd.getTime() - regStart.getTime()) / (1000 * 60 * 60);
  if (regPeriodHours < CHALLENGE_CONSTANTS.MIN_REGISTRATION_PERIOD_HOURS) {
    return helpers.error('timeline.registration.period.min', { 
      hours: regPeriodHours,
      required: CHALLENGE_CONSTANTS.MIN_REGISTRATION_PERIOD_HOURS 
    });
  }
  
  // Check minimum submission period (48 hours)
  const subPeriodHours = (subEnd.getTime() - subStart.getTime()) / (1000 * 60 * 60);
  if (subPeriodHours < CHALLENGE_CONSTANTS.MIN_SUBMISSION_PERIOD_HOURS) {
    return helpers.error('timeline.submission.period.min', { 
      hours: subPeriodHours,
      required: CHALLENGE_CONSTANTS.MIN_SUBMISSION_PERIOD_HOURS 
    });
  }
  
  // Check minimum evaluation period (72 hours)
  const evalPeriodHours = (evalEnd.getTime() - subEnd.getTime()) / (1000 * 60 * 60);
  if (evalPeriodHours < CHALLENGE_CONSTANTS.MIN_EVALUATION_PERIOD_HOURS) {
    return helpers.error('timeline.evaluation.period.min', { 
      hours: evalPeriodHours,
      required: CHALLENGE_CONSTANTS.MIN_EVALUATION_PERIOD_HOURS 
    });
  }
  
  return value;
}).messages({
  'timeline.registration.period.min': 'Registration period must be at least {{#required}} hours, currently {{#hours}} hours',
  'timeline.submission.period.min': 'Submission period must be at least {{#required}} hours, currently {{#hours}} hours',
  'timeline.evaluation.period.min': 'Evaluation period must be at least {{#required}} hours, currently {{#hours}} hours',
});

// ===============================
// MAIN VALIDATION SCHEMAS
// ===============================

// Create Challenge Schema
export const createChallengeSchema = Joi.object({
  title: Joi.string()
    .min(CHALLENGE_CONSTANTS.TITLE_MIN_LENGTH)
    .max(CHALLENGE_CONSTANTS.TITLE_MAX_LENGTH)
    .required()
    .messages({
      'string.min': `Title must be at least ${CHALLENGE_CONSTANTS.TITLE_MIN_LENGTH} characters`,
      'string.max': `Title cannot exceed ${CHALLENGE_CONSTANTS.TITLE_MAX_LENGTH} characters`,
    }),
    
  description: Joi.string()
    .min(CHALLENGE_CONSTANTS.DESCRIPTION_MIN_LENGTH)
    .max(CHALLENGE_CONSTANTS.DESCRIPTION_MAX_LENGTH)
    .required()
    .messages({
      'string.min': `Description must be at least ${CHALLENGE_CONSTANTS.DESCRIPTION_MIN_LENGTH} characters`,
      'string.max': `Description cannot exceed ${CHALLENGE_CONSTANTS.DESCRIPTION_MAX_LENGTH} characters`,
    }),
    
  shortDescription: Joi.string()
    .max(CHALLENGE_CONSTANTS.SHORT_DESCRIPTION_MAX_LENGTH)
    .optional()
    .allow('')
    .messages({
      'string.max': `Short description cannot exceed ${CHALLENGE_CONSTANTS.SHORT_DESCRIPTION_MAX_LENGTH} characters`,
    }),

  // Configuration
  categoryId: Joi.string().pattern(/^[a-z0-9]{25}$/).optional(),
  
  difficultyLevel: Joi.number()
    .integer()
    .min(CHALLENGE_CONSTANTS.MIN_DIFFICULTY)
    .max(CHALLENGE_CONSTANTS.MAX_DIFFICULTY)
    .optional()
    .messages({
      'number.min': `Difficulty level must be between ${CHALLENGE_CONSTANTS.MIN_DIFFICULTY} and ${CHALLENGE_CONSTANTS.MAX_DIFFICULTY}`,
      'number.max': `Difficulty level must be between ${CHALLENGE_CONSTANTS.MIN_DIFFICULTY} and ${CHALLENGE_CONSTANTS.MAX_DIFFICULTY}`,
    }),
    
  maxParticipants: Joi.number()
    .integer()
    .min(1)
    .max(CHALLENGE_CONSTANTS.MAX_PARTICIPANTS)
    .optional()
    .messages({
      'number.max': `Maximum participants cannot exceed ${CHALLENGE_CONSTANTS.MAX_PARTICIPANTS}`,
    }),
    
  minParticipants: Joi.number()
    .integer()
    .min(CHALLENGE_CONSTANTS.MIN_PARTICIPANTS)
    .max(Joi.ref('maxParticipants'))
    .default(1)
    .messages({
      'number.min': `Minimum participants must be at least ${CHALLENGE_CONSTANTS.MIN_PARTICIPANTS}`,
      'number.max': 'Minimum participants cannot exceed maximum participants',
    }),
    
  entryFee: Joi.number()
    .min(0)
    .max(CHALLENGE_CONSTANTS.MAX_ENTRY_FEE)
    .precision(2)
    .default(0.00)
    .messages({
      'number.max': `Entry fee cannot exceed $${CHALLENGE_CONSTANTS.MAX_ENTRY_FEE}`,
    }),
    
  isFreeContest: Joi.boolean().optional(),

  // Timeline - use the custom validation object
  ...timelineValidation.describe().keys,

  // Rules & Requirements
  submissionRequirements: submissionRequirementsSchema.optional(),
  judgingCriteria: judgingCriteriaSchema.optional(),
  
  rulesAndGuidelines: Joi.string()
    .min(10)
    .max(5000)
    .optional()
    .messages({
      'string.min': 'Rules and guidelines must be at least 10 characters',
      'string.max': 'Rules and guidelines cannot exceed 5000 characters',
    }),

  // Rewards
  totalPrizePool: Joi.number()
    .min(0)
    .max(CHALLENGE_CONSTANTS.MAX_PRIZE_POOL)
    .precision(2)
    .default(0.00)
    .messages({
      'number.max': `Total prize pool cannot exceed $${CHALLENGE_CONSTANTS.MAX_PRIZE_POOL}`,
    }),
    
  prizeDistribution: prizeDistributionSchema,
  nftRewards: Joi.boolean().default(false),
  pointRewards: Joi.number().integer().min(0).max(100000).default(0),

  // Status & Visibility
  status: Joi.string().valid('DRAFT', 'PUBLISHED').default('DRAFT'),
  visibility: Joi.string().valid('PUBLIC', 'PRIVATE', 'INVITE_ONLY').default('PUBLIC'),

  // Media & Branding
  bannerImageUrl: Joi.string().uri().optional(),
  thumbnailUrl: Joi.string().uri().optional(),
  brandColors: brandColorsSchema,

  // SEO & Discovery
  searchTags: Joi.array()
    .items(Joi.string().min(2).max(50))
    .max(CHALLENGE_CONSTANTS.MAX_SEARCH_TAGS)
    .optional()
    .messages({
      'array.max': `Cannot have more than ${CHALLENGE_CONSTANTS.MAX_SEARCH_TAGS} search tags`,
    }),

  featured: Joi.boolean().default(false),
});

// Update Challenge Schema (all fields optional except id)
export const updateChallengeSchema = Joi.object({
  id: Joi.string()
    .pattern(/^[a-z0-9]{25}$/)
    .required()
    .messages({
      'string.pattern.base': 'Challenge ID must be a valid CUID format (25 character alphanumeric string)',
      'string.empty': 'Challenge ID is required',
      'any.required': 'Challenge ID is required',
    }),
  
  // Make all other fields optional for updates
  title: Joi.string()
    .min(CHALLENGE_CONSTANTS.TITLE_MIN_LENGTH)
    .max(CHALLENGE_CONSTANTS.TITLE_MAX_LENGTH)
    .optional(),
    
  description: Joi.string()
    .min(CHALLENGE_CONSTANTS.DESCRIPTION_MIN_LENGTH)
    .max(CHALLENGE_CONSTANTS.DESCRIPTION_MAX_LENGTH)
    .optional(),
    
  shortDescription: Joi.string()
    .max(CHALLENGE_CONSTANTS.SHORT_DESCRIPTION_MAX_LENGTH)
    .optional()
    .allow(''),

  // All other fields from createChallengeSchema but optional
  categoryId: Joi.string().pattern(/^[a-z0-9]{25}$/).optional(),
  difficultyLevel: Joi.number().integer().min(1).max(5).optional(),
  maxParticipants: Joi.number().integer().min(1).max(CHALLENGE_CONSTANTS.MAX_PARTICIPANTS).optional(),
  minParticipants: Joi.number().integer().min(1).optional(),
  entryFee: Joi.number().min(0).max(CHALLENGE_CONSTANTS.MAX_ENTRY_FEE).precision(2).optional(),
  isFreeContest: Joi.boolean().optional(),
  
  // Timeline fields (optional for updates)
  registrationStartDate: Joi.date().iso().optional(),
  registrationEndDate: Joi.date().iso().optional(),
  submissionStartDate: Joi.date().iso().optional(),
  submissionEndDate: Joi.date().iso().optional(),
  evaluationEndDate: Joi.date().iso().optional(),
  announcementDate: Joi.date().iso().optional(),
  
  // Rules & Requirements (optional)
  submissionRequirements: submissionRequirementsSchema.optional(),
  judgingCriteria: judgingCriteriaSchema.optional(),
  rulesAndGuidelines: Joi.string().min(50).max(5000).optional(),
  
  // Rewards (optional)
  totalPrizePool: Joi.number().min(0).max(CHALLENGE_CONSTANTS.MAX_PRIZE_POOL).precision(2).optional(),
  prizeDistribution: prizeDistributionSchema,
  nftRewards: Joi.boolean().optional(),
  pointRewards: Joi.number().integer().min(0).max(100000).optional(),
  
  // Status & Visibility
  status: Joi.string().valid('DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'SUBMISSION_OPEN', 'SUBMISSION_CLOSED', 'EVALUATION', 'COMPLETED', 'CANCELLED').optional(),
  visibility: Joi.string().valid('PUBLIC', 'PRIVATE', 'INVITE_ONLY').optional(),
  
  // Media & Branding
  bannerImageUrl: Joi.string().uri().optional(),
  thumbnailUrl: Joi.string().uri().optional(),
  brandColors: brandColorsSchema,

  // SEO & Discovery
  searchTags: Joi.array().items(Joi.string().min(2).max(50)).max(CHALLENGE_CONSTANTS.MAX_SEARCH_TAGS).optional(),
  featured: Joi.boolean().optional(),
});

// Challenge List Query Schema
export const challengeListQuerySchema = Joi.object({
  // Pagination
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(CHALLENGE_CONSTANTS.MAX_PAGE_SIZE).default(CHALLENGE_CONSTANTS.DEFAULT_PAGE_SIZE),
  
  // Filtering
  status: Joi.string().valid('DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'SUBMISSION_OPEN', 'SUBMISSION_CLOSED', 'EVALUATION', 'COMPLETED', 'CANCELLED').optional(),
  visibility: Joi.string().valid('PUBLIC', 'PRIVATE', 'INVITE_ONLY').optional(),
  categoryId: Joi.string().pattern(/^[a-z0-9]{25}$/).optional(),
  difficultyLevel: Joi.number().integer().min(1).max(5).optional(),
  isFreeContest: Joi.boolean().optional(),
  featured: Joi.boolean().optional(),
  
  // Search
  search: Joi.string().min(2).max(100).optional(),
  tags: Joi.array().items(Joi.string().min(2).max(50)).max(10).optional(),
  
  // Date filtering
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')).optional(),
  
  // Sorting
  sortBy: Joi.string().valid('createdAt', 'updatedAt', 'registrationStartDate', 'submissionEndDate', 'participantCount', 'trendingScore').default('createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  
  // Special filters
  openForRegistration: Joi.boolean().optional(),
  openForSubmission: Joi.boolean().optional(),
  createdBy: Joi.string().pattern(/^[a-z0-9]{25}$/).optional(),
});

// Challenge ID Parameter Schema (for object with id property)
export const challengeIdSchema = Joi.object({
  id: Joi.string()
    .pattern(/^[a-z0-9]{25}$/)
    .required()
    .messages({
      'string.pattern.base': 'Challenge ID must be a valid CUID format (25 character alphanumeric string)',
      'string.empty': 'Challenge ID is required',
      'any.required': 'Challenge ID is required',
    }),
});

// Challenge ID String Schema (for direct string validation from URL params)
export const challengeIdStringSchema = Joi.string()
  .pattern(/^[a-z0-9]{25}$/)
  .required()
  .messages({
    'string.pattern.base': 'Challenge ID must be a valid CUID format (25 character alphanumeric string)',
    'string.empty': 'Challenge ID is required',
    'any.required': 'Challenge ID is required',
  });

// ===============================
// VALIDATION HELPER FUNCTIONS
// ===============================

export const validateCreateChallenge = (data: any) => {
  return createChallengeSchema.validate(data, { 
    abortEarly: false,
    allowUnknown: false,
    stripUnknown: true 
  });
};

export const validateUpdateChallenge = (data: any) => {
  return updateChallengeSchema.validate(data, { 
    abortEarly: false,
    allowUnknown: false,
    stripUnknown: true 
  });
};

export const validateChallengeListQuery = (query: any) => {
  return challengeListQuerySchema.validate(query, { 
    abortEarly: false,
    allowUnknown: false,
    stripUnknown: true 
  });
};

export const validateChallengeId = (params: any) => {
  return challengeIdSchema.validate(params, { 
    abortEarly: false,
    allowUnknown: false 
  });
};

export const validateChallengeIdString = (id: string) => {
  return challengeIdStringSchema.validate(id, { 
    abortEarly: false,
    allowUnknown: false 
  });
};