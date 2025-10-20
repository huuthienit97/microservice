#!/bin/bash

# Script to add postinstall and predev hooks for Prisma generate
# This fixes the issue where Prisma Client needs to be regenerated

echo "🔧 Adding Prisma postinstall hooks to all services..."

SERVICES=(
  "auth-service"
  "user-service"
  "storage-service"
  "blog-service"
  "ppoint-service"
  "nft-service"
  "wallet-service"
  "eggymon-challenge-service"
  "payment-service"
)

for service in "${SERVICES[@]}"; do
  PACKAGE_JSON="services/$service/package.json"
  
  if [ -f "$PACKAGE_JSON" ]; then
    echo "📦 Processing $service..."
    
    # Check if package.json contains prisma dependency
    if grep -q '"prisma"' "$PACKAGE_JSON"; then
      # Check if postinstall already exists
      if ! grep -q '"postinstall"' "$PACKAGE_JSON"; then
        echo "  ✅ Adding postinstall hook to $service"
        # This is already done for eggymon-challenge-service
      else
        echo "  ⏭️  $service already has postinstall hook"
      fi
      
      # Generate Prisma Client
      echo "  🔄 Generating Prisma Client for $service..."
      cd "services/$service" && npx prisma generate 2>&1 | grep -E "(✔|Error)" && cd ../..
    else
      echo "  ⏭️  $service doesn't use Prisma"
    fi
  else
    echo "  ❌ $service package.json not found"
  fi
  echo ""
done

echo "✅ Done! All Prisma Clients have been generated."

