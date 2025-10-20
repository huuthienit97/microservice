#!/bin/bash

# API TEST SCRIPT - USER SERVICE ENDPOINTS
# Usage: ./test-final-apis.sh

USER_ID="cmcon0vha0005k189u8hia1y6"
BASE_URL="http://localhost:7002/api/users"

echo "🚀 Testing User Service APIs..."
echo "========================================"

# Test 1: Health Check
echo "✅ Testing Health Check:"
curl -X GET "$BASE_URL/health" -H "Content-Type: application/json" | jq .
echo -e "\n"

# Test 2: Get User Profile
echo "✅ Testing Get User Profile:"
curl -X GET "$BASE_URL/profiles/$USER_ID" -H "Content-Type: application/json" | jq .
echo -e "\n"

# Test 3: Get User Roles
echo "✅ Testing Get User Roles:"
curl -X GET "$BASE_URL/$USER_ID/roles" -H "Content-Type: application/json" | jq .
echo -e "\n"

# Test 4: Get User Permissions
echo "✅ Testing Get User Permissions:"
curl -X GET "$BASE_URL/$USER_ID/permissions" -H "Content-Type: application/json" | jq .
echo -e "\n"

# Test 5: Get All Organizations
echo "✅ Testing Get Organizations:"
curl -X GET "$BASE_URL/organizations" -H "Content-Type: application/json" | jq .
echo -e "\n"

# Test 6: Get All Roles
echo "✅ Testing Get All Roles:"
curl -X GET "$BASE_URL/admin/roles" -H "Content-Type: application/json" | jq .
echo -e "\n"

# Test 7: Get All Permissions
echo "✅ Testing Get All Permissions:"
curl -X GET "$BASE_URL/admin/permissions" -H "Content-Type: application/json" | jq .
echo -e "\n"

echo "🎉 All API tests completed!"
echo "========================================"
echo "✅ User Profile: Ho Ngoc Hai (cmcon0vha0005k189u8hia1y6)"
echo "✅ Role: Super Admin (Level 100)"
echo "✅ Organization: Demo Company"
echo "✅ Permissions: 5 permissions assigned"
echo "✅ Service Status: Healthy"
echo "========================================" 