// ============================================================================
// AUTH SERVICE DATABASE SEED
// ============================================================================

import { PrismaClient } from './generated/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Auth Service database seeding...');

  try {
  // ============================================================================
    // CREATE ORGANIZATIONS
  // ============================================================================
  
    console.log('🏢 Creating organizations...');
    
    // System Organization
  const systemOrg = await prisma.organization.upsert({
    where: { slug: 'system' },
    update: {},
    create: {
      name: 'System Organization',
      slug: 'system',
        description: 'System-level organization for administrative purposes',
      settings: {
        isSystem: true,
        allowInvitations: false,
          requireApproval: true,
          features: ['admin', 'audit', 'system_management']
        },
        subscription: 'enterprise'
      }
    });

    console.log('✅ System organization created:', systemOrg.name);

    // Test Company Organization
    const testOrg = await prisma.organization.upsert({
      where: { slug: 'test-company' },
      update: {},
      create: {
        name: 'Test Company Ltd',
        slug: 'test-company',
        description: 'Test organization for development and testing',
        settings: {
          allowInvitations: true,
          requireApproval: false,
          features: ['user_management', 'teams', 'analytics']
        },
        subscription: 'professional'
      }
    });

    console.log('✅ Test organization created:', testOrg.name);

    // Demo Organization
    const demoOrg = await prisma.organization.upsert({
      where: { slug: 'demo-corp' },
      update: {},
      create: {
        name: 'Demo Corporation',
        slug: 'demo-corp',
        description: 'Demo organization for showcasing features',
        settings: {
          allowInvitations: true,
          requireApproval: true,
          features: ['basic']
        },
        subscription: 'starter'
      }
    });

    console.log('✅ Demo organization created:', demoOrg.name);

  // ============================================================================
    // CREATE SYSTEM USERS
  // ============================================================================
  
    console.log('👤 Creating system users...');
    
    // Super Admin User
    const superAdminPassword = await bcrypt.hash('SuperAdmin123!@#', 12);
    const superAdmin = await prisma.user.upsert({
      where: { email: 'admin@system.com' },
      update: {},
      create: {
        email: 'admin@system.com',
        username: 'superadmin',
        firstName: 'Super',
        lastName: 'Administrator',
        password: superAdminPassword,
        isActive: true,
        isVerified: true,
        emailVerifiedAt: new Date(),
        organizationId: systemOrg.id
      }
    });

    console.log('✅ Super admin created:', superAdmin.email);

    // System Admin User
    const systemAdminPassword = await bcrypt.hash('SystemAdmin123!@#', 12);
    const systemAdmin = await prisma.user.upsert({
      where: { email: 'sysadmin@system.com' },
      update: {},
      create: {
        email: 'sysadmin@system.com',
        username: 'sysadmin',
        firstName: 'System',
        lastName: 'Admin',
        password: systemAdminPassword,
        isActive: true,
        isVerified: true,
        emailVerifiedAt: new Date(),
        organizationId: systemOrg.id
      }
    });

    console.log('✅ System admin created:', systemAdmin.email);

  // ============================================================================
    // CREATE TEST COMPANY USERS
  // ============================================================================
  
    console.log('👥 Creating test company users...');
    
    const testUsers = [
      {
        email: 'john.doe@testcompany.com',
        username: 'john.doe',
        firstName: 'John',
        lastName: 'Doe',
        password: 'TestUser123!@#',
        organizationId: testOrg.id
      },
      {
        email: 'jane.smith@testcompany.com',
        username: 'jane.smith',
        firstName: 'Jane',
        lastName: 'Smith',
        password: 'TestUser123!@#',
        organizationId: testOrg.id
      },
      {
        email: 'mike.johnson@testcompany.com',
        username: 'mike.johnson',
        firstName: 'Mike',
        lastName: 'Johnson',
        password: 'TestUser123!@#',
        organizationId: testOrg.id
      },
      {
        email: 'sarah.wilson@testcompany.com',
        username: 'sarah.wilson',
        firstName: 'Sarah',
        lastName: 'Wilson',
        password: 'TestUser123!@#',
        organizationId: testOrg.id
      }
    ];

    for (const userData of testUsers) {
      const hashedPassword = await bcrypt.hash(userData.password, 12);
      const user = await prisma.user.upsert({
        where: { email: userData.email },
    update: {},
    create: {
          email: userData.email,
          username: userData.username,
          firstName: userData.firstName,
          lastName: userData.lastName,
      password: hashedPassword,
      isActive: true,
      isVerified: true,
      emailVerifiedAt: new Date(),
          organizationId: userData.organizationId
        }
  });
      console.log(`✅ Test user created: ${user.email}`);
  }

  // ============================================================================
    // CREATE DEMO USERS
  // ============================================================================
  
  console.log('👥 Creating demo users...');
    
  const demoUsers = [
    {
        email: 'demo.admin@democorp.com',
        username: 'demo.admin',
      firstName: 'Demo',
        lastName: 'Admin',
        password: 'DemoAdmin123!@#',
        organizationId: demoOrg.id
    },
    {
        email: 'demo.user@democorp.com',
        username: 'demo.user',
      firstName: 'Demo',
      lastName: 'User',
        password: 'DemoUser123!@#',
        organizationId: demoOrg.id
    }
  ];

  for (const userData of demoUsers) {
      const hashedPassword = await bcrypt.hash(userData.password, 12);
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: {},
      create: {
        email: userData.email,
        username: userData.username,
        firstName: userData.firstName,
        lastName: userData.lastName,
          password: hashedPassword,
        isActive: true,
        isVerified: true,
        emailVerifiedAt: new Date(),
          organizationId: userData.organizationId
      }
    });
      console.log(`✅ Demo user created: ${user.email}`);
    }

    // ============================================================================
    // CREATE AUDIT LOGS FOR DEMO
    // ============================================================================
    
    console.log('📝 Creating sample audit logs...');
    
    const sampleAuditLogs = [
      {
        userId: superAdmin.id,
        action: 'user:login',
        resource: 'auth',
        organizationId: systemOrg.id,
        details: { loginMethod: 'email', ipAddress: '127.0.0.1' },
        ipAddress: '127.0.0.1',
        userAgent: 'Mozilla/5.0 (System Admin)'
      },
      {
        userId: systemAdmin.id,
        action: 'organization:create',
        resource: 'organization',
        resourceId: testOrg.id,
        organizationId: systemOrg.id,
        details: { organizationName: testOrg.name },
        ipAddress: '127.0.0.1',
        userAgent: 'Mozilla/5.0 (System Admin)'
      }
    ];

    for (const logData of sampleAuditLogs) {
      await prisma.auditLog.create({
        data: logData
      });
    }

    console.log('✅ Sample audit logs created');

    // ============================================================================
    // CREATE SYSTEM LOGS
    // ============================================================================
    
    console.log('📋 Creating system logs...');
    
    const systemLogs = [
      {
        level: 'INFO',
        message: 'Auth Service started successfully',
        service: 'auth-service',
        metadata: {
          version: '1.0.0',
          environment: 'development',
          port: 7001
            }
          },
      {
        level: 'INFO',
        message: 'Database connection established',
        service: 'auth-service',
        metadata: {
          database: 'PostgreSQL',
          provider: 'Neon'
        }
      },
      {
        level: 'INFO',
        message: 'Seeding completed successfully',
        service: 'auth-service',
        metadata: {
          organizations: 3,
          users: 8,
          timestamp: new Date().toISOString()
        }
      }
    ];

    for (const logData of systemLogs) {
      await prisma.systemLog.create({
        data: logData
      });
  }

    console.log('✅ System logs created');

    // ============================================================================
    // SUMMARY
    // ============================================================================
    
    console.log('\n🎉 Auth Service seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`• Organizations: 3`);
    console.log(`• Users: 8`);
    console.log(`• Audit logs: ${sampleAuditLogs.length}`);
    console.log(`• System logs: ${systemLogs.length}`);
    
    console.log('\n🔑 Login Credentials:');
    console.log('Super Admin: admin@system.com / SuperAdmin123!@#');
    console.log('System Admin: sysadmin@system.com / SystemAdmin123!@#');
    console.log('Test Users: [username]@testcompany.com / TestUser123!@#');
    console.log('Demo Users: [username]@democorp.com / Demo[Role]123!@#');

  } catch (error) {
    console.error('❌ Seeding error:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error('💥 Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    console.log('🔌 Database connection closed');
  }); 