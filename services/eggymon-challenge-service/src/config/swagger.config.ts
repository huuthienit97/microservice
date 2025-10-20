import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Application } from 'express';
import { SERVER_CONFIG } from './server.config';

/**
 * Swagger Configuration for Challenge Service
 */
const swaggerOptions: swaggerJSDoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Eggymon Challenge Service API',
      version: '1.0.0',
      description: `
        NFT Contest Management Platform - Multi-round challenge system với optional payments và NFT rewards.
        
        ## Features
        - 🏆 Multi-round challenge management
        - 👥 User participation & registration
        - 📁 Category management system  
        - 📊 Real-time statistics & analytics
        - 💰 Optional payment integration
        - 🎯 Submission & media upload
        - 🏅 Evaluation & scoring system
        - 🎨 NFT rewards integration
        
        ## Workflow
        Users → Register → Submit → Pay (Optional) → Round 1,2,3,4 → Evaluation → Results → NFT Rewards
        
        ## Authentication
        This API uses JWT Bearer tokens for authentication. Include the token in the Authorization header:
        \`Authorization: Bearer <your-token>\`
      `,
      contact: {
        name: 'Eggymon Team',
        email: 'support@eggymon.com',
        url: 'https://eggymon.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: `http://localhost:${SERVER_CONFIG.PORT}/api/${SERVER_CONFIG.API_VERSION}`,
        description: 'Development Server'
      },
      {
        url: `https://api.eggymon.com/api/${SERVER_CONFIG.API_VERSION}`,
        description: 'Production Server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT Authorization header using the Bearer scheme. Example: "Authorization: Bearer {token}"'
        }
      },
      parameters: {
        challengeId: {
          name: 'challengeId',
          in: 'path',
          required: true,
          schema: {
            type: 'string',
            format: 'uuid'
          },
          description: 'Unique challenge identifier'
        },
        categoryId: {
          name: 'categoryId',
          in: 'path',
          required: true,
          schema: {
            type: 'string',
            format: 'uuid'
          },
          description: 'Unique category identifier'
        },
        roundId: {
          name: 'roundId',
          in: 'path',
          required: true,
          schema: {
            type: 'string',
            format: 'uuid'
          },
          description: 'Unique round identifier'
        },
        submissionId: {
          name: 'submissionId',
          in: 'path',
          required: true,
          schema: {
            type: 'string',
            format: 'uuid'
          },
          description: 'Unique submission identifier'
        },
        page: {
          name: 'page',
          in: 'query',
          schema: {
            type: 'integer',
            minimum: 1,
            default: 1
          },
          description: 'Page number for pagination'
        },
        limit: {
          name: 'limit',
          in: 'query',
          schema: {
            type: 'integer',
            minimum: 1,
            maximum: 100,
            default: 20
          },
          description: 'Number of items per page'
        },
        search: {
          name: 'search',
          in: 'query',
          schema: {
            type: 'string'
          },
          description: 'Search query string'
        },
        sortBy: {
          name: 'sortBy',
          in: 'query',
          schema: {
            type: 'string',
            enum: ['createdAt', 'updatedAt', 'name', 'title']
          },
          description: 'Field to sort by'
        },
        sortOrder: {
          name: 'sortOrder',
          in: 'query',
          schema: {
            type: 'string',
            enum: ['asc', 'desc'],
            default: 'desc'
          },
          description: 'Sort order'
        }
      },
      responses: {
        Success: {
          description: 'Successful operation',
          content: {
            'application/json': {
              schema: {
                type: 'object',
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
                    description: 'Success message'
                  },
                  timestamp: {
                    type: 'string',
                    format: 'date-time'
                  }
                }
              }
            }
          }
        },
        BadRequest: {
          description: 'Bad request - Validation error',
          content: {
            'application/json': {
              schema: {
                type: 'object',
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
                        type: 'array',
                        items: {
                          type: 'string'
                        }
                      }
                    }
                  },
                  timestamp: {
                    type: 'string',
                    format: 'date-time'
                  }
                }
              }
            }
          }
        },
        Unauthorized: {
          description: 'Authentication required',
          content: {
            'application/json': {
              schema: {
                type: 'object',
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
                        example: 'UNAUTHORIZED'
                      },
                      message: {
                        type: 'string',
                        example: 'Authentication required'
                      }
                    }
                  },
                  timestamp: {
                    type: 'string',
                    format: 'date-time'
                  }
                }
              }
            }
          }
        },
        Forbidden: {
          description: 'Access denied - Insufficient permissions',
          content: {
            'application/json': {
              schema: {
                type: 'object',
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
                        example: 'FORBIDDEN'
                      },
                      message: {
                        type: 'string',
                        example: 'Access denied'
                      }
                    }
                  },
                  timestamp: {
                    type: 'string',
                    format: 'date-time'
                  }
                }
              }
            }
          }
        },
        NotFound: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: {
                type: 'object',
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
                        example: 'NOT_FOUND'
                      },
                      message: {
                        type: 'string',
                        example: 'Resource not found'
                      }
                    }
                  },
                  timestamp: {
                    type: 'string',
                    format: 'date-time'
                  }
                }
              }
            }
          }
        },
        InternalServerError: {
          description: 'Internal server error',
          content: {
            'application/json': {
              schema: {
                type: 'object',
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
                        example: 'INTERNAL_SERVER_ERROR'
                      },
                      message: {
                        type: 'string',
                        example: 'An internal server error occurred'
                      }
                    }
                  },
                  timestamp: {
                    type: 'string',
                    format: 'date-time'
                  }
                }
              }
            }
          }
        }
      }
    },
    tags: [
      {
        name: 'Health',
        description: 'Service health check endpoints'
      },
      {
        name: 'Public',
        description: 'Public endpoints - No authentication required'
      },
      {
        name: 'Challenges',
        description: 'Challenge management operations'
      },
      {
        name: 'Categories',
        description: 'Challenge category management'
      },
      {
        name: 'Round Management',
        description: 'Multi-round challenge management'
      },
      {
        name: 'Participants',
        description: 'Challenge participation management'
      },
      {
        name: 'Submissions',
        description: 'Challenge submission and media upload'
      },
      {
        name: 'Admin',
        description: 'Administrative operations - Admin access required'
      },
      {
        name: 'Statistics',
        description: 'Analytics and statistics endpoints'
      }
    ]
  },
  apis: [
    './src/routes/**/*.ts',
    './src/routes/docs/*.ts',
    './src/controllers/**/*.ts'
  ]
};

// Generate Swagger specification
const swaggerSpec = swaggerJSDoc(swaggerOptions);

/**
 * Setup Swagger UI for Express app
 */
export const setupSwagger = (app: Application): void => {
  // Swagger UI options
  const swaggerUiOptions = {
    explorer: true,
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .info hgroup.main h2 { color: #3b82f6 }
      .swagger-ui .scheme-container { background: #f8fafc; padding: 15px; border-radius: 8px; }
    `,
    customSiteTitle: 'Eggymon Challenge Service API',
    customfavIcon: '/favicon.ico',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      showExtensions: true,
      showCommonExtensions: true,
      docExpansion: 'list',
      defaultModelsExpandDepth: 2,
      defaultModelExpandDepth: 2,
      tryItOutEnabled: true
    }
  };

  // Serve Swagger UI at /api-docs
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions));
  
  // Serve raw swagger spec at /api-docs.json
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  console.log('📚 Swagger documentation setup complete');
  console.log(`   • Swagger UI: http://localhost:${SERVER_CONFIG.PORT}/api-docs`);
  console.log(`   • Raw Spec: http://localhost:${SERVER_CONFIG.PORT}/api-docs.json`);
};

export default swaggerSpec;
export { swaggerSpec };
