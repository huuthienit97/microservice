"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 Starting database seeding...');
    console.log('🏢 Creating system organization...');
    const systemOrg = await prisma.organization.upsert({
        where: { slug: 'system' },
        update: {},
        create: {
            name: 'System Organization',
            slug: 'system',
            description: 'System-level organization for global roles',
            settings: {
                isSystem: true,
                allowInvitations: false,
                requireApproval: true
            },
            subscription: 'system'
        }
    });
    const permissions = [
        { name: 'user:create', resource: 'user', action: 'create', category: 'user_management', description: 'Create new users' },
        { name: 'user:read', resource: 'user', action: 'read', category: 'user_management', description: 'Read user data' },
        { name: 'user:update', resource: 'user', action: 'update', category: 'user_management', description: 'Update user information' },
        { name: 'user:delete', resource: 'user', action: 'delete', category: 'user_management', description: 'Delete users' },
        { name: 'organization:create', resource: 'organization', action: 'create', category: 'organization', description: 'Create organizations' },
        { name: 'organization:read', resource: 'organization', action: 'read', category: 'organization', description: 'Read organization data' },
        { name: 'organization:update', resource: 'organization', action: 'update', category: 'organization', description: 'Update organization' },
        { name: 'organization:delete', resource: 'organization', action: 'delete', category: 'organization', description: 'Delete organization' },
        { name: 'organization:manage', resource: 'organization', action: 'manage', category: 'organization', description: 'Full organization management' },
        { name: 'team:create', resource: 'team', action: 'create', category: 'team', description: 'Create teams' },
        { name: 'team:read', resource: 'team', action: 'read', category: 'team', description: 'Read team data' },
        { name: 'team:update', resource: 'team', action: 'update', category: 'team', description: 'Update team information' },
        { name: 'team:delete', resource: 'team', action: 'delete', category: 'team', description: 'Delete teams' },
        { name: 'team:manage', resource: 'team', action: 'manage', category: 'team', description: 'Full team management' },
        { name: 'role:create', resource: 'role', action: 'create', category: 'system', description: 'Create custom roles' },
        { name: 'role:read', resource: 'role', action: 'read', category: 'system', description: 'Read role data' },
        { name: 'role:update', resource: 'role', action: 'update', category: 'system', description: 'Update roles' },
        { name: 'role:delete', resource: 'role', action: 'delete', category: 'system', description: 'Delete roles' },
        { name: 'role:assign', resource: 'role', action: 'assign', category: 'system', description: 'Assign roles to users' },
        { name: 'content:create', resource: 'content', action: 'create', category: 'content', description: 'Create content' },
        { name: 'content:read', resource: 'content', action: 'read', category: 'content', description: 'Read content' },
        { name: 'content:update', resource: 'content', action: 'update', category: 'content', description: 'Update content' },
        { name: 'content:delete', resource: 'content', action: 'delete', category: 'content', description: 'Delete content' },
        { name: 'content:publish', resource: 'content', action: 'publish', category: 'content', description: 'Publish content' },
        { name: 'analytics:read', resource: 'analytics', action: 'read', category: 'analytics', description: 'View analytics' },
        { name: 'analytics:export', resource: 'analytics', action: 'export', category: 'analytics', description: 'Export analytics data' },
        { name: 'system:manage', resource: 'system', action: 'manage', category: 'system', description: 'Full system management' },
        { name: 'system:backup', resource: 'system', action: 'backup', category: 'system', description: 'Create system backups' },
        { name: 'system:restore', resource: 'system', action: 'restore', category: 'system', description: 'Restore from backups' }
    ];
    console.log('📝 Creating permissions...');
    for (const permission of permissions) {
        await prisma.permission.upsert({
            where: { name: permission.name },
            update: {},
            create: permission
        });
    }
    const systemRoles = [
        {
            name: 'Super Admin',
            description: 'Full system access with all permissions',
            level: 100,
            isSystem: true,
            permissions: permissions.map(p => p.name)
        },
        {
            name: 'System Admin',
            description: 'System administration access',
            level: 95,
            isSystem: true,
            permissions: [
                'user:create', 'user:read', 'user:update', 'user:delete',
                'organization:read', 'organization:update', 'organization:manage',
                'team:create', 'team:read', 'team:update', 'team:delete',
                'role:create', 'role:read', 'role:update', 'role:assign',
                'analytics:read', 'analytics:export',
                'system:backup'
            ]
        },
        {
            name: 'Organization Admin',
            description: 'Full organization management',
            level: 85,
            isSystem: false,
            permissions: [
                'user:create', 'user:read', 'user:update',
                'organization:read', 'organization:update',
                'team:create', 'team:read', 'team:update', 'team:delete', 'team:manage',
                'role:read', 'role:assign',
                'content:create', 'content:read', 'content:update', 'content:delete', 'content:publish',
                'analytics:read'
            ]
        },
        {
            name: 'Sales Manager',
            description: 'Sales team management and operations',
            level: 75,
            isSystem: false,
            permissions: [
                'user:read', 'user:update',
                'team:read', 'team:manage',
                'content:create', 'content:read', 'content:update',
                'analytics:read'
            ]
        },
        {
            name: 'Booking Manager',
            description: 'Booking and reservation management',
            level: 70,
            isSystem: false,
            permissions: [
                'user:read', 'user:update',
                'team:read',
                'content:create', 'content:read', 'content:update',
                'analytics:read'
            ]
        },
        {
            name: 'Post Manager',
            description: 'Content and post management',
            level: 65,
            isSystem: false,
            permissions: [
                'user:read',
                'content:create', 'content:read', 'content:update', 'content:delete', 'content:publish'
            ]
        },
        {
            name: 'Team Lead',
            description: 'Team leadership role',
            level: 55,
            isSystem: false,
            permissions: [
                'user:read', 'user:update',
                'team:read', 'team:update',
                'content:create', 'content:read', 'content:update'
            ]
        },
        {
            name: 'Platinum Member',
            description: 'Premium platinum membership',
            level: 40,
            isSystem: false,
            permissions: [
                'user:read', 'user:update',
                'content:create', 'content:read', 'content:update'
            ]
        },
        {
            name: 'VIP Member',
            description: 'VIP membership with enhanced access',
            level: 30,
            isSystem: false,
            permissions: [
                'user:read', 'user:update',
                'content:read', 'content:update'
            ]
        },
        {
            name: 'Gold Member',
            description: 'Gold membership level',
            level: 20,
            isSystem: false,
            permissions: [
                'user:read', 'user:update',
                'content:read'
            ]
        },
        {
            name: 'Basic Member',
            description: 'Basic membership with limited access',
            level: 10,
            isSystem: false,
            permissions: [
                'user:read',
                'content:read'
            ]
        }
    ];
    console.log('👥 Creating system roles...');
    for (const roleData of systemRoles) {
        const role = await prisma.role.upsert({
            where: {
                name_organizationId: {
                    name: roleData.name,
                    organizationId: systemOrg.id
                }
            },
            update: {},
            create: {
                name: roleData.name,
                description: roleData.description,
                level: roleData.level,
                isSystem: roleData.isSystem,
                isCustom: false,
                organizationId: systemOrg.id
            }
        });
        for (const permissionName of roleData.permissions) {
            const permission = await prisma.permission.findUnique({
                where: { name: permissionName }
            });
            if (permission) {
                await prisma.rolePermission.upsert({
                    where: {
                        roleId_permissionId: {
                            roleId: role.id,
                            permissionId: permission.id
                        }
                    },
                    update: {},
                    create: {
                        roleId: role.id,
                        permissionId: permission.id
                    }
                });
            }
        }
    }
    console.log('🏢 Creating demo organization...');
    const demoOrg = await prisma.organization.upsert({
        where: { slug: 'demo-company' },
        update: {},
        create: {
            name: 'Demo Company',
            slug: 'demo-company',
            description: 'Demo organization for testing',
            settings: {
                allowInvitations: true,
                requireApproval: false,
                maxUsers: 1000,
                features: ['advanced-rbac', 'analytics', 'api-access']
            },
            subscription: 'enterprise'
        }
    });
    console.log('👥 Creating demo teams...');
    const teams = [
        { name: 'Development', description: 'Software development team', level: 1 },
        { name: 'Sales', description: 'Sales and marketing team', level: 1 },
        { name: 'Support', description: 'Customer support team', level: 1 },
        { name: 'Management', description: 'Executive management team', level: 0 }
    ];
    const createdTeams = [];
    for (const teamData of teams) {
        const team = await prisma.team.upsert({
            where: {
                name_organizationId: {
                    name: teamData.name,
                    organizationId: demoOrg.id
                }
            },
            update: {},
            create: {
                name: teamData.name,
                description: teamData.description,
                organizationId: demoOrg.id,
                level: teamData.level
            }
        });
        createdTeams.push(team);
    }
    console.log('👨‍💼 Creating admin user...');
    const hashedPassword = await bcrypt.hash('Admin123!', 12);
    const adminUser = await prisma.user.upsert({
        where: { email: 'admin@demo.com' },
        update: {},
        create: {
            email: 'admin@demo.com',
            username: 'admin',
            firstName: 'System',
            lastName: 'Administrator',
            password: hashedPassword,
            isActive: true,
            isVerified: true,
            emailVerifiedAt: new Date(),
            organizationId: demoOrg.id
        }
    });
    const superAdminRole = await prisma.role.findFirst({
        where: { name: 'Super Admin', organizationId: systemOrg.id }
    });
    if (superAdminRole) {
        await prisma.userRole.upsert({
            where: {
                userId_roleId_organizationId: {
                    userId: adminUser.id,
                    roleId: superAdminRole.id,
                    organizationId: demoOrg.id
                }
            },
            update: {},
            create: {
                userId: adminUser.id,
                roleId: superAdminRole.id,
                organizationId: demoOrg.id,
                assignedBy: adminUser.id
            }
        });
    }
    console.log('👥 Creating demo users...');
    const demoUsers = [
        {
            email: 'manager@demo.com',
            username: 'manager',
            firstName: 'Demo',
            lastName: 'Manager',
            roleName: 'Organization Admin'
        },
        {
            email: 'sales@demo.com',
            username: 'sales',
            firstName: 'Sales',
            lastName: 'Representative',
            roleName: 'Sales Manager'
        },
        {
            email: 'user@demo.com',
            username: 'user',
            firstName: 'Demo',
            lastName: 'User',
            roleName: 'Basic Member'
        }
    ];
    for (const userData of demoUsers) {
        const hashedPass = await bcrypt.hash('Demo123!', 12);
        const user = await prisma.user.upsert({
            where: { email: userData.email },
            update: {},
            create: {
                email: userData.email,
                username: userData.username,
                firstName: userData.firstName,
                lastName: userData.lastName,
                password: hashedPass,
                isActive: true,
                isVerified: true,
                emailVerifiedAt: new Date(),
                organizationId: demoOrg.id
            }
        });
        const role = await prisma.role.findFirst({
            where: { name: userData.roleName }
        });
        if (role) {
            await prisma.userRole.upsert({
                where: {
                    userId_roleId_organizationId: {
                        userId: user.id,
                        roleId: role.id,
                        organizationId: demoOrg.id
                    }
                },
                update: {},
                create: {
                    userId: user.id,
                    roleId: role.id,
                    organizationId: demoOrg.id,
                    assignedBy: adminUser.id
                }
            });
        }
    }
    console.log('✅ Database seeding completed successfully!');
    console.log('\n📋 Demo Accounts Created:');
    console.log('┌─────────────────────┬──────────────────┬─────────────────────┐');
    console.log('│ Email               │ Password         │ Role                │');
    console.log('├─────────────────────┼──────────────────┼─────────────────────┤');
    console.log('│ admin@demo.com      │ Admin123!        │ Super Admin         │');
    console.log('│ manager@demo.com    │ Demo123!         │ Organization Admin  │');
    console.log('│ sales@demo.com      │ Demo123!         │ Sales Manager       │');
    console.log('│ user@demo.com       │ Demo123!         │ Basic Member        │');
    console.log('└─────────────────────┴──────────────────┴─────────────────────┘');
    console.log('\n🚀 You can now start the Auth Service and test the system!');
}
main()
    .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map