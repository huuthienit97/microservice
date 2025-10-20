#!/bin/bash

# Test Current User Authentication
echo "🔍 Testing Current User Authentication..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

AUTH_BASE_URL="http://localhost:7001"
USER_BASE_URL="http://localhost:7002"

echo -e "${BLUE}Auth Service: $AUTH_BASE_URL${NC}"
echo -e "${BLUE}User Service: $USER_BASE_URL${NC}"
echo ""

# Test 1: Check if token exists in frontend (this would need to be manually checked)
echo -e "${YELLOW}1. Frontend Token Check${NC}"
echo "   ⚠️  Manual check required:"
echo "   - Go to http://localhost:3001"
echo "   - Open Dev Tools → Application → Local Storage"
echo "   - Look for 'auth_token' key"
echo ""

# Test 2: Check auth service /me endpoint (this would need a valid token)
echo -e "${YELLOW}2. Auth Service /me Endpoint${NC}"
echo "   This requires a valid JWT token from frontend."
echo "   Test manually: curl -H \"Authorization: Bearer YOUR_TOKEN\" $AUTH_BASE_URL/api/auth/me"
echo ""

# Test 3: Check if user exists in both services
echo -e "${YELLOW}3. User Service - Check Super Admin User${NC}"
SUPER_ADMIN_ID="cmcon0vha0005k189u8hia1y6"
echo "   User ID: $SUPER_ADMIN_ID"

# Get user profile
profile_response=$(curl -s "$USER_BASE_URL/api/users/profiles/$SUPER_ADMIN_ID")
echo "   User Profile Response:"
echo "$profile_response" | jq '.' 2>/dev/null || echo "$profile_response"

# Get user roles
echo ""
echo -e "${YELLOW}4. User Roles for Super Admin${NC}"
roles_response=$(curl -s "$USER_BASE_URL/api/users/$SUPER_ADMIN_ID/roles")
echo "   Roles Response:"
echo "$roles_response" | jq '.' 2>/dev/null || echo "$roles_response"

# Extract role level
if command -v jq &> /dev/null; then
    role_level=$(echo "$roles_response" | jq -r '.data[0].level // "N/A"')
    role_name=$(echo "$roles_response" | jq -r '.data[0].name // "N/A"')
    echo ""
    echo -e "${GREEN}   Role: $role_name (Level: $role_level)${NC}"
    
    if [[ "$role_level" =~ ^[0-9]+$ ]] && [[ "$role_level" -ge 70 ]]; then
        echo -e "${GREEN}   ✅ Admin access should be GRANTED (Level $role_level >= 70)${NC}"
    else
        echo -e "${RED}   ❌ Admin access would be DENIED (Level $role_level < 70)${NC}"
    fi
fi

echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}TROUBLESHOOTING STEPS${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "${YELLOW}If admin access is still denied:${NC}"
echo ""
echo "1. 📋 Login to frontend:"
echo "   - Go to: http://localhost:3001/auth/login"
echo "   - Email: hongochai10@icloud.com"
echo "   - Password: [your password]"
echo ""
echo "2. 🔍 Check browser console for errors:"
echo "   - Open Dev Tools → Console"
echo "   - Look for error messages during admin access"
echo ""
echo "3. 🔑 Verify token in Local Storage:"
echo "   - Dev Tools → Application → Local Storage → http://localhost:3001"
echo "   - Should see 'auth_token' and 'refresh_token'"
echo ""
echo "4. 🧪 Test admin URL directly:"
echo "   - Go to: http://localhost:3001/admin/dashboard"
echo "   - Check console logs for role fetching"
echo ""
echo "5. 📊 Check network requests:"
echo "   - Dev Tools → Network tab"
echo "   - Filter XHR/Fetch requests"
echo "   - Look for getUserRoles API call"
echo ""
echo -e "${GREEN}Expected behavior:${NC}"
echo "- User should have Super Admin role (Level 100)"
echo "- Admin access should be granted (100 >= 70)"
echo "- Should redirect to admin dashboard successfully" 