#!/bin/bash

# ============================================================================
# SETUP ADMIN ACCOUNT SCRIPT
# Tạo tài khoản admin hoàn chỉnh trong cả auth-service và user-service
# ============================================================================

set -e

# Configuration
ADMIN_EMAIL="hongochai10@icloud.com"
ADMIN_PASSWORD="Hai@2025"
ADMIN_FIRST_NAME="Admin"
ADMIN_LAST_NAME="User"
ADMIN_USERNAME="admin_user"

# Service URLs
AUTH_SERVICE_URL="http://localhost:7001"
USER_SERVICE_URL="http://localhost:7002"

# Service token for inter-service communication
SERVICE_TOKEN="micro-service-secret-token-demo-2025"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Helper functions
print_header() {
    echo -e "\n${BLUE}═══════════════════════════════════════════════════════════${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}\n"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${CYAN}ℹ️  $1${NC}"
}

# Check if services are running
check_services() {
    print_header "KIỂM TRA TRẠNG THÁI SERVICES"

    echo "Checking Auth Service (Port 7001)..."
    if curl -s "$AUTH_SERVICE_URL/api/health" > /dev/null 2>&1; then
        print_success "Auth Service is running"
    else
        print_error "Auth Service is not running on port 7001"
        echo "Please start auth-service first: npm run dev:auth"
        exit 1
    fi

    echo "Checking User Service (Port 7002)..."
    if curl -s "$USER_SERVICE_URL/api/users/health" > /dev/null 2>&1; then
        print_success "User Service is running"
    else
        print_error "User Service is not running on port 7002"
        echo "Please start user-service first: npm run dev:user"
        exit 1
    fi

    echo ""
}

# Create admin account in auth service
create_auth_account() {
    print_header "TẠO TÀI KHOẢN ADMIN TRONG AUTH SERVICE"

    # Check if user already exists
    echo "Checking if admin user already exists..."
    LOGIN_RESPONSE=$(curl -s -X POST "$AUTH_SERVICE_URL/api/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}" || echo "")

    if echo "$LOGIN_RESPONSE" | grep -q '"success":true'; then
        print_warning "Admin user already exists, skipping creation"
        USER_ID=$(echo "$LOGIN_RESPONSE" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
        print_info "Existing User ID: $USER_ID"
        return 0
    fi

    # Create new admin user
    echo "Creating new admin user..."
    REGISTER_RESPONSE=$(curl -s -X POST "$AUTH_SERVICE_URL/api/auth/register" \
        -H "Content-Type: application/json" \
        -d "{
            \"email\":\"$ADMIN_EMAIL\",
            \"password\":\"$ADMIN_PASSWORD\",
            \"firstName\":\"$ADMIN_FIRST_NAME\",
            \"lastName\":\"$ADMIN_LAST_NAME\",
            \"username\":\"$ADMIN_USERNAME\"
        }")

    if echo "$REGISTER_RESPONSE" | grep -q '"success":true'; then
        USER_ID=$(echo "$REGISTER_RESPONSE" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
        print_success "Admin user created successfully"
        print_info "User ID: $USER_ID"
    else
        print_error "Failed to create admin user"
        echo "Response: $REGISTER_RESPONSE"
        exit 1
    fi

    echo ""
}

# Setup permissions in user service
setup_permissions() {
    print_header "SETUP PERMISSIONS TRONG USER SERVICE"

    # Define all system permissions
    PERMISSIONS='[
        {"name":"users.read","resource":"users","action":"read","category":"user_management","description":"View users"},
        {"name":"users.create","resource":"users","action":"create","category":"user_management","description":"Create users"},
        {"name":"users.update","resource":"users","action":"update","category":"user_management","description":"Update users"},
        {"name":"users.delete","resource":"users","action":"delete","category":"user_management","description":"Delete users"},
        {"name":"users.manage_roles","resource":"users","action":"manage_roles","category":"user_management","description":"Manage user roles"},
        {"name":"roles.read","resource":"roles","action":"read","category":"rbac","description":"View roles"},
        {"name":"roles.create","resource":"roles","action":"create","category":"rbac","description":"Create roles"},
        {"name":"roles.update","resource":"roles","action":"update","category":"rbac","description":"Update roles"},
        {"name":"roles.delete","resource":"roles","action":"delete","category":"rbac","description":"Delete roles"},
        {"name":"permissions.read","resource":"permissions","action":"read","category":"rbac","description":"View permissions"},
        {"name":"permissions.create","resource":"permissions","action":"create","category":"rbac","description":"Create permissions"},
        {"name":"permissions.update","resource":"permissions","action":"update","category":"rbac","description":"Update permissions"},
        {"name":"permissions.delete","resource":"permissions","action":"delete","category":"rbac","description":"Delete permissions"},
        {"name":"organizations.read","resource":"organizations","action":"read","category":"organization","description":"View organizations"},
        {"name":"organizations.create","resource":"organizations","action":"create","category":"organization","description":"Create organizations"},
        {"name":"organizations.update","resource":"organizations","action":"update","category":"organization","description":"Update organizations"},
        {"name":"organizations.delete","resource":"organizations","action":"delete","category":"organization","description":"Delete organizations"},
        {"name":"organizations.manage_members","resource":"organizations","action":"manage_members","category":"organization","description":"Manage organization members"},
        {"name":"teams.read","resource":"teams","action":"read","category":"team","description":"View teams"},
        {"name":"teams.create","resource":"teams","action":"create","category":"team","description":"Create teams"},
        {"name":"teams.update","resource":"teams","action":"update","category":"team","description":"Update teams"},
        {"name":"teams.delete","resource":"teams","action":"delete","category":"team","description":"Delete teams"},
        {"name":"teams.manage_members","resource":"teams","action":"manage_members","category":"team","description":"Manage team members"},
        {"name":"blog.read","resource":"blog","action":"read","category":"content","description":"View blog posts"},
        {"name":"blog.create","resource":"blog","action":"create","category":"content","description":"Create blog posts"},
        {"name":"blog.update","resource":"blog","action":"update","category":"content","description":"Update blog posts"},
        {"name":"blog.delete","resource":"blog","action":"delete","category":"content","description":"Delete blog posts"},
        {"name":"blog.moderate","resource":"blog","action":"moderate","category":"content","description":"Moderate blog content"},
        {"name":"storage.read","resource":"storage","action":"read","category":"storage","description":"View files"},
        {"name":"storage.upload","resource":"storage","action":"upload","category":"storage","description":"Upload files"},
        {"name":"storage.delete","resource":"storage","action":"delete","category":"storage","description":"Delete files"},
        {"name":"storage.manage","resource":"storage","action":"manage","category":"storage","description":"Full storage management"},
        {"name":"system.admin","resource":"system","action":"admin","category":"system","description":"Full system administration"},
        {"name":"system.config","resource":"system","action":"config","category":"system","description":"System configuration"},
        {"name":"system.audit","resource":"system","action":"audit","category":"system","description":"View audit logs"},
        {"name":"nft.read","resource":"nft","action":"read","category":"nft","description":"View NFTs"},
        {"name":"nft.create","resource":"nft","action":"create","category":"nft","description":"Create NFTs"},
        {"name":"nft.update","resource":"nft","action":"update","category":"nft","description":"Update NFTs"},
        {"name":"nft.delete","resource":"nft","action":"delete","category":"nft","description":"Delete NFTs"},
        {"name":"wallet.read","resource":"wallet","action":"read","category":"wallet","description":"View wallets"},
        {"name":"wallet.create","resource":"wallet","action":"create","category":"wallet","description":"Create wallets"},
        {"name":"wallet.manage","resource":"wallet","action":"manage","category":"wallet","description":"Manage wallets"},
        {"name":"points.read","resource":"points","action":"read","category":"points","description":"View points"},
        {"name":"points.grant","resource":"points","action":"grant","category":"points","description":"Grant points"},
        {"name":"points.manage","resource":"points","action":"manage","category":"points","description":"Manage points system"},
        {"name":"challenge.read","resource":"challenge","action":"read","category":"challenge","description":"View challenges"},
        {"name":"challenge.create","resource":"challenge","action":"create","category":"challenge","description":"Create challenges"},
        {"name":"challenge.update","resource":"challenge","action":"update","category":"challenge","description":"Update challenges"},
        {"name":"challenge.delete","resource":"challenge","action":"delete","category":"challenge","description":"Delete challenges"}
    ]'

    echo "Creating permissions..."
    PERMISSION_COUNT=$(echo "$PERMISSIONS" | jq length)
    CREATED_COUNT=0

    for i in $(seq 0 $(($PERMISSION_COUNT - 1))); do
        PERM=$(echo "$PERMISSIONS" | jq ".[$i]")
        PERM_NAME=$(echo "$PERM" | jq -r ".name")

        RESPONSE=$(curl -s -X POST "$USER_SERVICE_URL/api/admin/permissions" \
            -H "Content-Type: application/json" \
            -H "x-service-token: $SERVICE_TOKEN" \
            -d "$PERM")

        if echo "$RESPONSE" | grep -q '"success":true'; then
            echo -n "."
            CREATED_COUNT=$((CREATED_COUNT + 1))
        elif echo "$RESPONSE" | grep -q "Unique constraint failed"; then
            echo -n "."
        else
            print_warning "Failed to create permission: $PERM_NAME"
        fi
    done

    echo ""
    print_success "Permissions setup complete ($CREATED_COUNT permissions)"

    # Get all permission IDs
    PERMISSION_IDS=$(curl -s "$USER_SERVICE_URL/api/admin/permissions" \
        -H "x-service-token: $SERVICE_TOKEN" | jq -r '.data[] | {(.name): .id}' | jq -s add)

    echo ""
}

# Create super_admin role
create_super_admin_role() {
    print_header "TẠO SUPER ADMIN ROLE"

    # Create super_admin role
    echo "Creating super_admin role..."
    ROLE_RESPONSE=$(curl -s -X POST "$USER_SERVICE_URL/api/admin/roles" \
        -H "Content-Type: application/json" \
        -H "x-service-token: $SERVICE_TOKEN" \
        -d '{
            "name": "super_admin",
            "description": "Super Administrator with full system access",
            "level": 999,
            "isSystem": true,
            "isCustom": false,
            "isActive": true
        }')

    if echo "$ROLE_RESPONSE" | grep -q '"success":true'; then
        ROLE_ID=$(echo "$ROLE_RESPONSE" | jq -r '.data.id')
        print_success "Super admin role created"
        print_info "Role ID: $ROLE_ID"
    elif echo "$ROLE_RESPONSE" | grep -q "Unique constraint failed"; then
        # Get existing role
        EXISTING_ROLE=$(curl -s "$USER_SERVICE_URL/api/admin/roles?name=super_admin" \
            -H "x-service-token: $SERVICE_TOKEN")
        ROLE_ID=$(echo "$EXISTING_ROLE" | jq -r '.data[0].id')
        print_warning "Super admin role already exists"
        print_info "Existing Role ID: $ROLE_ID"
    else
        print_error "Failed to create super admin role"
        echo "Response: $ROLE_RESPONSE"
        exit 1
    fi

    # Assign all permissions to super_admin role
    echo "Assigning all permissions to super_admin role..."

    # Get permissions list as array
    PERMISSION_RESPONSE=$(curl -s "$USER_SERVICE_URL/api/admin/permissions" \
        -H "x-service-token: $SERVICE_TOKEN")

    PERMISSION_COUNT=$(echo "$PERMISSION_RESPONSE" | jq '.data | length')
    ASSIGNED_COUNT=0

    # Loop through each permission
    for i in $(seq 0 $(($PERMISSION_COUNT - 1))); do
        PERM_ID=$(echo "$PERMISSION_RESPONSE" | jq -r ".data[$i].id")
        PERM_NAME=$(echo "$PERMISSION_RESPONSE" | jq -r ".data[$i].name")

        ASSIGN_RESPONSE=$(curl -s -X POST "$USER_SERVICE_URL/api/admin/roles/$ROLE_ID/permissions" \
            -H "Content-Type: application/json" \
            -H "x-service-token: $SERVICE_TOKEN" \
            -d "{
                \"permissionId\": \"$PERM_ID\",
                \"conditions\": {},
                \"isActive\": true
            }")

        if echo "$ASSIGN_RESPONSE" | grep -q '"success":true'; then
            echo -n "."
            ASSIGNED_COUNT=$((ASSIGNED_COUNT + 1))
        elif echo "$ASSIGN_RESPONSE" | grep -q "already exists"; then
            echo -n "."
            ASSIGNED_COUNT=$((ASSIGNED_COUNT + 1))
        fi
    done

    echo ""
    print_success "Permissions assigned to super_admin role ($ASSIGNED_COUNT permissions)"

    echo ""
}

# Assign super_admin role to user
assign_super_admin_role() {
    print_header "ASSIGN SUPER ADMIN ROLE CHO USER"

    # Get role ID
    ROLE_RESPONSE=$(curl -s "$USER_SERVICE_URL/api/admin/roles?name=super_admin" \
        -H "x-service-token: $SERVICE_TOKEN")

    ROLE_ID=$(echo "$ROLE_RESPONSE" | jq -r '.data[0].id')

    if [ -z "$ROLE_ID" ] || [ "$ROLE_ID" = "null" ]; then
        print_error "Could not find super_admin role"
        exit 1
    fi

    # Assign role to user
    echo "Assigning super_admin role to user..."
    ASSIGN_RESPONSE=$(curl -s -X POST "$USER_SERVICE_URL/api/users/roles/assign" \
        -H "Content-Type: application/json" \
        -H "x-service-token: $SERVICE_TOKEN" \
        -d "{
            \"userId\": \"$USER_ID\",
            \"roleId\": \"$ROLE_ID\",
            \"assignedBy\": \"$USER_ID\",
            \"isActive\": true
        }")

    if echo "$ASSIGN_RESPONSE" | grep -q '"success":true'; then
        print_success "Super admin role assigned to user"
    elif echo "$ASSIGN_RESPONSE" | grep -q "already exists"; then
        print_warning "Super admin role already assigned to user"
    else
        print_error "Failed to assign super admin role"
        echo "Response: $ASSIGN_RESPONSE"
        exit 1
    fi

    echo ""
}

# Verify setup
verify_setup() {
    print_header "XÁC NHẬN SETUP HOÀN TẤT"

    echo "Verifying user roles..."
    USER_ROLES=$(curl -s "$USER_SERVICE_URL/api/users/$USER_ID/roles" \
        -H "x-service-token: $SERVICE_TOKEN")

    if echo "$USER_ROLES" | grep -q "super_admin"; then
        print_success "User has super_admin role"
    else
        print_error "User does not have super_admin role"
        exit 1
    fi

    echo "Testing admin login..."
    LOGIN_TEST=$(curl -s -X POST "$AUTH_SERVICE_URL/api/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")

    if echo "$LOGIN_TEST" | grep -q '"success":true'; then
        print_success "Admin login successful"
    else
        print_error "Admin login failed"
        exit 1
    fi

    echo ""
}

# Print completion message
print_completion() {
    print_header "SETUP HOÀN TẤT THÀNH CÔNG!"

    echo -e "${PURPLE}🎉 TÀI KHOẢN ADMIN ĐÃ ĐƯỢC TẠO THÀNH CÔNG!${NC}\n"

    echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
    echo -e "${BLUE}📋 THÔNG TIN TÀI KHOẢN ADMIN${NC}"
    echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
    echo -e "📧 Email:      ${GREEN}$ADMIN_EMAIL${NC}"
    echo -e "🔑 Password:   ${GREEN}$ADMIN_PASSWORD${NC}"
    echo -e "👤 User ID:    ${GREEN}$USER_ID${NC}"
    echo -e "👑 Role:       ${GREEN}super_admin (Level 999)$NC}"
    echo -e "🔓 Quyền:      ${GREEN}Full system access${NC}"
    echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}\n"

    echo -e "${CYAN}🎯 HƯỚNG DẪN SỬ DỤNG:${NC}"
    echo -e "1. Đăng nhập với email và password ở trên"
    echo -e "2. Bạn có quyền truy cập đầy đủ tất cả services"
    echo -e "3. Sử dụng JWT token để test các API protected endpoints"
    echo -e "4. Có thể quản lý users, roles, permissions, organizations\n"

    echo -e "${YELLOW}⚠️  LƯU Ý:${NC}"
    echo -e "- Chỉ sử dụng tài khoản này cho development/testing"
    echo -e "- Không sử dụng credentials này trong production\n"
}

# Check if user already has super admin role
check_existing_setup() {
    print_header "KIỂM TRA SETUP HIỆN TẠI"

    # Try to login to check if user exists
    echo "Checking if admin user exists in Auth Service..."
    LOGIN_RESPONSE=$(curl -s -X POST "$AUTH_SERVICE_URL/api/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}" || echo "")

    if echo "$LOGIN_RESPONSE" | grep -q '"success":true'; then
        USER_ID=$(echo "$LOGIN_RESPONSE" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
        print_success "Admin user exists: $USER_ID"

        # Check if user has super admin role
        echo "Checking if user has super_admin role..."
        USER_ROLES=$(curl -s "$USER_SERVICE_URL/api/users/$USER_ID/roles" \
            -H "x-service-token: $SERVICE_TOKEN" || echo "")

        if echo "$USER_ROLES" | grep -q "super_admin"; then
            print_success "User already has super_admin role!"
            print_completion
            exit 0
        else
            print_warning "User exists but does not have super_admin role yet"
            return 0
        fi
    else
        print_warning "Admin user does not exist, will create new one"
        return 0
    fi

    echo ""
}

# Main execution
main() {
    echo -e "${PURPLE}🚀 BẮT ĐẦU SETUP TÀI KHOẢN ADMIN${NC}\n"

    check_services
    check_existing_setup
    create_auth_account
    setup_permissions
    create_super_admin_role
    assign_super_admin_role
    verify_setup
    print_completion

    print_success "SCRIPT HOÀN THÀNH! 🎉"
}

# Run main function
main "$@"
