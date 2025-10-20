#!/bin/bash

# ============================================================================
# VERIFY DATABASE CONNECTIONS FOR ALL SERVICES
# ============================================================================
# This script verifies that all services can connect to their databases
# ============================================================================

echo "🔍 Verifying Database Connections for All Services..."
echo ""

# Color codes
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Services list (array format)
SERVICES=(
    "auth-service:7001"
    "user-service:7002"
    "storage-service:7003"
    "blog-service:7004"
    "ppoint-service:7009"
    "nft-service:7010"
    "eggymon-challenge-service:7011"
    "payment-service:7013"
    "wallet-service:7015"
)

SUCCESS_COUNT=0
FAIL_COUNT=0
FAILED_SERVICES=()

# Loop through each service
for service_config in "${SERVICES[@]}"; do
    IFS=':' read -r service port <<< "$service_config"
    
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${YELLOW}🔌 Testing: $service (Port $port)${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    SERVICE_PATH="services/$service"
    
    # Check if .env exists
    if [ ! -f "$SERVICE_PATH/.env" ]; then
        echo -e "${RED}❌ No .env file found${NC}"
        FAIL_COUNT=$((FAIL_COUNT + 1))
        FAILED_SERVICES+=("$service")
        continue
    fi
    
    # Extract DATABASE_URL from .env
    DATABASE_URL=$(grep "^DATABASE_URL=" "$SERVICE_PATH/.env" | cut -d '=' -f2- | tr -d '"' | tr -d "'")
    
    if [ -z "$DATABASE_URL" ]; then
        echo -e "${RED}❌ No DATABASE_URL found in .env${NC}"
        FAIL_COUNT=$((FAIL_COUNT + 1))
        FAILED_SERVICES+=("$service")
        continue
    fi
    
    echo -e "📍 Database URL: ${DATABASE_URL:0:50}...${NC}"
    
    # Navigate to service directory
    cd "$SERVICE_PATH"
    
    # Try to connect using Prisma
    echo -e "🔄 Testing connection..."
    if npx prisma db execute --stdin <<< "SELECT 1;" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Connection successful!${NC}"
        SUCCESS_COUNT=$((SUCCESS_COUNT + 1))
    else
        echo -e "${RED}❌ Connection failed${NC}"
        FAIL_COUNT=$((FAIL_COUNT + 1))
        FAILED_SERVICES+=("$service")
    fi
    
    # Return to root
    cd ../..
    echo ""
done

TOTAL_SERVICES=9

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}📊 CONNECTION TEST SUMMARY${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✅ Successful: $SUCCESS_COUNT / $TOTAL_SERVICES${NC}"
echo -e "${RED}❌ Failed: $FAIL_COUNT / $TOTAL_SERVICES${NC}"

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
    echo -e "${GREEN}🎉 All database connections verified successfully!${NC}"
    exit 0
else
    echo -e "${YELLOW}⚠️  Some connections failed. Please check the details above.${NC}"
    exit 1
fi

