# Wallet Service Dockerfile
# Multi-stage build for production optimization

# Build stage
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Install build dependencies
RUN apk add --no-cache python3 make g++

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm ci --only=development

# Copy source code
COPY src/ ./src/
COPY prisma/ ./prisma/

# Generate Prisma client
RUN npx prisma generate

# Build the application
RUN npm run build

# Production stage
FROM node:18-alpine AS production

# Create app user
RUN addgroup -g 1001 -S wallet && \
    adduser -S wallet -u 1001

# Set working directory
WORKDIR /app

# Install production dependencies
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy built application from builder stage
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Copy configuration files
COPY .env.example ./

# Create logs directory
RUN mkdir -p logs && chown -R wallet:wallet logs

# Change ownership to app user
RUN chown -R wallet:wallet /app
USER wallet

# Expose port
EXPOSE 7015

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "const http = require('http'); \
    const options = { hostname: 'localhost', port: 7015, path: '/health', timeout: 2000 }; \
    const req = http.request(options, (res) => { \
      if (res.statusCode === 200) process.exit(0); \
      else process.exit(1); \
    }); \
    req.on('error', () => process.exit(1)); \
    req.on('timeout', () => process.exit(1)); \
    req.end();"

# Start the application
CMD ["node", "dist/index.js"]

# Metadata
LABEL \
  org.opencontainers.image.title="Wallet Service" \
  org.opencontainers.image.description="Digital Wallet & Payment System - Microservice" \
  org.opencontainers.image.version="1.0.0" \
  org.opencontainers.image.authors="Development Team" \
  org.opencontainers.image.source="https://github.com/your-org/wallet-service" \
  org.opencontainers.image.documentation="https://api.wallet-service.com/api-docs"