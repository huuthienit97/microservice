#!/bin/bash

# Test submission user info fetching from user service
echo "🔍 Testing Submission User Info Fetching..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

CHALLENGE_ID="cmg8wcghz000112klj5qhh8pp"
USER_ID="cmepe6hdi0002105fx4fy9im6"

echo -e "${BLUE}Challenge ID: $CHALLENGE_ID${NC}"
echo -e "${BLUE}User ID: $USER_ID${NC}"
echo ""

# Test 1: Check user info from user service
echo -e "${YELLOW}1. Fetching user info from user service${NC}"
user_response=$(curl -s "http://localhost:7002/api/users/profiles/$USER_ID")

if echo "$user_response" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ User service responded successfully${NC}"
    echo "Response: $user_response"
else
    echo -e "${RED}❌ User service failed${NC}"
    echo "Response: $user_response"
    exit 1
fi

echo ""

# Test 2: Check submission data structure
echo -e "${YELLOW}2. Checking submission data structure${NC}"
submission_response=$(curl -s "http://localhost:7011/api/v1/challenges/$CHALLENGE_ID/submissions?isPublic=true")

if echo "$submission_response" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ Submission API responded successfully${NC}"

    # Check if participant has userId
    if echo "$submission_response" | grep -q '"userId":"cmepe6hdi0002105fx4fy9im6"'; then
        echo -e "${GREEN}✅ Submission contains participant.userId${NC}"
    else
        echo -e "${RED}❌ Submission missing participant.userId${NC}"
    fi
else
    echo -e "${RED}❌ Submission API failed${NC}"
    echo "Response: $submission_response"
fi

echo ""
echo -e "${BLUE}Expected Result:${NC}"
echo "✅ Frontend will fetch user info using participant.userId"
echo "✅ User info should display: firstName + lastName"
echo "✅ Avatar should be displayed if available"
