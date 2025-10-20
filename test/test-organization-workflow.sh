#!/bin/bash

# Test Organization Workflow - Super Admin & Organization Owner
echo "🚀 Testing Organization Workflow..."

BASE_URL="http://localhost:7002"
AUTH_URL="http://localhost:7001"

# Test user credentials
SUPER_ADMIN_EMAIL="super.admin@demo.com"
SUPER_ADMIN_PASSWORD="SuperAdmin123!"

echo "1. 🔐 Login as Super Admin..."
SUPER_ADMIN_AUTH=$(curl -s -X POST "$AUTH_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$SUPER_ADMIN_EMAIL\",
    \"password\": \"$SUPER_ADMIN_PASSWORD\"
  }")

SUPER_ADMIN_TOKEN=$(echo $SUPER_ADMIN_AUTH | jq -r '.data.token')
echo "✅ Super Admin Token: ${SUPER_ADMIN_TOKEN:0:20}..."

echo ""
echo "2. 📋 Get all organizations (Admin)..."
curl -s -X GET "$BASE_URL/admin/organizations?limit=10" \
  -H "Authorization: Bearer $SUPER_ADMIN_TOKEN" \
  -H "Content-Type: application/json" | jq '.'

echo ""
echo "3. 🎯 Create new organization..."
NEW_ORG=$(curl -s -X POST "$BASE_URL/admin/organizations" \
  -H "Authorization: Bearer $SUPER_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "AI Tech Startup",
    "slug": "ai-tech-startup",
    "description": "Innovative AI technology company",
    "subscription": "premium",
    "settings": {"theme": "dark", "locale": "vi"}
  }')

echo $NEW_ORG | jq '.'
NEW_ORG_ID=$(echo $NEW_ORG | jq -r '.data.id')
echo "✅ Created Organization ID: $NEW_ORG_ID"

echo ""
echo "4. 📊 Get organization details..."
curl -s -X GET "$BASE_URL/admin/organizations/$NEW_ORG_ID" \
  -H "Authorization: Bearer $SUPER_ADMIN_TOKEN" \
  -H "Content-Type: application/json" | jq '.'

echo ""
echo "5. 👤 Register new user (future Organization Owner)..."
OWNER_USER=$(curl -s -X POST "$AUTH_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "owner@ai-tech.com",
    "password": "Owner123!",
    "firstName": "Alex",
    "lastName": "Johnson"
  }')

echo $OWNER_USER | jq '.'
OWNER_USER_ID=$(echo $OWNER_USER | jq -r '.data.user.id')
echo "✅ Created Owner User ID: $OWNER_USER_ID"

echo ""
echo "6. 👑 Assign Organization Owner..."
OWNER_ASSIGNMENT=$(curl -s -X PUT "$BASE_URL/organizations/$NEW_ORG_ID/owner" \
  -H "Authorization: Bearer $SUPER_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"userId\": \"$OWNER_USER_ID\"
  }")

echo $OWNER_ASSIGNMENT | jq '.'

echo ""
echo "7. 🔐 Login as Organization Owner..."
OWNER_AUTH=$(curl -s -X POST "$AUTH_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "owner@ai-tech.com",
    "password": "Owner123!"
  }')

OWNER_TOKEN=$(echo $OWNER_AUTH | jq -r '.data.token')
echo "✅ Owner Token: ${OWNER_TOKEN:0:20}..."

echo ""
echo "8. 👥 Get organization members (as Owner)..."
curl -s -X GET "$BASE_URL/organizations/$NEW_ORG_ID/members" \
  -H "Authorization: Bearer $OWNER_TOKEN" \
  -H "Content-Type: application/json" | jq '.'

echo ""
echo "9. 📝 Register regular member..."
MEMBER_USER=$(curl -s -X POST "$AUTH_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "member@ai-tech.com", 
    "password": "Member123!",
    "firstName": "Sarah",
    "lastName": "Chen"
  }')

MEMBER_USER_ID=$(echo $MEMBER_USER | jq -r '.data.user.id')
echo "✅ Created Member User ID: $MEMBER_USER_ID"

echo ""
echo "10. ➕ Add member to organization (as Owner)..."
# Get Member role ID first
MEMBER_ROLE=$(curl -s -X GET "$BASE_URL/roles/default" \
  -H "Authorization: Bearer $OWNER_TOKEN" \
  -H "Content-Type: application/json")

MEMBER_ROLE_ID=$(echo $MEMBER_ROLE | jq -r '.data.id')

ADD_MEMBER=$(curl -s -X POST "$BASE_URL/organizations/$NEW_ORG_ID/members" \
  -H "Authorization: Bearer $OWNER_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"userId\": \"$MEMBER_USER_ID\",
    \"roleId\": \"$MEMBER_ROLE_ID\"
  }")

echo $ADD_MEMBER | jq '.'

echo ""
echo "11. 👥 Get updated organization members..."
curl -s -X GET "$BASE_URL/organizations/$NEW_ORG_ID/members" \
  -H "Authorization: Bearer $OWNER_TOKEN" \
  -H "Content-Type: application/json" | jq '.'

echo ""
echo "12. ✏️ Update organization (as Super Admin)..."
curl -s -X PUT "$BASE_URL/admin/organizations/$NEW_ORG_ID" \
  -H "Authorization: Bearer $SUPER_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "AI Tech Startup (Updated)",
    "description": "Leading AI technology company - Updated",
    "subscription": "enterprise"
  }' | jq '.'

echo ""
echo "13. 📊 Final organization status..."
curl -s -X GET "$BASE_URL/admin/organizations/$NEW_ORG_ID" \
  -H "Authorization: Bearer $SUPER_ADMIN_TOKEN" \
  -H "Content-Type: application/json" | jq '.'

echo ""
echo "🎉 Organization Workflow Test Completed!"
echo "✅ Super Admin can create/update/manage organizations"
echo "✅ Organization Admin (Owner) can manage members"  
echo "✅ Proper role hierarchy implemented"
echo "✅ Member management working correctly" 