#!/bin/bash

# Test Submission Review API
echo "🔍 Testing Submission Review API..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

CHALLENGE_SERVICE_URL="http://localhost:7011"
SUBMISSION_ID="cmg9cdb31000110fb0t210ow1"  # Use actual submission ID from error
ADMIN_TOKEN="your-admin-jwt-token"  # Replace with actual admin token

echo -e "${BLUE}Challenge Service URL: $CHALLENGE_SERVICE_URL${NC}"
echo -e "${BLUE}Submission ID: $SUBMISSION_ID${NC}"
echo ""

# Test 0: Check authentication
echo -e "${YELLOW}0. Testing Authentication${NC}"
auth_response=$(curl -s "$CHALLENGE_SERVICE_URL/api/v1/health" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

if echo "$auth_response" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ Authentication successful${NC}"
else
    echo -e "${RED}❌ Authentication failed - check ADMIN_TOKEN${NC}"
    echo "Response: $auth_response"
    exit 1
fi

echo ""

# Test 1: Approve submission
echo -e "${YELLOW}1. Testing Approve Submission${NC}"
approve_response=$(curl -s -X POST "$CHALLENGE_SERVICE_URL/api/v1/challenges/submission/$SUBMISSION_ID/review" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "status": "APPROVED",
    "moderationNotes": "Test approval from API test"
  }')

echo "Response: $approve_response"

# Check if response contains success
if echo "$approve_response" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ Approve submission successful${NC}"
else
    echo -e "${RED}❌ Approve submission failed${NC}"
fi

echo ""

# Test 2: Reject submission
echo -e "${YELLOW}2. Testing Reject Submission${NC}"
reject_response=$(curl -s -X POST "$CHALLENGE_SERVICE_URL/api/v1/challenges/submission/$SUBMISSION_ID/review" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "status": "REJECTED",
    "moderationNotes": "Test rejection from API test"
  }')

echo "Response: $reject_response"

# Check if response contains success
if echo "$reject_response" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ Reject submission successful${NC}"
else
    echo -e "${RED}❌ Reject submission failed${NC}"
fi

echo ""

# Test 3: Re-approve rejected submission
echo -e "${YELLOW}3. Testing Re-approve Rejected Submission${NC}"
reapprove_response=$(curl -s -X POST "$CHALLENGE_SERVICE_URL/api/v1/challenges/submission/$SUBMISSION_ID/review" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "status": "APPROVED",
    "moderationNotes": "Re-approved after rejection"
  }')

echo "Response: $reapprove_response"

# Check if response contains success
if echo "$reapprove_response" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ Re-approve submission successful${NC}"
else
    echo -e "${RED}❌ Re-approve submission failed${NC}"
fi

echo ""

# Test 4: Delete submission (use the same ID for testing)
DELETE_SUBMISSION_ID="$SUBMISSION_ID"
echo -e "${YELLOW}4. Testing Delete Submission${NC}"
delete_response=$(curl -s -X DELETE "$CHALLENGE_SERVICE_URL/api/v1/challenges/submission/$DELETE_SUBMISSION_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

echo "Response: $delete_response"

# Check if response contains success
if echo "$delete_response" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ Delete submission successful${NC}"
else
    echo -e "${RED}❌ Delete submission failed${NC}"
    echo "Check service logs for detailed error information"
fi

echo ""
echo "🎯 Submission Review API Test Complete!"
echo "Note: Replace SUBMISSION_ID and ADMIN_TOKEN with actual values to test"
