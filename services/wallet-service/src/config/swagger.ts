import swaggerJsdoc from 'swagger-jsdoc';
import { config } from './index';

/**
 * Swagger API Documentation Configuration
 * OpenAPI 3.0 specification for Wallet Service
 */
const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Wallet Service API',
    version: config.service.version,
    description: `
# Wallet Service - Digital Wallet & Payment System

Microservice thứ 7 trong ecosystem, cung cấp comprehensive digital wallet solution với:

## 🚀 Key Features
- **Multi-Currency Support**: USD, VND, EUR, BTC, ETH, Points
- **Payment Gateway Integration**: Stripe, PayPal, VNPay, Banking APIs  
- **Service Integration**: Auth, User, PPoint, NFT Services
- **Security**: PCI DSS compliant, multi-factor authentication
- **Real-time Processing**: < 100ms response time, 99.99% uptime

## 🔒 Authentication
All endpoints require JWT Bearer token from Auth Service:
\`\`\`
Authorization: Bearer {jwt_token}
\`\`\`

## 📊 API Categories
- **Health & Info**: Service monitoring and documentation
- **Wallet Management**: Multi-currency wallet operations
- **Transactions**: Payment processing and history
- **Payment Methods**: Secure payment method management
- **Integrations**: Cross-service communication
- **Admin & Analytics**: Administrative operations

## 🌍 Supported Currencies
- **Fiat**: USD (primary), VND, EUR, GBP, JPY
- **Crypto**: BTC, ETH, USDC, USDT
- **Points**: POINTS (P-Point Service), REWARDS

## 🔗 External Integrations
- **Stripe**: Credit/debit card processing
- **PayPal**: PayPal wallet payments
- **VNPay**: Vietnamese domestic payments
- **Coinbase**: Cryptocurrency transactions
- **Banking APIs**: Direct bank transfers

## 📈 Performance Targets
- API Response Time: < 100ms (95th percentile)
- System Uptime: 99.99%
- Transaction Throughput: 1000 TPS
- Fraud Detection: > 95% accuracy

## 🛡️ Security & Compliance
- **PCI DSS Level 1** compliance
- **AES-256** data encryption
- **Multi-factor authentication**
- **Real-time fraud detection**
- **Comprehensive audit trails**
    `,
    contact: {
      name: 'Development Team',
      email: 'dev-team@company.com'
    },
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT'
    }
  },
  servers: [
    {
      url: `http://localhost:${config.service.port}`,
      description: 'Development Server'
    },
    {
      url: 'https://api.wallet-service.com',
      description: 'Production Server'
    }
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'JWT token from Auth Service'
      }
    },
    schemas: {
      // Common response schemas
      SuccessResponse: {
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
            format: 'date-time',
            example: '2024-01-15T10:30:00Z'
          }
        }
      },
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
                example: 'WALLET_NOT_FOUND'
              },
              message: {
                type: 'string',
                example: 'Wallet not found'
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
            example: '2024-01-15T10:30:00Z'
          }
        }
      },

      // Wallet schemas
      Wallet: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            example: 'wallet_123'
          },
          userId: {
            type: 'string',
            example: 'user_456'
          },
          organizationId: {
            type: 'string',
            nullable: true,
            example: 'org_789'
          },
          walletType: {
            type: 'string',
            enum: ['personal', 'organization', 'system'],
            example: 'personal'
          },
          currency: {
            type: 'string',
            example: 'USD'
          },
          balance: {
            type: 'number',
            format: 'decimal',
            example: 1250.50
          },
          availableBalance: {
            type: 'number',
            format: 'decimal',
            example: 1200.50
          },
          pendingBalance: {
            type: 'number',
            format: 'decimal',
            example: 50.00
          },
          isActive: {
            type: 'boolean',
            example: true
          },
          isDefault: {
            type: 'boolean',
            example: true
          },
          metadata: {
            type: 'object',
            example: {}
          },
          createdAt: {
            type: 'string',
            format: 'date-time',
            example: '2024-01-01T00:00:00Z'
          },
          updatedAt: {
            type: 'string',
            format: 'date-time',
            example: '2024-01-15T10:30:00Z'
          }
        }
      },

      // Transaction schemas
      WalletTransaction: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            example: 'tx_123'
          },
          walletId: {
            type: 'string',
            example: 'wallet_123'
          },
          relatedWalletId: {
            type: 'string',
            nullable: true,
            example: 'wallet_456'
          },
          transactionType: {
            type: 'string',
            enum: ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER_OUT', 'TRANSFER_IN', 'PURCHASE', 'REFUND', 'POINTS_CONVERSION', 'FEE', 'ADJUSTMENT'],
            example: 'DEPOSIT'
          },
          amount: {
            type: 'number',
            format: 'decimal',
            example: 100.00
          },
          balanceBefore: {
            type: 'number',
            format: 'decimal',
            example: 1150.50
          },
          balanceAfter: {
            type: 'number',
            format: 'decimal',
            example: 1250.50
          },
          currency: {
            type: 'string',
            example: 'USD'
          },
          status: {
            type: 'string',
            enum: ['pending', 'validating', 'mfa_required', 'processing', 'completed', 'failed', 'cancelled', 'blocked', 'under_review'],
            example: 'completed'
          },
          sourceType: {
            type: 'string',
            example: 'STRIPE'
          },
          sourceId: {
            type: 'string',
            nullable: true,
            example: 'pi_123456'
          },
          description: {
            type: 'string',
            nullable: true,
            example: 'Credit card deposit'
          },
          metadata: {
            type: 'object',
            example: {
              paymentMethodId: 'pm_123',
              cardLast4: '4242'
            }
          },
          processedBy: {
            type: 'string',
            nullable: true,
            example: 'system'
          },
          processedAt: {
            type: 'string',
            format: 'date-time',
            nullable: true,
            example: '2024-01-15T10:30:00Z'
          },
          createdAt: {
            type: 'string',
            format: 'date-time',
            example: '2024-01-15T10:29:00Z'
          }
        }
      },

      // Payment Method schemas
      PaymentMethod: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            example: 'pm_123'
          },
          methodType: {
            type: 'string',
            enum: ['CREDIT_CARD', 'DEBIT_CARD', 'PAYPAL', 'BANK_ACCOUNT', 'CRYPTO_WALLET'],
            example: 'CREDIT_CARD'
          },
          provider: {
            type: 'string',
            example: 'STRIPE'
          },
          displayName: {
            type: 'string',
            example: 'Visa ****4242'
          },
          isDefault: {
            type: 'boolean',
            example: true
          },
          isActive: {
            type: 'boolean',
            example: true
          },
          expiresAt: {
            type: 'string',
            format: 'date-time',
            nullable: true,
            example: '2027-12-31T23:59:59Z'
          },
          metadata: {
            type: 'object',
            example: {
              brand: 'visa',
              last4: '4242',
              expMonth: 12,
              expYear: 2027
            }
          },
          createdAt: {
            type: 'string',
            format: 'date-time',
            example: '2024-01-01T00:00:00Z'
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
      name: 'Health',
      description: 'Service health and monitoring endpoints'
    },
    {
      name: 'Wallets',
      description: 'Multi-currency wallet management operations'
    },
    {
      name: 'Transactions',
      description: 'Payment processing and transaction history'
    },
    {
      name: 'Payment Methods',
      description: 'Secure payment method management'
    },
    {
      name: 'Integrations',
      description: 'Cross-service integrations (PPoint, NFT, etc.)'
    },
    {
      name: 'Exchange',
      description: 'Currency exchange and conversion'
    },
    {
      name: 'Admin',
      description: 'Administrative operations (Admin only)'
    }
  ]
};

/**
 * Swagger configuration options
 */
const swaggerOptions: swaggerJsdoc.Options = {
  definition: swaggerDefinition,
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts',
    './src/types/*.ts'
  ]
};

/**
 * Generate Swagger specification
 */
export const swaggerSpec = swaggerJsdoc(swaggerOptions);

/**
 * Swagger UI options
 */
export const swaggerUiOptions = {
  explorer: true,
  swaggerOptions: {
    filter: true,
    showRequestHeaders: true,
    docExpansion: 'none',
    defaultModelsExpandDepth: 2,
    defaultModelExpandDepth: 2
  }
};