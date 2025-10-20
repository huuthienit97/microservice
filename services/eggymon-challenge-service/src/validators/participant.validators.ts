import Joi from 'joi';

// Participant query parameters
export const participantQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sortBy: Joi.string().valid(
    'registrationDate',
    'submissionStatus', 
    'totalScore',
    'currentRound',
    'entryFeePaid',
    'paymentDueDate'
  ).default('registrationDate'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  
  // Filters
  status: Joi.string().valid(
    'REGISTERED',
    'PAYMENT_PENDING', 
    'QUALIFIED',
    'SUBMITTED',
    'ELIMINATED',
    'WINNER',
    'DISQUALIFIED'
  ),
  paymentStatus: Joi.string().valid('paid', 'unpaid', 'pending'),
  currentRound: Joi.number().integer().min(1),
  isEliminated: Joi.boolean(),
  
  // Search
  search: Joi.string().max(255).trim(),
  
  // Include related data
  includeSubmissions: Joi.boolean().default(false),
  includeResults: Joi.boolean().default(false),
  includeUserDetails: Joi.boolean().default(true),
});

// Participant update schema
export const participantUpdateSchema = Joi.object({
  submissionStatus: Joi.string().valid(
    'REGISTERED',
    'PAYMENT_PENDING', 
    'QUALIFIED',
    'SUBMITTED',
    'ELIMINATED',
    'WINNER',
    'DISQUALIFIED'
  ),
  
  // Payment fields
  entryFeePaid: Joi.boolean(),
  paymentRequired: Joi.boolean(),
  paymentTransactionId: Joi.string().max(255).allow(null),
  paymentDueDate: Joi.date().iso().allow(null),
  paymentMethod: Joi.string().max(50).allow(null),
  
  // Performance fields
  totalScore: Joi.number().min(0).max(100).allow(null),
  currentRound: Joi.number().integer().min(1),
  isEliminated: Joi.boolean(),
  eliminationRound: Joi.number().integer().min(1).allow(null),
  
  // Notification preferences
  notificationPrefs: Joi.object({
    email: Joi.boolean().default(true),
    sms: Joi.boolean().default(false),
    push: Joi.boolean().default(true),
    roundUpdates: Joi.boolean().default(true),
    resultAnnouncements: Joi.boolean().default(true),
    paymentReminders: Joi.boolean().default(true),
  }).allow(null),
  
  // Admin notes
  notes: Joi.string().max(2000).allow(null, ''),
}).min(1);

// Participant registration schema (for public registration)
export const participantRegistrationSchema = Joi.object({
  challengeId: Joi.string()
    .pattern(/^[a-z0-9]{25}$/)
    .required()
    .messages({
      'string.pattern.base': 'Challenge ID must be a valid CUID format',
      'any.required': 'Challenge ID is required',
    }),
  
  userId: Joi.string()
    .pattern(/^[a-z0-9]{25}$/)
    .required()
    .messages({
      'string.pattern.base': 'User ID must be a valid CUID format',
      'any.required': 'User ID is required',
    }),
  
  // Payment information (if required)
  paymentMethod: Joi.string().valid('credit_card', 'paypal', 'bank_transfer', 'crypto').when('paymentRequired', {
    is: true,
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  
  paymentRequired: Joi.boolean().default(false),
  
  // Notification preferences
  notificationPrefs: Joi.object({
    email: Joi.boolean().default(true),
    sms: Joi.boolean().default(false),
    push: Joi.boolean().default(true),
    roundUpdates: Joi.boolean().default(true),
    resultAnnouncements: Joi.boolean().default(true),
    paymentReminders: Joi.boolean().default(true),
  }).default({
    email: true,
    sms: false,
    push: true,
    roundUpdates: true,
    resultAnnouncements: true,
    paymentReminders: true,
  }),
  
  // Agreement to terms
  agreeToTerms: Joi.boolean().valid(true).required().messages({
    'any.only': 'You must agree to the terms and conditions',
  }),
  
  agreeToPrivacyPolicy: Joi.boolean().valid(true).required().messages({
    'any.only': 'You must agree to the privacy policy',
  }),
});

// Participant ID validation
export const participantIdSchema = Joi.string()
  .pattern(/^[a-z0-9]{25}$/)
  .required()
  .messages({
    'string.pattern.base': 'Participant ID must be a valid CUID format',
    'any.required': 'Participant ID is required',
  });

// Bulk participant operations
export const bulkParticipantActionSchema = Joi.object({
  participantIds: Joi.array()
    .items(Joi.string().pattern(/^[a-z0-9]{25}$/))
    .min(1)
    .max(100)
    .required()
    .messages({
      'array.min': 'At least one participant ID is required',
      'array.max': 'Cannot process more than 100 participants at once',
    }),
  
  action: Joi.string().valid(
    'update_status',
    'mark_paid',
    'mark_unpaid', 
    'eliminate',
    'advance_round',
    'send_notification',
    'export_data'
  ).required(),
  
  actionData: Joi.when('action', {
    switch: [
      {
        is: 'update_status',
        then: Joi.object({
          status: Joi.string().valid(
            'REGISTERED',
            'PAYMENT_PENDING', 
            'QUALIFIED',
            'SUBMITTED',
            'ELIMINATED',
            'WINNER',
            'DISQUALIFIED'
          ).required(),
        }),
      },
      {
        is: 'advance_round',
        then: Joi.object({
          targetRound: Joi.number().integer().min(1).required(),
        }),
      },
      {
        is: 'send_notification',
        then: Joi.object({
          title: Joi.string().max(255).required(),
          message: Joi.string().max(1000).required(),
          type: Joi.string().valid('info', 'warning', 'success', 'error').default('info'),
        }),
      },
    ],
    otherwise: Joi.object().optional(),
  }),
});

// Export filters schema
export const exportFiltersSchema = Joi.object({
  format: Joi.string().valid('json', 'csv', 'xlsx').default('json'),
  includeSubmissions: Joi.boolean().default(false),
  includeResults: Joi.boolean().default(false),
  includeUserDetails: Joi.boolean().default(true),
  includePaymentInfo: Joi.boolean().default(true),
  
  // Date range filters
  registrationDateFrom: Joi.date().iso(),
  registrationDateTo: Joi.date().iso(),
  
  // Status filters
  statuses: Joi.array().items(
    Joi.string().valid(
      'REGISTERED',
      'PAYMENT_PENDING', 
      'QUALIFIED',
      'SUBMITTED',
      'ELIMINATED',
      'WINNER',
      'DISQUALIFIED'
    )
  ),
  
  // Performance filters
  minScore: Joi.number().min(0).max(100),
  maxScore: Joi.number().min(0).max(100),
  currentRounds: Joi.array().items(Joi.number().integer().min(1)),
  
  // Payment filters
  paymentStatuses: Joi.array().items(Joi.string().valid('paid', 'unpaid', 'pending')),
});

// Validation helper functions
export const validateChallengeId = (challengeId: string) => {
  const schema = Joi.string().pattern(/^[a-z0-9]{25}$/);
  return schema.validate(challengeId);
};

export const validateParticipantId = (participantId: string) => {
  return participantIdSchema.validate(participantId);
};

export const validateParticipantQuery = (query: any) => {
  return participantQuerySchema.validate(query);
};

export const validateParticipantUpdate = (updateData: any) => {
  return participantUpdateSchema.validate(updateData);
};

export const validateParticipantRegistration = (registrationData: any) => {
  return participantRegistrationSchema.validate(registrationData);
};

export const validateBulkParticipantAction = (actionData: any) => {
  return bulkParticipantActionSchema.validate(actionData);
};

export const validateExportFilters = (filters: any) => {
  return exportFiltersSchema.validate(filters);
};
