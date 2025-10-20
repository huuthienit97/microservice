#!/bin/bash

echo "🧹 Cleaning all node_modules and lock files..."
find . -name "node_modules" -type d -prune -exec rm -rf '{}' +
find . -name "package-lock.json" -type f -delete
find . -name "yarn.lock" -type f -delete

echo "🧽 Cleaning npm cache..."
npm cache clean --force

echo "📦 Installing dependencies from ROOT..."
npm install

echo "🔧 Generating Prisma client..."
npm run db:generate --workspace=services/auth-service

echo "✅ Verifying workspace integrity..."
npm ls --workspaces --depth=0

echo "🎉 Installation completed successfully!"
echo ""
echo "🚀 You can now run:"
echo "  npm run dev:client    # NextJS on port 3001"
echo "  npm run dev:auth      # Auth Service on port 7001"
echo "  npm run dev           # All services" 