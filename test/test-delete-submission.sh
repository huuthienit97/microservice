#!/bin/bash

# Test Delete Submission API with detailed logging
echo "🗑️ Testing Delete Submission API..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

CHALLENGE_SERVICE_URL="http://localhost:7011"
SUBMISSION_ID="cmg9cdb31000110fb0t210ow1"  # Use actual submission ID
# SUBMISSION_ID="test-submission-id"  # Alternative test ID
ADMIN_TOKEN="your-admin-jwt-token"  # Replace with actual admin token

echo -e "${BLUE}Challenge Service URL: $CHALLENGE_SERVICE_URL${NC}"
echo -e "${BLUE}Submission ID: $SUBMISSION_ID${NC}"
echo ""

echo -e "${YELLOW}Testing Delete Submission${NC}"
delete_response=$(curl -s -X DELETE "$CHALLENGE_SERVICE_URL/api/v1/challenges/submission/$SUBMISSION_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

echo "Response: $delete_response"

# Check if response contains success
if echo "$delete_response" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ Delete submission successful${NC}"
else
    echo -e "${RED}❌ Delete submission failed${NC}"
    echo "Check eggymon-challenge-service logs for detailed error information"
fi

echo ""
echo "🎯 Delete Test Complete!"
echo "Note: Replace ADMIN_TOKEN with actual admin JWT token to test"
