#!/bin/bash

# Test participant status reset after admin rejects submission
echo "🔄 Testing Participant Status Reset After Reject..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

CHALLENGE_SERVICE_URL="http://localhost:7011"
SUBMISSION_ID="cmg9cdb31000110fb0t210ow1"  # Use actual submission ID
ADMIN_TOKEN="your-admin-jwt-token"  # Replace with actual admin token

echo -e "${BLUE}Submission ID: $SUBMISSION_ID${NC}"
echo ""

# Step 1: First approve the submission
echo -e "${YELLOW}Step 1: Approve submission${NC}"
approve_response=$(curl -s -X POST "$CHALLENGE_SERVICE_URL/api/v1/challenges/submission/$SUBMISSION_ID/review" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "status": "APPROVED",
    "moderationNotes": "Test approve for status reset"
  }')

if echo "$approve_response" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ Submission approved${NC}"
else
    echo -e "${RED}❌ Failed to approve submission${NC}"
    echo "Response: $approve_response"
    exit 1
fi

echo ""

# Step 2: Reject the approved submission (should reset participant status)
echo -e "${YELLOW}Step 2: Reject approved submission${NC}"
reject_response=$(curl -s -X POST "$CHALLENGE_SERVICE_URL/api/v1/challenges/submission/$SUBMISSION_ID/review" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "status": "REJECTED",
    "moderationNotes": "Test reject to reset participant status"
  }')

if echo "$reject_response" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ Submission rejected - participant status should be reset to REGISTERED${NC}"
else
    echo -e "${RED}❌ Failed to reject submission${NC}"
    echo "Response: $reject_response"
    exit 1
fi

echo ""
echo -e "${BLUE}Expected Result:${NC}"
echo "✅ Participant submissionStatus should be 'REGISTERED'"
echo "✅ User should be able to submit again"
echo ""
echo "🔍 Check eggymon-challenge-service logs for participant status update"
echo "🔄 User may need to refresh page or focus tab to see submit button"
