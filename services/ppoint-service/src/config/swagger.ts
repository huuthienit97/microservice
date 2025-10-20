/**
 * Swagger Configuration for P-Point Service
 * 
 * OpenAPI 3.0 specification for API documentation
 */

import swaggerJsdoc from 'swagger-jsdoc';
import { config } from './index';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'P-Point Service API',
      version: '1.0.0',
      description: `
        P-Point Service API for points management and task assignment system.
        
        This API provides comprehensive points management, task assignment, and gamification features.
      `,
      contact: {
        name: 'P-Point Development Team',
        email: 'support@ppoint.dev'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: `http://localhost:${config.port}`,
        description: 'Development server'
      },
      {
        url: `https://api.ppoint.dev`,
        description: 'Production server'
      }
    ],
    tags: [
      {
        name: 'Health',
        description: 'Service health and monitoring endpoints'
      },
      {
        name: 'Points',
        description: 'Points management and balance operations'
      },
      {
        name: 'Tasks',
        description: 'Task creation, assignment, and completion'
      },
      {
        name: 'Daily Points',
        description: 'Daily points claiming and tracking'
      },
      {
        name: 'Analytics',
        description: 'Analytics, reporting, and leaderboards'
      },
      {
        name: 'Admin',
        description: 'Administrative configuration and management'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token obtained from Auth Service'
        }
      },
      schemas: {
        Error: {
          type: 'object',
          required: ['success', 'error', 'timestamp'],
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            error: {
              type: 'object',
              properties: {
                code: {
                  type: 'string',
                  example: 'VALIDATION_ERROR'
                },
                message: {
                  type: 'string',
                  example: 'Invalid input data'
                },
                details: {
                  type: 'object',
                  description: 'Additional error details'
                }
              }
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              example: '2025-01-30T10:00:00Z'
            }
          }
        },
        SuccessResponse: {
          type: 'object',
          required: ['success', 'data', 'timestamp'],
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'object',
              description: 'Response data'
            },
            message: {
              type: 'string',
              description: 'Optional success message'
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              example: '2025-01-30T10:00:00Z'
            }
          }
        },
        HealthCheck: {
          type: 'object',
          properties: {
            service: {
              type: 'string',
              example: 'P-Point Service'
            },
            status: {
              type: 'string',
              enum: ['healthy', 'unhealthy', 'degraded'],
              example: 'healthy'
            },
            timestamp: {
              type: 'string',
              format: 'date-time'
            },
            version: {
              type: 'string',
              example: '1.0.0'
            },
            uptime: {
              type: 'string',
              example: '5d 12h 30m'
            },
            environment: {
              type: 'string',
              example: 'development'
            },
            database: {
              type: 'object',
              properties: {
                status: {
                  type: 'string',
                  enum: ['connected', 'disconnected', 'error']
                },
                responseTime: {
                  type: 'number',
                  description: 'Database response time in milliseconds'
                }
              }
            }
          }
        },
        UserPoints: {
          type: 'object',
          properties: {
            userId: {
              type: 'string',
              example: 'cmdpdyxk8000dj9341cmsp684'
            },
            organizationId: {
              type: 'string',
              nullable: true,
              example: 'org_123'
            },
            totalPoints: {
              type: 'integer',
              format: 'int64',
              example: 1250
            },
            availablePoints: {
              type: 'integer',
              format: 'int64',
              example: 980
            },
            spentPoints: {
              type: 'integer',
              format: 'int64',
              example: 220
            },
            pendingPoints: {
              type: 'integer',
              format: 'int64',
              example: 50
            },
            dailyStreak: {
              type: 'integer',
              example: 15
            },
            lastDailyPoints: {
              type: 'string',
              format: 'date',
              example: '2025-01-30'
            }
          }
        },
        Task: {
          type: 'object',
          required: ['id', 'title', 'createdBy', 'status', 'priority', 'pointsReward'],
          properties: {
            id: {
              type: 'string',
              example: 'cmdpdyxk8000dj9341cmsp684',
              description: 'Unique task identifier'
            },
            title: {
              type: 'string',
              example: 'Complete Product Training',
              maxLength: 200,
              description: 'Task title'
            },
            description: {
              type: 'string',
              nullable: true,
              example: 'Watch all product training videos and pass the final quiz',
              maxLength: 2000,
              description: 'Detailed task description'
            },
            organizationId: {
              type: 'string',
              nullable: true,
              example: 'org_abc123',
              description: 'Organization ID if task is organization-specific'
            },
            createdBy: {
              type: 'string',
              example: 'user_def456',
              description: 'User ID who created the task'
            },
            assignedTo: {
              type: 'string',
              nullable: true,
              example: 'user_ghi789',
              description: 'User ID assigned to complete the task'
            },
            status: {
              type: 'string',
              enum: ['draft', 'pending', 'in_progress', 'completed', 'cancelled'],
              example: 'pending',
              description: 'Current task status'
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high', 'critical'],
              example: 'medium',
              description: 'Task priority level'
            },
            pointsReward: {
              type: 'integer',
              minimum: 1,
              maximum: 10000,
              example: 100,
              description: 'Points awarded upon task completion'
            },
            categoryId: {
              type: 'string',
              nullable: true,
              example: 'cat_training',
              description: 'Task category ID for organization'
            },
            dueDate: {
              type: 'string',
              format: 'date',
              nullable: true,
              example: '2025-02-15',
              description: 'Task deadline'
            },
            completedAt: {
              type: 'string',
              format: 'date-time',
              nullable: true,
              example: '2025-01-30T15:30:00Z',
              description: 'Task completion timestamp'
            },
            completedBy: {
              type: 'string',
              nullable: true,
              example: 'user_ghi789',
              description: 'User ID who completed the task'
            },
            metadata: {
              type: 'object',
              nullable: true,
              example: {
                difficulty: 'intermediate',
                estimatedHours: 2,
                tags: ['training', 'product']
              },
              description: 'Additional task metadata'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              example: '2025-01-30T10:00:00Z',
              description: 'Task creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              example: '2025-01-30T15:30:00Z',
              description: 'Last update timestamp'
            }
          }
        },
        CreateTaskRequest: {
          type: 'object',
          required: ['title'],
          properties: {
            title: {
              type: 'string',
              minLength: 1,
              maxLength: 200,
              example: 'Complete Sales Training Module',
              description: 'Task title (required)'
            },
            description: {
              type: 'string',
              maxLength: 2000,
              example: 'Complete the online sales training course and pass the assessment with 80% score',
              description: 'Detailed task description'
            },
            categoryId: {
              type: 'string',
              example: 'cat_training',
              description: 'Task category for organization'
            },
            assignedTo: {
              type: 'string',
              example: 'user_ghi789',
              description: 'User ID to assign this task to'
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high', 'critical'],
              default: 'medium',
              example: 'high',
              description: 'Task priority level'
            },
            pointsReward: {
              type: 'integer',
              minimum: 1,
              maximum: 10000,
              example: 150,
              description: 'Points awarded on completion (auto-calculated if not provided)'
            },
            dueDate: {
              type: 'string',
              format: 'date-time',
              example: '2025-02-15T23:59:59Z',
              description: 'Task deadline'
            },
            metadata: {
              type: 'object',
              example: {
                difficulty: 'intermediate',
                estimatedHours: 3,
                department: 'sales',
                tags: ['training', 'certification']
              },
              description: 'Additional task metadata'
            }
          }
        },
        UpdateTaskRequest: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              minLength: 1,
              maxLength: 200,
              example: 'Updated Task Title',
              description: 'New task title'
            },
            description: {
              type: 'string',
              maxLength: 2000,
              example: 'Updated task description with new requirements',
              description: 'Updated task description'
            },
            categoryId: {
              type: 'string',
              example: 'cat_updated',
              description: 'New category ID'
            },
            assignedTo: {
              type: 'string',
              example: 'user_new123',
              description: 'New user ID to assign task to'
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high', 'critical'],
              example: 'critical',
              description: 'Updated priority level'
            },
            pointsReward: {
              type: 'integer',
              minimum: 1,
              maximum: 10000,
              example: 200,
              description: 'Updated points reward'
            },
            dueDate: {
              type: 'string',
              format: 'date-time',
              example: '2025-03-01T23:59:59Z',
              description: 'Updated deadline'
            },
            metadata: {
              type: 'object',
              example: {
                difficulty: 'advanced',
                estimatedHours: 5,
                urgent: true
              },
              description: 'Updated metadata'
            }
          }
        },
        AssignTaskRequest: {
          type: 'object',
          required: ['assignedTo'],
          properties: {
            assignedTo: {
              type: 'string',
              example: 'user_xyz123',
              description: 'User ID to assign the task to'
            }
          }
        },
        TaskStats: {
          type: 'object',
          properties: {
            totalTasks: {
              type: 'integer',
              example: 125,
              description: 'Total number of tasks'
            },
            completedTasks: {
              type: 'integer',
              example: 98,
              description: 'Number of completed tasks'
            },
            pendingTasks: {
              type: 'integer',
              example: 20,
              description: 'Number of pending/in-progress tasks'
            },
            overdueTasks: {
              type: 'integer',
              example: 7,
              description: 'Number of overdue tasks'
            },
            completionRate: {
              type: 'number',
              format: 'float',
              example: 78.4,
              description: 'Task completion rate percentage'
            },
            averageCompletionTime: {
              type: 'number',
              format: 'float',
              example: 24.5,
              description: 'Average completion time in hours'
            },
            totalPointsAwarded: {
              type: 'integer',
              example: 12750,
              description: 'Total points awarded from completed tasks'
            }
          }
        },
        TaskListResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/Task'
              }
            },
            meta: {
              type: 'object',
              properties: {
                total: {
                  type: 'integer',
                  example: 45,
                  description: 'Total number of tasks matching filter'
                },
                limit: {
                  type: 'integer',
                  example: 20,
                  description: 'Number of tasks per page'
                },
                offset: {
                  type: 'integer',
                  example: 0,
                  description: 'Offset for pagination'
                }
              }
            }
          }
        },
        TaskCompletionResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'object',
              properties: {
                task: {
                  $ref: '#/components/schemas/Task'
                },
                pointsAwarded: {
                  type: 'integer',
                  example: 150,
                  description: 'Points awarded for completing the task'
                },
                message: {
                  type: 'string',
                  example: 'Task completed! You earned 150 points.',
                  description: 'Success message'
                }
              }
            }
          }
        },
        TaskEnumsResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'object',
              properties: {
                statuses: {
                  type: 'array',
                  items: {
                    type: 'string'
                  },
                  example: ['draft', 'pending', 'in_progress', 'completed', 'cancelled']
                },
                priorities: {
                  type: 'array',
                  items: {
                    type: 'string'
                  },
                  example: ['low', 'medium', 'high', 'critical']
                },
                defaultPointsByPriority: {
                  type: 'object',
                  properties: {
                    low: { type: 'integer', example: 50 },
                    medium: { type: 'integer', example: 100 },
                    high: { type: 'integer', example: 200 },
                    critical: { type: 'integer', example: 500 }
                  }
                }
              }
            }
          }
        },
        PointTransaction: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'trans_123'
            },
            transactionType: {
              type: 'string',
              enum: ['earned', 'spent', 'bonus', 'penalty', 'daily'],
              example: 'earned'
            },
            amount: {
              type: 'integer',
              example: 50
            },
            sourceType: {
              type: 'string',
              enum: ['task', 'daily', 'bonus', 'admin', 'exchange'],
              example: 'task'
            },
            description: {
              type: 'string',
              example: 'Completed marketing campaign task'
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        }
      },
      responses: {
        BadRequest: {
          description: 'Bad Request',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        },
        Unauthorized: {
          description: 'Unauthorized - Authentication required',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        },
        Forbidden: {
          description: 'Forbidden - Insufficient permissions',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        },
        NotFound: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        },
        Conflict: {
          description: 'Resource conflict',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        },
        TooManyRequests: {
          description: 'Rate limit exceeded',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        },
        InternalServerError: {
          description: 'Internal server error',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        },
        ServiceUnavailable: {
          description: 'Service temporarily unavailable',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ],
    paths: {
      '/health': {
        get: {
          tags: ['Health'],
          summary: 'Service health check',
          description: 'Check the health status of the P-Point service and its dependencies',
          security: [], // Health check doesn't require authentication
          responses: {
            '200': {
              description: 'Service is healthy',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/HealthCheck'
                  }
                }
              }
            },
            '503': {
              description: 'Service is unhealthy',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/HealthCheck'
                  }
                }
              }
            }
          }
        }
      }
    }
  },
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts',
    './src/index.ts'
  ]
};

export const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;