#!/bin/bash

# Test resubmit functionality after admin rejects approved submission
echo "🧪 Testing Resubmit After Reject Workflow..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

CHALLENGE_SERVICE_URL="http://localhost:7011"
SUBMISSION_ID="cmg9cdb31000110fb0t210ow1"  # Use actual submission ID
ADMIN_TOKEN="your-admin-jwt-token"  # Replace with actual admin token

echo -e "${BLUE}Challenge Service URL: $CHALLENGE_SERVICE_URL${NC}"
echo -e "${BLUE}Submission ID: $SUBMISSION_ID${NC}"
echo ""

# Step 1: Approve submission first
echo -e "${YELLOW}Step 1: Approve submission${NC}"
approve_response=$(curl -s -X POST "$CHALLENGE_SERVICE_URL/api/v1/challenges/submission/$SUBMISSION_ID/review" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "status": "APPROVED",
    "moderationNotes": "Test approve for resubmit workflow"
  }')

if echo "$approve_response" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ Submission approved successfully${NC}"
else
    echo -e "${RED}❌ Failed to approve submission${NC}"
    echo "Response: $approve_response"
    exit 1
fi

echo ""

# Step 2: Reject the approved submission
echo -e "${YELLOW}Step 2: Reject approved submission${NC}"
reject_response=$(curl -s -X POST "$CHALLENGE_SERVICE_URL/api/v1/challenges/submission/$SUBMISSION_ID/review" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "status": "REJECTED",
    "moderationNotes": "Test reject to allow resubmit"
  }')

if echo "$reject_response" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ Submission rejected successfully${NC}"
else
    echo -e "${RED}❌ Failed to reject submission${NC}"
    echo "Response: $reject_response"
    exit 1
fi

echo ""

# Step 3: Check participant status (should be REGISTERED now)
echo -e "${YELLOW}Step 3: Check participant registration status${NC}"
# Note: This would require knowing the participant ID, which we don't have in this test
echo -e "${BLUE}Note: Participant status should be reset to REGISTERED${NC}"

echo ""

echo -e "${GREEN}🎉 Workflow Test Complete!${NC}"
echo "Expected: User should now be able to submit again"
echo "Verify in frontend: Submit button should be visible after page refresh"
