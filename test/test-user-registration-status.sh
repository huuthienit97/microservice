#!/bin/bash

# Test user registration status for hongochai10@icloud.com
echo "🔍 Testing User Registration Status..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

CHALLENGE_SERVICE_URL="http://localhost:7011"
CHALLENGE_ID="test-challenge-id"  # Replace with actual challenge ID
USER_TOKEN="your-user-jwt-token"  # Replace with actual user token

echo -e "${BLUE}Challenge Service URL: $CHALLENGE_SERVICE_URL${NC}"
echo -e "${BLUE}Testing user: hongochai10@icloud.com${NC}"
echo ""

echo -e "${YELLOW}Testing registration status${NC}"
reg_status_response=$(curl -s "http://localhost:7011/api/v1/challenges/$CHALLENGE_ID/registration-status" \
  -H "Authorization: Bearer $USER_TOKEN")

echo "Response: $reg_status_response"

# Parse JSON response
isRegistered=$(echo "$reg_status_response" | grep -o '"isRegistered":[^,]*' | cut -d: -f2 | tr -d ' ')
status=$(echo "$reg_status_response" | grep -o '"status":"[^"]*"' | cut -d: -f2 | tr -d '"')

echo ""
echo -e "${BLUE}Parsed Results:${NC}"
echo "isRegistered: $isRegistered"
echo "status: $status"

if [ "$isRegistered" = "true" ]; then
    echo -e "${GREEN}✅ User is registered${NC}"
else
    echo -e "${RED}❌ User is NOT registered${NC}"
fi

echo "Status: $status"

echo ""
echo "Expected: isRegistered=true, status=REGISTERED (to allow submission)"
echo "Note: Replace CHALLENGE_ID and USER_TOKEN with actual values"
