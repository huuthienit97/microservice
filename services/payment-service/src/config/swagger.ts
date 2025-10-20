import swaggerJSDoc from 'swagger-jsdoc';

export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Payment Service API',
      version: '0.1.0',
      description: 'Non-custodial USDT on Polygon payment intents and on-chain watcher',
    },
    servers: [{ url: 'http://localhost:7008' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['src/routes/**/*.ts'],
});


