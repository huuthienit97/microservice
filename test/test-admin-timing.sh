#!/bin/bash

# Test Admin Access Timing Issues
echo "🔍 Testing Admin Access Timing..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

USER_ID="cmcon0vha0005k189u8hia1y6"
BASE_URL="http://localhost:7002"

echo -e "${BLUE}Testing Race Condition Fix${NC}"
echo -e "${BLUE}User ID: $USER_ID${NC}"
echo -e "${BLUE}API Base URL: $BASE_URL${NC}"
echo ""

# Test Multiple Concurrent Requests
echo -e "${YELLOW}1. Testing Concurrent API Calls (Race Condition)${NC}"
for i in {1..5}; do
    echo "Request $i:"
    curl -s "$BASE_URL/api/users/$USER_ID/roles" | jq -r '.success' &
done
wait
echo ""

# Test API Response Time
echo -e "${YELLOW}2. Testing API Response Time${NC}"
start_time=$(date +%s%3N)
roles_response=$(curl -s "$BASE_URL/api/users/$USER_ID/roles")
end_time=$(date +%s%3N)
response_time=$((end_time - start_time))

echo "API Response Time: ${response_time}ms"
echo "Response: $roles_response"
echo ""

# Test Role Data Consistency
echo -e "${YELLOW}3. Testing Role Data Consistency${NC}"
for i in {1..3}; do
    echo "Test $i:"
    curl -s "$BASE_URL/api/users/$USER_ID/roles" | jq -r '.data[0].name' 2>/dev/null
done
echo ""

echo -e "${GREEN}✅ Admin Timing Test Complete!${NC}"
echo "Expected: All requests should return 'Super Admin'"
echo "Expected: Response time should be < 500ms"
echo "Expected: Data should be consistent across requests"

echo ""
echo -e "${BLUE}🔧 Frontend Test Instructions:${NC}"
echo "1. Open http://localhost:3001/debug-admin"
echo "2. Check console logs for timing"
echo "3. Click 'Test Admin Dashboard' button"
echo "4. Should NOT redirect to dashboard?error=access_denied" 