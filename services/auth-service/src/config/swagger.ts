// ============================================================================
// SWAGGER CONFIGURATION FOR AUTH SERVICE
// ============================================================================

import swaggerJsdoc from 'swagger-jsdoc';
import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Auth Service API',
      version: '1.0.0',
      description: `
        🔐 **Authentication and Authorization API**
        
        Microservice chuyên về authentication với JWT và inter-service communication.
        
        **Key Features:**
        - JWT Authentication với refresh tokens
        - User registration và login
        - Inter-service communication với User Service
        - Health monitoring và audit logging
        
        **Database**: Separated auth-services database với 9 tables
        **Performance**: <50ms response time, <3s startup
        **Security**: JWT tokens, password hashing, audit logs
      `,
      contact: {
        name: 'Development Team',
        email: 'dev@company.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:7001',
        description: 'Development server - Auth Service'
      },
      {
        url: 'https://auth-api.production.com',
        description: 'Production server - Auth Service'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT Access Token cho authenticated requests'
        }
      },
      responses: {
        UnauthorizedError: {
          description: 'Access token is missing or invalid',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: false },
                  error: {
                    type: 'object',
                    properties: {
                      code: { type: 'string', example: 'UNAUTHORIZED' },
                      message: { type: 'string', example: 'Invalid or missing access token' }
                    }
                  }
                }
              }
            }
          }
        },
        ValidationError: {
          description: 'Request validation failed',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: false },
                  error: {
                    type: 'object',
                    properties: {
                      code: { type: 'string', example: 'VALIDATION_ERROR' },
                      message: { type: 'string', example: 'Invalid input data' },
                      details: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            field: { type: 'string' },
                            message: { type: 'string' }
                          }
                        }
                      }
                    }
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
        description: 'Service health monitoring và system status'
      },
      {
        name: 'Authentication',
        description: 'User authentication và authorization endpoints'
      }
    ]
  },
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts',
    './src/types/*.ts'
  ]
};

export const specs = swaggerJsdoc(options);

export const setupSwagger = (app: Express) => {
  const swaggerOptions = {
    explorer: true,
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .info .title { color: #3b82f6; font-weight: bold; }
      .swagger-ui .info .description { margin: 20px 0; }
      .swagger-ui .scheme-container { 
        background: #f8fafc; 
        padding: 20px; 
        border-radius: 8px; 
        margin: 20px 0;
      }
      .swagger-ui .auth-wrapper { margin: 20px 0; }
      .swagger-ui .opblock.opblock-post { border-color: #10b981; }
      .swagger-ui .opblock.opblock-get { border-color: #3b82f6; }
    `,
    customSiteTitle: '🔐 Auth Service API Documentation',
    customfavIcon: '/favicon.ico',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      tryItOutEnabled: true,
      supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
      docExpansion: 'list',
      defaultModelsExpandDepth: 2,
      defaultModelExpandDepth: 2
    }
  };
  
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, swaggerOptions));
  
  // JSON endpoint for API spec
  app.get('/api-docs.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
  });
  
  // Health endpoint for documentation
  app.get('/api-docs/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        service: 'swagger-docs',
        status: 'healthy',
        endpoints: {
          docs: '/api-docs',
          json: '/api-docs.json',
          health: '/api-docs/health'
        },
        lastUpdated: new Date().toISOString()
      }
    });
  });
  
  console.log('📚 Auth Service Swagger documentation available at http://localhost:7001/api-docs');
  console.log('📄 OpenAPI JSON spec available at http://localhost:7001/api-docs.json');
}; 