#!/bin/bash

# ============================================================================
# REGENERATE PRISMA CLIENTS FOR ALL SERVICES
# ============================================================================
# This script regenerates Prisma clients for all 9 microservices
# Run this after changing database URLs or schema files
# ============================================================================

set -e  # Exit on error

echo "🚀 Starting Prisma Client Regeneration for All Services..."
echo ""

# Color codes for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Services list
SERVICES=(
    "auth-service"
    "user-service"
    "storage-service"
    "blog-service"
    "ppoint-service"
    "nft-service"
    "eggymon-challenge-service"
    "payment-service"
    "wallet-service"
)

# Counter for success/failure
SUCCESS_COUNT=0
FAIL_COUNT=0
FAILED_SERVICES=()

# Loop through each service
for service in "${SERVICES[@]}"; do
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${YELLOW}📦 Processing: $service${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    SERVICE_PATH="services/$service"
    
    # Check if service directory exists
    if [ ! -d "$SERVICE_PATH" ]; then
        echo -e "${RED}❌ Directory not found: $SERVICE_PATH${NC}"
        FAIL_COUNT=$((FAIL_COUNT + 1))
        FAILED_SERVICES+=("$service")
        continue
    fi
    
    # Navigate to service directory
    cd "$SERVICE_PATH"
    
    # Check if prisma directory exists
    if [ ! -d "prisma" ]; then
        echo -e "${RED}❌ No prisma directory found${NC}"
        cd ../..
        FAIL_COUNT=$((FAIL_COUNT + 1))
        FAILED_SERVICES+=("$service")
        continue
    fi
    
    # Check if schema.prisma exists
    if [ ! -f "prisma/schema.prisma" ]; then
        echo -e "${RED}❌ No schema.prisma found${NC}"
        cd ../..
        FAIL_COUNT=$((FAIL_COUNT + 1))
        FAILED_SERVICES+=("$service")
        continue
    fi
    
    echo -e "🔍 Checking DATABASE_URL..."
    if [ -f ".env" ]; then
        if grep -q "DATABASE_URL" .env; then
            echo -e "${GREEN}✅ DATABASE_URL found in .env${NC}"
        else
            echo -e "${YELLOW}⚠️  Warning: No DATABASE_URL in .env${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️  Warning: No .env file found${NC}"
    fi
    
    echo ""
    echo -e "🔄 Generating Prisma client..."
    
    # Generate Prisma client
    if npx prisma generate 2>&1 | tee /tmp/prisma-generate-$service.log; then
        echo -e "${GREEN}✅ Successfully generated Prisma client for $service${NC}"
        SUCCESS_COUNT=$((SUCCESS_COUNT + 1))
    else
        echo -e "${RED}❌ Failed to generate Prisma client for $service${NC}"
        echo -e "${RED}   Check log: /tmp/prisma-generate-$service.log${NC}"
        FAIL_COUNT=$((FAIL_COUNT + 1))
        FAILED_SERVICES+=("$service")
    fi
    
    # Return to root directory
    cd ../..
    
    echo ""
done

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}📊 SUMMARY${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✅ Successful: $SUCCESS_COUNT / ${#SERVICES[@]}${NC}"
echo -e "${RED}❌ Failed: $FAIL_COUNT / ${#SERVICES[@]}${NC}"

if [ $FAIL_COUNT -gt 0 ]; then
    echo ""
    echo -e "${RED}Failed services:${NC}"
    for failed_service in "${FAILED_SERVICES[@]}"; do
        echo -e "${RED}  - $failed_service${NC}"
    done
fi

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

if [ $FAIL_COUNT -eq 0 ]; then
    echo -e "${GREEN}🎉 All Prisma clients regenerated successfully!${NC}"
    exit 0
else
    echo -e "${YELLOW}⚠️  Some services failed. Please check the logs above.${NC}"
    exit 1
fi

