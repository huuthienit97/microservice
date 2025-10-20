#!/bin/bash

# Test Frontend Dashboard Functionality
echo "🔍 Testing Frontend Dashboard Roles & Permissions..."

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

# Test 1: Health Check
echo -e "${YELLOW}1. Health Check User Service${NC}"
health_response=$(curl -s "$BASE_URL/health")
echo "Response: $health_response"
if [[ $health_response == *"healthy"* ]]; then
    echo -e "${GREEN}✅ User Service is healthy${NC}"
else
    echo -e "${RED}❌ User Service health check failed${NC}"
fi
echo ""

# Test 2: Get User Roles
echo -e "${YELLOW}2. Get User Roles (for frontend)${NC}"
roles_response=$(curl -s "$BASE_URL/api/users/$USER_ID/roles")
echo "Response: $roles_response"
if [[ $roles_response == *"success"* ]]; then
    echo -e "${GREEN}✅ User roles API working${NC}"
    # Parse roles
    role_count=$(echo "$roles_response" | jq '.data | length' 2>/dev/null)
    if [[ $role_count -gt 0 ]]; then
        echo -e "${GREEN}   Found $role_count role(s)${NC}"
        echo "$roles_response" | jq '.data[] | {name: .name, level: .level}' 2>/dev/null
    else
        echo -e "${RED}   No roles found${NC}"
    fi
else
    echo -e "${RED}❌ User roles API failed${NC}"
fi
echo ""

# Test 3: Get User Permissions
echo -e "${YELLOW}3. Get User Permissions (for frontend)${NC}"
permissions_response=$(curl -s "$BASE_URL/api/users/$USER_ID/permissions")
echo "Response: $permissions_response"
if [[ $permissions_response == *"success"* ]]; then
    echo -e "${GREEN}✅ User permissions API working${NC}"
    # Parse permissions
    permission_count=$(echo "$permissions_response" | jq '.data | length' 2>/dev/null)
    if [[ $permission_count -gt 0 ]]; then
        echo -e "${GREEN}   Found $permission_count permission(s)${NC}"
        echo "$permissions_response" | jq '.data[] | {name: .name, category: .category}' 2>/dev/null
    else
        echo -e "${RED}   No permissions found${NC}"
    fi
else
    echo -e "${RED}❌ User permissions API failed${NC}"
fi
echo ""

# Test 4: Get User Profile
echo -e "${YELLOW}4. Get User Profile (for frontend)${NC}"
profile_response=$(curl -s "$BASE_URL/api/users/profiles/$USER_ID")
echo "Response: $profile_response"
if [[ $profile_response == *"success"* ]]; then
    echo -e "${GREEN}✅ User profile API working${NC}"
    # Parse profile
    echo "$profile_response" | jq '.data | {firstName: .firstName, lastName: .lastName, email: .email, organizationId: .organizationId}' 2>/dev/null
else
    echo -e "${RED}❌ User profile API failed${NC}"
fi
echo ""

# Test 5: Check Organization Data
echo -e "${YELLOW}5. Get Organizations (for admin dashboard)${NC}"
orgs_response=$(curl -s "$BASE_URL/api/users/organizations")
echo "Response: $orgs_response"
if [[ $orgs_response == *"success"* ]]; then
    echo -e "${GREEN}✅ Organizations API working${NC}"
    # Parse organizations
    org_count=$(echo "$orgs_response" | jq '.data.organizations | length' 2>/dev/null)
    if [[ $org_count -gt 0 ]]; then
        echo -e "${GREEN}   Found $org_count organization(s)${NC}"
        echo "$orgs_response" | jq '.data.organizations[] | {name: .name, type: .type}' 2>/dev/null
    else
        echo -e "${RED}   No organizations found${NC}"
    fi
else
    echo -e "${RED}❌ Organizations API failed${NC}"
fi
echo ""

# Test 6: Check Admin APIs
echo -e "${YELLOW}6. Get All Roles (for admin)${NC}"
all_roles_response=$(curl -s "$BASE_URL/api/users/roles")
echo "Response: $all_roles_response"
if [[ $all_roles_response == *"success"* ]]; then
    echo -e "${GREEN}✅ All roles API working${NC}"
    # Parse all roles
    role_count=$(echo "$all_roles_response" | jq '.data | length' 2>/dev/null)
    if [[ $role_count -gt 0 ]]; then
        echo -e "${GREEN}   Found $role_count role(s) in system${NC}"
        echo "$all_roles_response" | jq '.data[] | {name: .name, level: .level, isActive: .isActive}' 2>/dev/null
    else
        echo -e "${RED}   No roles found in system${NC}"
    fi
else
    echo -e "${RED}❌ All roles API failed${NC}"
fi
echo ""

# Summary
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}SUMMARY - Frontend Dashboard Test${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}✅ Tests completed${NC}"
echo -e "${YELLOW}📋 APIs tested:${NC}"
echo "   - Health Check"
echo "   - User Roles (for permissions display)"
echo "   - User Permissions (for dashboard)"
echo "   - User Profile (for user info)"
echo "   - Organizations (for admin dashboard)"
echo "   - All Roles (for admin management)"
echo ""
echo -e "${BLUE}🔗 Frontend URLs:${NC}"
echo "   - Client Dashboard: http://localhost:3001/dashboard"
echo "   - Admin Dashboard: http://localhost:3001/admin/dashboard"
echo "   - User Profile: http://localhost:3001/profile"
echo "   - Admin Users: http://localhost:3001/admin/users"
echo "   - Admin Roles: http://localhost:3001/admin/roles"
echo ""
echo -e "${YELLOW}⚠️  Note: Make sure client is running on port 3001${NC}"
echo -e "${YELLOW}   Command: cd client && npm run dev${NC}" 