/**
 * Task Validation Schemas
 * 
 * Joi validation schemas for task-related API endpoints
 */

import Joi from 'joi';

/**
 * Task status enum validation
 */
export const taskStatusSchema = Joi.string().valid(
  'draft', 
  'pending', 
  'in_progress', 
  'completed', 
  'cancelled'
);

/**
 * Task priority enum validation
 */
export const taskPrioritySchema = Joi.string().valid(
  'low', 
  'medium', 
  'high', 
  'critical'
);

/**
 * Create Task Request Validation
 */
export const createTaskSchema = Joi.object({
  title: Joi.string()
    .min(1)
    .max(200)
    .required()
    .trim()
    .messages({
      'string.empty': 'Task title is required',
      'string.max': 'Task title cannot exceed 200 characters',
      'any.required': 'Task title is required'
    }),

  description: Joi.string()
    .max(2000)
    .optional()
    .allow('')
    .trim()
    .messages({
      'string.max': 'Task description cannot exceed 2000 characters'
    }),

  categoryId: Joi.string()
    .optional()
    .trim()
    .messages({
      'string.base': 'Category ID must be a string'
    }),

  assignedTo: Joi.string()
    .optional()
    .trim()
    .messages({
      'string.base': 'Assigned user ID must be a string'
    }),

  priority: taskPrioritySchema.optional()
    .default('medium')
    .messages({
      'string.base': 'Priority must be a string',
      'any.only': 'Priority must be one of: low, medium, high, critical'
    }),

  pointsReward: Joi.number()
    .integer()
    .min(1)
    .max(10000)
    .optional()
    .messages({
      'number.base': 'Points reward must be a number',
      'number.integer': 'Points reward must be an integer',
      'number.min': 'Points reward must be at least 1',
      'number.max': 'Points reward cannot exceed 10,000'
    }),

  dueDate: Joi.date()
    .iso()
    .optional()
    .messages({
      'date.base': 'Due date must be a valid date',
      'date.format': 'Due date must be in ISO format'
    }),

  metadata: Joi.object()
    .optional()
    .messages({
      'object.base': 'Metadata must be an object'
    })
});

/**
 * Update Task Request Validation
 */
export const updateTaskSchema = Joi.object({
  title: Joi.string()
    .min(1)
    .max(200)
    .optional()
    .trim()
    .messages({
      'string.empty': 'Task title cannot be empty',
      'string.max': 'Task title cannot exceed 200 characters'
    }),

  description: Joi.string()
    .max(2000)
    .optional()
    .allow('')
    .trim()
    .messages({
      'string.max': 'Task description cannot exceed 2000 characters'
    }),

  categoryId: Joi.string()
    .optional()
    .allow(null)
    .trim()
    .messages({
      'string.base': 'Category ID must be a string'
    }),

  assignedTo: Joi.string()
    .optional()
    .allow(null)
    .trim()
    .messages({
      'string.base': 'Assigned user ID must be a string'
    }),

  priority: taskPrioritySchema.optional()
    .messages({
      'any.only': 'Priority must be one of: low, medium, high, critical'
    }),

  pointsReward: Joi.number()
    .integer()
    .min(1)
    .max(10000)
    .optional()
    .messages({
      'number.base': 'Points reward must be a number',
      'number.integer': 'Points reward must be an integer',
      'number.min': 'Points reward must be at least 1',
      'number.max': 'Points reward cannot exceed 10,000'
    }),

  dueDate: Joi.date()
    .iso()
    .optional()
    .allow(null)
    .messages({
      'date.base': 'Due date must be a valid date',
      'date.format': 'Due date must be in ISO format'
    }),

  metadata: Joi.object()
    .optional()
    .allow(null)
    .messages({
      'object.base': 'Metadata must be an object'
    })
});

/**
 * Assign Task Request Validation
 */
export const assignTaskSchema = Joi.object({
  assignedTo: Joi.string()
    .required()
    .trim()
    .messages({
      'string.empty': 'Assigned user ID is required',
      'any.required': 'Assigned user ID is required',
      'string.base': 'Assigned user ID must be a string'
    })
});

/**
 * Task List Query Validation
 */
export const taskListQuerySchema = Joi.object({
  status: taskStatusSchema.optional()
    .messages({
      'any.only': 'Status must be one of: draft, pending, in_progress, completed, cancelled'
    }),

  priority: taskPrioritySchema.optional()
    .messages({
      'any.only': 'Priority must be one of: low, medium, high, critical'
    }),

  categoryId: Joi.string()
    .optional()
    .trim()
    .messages({
      'string.base': 'Category ID must be a string'
    }),

  assignedTo: Joi.string()
    .optional()
    .trim()
    .messages({
      'string.base': 'Assigned user ID must be a string'
    }),

  createdBy: Joi.string()
    .optional()
    .trim()
    .messages({
      'string.base': 'Created by user ID must be a string'
    }),

  dueDateFrom: Joi.date()
    .iso()
    .optional()
    .messages({
      'date.base': 'Due date from must be a valid date',
      'date.format': 'Due date from must be in ISO format'
    }),

  dueDateTo: Joi.date()
    .iso()
    .optional()
    .messages({
      'date.base': 'Due date to must be a valid date',
      'date.format': 'Due date to must be in ISO format'
    }),

  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .optional()
    .default(50)
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    }),

  offset: Joi.number()
    .integer()
    .min(0)
    .optional()
    .default(0)
    .messages({
      'number.base': 'Offset must be a number',
      'number.integer': 'Offset must be an integer',
      'number.min': 'Offset must be 0 or greater'
    }),

  sortBy: Joi.string()
    .valid('createdAt', 'dueDate', 'priority', 'status')
    .optional()
    .default('createdAt')
    .messages({
      'any.only': 'Sort by must be one of: createdAt, dueDate, priority, status'
    }),

  sortOrder: Joi.string()
    .valid('asc', 'desc')
    .optional()
    .default('desc')
    .messages({
      'any.only': 'Sort order must be either asc or desc'
    })
});

/**
 * Task Stats Query Validation
 */
export const taskStatsQuerySchema = Joi.object({
  userOnly: Joi.boolean()
    .optional()
    .default(false)
    .messages({
      'boolean.base': 'User only must be a boolean'
    }),

  dateFrom: Joi.date()
    .iso()
    .optional()
    .messages({
      'date.base': 'Date from must be a valid date',
      'date.format': 'Date from must be in ISO format'
    }),

  dateTo: Joi.date()
    .iso()
    .optional()
    .messages({
      'date.base': 'Date to must be a valid date',
      'date.format': 'Date to must be in ISO format'
    })
});

/**
 * Overdue Tasks Query Validation
 */
export const overdueTasksQuerySchema = Joi.object({
  assignedToMe: Joi.boolean()
    .optional()
    .default(false)
    .messages({
      'boolean.base': 'Assigned to me must be a boolean'
    }),

  includeInProgress: Joi.boolean()
    .optional()
    .default(false)
    .messages({
      'boolean.base': 'Include in progress must be a boolean'
    }),

  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .optional()
    .default(20)
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    }),

  offset: Joi.number()
    .integer()
    .min(0)
    .optional()
    .default(0)
    .messages({
      'number.base': 'Offset must be a number',
      'number.integer': 'Offset must be an integer',
      'number.min': 'Offset must be 0 or greater'
    })
});

/**
 * Task ID Parameter Validation
 */
export const taskIdParamSchema = Joi.object({
  id: Joi.string()
    .required()
    .trim()
    .messages({
      'string.empty': 'Task ID is required',
      'any.required': 'Task ID is required',
      'string.base': 'Task ID must be a string'
    })
});

/**
 * My Tasks Query Validation
 */
export const myTasksQuerySchema = Joi.object({
  status: taskStatusSchema.optional()
    .messages({
      'any.only': 'Status must be one of: draft, pending, in_progress, completed, cancelled'
    }),

  priority: taskPrioritySchema.optional()
    .messages({
      'any.only': 'Priority must be one of: low, medium, high, critical'
    }),

  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .optional()
    .default(20)
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    }),

  offset: Joi.number()
    .integer()
    .min(0)
    .optional()
    .default(0)
    .messages({
      'number.base': 'Offset must be a number',
      'number.integer': 'Offset must be an integer',
      'number.min': 'Offset must be 0 or greater'
    })
});

/**
 * Validation middleware factory
 */
export const validateSchema = (schema: Joi.ObjectSchema, location: 'body' | 'query' | 'params' = 'body') => {
  return (req: any, res: any, next: any) => {
    const data = req[location];
    
    const { error, value } = schema.validate(data, {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });

    if (error) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details: error.details.map(detail => ({
            field: detail.path.join('.'),
            message: detail.message,
            value: detail.context?.value
          }))
        },
        timestamp: new Date().toISOString()
      });
    }

    // Replace request data with validated and sanitized data
    req[location] = value;
    next();
  };
};

export default {
  createTaskSchema,
  updateTaskSchema,
  assignTaskSchema,
  taskListQuerySchema,
  taskStatsQuerySchema,
  overdueTasksQuerySchema,
  taskIdParamSchema,
  myTasksQuerySchema,
  validateSchema
};