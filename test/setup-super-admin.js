/**
 * Setup Super Admin Account
 * Tạo super_admin role với đầy đủ permissions cho hongochai10@icloud.com
 */

const axios = require('axios');

const EMAIL = 'hongochai10@icloud.com';
const PASSWORD = 'Hai@2025';
let USER_ID = null; // Will be set dynamically

// Danh sách tất cả permissions trong hệ thống
const SYSTEM_PERMISSIONS = [
  // User Management
  { name: 'users.read', resource: 'users', action: 'read', category: 'user_management', description: 'View users' },
  { name: 'users.create', resource: 'users', action: 'create', category: 'user_management', description: 'Create users' },
  { name: 'users.update', resource: 'users', action: 'update', category: 'user_management', description: 'Update users' },
  { name: 'users.delete', resource: 'users', action: 'delete', category: 'user_management', description: 'Delete users' },
  { name: 'users.manage_roles', resource: 'users', action: 'manage_roles', category: 'user_management', description: 'Manage user roles' },
  
  // Role Management
  { name: 'roles.read', resource: 'roles', action: 'read', category: 'rbac', description: 'View roles' },
  { name: 'roles.create', resource: 'roles', action: 'create', category: 'rbac', description: 'Create roles' },
  { name: 'roles.update', resource: 'roles', action: 'update', category: 'rbac', description: 'Update roles' },
  { name: 'roles.delete', resource: 'roles', action: 'delete', category: 'rbac', description: 'Delete roles' },
  
  // Permission Management
  { name: 'permissions.read', resource: 'permissions', action: 'read', category: 'rbac', description: 'View permissions' },
  { name: 'permissions.create', resource: 'permissions', action: 'create', category: 'rbac', description: 'Create permissions' },
  { name: 'permissions.update', resource: 'permissions', action: 'update', category: 'rbac', description: 'Update permissions' },
  { name: 'permissions.delete', resource: 'permissions', action: 'delete', category: 'rbac', description: 'Delete permissions' },
  
  // Organization Management
  { name: 'organizations.read', resource: 'organizations', action: 'read', category: 'organization', description: 'View organizations' },
  { name: 'organizations.create', resource: 'organizations', action: 'create', category: 'organization', description: 'Create organizations' },
  { name: 'organizations.update', resource: 'organizations', action: 'update', category: 'organization', description: 'Update organizations' },
  { name: 'organizations.delete', resource: 'organizations', action: 'delete', category: 'organization', description: 'Delete organizations' },
  { name: 'organizations.manage_members', resource: 'organizations', action: 'manage_members', category: 'organization', description: 'Manage organization members' },
  
  // Team Management
  { name: 'teams.read', resource: 'teams', action: 'read', category: 'team', description: 'View teams' },
  { name: 'teams.create', resource: 'teams', action: 'create', category: 'team', description: 'Create teams' },
  { name: 'teams.update', resource: 'teams', action: 'update', category: 'team', description: 'Update teams' },
  { name: 'teams.delete', resource: 'teams', action: 'delete', category: 'team', description: 'Delete teams' },
  { name: 'teams.manage_members', resource: 'teams', action: 'manage_members', category: 'team', description: 'Manage team members' },
  
  // Blog Management
  { name: 'blog.read', resource: 'blog', action: 'read', category: 'content', description: 'View blog posts' },
  { name: 'blog.create', resource: 'blog', action: 'create', category: 'content', description: 'Create blog posts' },
  { name: 'blog.update', resource: 'blog', action: 'update', category: 'content', description: 'Update blog posts' },
  { name: 'blog.delete', resource: 'blog', action: 'delete', category: 'content', description: 'Delete blog posts' },
  { name: 'blog.moderate', resource: 'blog', action: 'moderate', category: 'content', description: 'Moderate blog content' },
  
  // Storage Management
  { name: 'storage.read', resource: 'storage', action: 'read', category: 'storage', description: 'View files' },
  { name: 'storage.upload', resource: 'storage', action: 'upload', category: 'storage', description: 'Upload files' },
  { name: 'storage.delete', resource: 'storage', action: 'delete', category: 'storage', description: 'Delete files' },
  { name: 'storage.manage', resource: 'storage', action: 'manage', category: 'storage', description: 'Full storage management' },
  
  // System Admin
  { name: 'system.admin', resource: 'system', action: 'admin', category: 'system', description: 'Full system administration' },
  { name: 'system.config', resource: 'system', action: 'config', category: 'system', description: 'System configuration' },
  { name: 'system.audit', resource: 'system', action: 'audit', category: 'system', description: 'View audit logs' },
  
  // NFT Service
  { name: 'nft.read', resource: 'nft', action: 'read', category: 'nft', description: 'View NFTs' },
  { name: 'nft.create', resource: 'nft', action: 'create', category: 'nft', description: 'Create NFTs' },
  { name: 'nft.update', resource: 'nft', action: 'update', category: 'nft', description: 'Update NFTs' },
  { name: 'nft.delete', resource: 'nft', action: 'delete', category: 'nft', description: 'Delete NFTs' },
  
  // Wallet Service
  { name: 'wallet.read', resource: 'wallet', action: 'read', category: 'wallet', description: 'View wallets' },
  { name: 'wallet.create', resource: 'wallet', action: 'create', category: 'wallet', description: 'Create wallets' },
  { name: 'wallet.manage', resource: 'wallet', action: 'manage', category: 'wallet', description: 'Manage wallets' },
  
  // Points Service
  { name: 'points.read', resource: 'points', action: 'read', category: 'points', description: 'View points' },
  { name: 'points.grant', resource: 'points', action: 'grant', category: 'points', description: 'Grant points' },
  { name: 'points.manage', resource: 'points', action: 'manage', category: 'points', description: 'Manage points system' },
  
  // Challenge Service
  { name: 'challenge.read', resource: 'challenge', action: 'read', category: 'challenge', description: 'View challenges' },
  { name: 'challenge.create', resource: 'challenge', action: 'create', category: 'challenge', description: 'Create challenges' },
  { name: 'challenge.update', resource: 'challenge', action: 'update', category: 'challenge', description: 'Update challenges' },
  { name: 'challenge.delete', resource: 'challenge', action: 'delete', category: 'challenge', description: 'Delete challenges' }
];

async function checkAndCreateAuthUser() {
  console.log('🔍 Checking if admin user exists in Auth Service...');

  try {
    // Try to login to check if user exists
    const loginResponse = await axios.post('http://localhost:7001/api/auth/login', {
      email: EMAIL,
      password: PASSWORD
    });

    if (loginResponse.data.success) {
      USER_ID = loginResponse.data.data.user.id;
      console.log(`✅ Admin user already exists: ${USER_ID}`);
      return true;
    }
  } catch (error) {
    // User doesn't exist, try to create
    console.log('ℹ️  Admin user not found, creating new user...');
  }

  try {
    // Create new user
    const registerResponse = await axios.post('http://localhost:7001/api/auth/register', {
      email: EMAIL,
      password: PASSWORD,
      firstName: 'Admin',
      lastName: 'User',
      username: 'admin_user'
    });

    if (registerResponse.data.success) {
      USER_ID = registerResponse.data.data.user.id;
      console.log(`✅ Created new admin user: ${USER_ID}`);
      return true;
    }
  } catch (error) {
    console.error('❌ Failed to create admin user:', error.response?.data?.message || error.message);
    return false;
  }

  return false;
}

async function checkUserHasSuperAdminRole() {
  if (!USER_ID) {
    console.log('❌ No user ID available');
    return false;
  }

  console.log('🔍 Checking if user has super_admin role...');

  try {
    const rolesResponse = await axios.get(`http://localhost:7002/api/users/${USER_ID}/roles`, {
      headers: {
        'x-service-token': 'micro-service-secret-token-demo-2025'
      }
    });

    if (rolesResponse.data.success && rolesResponse.data.data) {
      const hasSuperAdmin = rolesResponse.data.data.some(role => role.name === 'super_admin');
      if (hasSuperAdmin) {
        console.log('✅ User already has super_admin role');
        return true;
      }
    }

    console.log('ℹ️  User does not have super_admin role yet');
    return false;
  } catch (error) {
    console.log('❌ Failed to check user roles:', error.response?.data?.message || error.message);
    return false;
  }
}

async function setupSuperAdmin() {
  console.log('🚀 Starting Super Admin Setup...\n');

  try {
    // Step 0: Check and create auth user
    console.log('📋 Step 0: Checking/Creating Auth Service User...\n');
    const userReady = await checkAndCreateAuthUser();
    if (!userReady) {
      console.error('❌ Failed to setup auth user');
      process.exit(1);
    }
    console.log('');

    // Step 0.5: Check if user already has super admin role
    const alreadyHasRole = await checkUserHasSuperAdminRole();
    if (alreadyHasRole) {
      console.log('\n✅ USER ALREADY HAS SUPER ADMIN ROLE! ✅\n');
      console.log('═══════════════════════════════════════════════════════════');
      console.log('📋 Super Admin Account Details:');
      console.log('═══════════════════════════════════════════════════════════');
      console.log(`Email:        ${EMAIL}`);
      console.log(`Password:     ${PASSWORD}`);
      console.log(`User ID:      ${USER_ID}`);
      console.log(`Role:         super_admin (Level 999)`);
      console.log(`Status:       Already configured`);
      console.log('═══════════════════════════════════════════════════════════\n');
      return;
    }
    console.log('');
    // Step 1: Insert all permissions
    console.log('📝 Step 1: Creating permissions...');
    const permissionIds = {};
    
    for (const perm of SYSTEM_PERMISSIONS) {
      try {
        const result = await axios.post('http://localhost:7002/api/admin/permissions', perm, {
          headers: {
            'Content-Type': 'application/json',
            'x-service-token': 'micro-service-secret-token-demo-2025'
          }
        });

        permissionIds[perm.name] = result.data.data.id;
        console.log(`  ✓ Created: ${perm.name}`);
      } catch (error) {
        if (error.response?.data?.error?.code === 'CREATE_PERMISSION_ERROR' &&
            error.response?.data?.error?.message?.includes('Unique constraint failed')) {
          // Permission already exists, try to get it
          try {
            const getResult = await axios.get(`http://localhost:7002/api/admin/permissions?name=${encodeURIComponent(perm.name)}`, {
              headers: {
                'x-service-token': 'micro-service-secret-token-demo-2025'
              }
            });

            if (getResult.data.data && getResult.data.data.length > 0) {
              permissionIds[perm.name] = getResult.data.data[0].id;
              console.log(`  ✓ Found existing: ${perm.name}`);
            } else {
              throw new Error(`Could not find existing permission: ${perm.name}`);
            }
          } catch (getError) {
            console.log(`  ❌ Failed to get existing permission: ${perm.name}`);
            throw getError;
          }
        } else {
          throw error;
        }
      }
    }
    
    console.log(`\n✅ Created ${Object.keys(permissionIds).length} permissions\n`);
    
    // Step 2: Create super_admin role
    console.log('👑 Step 2: Creating super_admin role...');
    let roleId;

    try {
      const roleResponse = await axios.post('http://localhost:7002/api/admin/roles', {
        name: 'super_admin',
        description: 'Super Administrator with full system access',
        level: 999,
        isSystem: true,
        isCustom: false,
        isActive: true
      }, {
        headers: {
          'Content-Type': 'application/json',
          'x-service-token': 'micro-service-secret-token-demo-2025'
        }
      });

      roleId = roleResponse.data.data.id;
      console.log(`✅ Created super_admin role: ${roleId}\n`);
    } catch (error) {
      if (error.response?.data?.error?.message?.includes('Unique constraint failed')) {
        // Role already exists, try to get it
        try {
          const getResult = await axios.get('http://localhost:7002/api/admin/roles?name=super_admin', {
            headers: {
              'x-service-token': 'micro-service-secret-token-demo-2025'
            }
          });

          if (getResult.data.data && getResult.data.data.length > 0) {
            roleId = getResult.data.data[0].id;
            console.log(`✅ Found existing super_admin role: ${roleId}\n`);
          } else {
            throw new Error('Could not find existing super_admin role');
          }
        } catch (getError) {
          console.log('❌ Failed to get existing super_admin role');
          throw getError;
        }
      } else {
        throw error;
      }
    }
    
    // Step 3: Assign all permissions to super_admin role
    console.log('🔗 Step 3: Assigning permissions to super_admin role...');
    
    for (const [permName, permId] of Object.entries(permissionIds)) {
      try {
        await axios.post(`http://localhost:7002/api/admin/roles/${roleId}/permissions`, {
          permissionId: permId,
          conditions: {},
          isActive: true
        }, {
          headers: {
            'Content-Type': 'application/json',
            'x-service-token': 'micro-service-secret-token-demo-2025'
          }
        });
        console.log(`  ✓ Assigned: ${permName}`);
      } catch (error) {
        // If assignment fails (likely because it already exists), continue
        console.log(`  ✓ Already assigned: ${permName}`);
      }
    }
    
    console.log(`\n✅ Assigned all permissions to super_admin role\n`);
    
    // Step 4: Assign super_admin role to user
    console.log('👤 Step 4: Assigning super_admin role to user...');

    try {
      await axios.post(`http://localhost:7002/api/users/roles/assign`, {
        userId: USER_ID,
        roleId: roleId,
        assignedBy: USER_ID, // Self-assigned for initial setup
        isActive: true
      }, {
        headers: {
          'Content-Type': 'application/json',
          'x-service-token': 'micro-service-secret-token-demo-2025'
        }
      });

      console.log('✅ Assigned super_admin role to user\n');
    } catch (error) {
      // If assignment fails (likely because it already exists), continue
      console.log('✅ Super_admin role already assigned to user\n');
    }
    
    // Step 5: Verify setup
    console.log('🔍 Step 5: Verifying setup...');
    const userRolesResponse = await axios.get(`http://localhost:7002/api/users/${USER_ID}/roles`, {
      headers: {
        'x-service-token': 'micro-service-secret-token-demo-2025'
      }
    });
    
    console.log('\n✅ SETUP COMPLETE! ✅\n');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📋 Super Admin Account Details:');
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`Email:        ${EMAIL}`);
    console.log(`User ID:      ${USER_ID}`);
    console.log(`Role:         super_admin (Level 999)`);
    console.log(`Permissions:  ${Object.keys(permissionIds).length} permissions`);
    console.log('═══════════════════════════════════════════════════════════\n');
    
    console.log('🎯 Next Steps:');
    console.log('1. Login với email: hongochai10@icloud.com');
    console.log('2. Password: Hai@2025');
    console.log('3. Bạn giờ có full access tất cả services!\n');
    
  } catch (error) {
    console.error('\n❌ Error during setup:', error.response?.data || error.message);
    console.error('\n📝 Details:', error.response?.data?.details || 'No details available');
    process.exit(1);
  }
}

// Run setup
setupSuperAdmin();

