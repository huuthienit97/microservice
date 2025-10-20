#!/bin/bash

# Vercel Deployment Script for Client Landing Page
# Usage: ./scripts/deploy.sh [environment]
# Environment: development (default) or production

set -e

ENVIRONMENT=${1:-development}
PROJECT_NAME="client-landipage"

echo "🚀 Starting deployment for $PROJECT_NAME..."
echo "📦 Environment: $ENVIRONMENT"
echo

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "❌ Vercel CLI not found. Installing..."
    npm install -g vercel
fi

# Login to Vercel if not already logged in
echo "🔐 Checking Vercel authentication..."
if ! vercel whoami &> /dev/null; then
    echo "Please login to Vercel:"
    vercel login
fi

# Build the project first
echo "🔨 Building project..."
npm run build

# Deploy based on environment
if [ "$ENVIRONMENT" = "production" ]; then
    echo "🌐 Deploying to PRODUCTION..."
    vercel --prod --yes
else
    echo "🧪 Deploying to DEVELOPMENT..."
    vercel --yes
fi

echo
echo "✅ Deployment completed successfully!"
echo "🌐 Your app should be live at the URL shown above"
echo
echo "💡 Tips:"
echo "   - Check deployment status: vercel ls"
echo "   - View logs: vercel logs"
echo "   - Set environment variables: vercel env add"
