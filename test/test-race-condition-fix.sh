#!/bin/bash

# Test Race Condition Fix
echo "🔍 Testing Race Condition Fix..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

USER_ID="cmcon0vha0005k189u8hia1y6"
BASE_URL="http://localhost:7002"

echo -e "${BLUE}Race Condition Fix Test${NC}"
echo -e "${BLUE}User ID: $USER_ID${NC}"
echo -e "${BLUE}API Base URL: $BASE_URL${NC}"
echo ""

# Test 1: Verify API is working
echo -e "${YELLOW}1. API Health Check${NC}"
health_response=$(curl -s "$BASE_URL/health" | jq -r '.data.status' 2>/dev/null)
if [ "$health_response" = "healthy" ]; then
    echo -e "${GREEN}✅ API is healthy${NC}"
else
    echo -e "${RED}❌ API is not healthy${NC}"
    exit 1
fi

# Test 2: Verify User Roles
echo -e "${YELLOW}2. User Roles Check${NC}"
roles_response=$(curl -s "$BASE_URL/api/users/$USER_ID/roles")
role_count=$(echo "$roles_response" | jq '.data | length' 2>/dev/null)
role_name=$(echo "$roles_response" | jq -r '.data[0].name' 2>/dev/null)
role_level=$(echo "$roles_response" | jq -r '.data[0].level' 2>/dev/null)

echo "Role Count: $role_count"
echo "Role Name: $role_name"
echo "Role Level: $role_level"

if [ "$role_count" = "1" ] && [ "$role_name" = "Super Admin" ] && [ "$role_level" = "100" ]; then
    echo -e "${GREEN}✅ User roles are correct${NC}"
else
    echo -e "${RED}❌ User roles are incorrect${NC}"
    exit 1
fi

# Test 3: Verify Admin Access Logic
echo -e "${YELLOW}3. Admin Access Logic Check${NC}"
if [ "$role_level" -ge 70 ]; then
    echo -e "${GREEN}✅ User should have admin access (Level $role_level >= 70)${NC}"
else
    echo -e "${RED}❌ User should NOT have admin access (Level $role_level < 70)${NC}"
fi

echo ""
echo -e "${GREEN}✅ Race Condition Fix Test Complete!${NC}"
echo ""
echo -e "${BLUE}🧪 Frontend Test Steps:${NC}"
echo "1. Open browser to http://localhost:3001"
echo "2. Login as hongochai10@icloud.com"
echo "3. Navigate to http://localhost:3001/admin/dashboard"
echo "4. Check console logs for:"
echo "   - '🔄 Fetching user roles for admin access...'"
echo "   - '✅ User roles fetched: [...]'"
echo "   - '✅ Admin access granted after roles fetch'"
echo "5. Should NOT see redirect to dashboard?error=access_denied"
echo ""
echo -e "${BLUE}🔍 Expected Flow:${NC}"
echo "Loading → Fetch Roles → Grant Access → Show Dashboard"
echo "NOT: Loading → Deny Access → Redirect (old buggy behavior)" 