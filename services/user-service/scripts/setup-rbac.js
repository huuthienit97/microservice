#!/usr/bin/env node

// ============================================================================
// RBAC SETUP SCRIPT - Default Roles and Permissions
// ============================================================================

const { PrismaClient } = require('../prisma/generated/client');

const prisma = new PrismaClient();

async function setupDefaultRBAC() {
  try {
    console.log('🔄 Setting up default RBAC data...');

    // ============================================================================
    // CREATE DEFAULT PERMISSIONS
    // ============================================================================

    const permissions = [
      // User management permissions
      { name: 'users:read', resource: 'users', action: 'read', category: 'user_management', description: 'View users' },
      { name: 'users:create', resource: 'users', action: 'create', category: 'user_management', description: 'Create users' },
      { name: 'users:update', resource: 'users', action: 'update', category: 'user_management', description: 'Update users' },
      { name: 'users:delete', resource: 'users', action: 'delete', category: 'user_management', description: 'Delete users' },
      { name: 'users:manage', resource: 'users', action: 'manage', category: 'user_management', description: 'Full user management' },

      // Admin permissions
      { name: 'admin:access', resource: 'admin', action: 'access', category: 'administration', description: 'Access admin panel' },
      { name: 'admin:manage', resource: 'admin', action: 'manage', category: 'administration', description: 'Full admin access' },

      // Role management permissions
      { name: 'roles:read', resource: 'roles', action: 'read', category: 'rbac', description: 'View roles' },
      { name: 'roles:create', resource: 'roles', action: 'create', category: 'rbac', description: 'Create roles' },
      { name: 'roles:update', resource: 'roles', action: 'update', category: 'rbac', description: 'Update roles' },
      { name: 'roles:delete', resource: 'roles', action: 'delete', category: 'rbac', description: 'Delete roles' },

      // Organization permissions
      { name: 'organizations:read', resource: 'organizations', action: 'read', category: 'organization', description: 'View organizations' },
      { name: 'organizations:manage', resource: 'organizations', action: 'manage', category: 'organization', description: 'Manage organizations' },
    ];

    console.log('📝 Creating permissions...');
    const createdPermissions = {};
    
    for (const perm of permissions) {
      const permission = await prisma.permission.upsert({
        where: { name: perm.name },
        update: perm,
        create: perm
      });
      createdPermissions[perm.name] = permission;
      console.log(`  ✅ Permission: ${perm.name}`);
    }

    // ============================================================================
    // CREATE DEFAULT ROLES
    // ============================================================================

    const roles = [
      {
        name: 'Super Admin',
        description: 'Full system access with all permissions',
        level: 100,
        isSystem: true,
        permissions: Object.keys(createdPermissions) // All permissions
      },
      {
        name: 'Admin',
        description: 'Administrative access with user and organization management',
        level: 85,
        isSystem: true,
        permissions: [
          'admin:access',
          'users:read', 'users:create', 'users:update', 'users:delete', 'users:manage',
          'organizations:read', 'organizations:manage',
          'roles:read', 'roles:create', 'roles:update'
        ]
      },
      {
        name: 'Manager',
        description: 'Team management with limited administrative access',
        level: 70,
        isSystem: true,
        permissions: [
          'users:read', 'users:update',
          'organizations:read',
          'roles:read'
        ]
      },
      {
        name: 'Member',
        description: 'Standard user with basic access',
        level: 20,
        isSystem: true,
        permissions: [
          'users:read'
        ]
      }
    ];

    console.log('👥 Creating roles...');
    const createdRoles = {};

    for (const roleData of roles) {
      const { permissions: rolePermissions, ...roleInfo } = roleData;
      
      // Create or update role
      const role = await prisma.role.upsert({
        where: { 
          name_organizationId: { 
            name: roleData.name, 
            organizationId: null 
          } 
        },
        update: roleInfo,
        create: roleInfo
      });
      
      createdRoles[roleData.name] = role;
      console.log(`  ✅ Role: ${roleData.name} (Level ${roleData.level})`);

      // Assign permissions to role
      for (const permName of rolePermissions) {
        if (createdPermissions[permName]) {
          await prisma.rolePermission.upsert({
            where: {
              roleId_permissionId: {
                roleId: role.id,
                permissionId: createdPermissions[permName].id
              }
            },
            update: { isActive: true },
            create: {
              roleId: role.id,
              permissionId: createdPermissions[permName].id,
              isActive: true
            }
          });
          console.log(`    📋 Assigned permission: ${permName}`);
        }
      }
    }

    // ============================================================================
    // CREATE DEFAULT ORGANIZATION
    // ============================================================================

    console.log('🏢 Creating default organization...');
    const defaultOrg = await prisma.organization.upsert({
      where: { slug: 'default' },
      update: {
        name: 'Default Organization',
        description: 'Default organization for users without specific organization assignment',
        isActive: true
      },
      create: {
        name: 'Default Organization',
        slug: 'default',
        description: 'Default organization for users without specific organization assignment',
        isActive: true
      }
    });
    console.log(`  ✅ Default Organization: ${defaultOrg.name}`);

    // ============================================================================
    // SUMMARY
    // ============================================================================

    console.log('\n✨ RBAC Setup Summary:');
    console.log(`📝 Permissions created: ${Object.keys(createdPermissions).length}`);
    console.log(`👥 Roles created: ${Object.keys(createdRoles).length}`);
    console.log(`🏢 Organizations: 1 default organization`);
    
    console.log('\n🎯 Available Roles:');
    Object.values(createdRoles).forEach(role => {
      console.log(`  • ${role.name} (Level ${role.level}): ${role.description}`);
    });

    console.log('\n🔧 Next Steps:');
    console.log('1. Assign roles to users using the admin panel or API');
    console.log('2. Create additional organizations as needed');
    console.log('3. Customize permissions and roles for your use case');
    console.log('\n✅ RBAC setup completed successfully!');

  } catch (error) {
    console.error('❌ Error setting up RBAC:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// ============================================================================
// EXECUTION
// ============================================================================

if (require.main === module) {
  setupDefaultRBAC()
    .then(() => {
      console.log('🏁 Script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('🚨 Script failed:', error);
      process.exit(1);
    });
}

module.exports = { setupDefaultRBAC }; 