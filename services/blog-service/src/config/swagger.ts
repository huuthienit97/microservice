import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Blog Service API',
      version: '1.0.0',
      description: `
        Blog Service - Enterprise CMS Microservice
        
        ## Features
        - 🔐 RBAC-based content management (4 permission levels)
        - 📝 Rich text blog creation and editing
        - 📁 Integrated media management with Storage Service
        - 📊 Real-time analytics and performance tracking
        - 🏷️ Flexible categorization and tagging system
        - 💬 Comment system with moderation
        - 🔍 Full-text search functionality
        - 🌐 SEO optimization tools
        - 📱 Mobile-responsive design
        
        ## Permission Levels
        - **Super Admin (Level 100)**: Global blog management
        - **Org Admin (Level 85)**: Organization blog management
        - **Content Manager (Level 60)**: Content creation and editing
        - **Member (Level 20)**: Read-only access
        
        ## Service Integration
        - Auth Service (Port 7001): JWT authentication
        - User Service (Port 7002): RBAC permissions
        - Storage Service (Port 7003): Media file management
      `,
      contact: {
        name: 'Blog Service Team',
        email: 'blog-service@yourdomain.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: process.env.NODE_ENV === 'production' 
          ? 'https://api.yourdomain.com' 
          : `http://localhost:${process.env.PORT || 7004}`,
        description: process.env.NODE_ENV === 'production' 
          ? 'Production server' 
          : 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token obtained from Auth Service'
        }
      },
      parameters: {
        OrganizationId: {
          name: 'X-Organization-ID',
          in: 'header',
          description: 'Organization ID for multi-tenant operations',
          required: false,
          schema: {
            type: 'string',
            format: 'uuid'
          }
        }
      },
      schemas: {
        // Common schemas
        Error: {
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
                  type: 'object'
                },
                timestamp: {
                  type: 'string',
                  format: 'date-time'
                },
                path: {
                  type: 'string',
                  example: '/api/blogs'
                }
              }
            }
          }
        },
        
        Success: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'object'
            },
            message: {
              type: 'string',
              example: 'Operation successful'
            },
            timestamp: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        
        Pagination: {
          type: 'object',
          properties: {
            page: {
              type: 'integer',
              example: 1
            },
            limit: {
              type: 'integer',
              example: 10
            },
            total: {
              type: 'integer',
              example: 100
            },
            totalPages: {
              type: 'integer',
              example: 10
            },
            hasNext: {
              type: 'boolean',
              example: true
            },
            hasPrev: {
              type: 'boolean',
              example: false
            }
          }
        },
        
        // Blog schemas
        PublicBlog: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid'
            },
            title: {
              type: 'string',
              example: 'Getting Started with Microservices'
            },
            slug: {
              type: 'string',
              example: 'getting-started-with-microservices'
            },
            excerpt: {
              type: 'string',
              example: 'Learn the fundamentals of microservice architecture...'
            },
            featuredImage: {
              type: 'object',
              properties: {
                url: { type: 'string' },
                alt: { type: 'string' },
                sizes: {
                  type: 'object',
                  properties: {
                    thumbnail: { type: 'string' },
                    medium: { type: 'string' },
                    large: { type: 'string' }
                  }
                }
              }
            },
            author: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                avatar: { type: 'string' }
              }
            },
            category: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                slug: { type: 'string' },
                color: { type: 'string' }
              }
            },
            tags: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  name: { type: 'string' },
                  slug: { type: 'string' }
                }
              }
            },
            stats: {
              type: 'object',
              properties: {
                viewCount: { type: 'integer' },
                likeCount: { type: 'integer' },
                commentCount: { type: 'integer' },
                readingTime: { type: 'integer' }
              }
            },
            publishedAt: {
              type: 'string',
              format: 'date-time'
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        
        CreateBlogRequest: {
          type: 'object',
          required: ['title', 'content', 'categoryId'],
          properties: {
            title: {
              type: 'string',
              minLength: 1,
              maxLength: 255,
              example: 'How to Build Scalable APIs'
            },
            content: {
              type: 'string',
              minLength: 1,
              example: '<h1>Introduction</h1><p>Building scalable APIs requires...</p>'
            },
            excerpt: {
              type: 'string',
              maxLength: 500,
              example: 'A comprehensive guide to building APIs that can handle high traffic...'
            },
            categoryId: {
              type: 'string',
              format: 'uuid',
              example: '123e4567-e89b-12d3-a456-426614174000'
            },
            tagIds: {
              type: 'array',
              items: {
                type: 'string',
                format: 'uuid'
              },
              example: ['123e4567-e89b-12d3-a456-426614174001', '123e4567-e89b-12d3-a456-426614174002']
            },
            featuredImageId: {
              type: 'string',
              format: 'uuid',
              description: 'Storage Service file ID'
            },
            visibility: {
              type: 'string',
              enum: ['private', 'organization', 'public'],
              example: 'public'
            },
            seo: {
              type: 'object',
              properties: {
                metaTitle: { type: 'string', maxLength: 255 },
                metaDescription: { type: 'string', maxLength: 500 },
                metaKeywords: {
                  type: 'array',
                  items: { type: 'string' }
                },
                canonicalUrl: { type: 'string', format: 'uri' }
              }
            },
            scheduledAt: {
              type: 'string',
              format: 'date-time',
              description: 'Schedule publishing for future date'
            }
          }
        }
      }
    },
    security: [
      {
        BearerAuth: []
      }
    ],
    tags: [
      {
        name: 'Service Health',
        description: 'Service health and status endpoints'
      },
      {
        name: 'API Documentation',
        description: 'Interactive API documentation and OpenAPI specification'
      },
      {
        name: 'Public Blogs',
        description: 'Public blog endpoints (no authentication required)'
      },
      {
        name: 'Blog Management',
        description: 'Blog CRUD operations (authentication required)'
      },
      {
        name: 'Public Categories',
        description: 'Public category endpoints (no authentication required)'
      },
      {
        name: 'Category Management',
        description: 'Category management endpoints'
      },
      {
        name: 'Public Tags',
        description: 'Public tag endpoints (no authentication required)'
      },
      {
        name: 'Tag Management',
        description: 'Tag management and suggestions'
      },
      {
        name: 'Comments',
        description: 'Comment system and moderation'
      },
      {
        name: 'Media Management',
        description: 'Media management and upload'
      },
      {
        name: 'Analytics',
        description: 'Blog analytics and performance metrics'
      },
      {
        name: 'Search',
        description: 'Full-text search and suggestions'
      },
      {
        name: 'Settings',
        description: 'Blog service configuration'
      },
      {
        name: 'Admin',
        description: 'Administrative operations (Super Admin only)'
      }
    ]
  },
  apis: [
    './src/index.ts',
    './src/routes/*.ts',
    './src/controllers/*.ts',
    './src/types/*.ts'
  ]
};

export const swaggerSpec = swaggerJsdoc(options);