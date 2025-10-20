import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Application } from 'express';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Storage Service API',
      version: '1.0.0',
      description: `
# Storage Service - Microservice Enterprise System

## Overview
Storage Service là một microservice mạnh mẽ cho việc quản lý tệp tin và thư mục với khả năng:
- **File Upload/Download** với quota management
- **Hierarchical Folder Management** (10 levels deep)
- **Advanced File Sharing** (public/private/password protected)
- **File Preview Generation** (images, documents, videos, audio)
- **Thumbnail Creation** với multiple sizes
- **Full CRUD Operations** cho files và folders

## Authentication
Service sử dụng JWT tokens từ Auth Service:
- Header: \`Authorization: Bearer <token>\`
- Integration với Auth Service (Port 7001) và User Service (Port 7002)

## Storage Features
- **10GB quota** per user
- **Local file storage** với organized structure
- **File type detection** và validation
- **Checksum verification** for data integrity
- **Soft delete** với recovery capability

## Preview System
- **Image thumbnails**: 150px, 300px, 600px
- **Document previews**: Text extraction, metadata
- **Video thumbnails**: Frame extraction
- **Audio previews**: Waveform generation (planned)

## Sharing Capabilities
- **Public sharing**: No authentication required
- **Private sharing**: JWT required
- **Password protected**: Additional password layer
- **Expiration dates**: Time-limited access
- **Access logging**: Track downloads và views

## Rate Limiting
- **File uploads**: 10 requests/minute per user
- **API calls**: 100 requests/minute per user
- **Preview generation**: 5 requests/minute per user
      `,
      contact: {
        name: 'Microservice Enterprise Team',
        email: 'support@microservice-enterprise.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    externalDocs: {
      description: 'Storage Service Documentation',
      url: 'https://docs.microservice-enterprise.com/storage'
    },
    servers: [
      {
        url: 'http://localhost:7003',
        description: 'Development Server'
      },
      {
        url: 'https://api.microservice-enterprise.com/storage',
        description: 'Production Server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token từ Auth Service'
        }
      },
      parameters: {
        FileId: {
          name: 'fileId',
          in: 'path',
          required: true,
          description: 'Unique file identifier',
          schema: {
            type: 'string',
            example: 'cm123456789abcdef'
          }
        },
        FolderId: {
          name: 'folderId',
          in: 'path',
          required: true,
          description: 'Unique folder identifier',
          schema: {
            type: 'string',
            example: 'cm123456789abcdef'
          }
        },
        ShareId: {
          name: 'shareId',
          in: 'path',
          required: true,
          description: 'Unique share identifier',
          schema: {
            type: 'string',
            example: 'cm123456789share'
          }
        },
        ShareToken: {
          name: 'shareToken',
          in: 'path',
          required: true,
          description: 'Share access token for public access',
          schema: {
            type: 'string',
            example: 'abc123def456ghi789jkl'
          }
        },
        ThumbnailSize: {
          name: 'size',
          in: 'path',
          required: true,
          description: 'Thumbnail size',
          schema: {
            type: 'string',
            enum: ['150', '300', '600'],
            example: '300'
          }
        },
        Page: {
          name: 'page',
          in: 'query',
          description: 'Page number (1-based)',
          schema: {
            type: 'integer',
            minimum: 1,
            default: 1,
            example: 1
          }
        },
        Limit: {
          name: 'limit',
          in: 'query',
          description: 'Items per page',
          schema: {
            type: 'integer',
            minimum: 1,
            maximum: 100,
            default: 20,
            example: 20
          }
        },
        Search: {
          name: 'search',
          in: 'query',
          description: 'Search query string',
          schema: {
            type: 'string',
            example: 'document'
          }
        },
        FileType: {
          name: 'fileType',
          in: 'query',
          description: 'Filter by file type',
          schema: {
            type: 'string',
            enum: ['image', 'document', 'video', 'audio', 'other'],
            example: 'image'
          }
        },
        DateFrom: {
          name: 'dateFrom',
          in: 'query',
          description: 'Start date for filter',
          schema: {
            type: 'string',
            format: 'date-time'
          }
        },
        DateTo: {
          name: 'dateTo',
          in: 'query',
          description: 'End date for filter',
          schema: {
            type: 'string',
            format: 'date-time'
          }
        },
        IncludeDeleted: {
          name: 'includeDeleted',
          in: 'query',
          description: 'Include deleted files',
          schema: {
            type: 'boolean',
            default: false
          }
        },
        GroupBy: {
          name: 'groupBy',
          in: 'query',
          description: 'Time grouping for trend analysis',
          schema: {
            type: 'string',
            enum: ['day', 'week', 'month'],
            default: 'day'
          }
        },
        UserId: {
          name: 'userId',
          in: 'query',
          description: 'Filter analytics for specific user',
          schema: {
            type: 'string'
          }
        },
        VersionId: {
          name: 'versionId',
          in: 'path',
          required: true,
          description: 'File version identifier',
          schema: {
            type: 'string',
            example: 'cmv1640995200abc123'
          }
        },
        UserIdPath: {
          name: 'userId',
          in: 'path',
          required: true,
          description: 'User ID',
          schema: {
            type: 'string'
          }
        },
        AvatarSize: {
          name: 'size',
          in: 'path',
          required: true,
          description: 'Avatar size',
          schema: {
            type: 'string',
            enum: ['small', 'medium', 'large', 'original']
          }
        }
      },
      schemas: {
        // Error Responses
        ErrorResponse: {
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
                  example: 'Invalid file type'
                }
              }
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-15T10:30:00.000Z'
            }
          }
        },
        
        // Success Responses
        SuccessResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            message: {
              type: 'string',
              example: 'Operation completed successfully'
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-15T10:30:00.000Z'
            }
          }
        },

        // File Management
        FileResponse: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'cm123456789abcdef'
            },
            filename: {
              type: 'string',
              example: 'document.pdf'
            },
            originalName: {
              type: 'string',
              example: 'My Document.pdf'
            },
            fileSize: {
              type: 'integer',
              example: 1048576,
              description: 'File size in bytes'
            },
            fileType: {
              type: 'string',
              enum: ['image', 'document', 'video', 'audio', 'other'],
              example: 'document'
            },
            mimeType: {
              type: 'string',
              example: 'application/pdf'
            },
            checksum: {
              type: 'string',
              example: 'sha256:abc123def456...'
            },
            folderId: {
              type: 'string',
              nullable: true,
              example: 'cm123456789folder'
            },
            uploadedAt: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-15T10:30:00.000Z'
            },
            downloadUrl: {
              type: 'string',
              example: '/api/files/cm123456789abcdef/download'
            }
          }
        },

        FileUploadRequest: {
          type: 'object',
          properties: {
            files: {
              type: 'array',
              items: {
                type: 'string',
                format: 'binary'
              },
              description: 'Files to upload (multipart/form-data)'
            },
            folderId: {
              type: 'string',
              nullable: true,
              description: 'Target folder ID'
            }
          }
        },

        FilesListResponse: {
          allOf: [
            { $ref: '#/components/schemas/SuccessResponse' },
            {
              type: 'object',
              properties: {
                data: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/FileResponse' }
                },
                pagination: { $ref: '#/components/schemas/PaginationInfo' }
              }
            }
          ]
        },

        // Folder Management
        FolderResponse: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'cm123456789folder'
            },
            name: {
              type: 'string',
              example: 'Documents'
            },
            parentId: {
              type: 'string',
              nullable: true,
              example: 'cm123456789parent'
            },
            path: {
              type: 'string',
              example: '/Documents'
            },
            level: {
              type: 'integer',
              example: 1,
              description: 'Folder depth level (max 10)'
            },
            fileCount: {
              type: 'integer',
              example: 5
            },
            folderCount: {
              type: 'integer',
              example: 2
            },
            totalSize: {
              type: 'integer',
              example: 10485760,
              description: 'Total size in bytes'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-15T10:30:00.000Z'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-15T10:30:00.000Z'
            }
          }
        },

        FolderCreateRequest: {
          type: 'object',
          required: ['name'],
          properties: {
            name: {
              type: 'string',
              minLength: 1,
              maxLength: 255,
              example: 'My Documents'
            },
            parentId: {
              type: 'string',
              nullable: true,
              example: 'cm123456789parent'
            }
          }
        },

        FolderUpdateRequest: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              minLength: 1,
              maxLength: 255,
              example: 'Updated Documents'
            }
          }
        },

        BreadcrumbResponse: {
          allOf: [
            { $ref: '#/components/schemas/SuccessResponse' },
            {
              type: 'object',
              properties: {
                data: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: {
                        type: 'string',
                        example: 'cm123456789folder'
                      },
                      name: {
                        type: 'string',
                        example: 'Documents'
                      },
                      level: {
                        type: 'integer',
                        example: 1
                      }
                    }
                  }
                }
              }
            }
          ]
        },

        // File Sharing
        ShareResponse: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'cm123456789share'
            },
            token: {
              type: 'string',
              example: 'abc123def456ghi789'
            },
            fileId: {
              type: 'string',
              nullable: true,
              example: 'cm123456789file'
            },
            folderId: {
              type: 'string',
              nullable: true,
              example: 'cm123456789folder'
            },
            shareType: {
              type: 'string',
              enum: ['public', 'private', 'password'],
              example: 'public'
            },
            expiresAt: {
              type: 'string',
              format: 'date-time',
              nullable: true,
              example: '2024-12-31T23:59:59.000Z'
            },
            accessCount: {
              type: 'integer',
              example: 5
            },
            downloadCount: {
              type: 'integer',
              example: 3
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-15T10:30:00.000Z'
            },
            shareUrl: {
              type: 'string',
              example: 'http://localhost:7003/api/shares/public/abc123def456ghi789'
            }
          }
        },

        ShareCreateRequest: {
          type: 'object',
          required: ['shareType'],
          properties: {
            fileId: {
              type: 'string',
              nullable: true,
              example: 'cm123456789file'
            },
            folderId: {
              type: 'string',
              nullable: true,
              example: 'cm123456789folder'
            },
            shareType: {
              type: 'string',
              enum: ['public', 'private', 'password'],
              example: 'public'
            },
            password: {
              type: 'string',
              nullable: true,
              description: 'Required for password type shares'
            },
            expiresAt: {
              type: 'string',
              format: 'date-time',
              nullable: true,
              example: '2024-12-31T23:59:59.000Z'
            }
          }
        },

        ShareUpdateRequest: {
          type: 'object',
          properties: {
            shareType: {
              type: 'string',
              enum: ['public', 'private', 'password'],
              example: 'private'
            },
            password: {
              type: 'string',
              nullable: true
            },
            expiresAt: {
              type: 'string',
              format: 'date-time',
              nullable: true,
              example: '2024-12-31T23:59:59.000Z'
            }
          }
        },

        SharedContentResponse: {
          allOf: [
            { $ref: '#/components/schemas/SuccessResponse' },
            {
              type: 'object',
              properties: {
                data: {
                  type: 'object',
                  properties: {
                    share: { $ref: '#/components/schemas/ShareResponse' },
                    content: {
                      oneOf: [
                        { $ref: '#/components/schemas/FileResponse' },
                        { $ref: '#/components/schemas/FolderResponse' }
                      ]
                    }
                  }
                }
              }
            }
          ]
        },

        // Preview System
        PreviewResponse: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'cm123456789file'
            },
            filename: {
              type: 'string',
              example: 'image.jpg'
            },
            fileType: {
              type: 'string',
              example: 'image'
            },
            previewGenerated: {
              type: 'boolean',
              example: true
            },
            thumbnailSizes: {
              type: 'array',
              items: {
                type: 'string'
              },
              example: ['150', '300', '600']
            },
            previewMetadata: {
              type: 'object',
              properties: {
                width: {
                  type: 'integer',
                  example: 1920
                },
                height: {
                  type: 'integer',
                  example: 1080
                },
                format: {
                  type: 'string',
                  example: 'jpeg'
                }
              },
              nullable: true
            },
            thumbnailUrls: {
              type: 'object',
              properties: {
                '150': {
                  type: 'string',
                  example: '/api/previews/cm123456789file/thumbnail/150'
                },
                '300': {
                  type: 'string',
                  example: '/api/previews/cm123456789file/thumbnail/300'
                },
                '600': {
                  type: 'string',
                  example: '/api/previews/cm123456789file/thumbnail/600'
                }
              }
            },
            previewUrl: {
              type: 'string',
              example: '/api/previews/cm123456789file/content'
            }
          }
        },

        // Storage Management
        QuotaInfo: {
          type: 'object',
          properties: {
            used: {
              type: 'integer',
              example: 1073741824,
              description: 'Used storage in bytes'
            },
            total: {
              type: 'integer',
              example: 10737418240,
              description: 'Total quota in bytes (10GB)'
            },
            available: {
              type: 'integer',
              example: 9663676416,
              description: 'Available storage in bytes'
            },
            percentage: {
              type: 'number',
              format: 'float',
              example: 10.0,
              description: 'Used percentage'
            }
          }
        },

        StorageStats: {
          type: 'object',
          properties: {
            totalFiles: {
              type: 'integer',
              example: 150
            },
            totalFolders: {
              type: 'integer',
              example: 25
            },
            totalSize: {
              type: 'integer',
              example: 1073741824,
              description: 'Total size in bytes'
            },
            fileTypeBreakdown: {
              type: 'object',
              properties: {
                image: {
                  type: 'object',
                  properties: {
                    count: { type: 'integer', example: 50 },
                    size: { type: 'integer', example: 524288000 }
                  }
                },
                document: {
                  type: 'object',
                  properties: {
                    count: { type: 'integer', example: 75 },
                    size: { type: 'integer', example: 419430400 }
                  }
                },
                video: {
                  type: 'object',
                  properties: {
                    count: { type: 'integer', example: 15 },
                    size: { type: 'integer', example: 104857600 }
                  }
                },
                audio: {
                  type: 'object',
                  properties: {
                    count: { type: 'integer', example: 10 },
                    size: { type: 'integer', example: 25165824 }
                  }
                }
              }
            }
          }
        },

        // Utility Schemas
        PaginationInfo: {
          type: 'object',
          properties: {
            page: {
              type: 'integer',
              example: 1
            },
            limit: {
              type: 'integer',
              example: 20
            },
            total: {
              type: 'integer',
              example: 150
            },
            pages: {
              type: 'integer',
              example: 8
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

        HealthResponse: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              example: 'OK'
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-15T10:30:00.000Z'
            },
            uptime: {
              type: 'number',
              example: 3600.5,
              description: 'Server uptime in seconds'
            },
            database: {
              type: 'string',
              example: 'Connected'
            },
            storage: {
              type: 'object',
              properties: {
                available: {
                  type: 'boolean',
                  example: true
                },
                path: {
                  type: 'string',
                  example: 'OSS Bucket (Alibaba Cloud)'
                }
              }
            }
          }
        }
      }
    },
    security: [
      { bearerAuth: [] }
    ],
    tags: [
      {
        name: 'Health',
        description: 'Service health monitoring'
      },
      {
        name: 'Files',
        description: 'File upload, download, và management operations'
      },
      {
        name: 'Folders',
        description: 'Hierarchical folder management (10 levels deep)'
      },
      {
        name: 'Sharing',
        description: 'Advanced file sharing với access control'
      },
      {
        name: 'Previews',
        description: 'File preview và thumbnail generation'
      },
      {
        name: 'Storage',
        description: 'Storage quota và statistics management'
      },
      {
        name: 'Avatars',
        description: 'Avatar upload và public retrieval'
      },
      {
        name: 'Admin Analytics',
        description: 'Administrative analytics for storage system'
      }
    ]
  },
  apis: [
    __dirname + '/../routes/**/*.ts',
    __dirname + '/../controllers/**/*.ts', 
    __dirname + '/../index.ts',
    './src/routes/**/*.ts',
    './src/controllers/**/*.ts',
    './src/index.ts'
  ]
};

export const specs = swaggerJsdoc(options);

export const setupSwagger = (app: Application): void => {
  // Swagger UI setup
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
    explorer: true,
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .info { margin: 50px 0; }
      .swagger-ui .info .title { color: #2c3e50; }
      .swagger-ui .scheme-container { background: #f8f9fa; padding: 15px; border-radius: 5px; }
    `,
    customSiteTitle: 'Storage Service API Documentation',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      showExtensions: true,
      showCommonExtensions: true,
      docExpansion: 'none'
    }
  }));

  // JSON endpoint for API spec
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
  });

  console.log('📚 Swagger documentation available at: /api-docs');
  console.log('📄 API specification available at: /api-docs.json');
};

export default { specs, setupSwagger }; 