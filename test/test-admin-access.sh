#!/bin/bash

# Test Admin Access Functionality  
echo "🔍 Testing Admin Access Permissions..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

USER_ID="cmcon0vha0005k189u8hia1y6"
BASE_URL="http://localhost:7002"

echo -e "${BLUE}User ID: $USER_ID${NC}"
echo -e "${BLUE}API Base URL: $BASE_URL${NC}"
echo ""

# Test 1: Get User Roles
echo -e "${YELLOW}1. Get User Roles${NC}"
roles_response=$(curl -s "$BASE_URL/api/users/$USER_ID/roles")
echo "Response: $roles_response"
echo "$roles_response" | jq -r '.data[] | "• \(.name) (Level \(.level))"' 2>/dev/null

# Test 2: Get User Permissions
echo -e "${YELLOW}2. Get User Permissions${NC}"
permissions_response=$(curl -s "$BASE_URL/api/users/$USER_ID/permissions")
echo "Response: $permissions_response"
echo "$permissions_response" | jq -r '.data[] | "• \(.name)"' 2>/dev/null

# Test 3: Check Role Level
echo -e "${YELLOW}3. Check Admin Level Access${NC}"
max_level=$(echo "$roles_response" | jq -r '.data | map(.level) | max' 2>/dev/null)
echo "Max Role Level: $max_level"

if [ "$max_level" -ge 70 ]; then
    echo -e "${GREEN}✅ User has admin access (Level $max_level >= 70)${NC}"
else
    echo -e "${RED}❌ User does NOT have admin access (Level $max_level < 70)${NC}"
fi

echo ""
echo "🎯 Admin Access Test Complete!"
echo "Expected: User should have Super Admin role (Level 100)"
echo "Required: Level >= 70 for admin access" 