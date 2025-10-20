// ============================================================================
// SWAGGER CONFIGURATION FOR USER SERVICE
// ============================================================================

import swaggerJsdoc from 'swagger-jsdoc';
import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'User Service API',
      version: '1.0.0',
      description: `
        👥 **User Management và RBAC System API**
        
        Microservice chuyên về user profiles, roles, permissions và organization management.
        
        **Key Features:**
        - User profile management và extended data
        - Advanced RBAC system với 4 roles, 5 permissions
        - Organization và team management
        - Permission caching cho performance
        - Inter-service communication với Auth Service
        
        **Database**: Separated usersdb với 10 tables
        **Performance**: <20ms permission check, <100ms API response
        **RBAC**: 4 roles hierarchy, 5 permissions, 9 role-permission mappings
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
        url: 'http://localhost:7002/api/users',
        description: 'Development server - User Service API'
      },
      {
        url: 'https://user-api.production.com/api/users',
        description: 'Production server - User Service API'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT Access Token từ Auth Service'
        },
        serviceAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-Service-Token',
          description: 'Service-to-service authentication token cho inter-service calls'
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
        },
        NotFoundError: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: false },
                  error: {
                    type: 'object',
                    properties: {
                      code: { type: 'string', example: 'NOT_FOUND' },
                      message: { type: 'string', example: 'Resource not found' }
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
        name: 'User Profiles',
        description: 'User profile management và extended user data'
      },
      {
        name: 'Roles & Permissions',
        description: 'RBAC system management - roles, permissions, assignments'
      },
      {
        name: 'Organizations',
        description: 'Organization và team management'
      },
      {
        name: 'Inter-Service',
        description: 'Service-to-service communication endpoints (Auth Service → User Service)'
      }
    ]
  },
  apis: [
    './src/routes/*.ts',
    './src/routes/modules/*.ts',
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
      .swagger-ui .info .title { color: #10b981; font-weight: bold; }
      .swagger-ui .info .description { margin: 20px 0; }
      .swagger-ui .scheme-container { 
        background: #f0fdf4; 
        padding: 20px; 
        border-radius: 8px; 
        margin: 20px 0;
      }
      .swagger-ui .auth-wrapper { margin: 20px 0; }
      .swagger-ui .opblock.opblock-post { border-color: #10b981; }
      .swagger-ui .opblock.opblock-get { border-color: #3b82f6; }
      .swagger-ui .opblock.opblock-put { border-color: #f59e0b; }
      .swagger-ui .tag-operations { margin-bottom: 20px; }
    `,
    customSiteTitle: '👥 User Service API Documentation',
    customfavIcon: '/favicon.ico',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      tryItOutEnabled: true,
      supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
      docExpansion: 'list',
      defaultModelsExpandDepth: 2,
      defaultModelExpandDepth: 2,
      requestInterceptor: (request: any) => {
        // Auto-add service token for inter-service calls
        if (request.url.includes('/profiles') || 
            request.url.includes('/roles') || 
            request.url.includes('/organizations/sync')) {
          request.headers['X-Service-Token'] = 'development-service-token';
        }
        return request;
      }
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
        rbacInfo: {
          roles: 4,
          permissions: 5,
          roleMappings: 9
        },
        lastUpdated: new Date().toISOString()
      }
    });
  });
  
  console.log('📚 User Service Swagger documentation available at http://localhost:7002/api-docs');
  console.log('📄 OpenAPI JSON spec available at http://localhost:7002/api-docs.json');
}; 