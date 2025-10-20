/**
 * Round Validators
 * Validation schemas for round operations
 */

import Joi from 'joi';

// ===============================
// ROUND VALIDATION SCHEMAS
// ===============================

/**
 * Round ID validation (CUID format)
 */
export const roundIdSchema = Joi.string()
  .pattern(/^[a-z0-9]{25}$/)
  .required()
  .messages({
    'string.pattern.base': 'Round ID must be a valid CUID format',
    'any.required': 'Round ID is required'
  });

/**
 * Create round validation schema
 */
export const createRoundSchema = Joi.object({
  name: Joi.string()
    .min(3)
    .max(100)
    .required()
    .messages({
      'string.min': 'Round name must be at least 3 characters',
      'string.max': 'Round name must not exceed 100 characters',
      'any.required': 'Round name is required'
    }),

  description: Joi.string()
    .max(1000)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Round description must not exceed 1000 characters'
    }),

  roundNumber: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .required()
    .messages({
      'number.base': 'Round number must be a number',
      'number.integer': 'Round number must be an integer',
      'number.min': 'Round number must be at least 1',
      'number.max': 'Round number must not exceed 100',
      'any.required': 'Round number is required'
    }),

  startDate: Joi.date()
    .iso()
    .required()
    .messages({
      'date.base': 'Start date must be a valid date',
      'date.format': 'Start date must be in ISO format',
      'any.required': 'Start date is required'
    }),

  endDate: Joi.date()
    .iso()
    .greater(Joi.ref('startDate'))
    .required()
    .messages({
      'date.base': 'End date must be a valid date',
      'date.format': 'End date must be in ISO format',
      'date.greater': 'End date must be after start date',
      'any.required': 'End date is required'
    }),

  evaluationDeadline: Joi.date()
    .iso()
    .greater(Joi.ref('endDate'))
    .required()
    .messages({
      'date.base': 'Evaluation deadline must be a valid date',
      'date.format': 'Evaluation deadline must be in ISO format',
      'date.greater': 'Evaluation deadline must be after round end date',
      'any.required': 'Evaluation deadline is required'
    }),


  });

/**
 * Update round validation schema
 */
export const updateRoundSchema = Joi.object({
  name: Joi.string()
    .min(3)
    .max(100)
    .optional()
    .messages({
      'string.min': 'Round name must be at least 3 characters',
      'string.max': 'Round name must not exceed 100 characters'
    }),

  description: Joi.string()
    .max(1000)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Round description must not exceed 1000 characters'
    }),

  startDate: Joi.date()
    .iso()
    .optional()
    .messages({
      'date.base': 'Start date must be a valid date',
      'date.format': 'Start date must be in ISO format'
    }),

  endDate: Joi.date()
    .iso()
    .optional()
    .messages({
      'date.base': 'End date must be a valid date',
      'date.format': 'End date must be in ISO format'
    }),

  evaluationStartDate: Joi.date()
    .iso()
    .optional()
    .messages({
      'date.base': 'Evaluation start date must be a valid date',
      'date.format': 'Evaluation start date must be in ISO format'
    }),

  evaluationDeadline: Joi.date()
    .iso()
    .optional()
    .messages({
      'date.base': 'Evaluation deadline must be a valid date',
      'date.format': 'Evaluation deadline must be in ISO format'
    }),

  roundNumber: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .optional()
    .messages({
      'number.base': 'Round number must be a number',
      'number.integer': 'Round number must be an integer',
      'number.min': 'Round number must be at least 1',
      'number.max': 'Round number must not exceed 100'
    }),

  maxSubmissions: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .optional()
    .messages({
      'number.base': 'Max submissions must be a number',
      'number.integer': 'Max submissions must be an integer',
      'number.min': 'Max submissions must be at least 1',
      'number.max': 'Max submissions must not exceed 100'
    }),

  allowLateSubmissions: Joi.boolean()
    .optional()
    .messages({
      'boolean.base': 'Allow late submissions must be a boolean'
    }),

  lateSubmissionPenalty: Joi.number()
    .min(0)
    .max(100)
    .optional()
    .messages({
      'number.base': 'Late submission penalty must be a number',
      'number.min': 'Late submission penalty must be at least 0',
      'number.max': 'Late submission penalty must not exceed 100'
    }),

  autoAdvanceWinners: Joi.boolean()
    .optional()
    .messages({
      'boolean.base': 'Auto advance winners must be a boolean'
    }),

  winnersCount: Joi.number()
    .integer()
    .min(1)
    .optional()
    .messages({
      'number.base': 'Winners count must be a number',
      'number.integer': 'Winners count must be an integer',
      'number.min': 'Winners count must be at least 1'
    }),

  eliminationCriteria: Joi.object()
    .optional()
    .messages({
      'object.base': 'Elimination criteria must be an object'
    }),

  breakDuration: Joi.number()
    .integer()
    .min(0)
    .max(168)
    .optional()
    .messages({
      'number.base': 'Break duration must be a number',
      'number.integer': 'Break duration must be an integer',
      'number.min': 'Break duration must be at least 0',
      'number.max': 'Break duration must not exceed 168 hours (1 week)'
    }),

  judgeRestPeriod: Joi.boolean()
    .optional()
    .messages({
      'boolean.base': 'Judge rest period must be a boolean'
    }),

  status: Joi.string()
    .valid('UPCOMING', 'ACTIVE', 'EVALUATION', 'BREAK', 'COMPLETED')
    .optional()
    .messages({
      'any.only': 'Status must be one of: UPCOMING, ACTIVE, EVALUATION, BREAK, COMPLETED'
    }),

  submissionRequirements: Joi.object({
    allowedFileTypes: Joi.array().items(Joi.string()).optional(),
    maxFileSize: Joi.number().integer().min(0).optional(),
    maxFiles: Joi.number().integer().min(1).max(10).optional(),
    required: Joi.boolean().optional(),
    description: Joi.string().max(500).optional()
  }).optional()
    .messages({
      'object.base': 'Submission requirements must be an object',
      'array.base': 'Allowed file types must be an array',
      'number.base': 'Max file size must be a number',
      'number.min': 'Max file size must be at least 0',
      'number.max': 'Max files must not exceed 10'
    })
  });

/**
 * Round status validation schema
 */
export const updateRoundStatusSchema = Joi.object({
  status: Joi.string()
    .valid('UPCOMING', 'ACTIVE', 'EVALUATION', 'BREAK', 'COMPLETED')
    .required()
    .messages({
      'any.only': 'Status must be one of: UPCOMING, ACTIVE, EVALUATION, BREAK, COMPLETED',
      'any.required': 'Status is required'
    })
});

/**
 * Round query parameters validation
 */
export const roundQuerySchema = Joi.object({
  status: Joi.string()
    .valid('UPCOMING', 'ACTIVE', 'EVALUATION', 'BREAK', 'COMPLETED')
    .optional()
    .messages({
      'any.only': 'Status must be one of: UPCOMING, ACTIVE, EVALUATION, BREAK, COMPLETED'
    }),

  includeStats: Joi.boolean()
    .default(false)
    .messages({
      'boolean.base': 'Include stats must be a boolean'
    }),

  sortBy: Joi.string()
    .valid('roundNumber', 'startDate', 'endDate', 'createdAt', 'status')
    .default('roundNumber')
    .messages({
      'any.only': 'Sort by must be one of: roundNumber, startDate, endDate, createdAt, status'
    }),

  sortOrder: Joi.string()
    .valid('asc', 'desc')
    .default('asc')
    .messages({
      'any.only': 'Sort order must be either asc or desc'
    })
});

// ===============================
// VALIDATION HELPER FUNCTIONS
// ===============================

/**
 * Validate create round request
 */
export const validateCreateRound = (data: any) => {
  return createRoundSchema.validate(data, { abortEarly: false });
};

/**
 * Validate update round request
 */
export const validateUpdateRound = (data: any) => {
  return updateRoundSchema.validate(data, { abortEarly: false });
};

/**
 * Validate round ID
 */
export const validateRoundId = (id: string) => {
  return roundIdSchema.validate(id);
};

/**
 * Validate round status
 */
export const validateRoundStatus = (data: any) => {
  return updateRoundStatusSchema.validate(data, { abortEarly: false });
};

/**
 * Validate round query parameters
 */
export const validateRoundQuery = (data: any) => {
  return roundQuerySchema.validate(data, { abortEarly: false });
};

// ===============================
// CUSTOM VALIDATION RULES
// ===============================

/**
 * Validate round timeline consistency
 */
export const validateRoundTimeline = (roundData: any): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  const startDate = new Date(roundData.startDate);
  const endDate = new Date(roundData.endDate);
  const evaluationStartDate = roundData.evaluationStartDate ? new Date(roundData.evaluationStartDate) : null;
  const evaluationEndDate = roundData.evaluationEndDate ? new Date(roundData.evaluationEndDate) : null;

  // Basic date validation
  if (startDate >= endDate) {
    errors.push('Round start date must be before end date');
  }

  // Evaluation dates validation
  if (evaluationStartDate) {
    if (evaluationStartDate < endDate) {
      errors.push('Evaluation start date should be after round end date');
    }

    if (evaluationEndDate && evaluationStartDate >= evaluationEndDate) {
      errors.push('Evaluation start date must be before evaluation end date');
    }
  }

  // Winners count vs auto advance validation
  if (roundData.autoAdvanceWinners && !roundData.winnersCount) {
    errors.push('Winners count is required when auto advance winners is enabled');
  }

  // Late submission penalty validation
  if (!roundData.allowLateSubmissions && roundData.lateSubmissionPenalty > 0) {
    errors.push('Late submission penalty should be 0 when late submissions are not allowed');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export default {
  roundIdSchema,
  createRoundSchema,
  updateRoundSchema,
  updateRoundStatusSchema,
  roundQuerySchema,
  validateCreateRound,
  validateUpdateRound,
  validateRoundId,
  validateRoundStatus,
  validateRoundQuery,
  validateRoundTimeline
};