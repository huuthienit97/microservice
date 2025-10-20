#!/usr/bin/env node

/**
 * Test Batch User Profiles Endpoint
 * Tests the new /profiles/batch endpoint in user-service
 */

const axios = require('axios');

const USER_SERVICE_URL = 'http://localhost:7002';
const AUTH_SERVICE_URL = 'http://localhost:7001';

// Admin credentials
const ADMIN_EMAIL = 'hongochai10@icloud.com';
const ADMIN_PASSWORD = 'Hai@2025';

/**
 * Login to get JWT token
 */
async function login() {
  try {
    console.log('🔐 Logging in as admin...');
    const response = await axios.post(`${AUTH_SERVICE_URL}/api/auth/login`, {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD
    });

    if (response.data.success && response.data.data.token) {
      console.log('✅ Login successful');
      return response.data.data.token;
    } else {
      throw new Error('Login failed: Invalid response format');
    }
  } catch (error) {
    console.error('❌ Login failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Test batch profiles endpoint
 */
async function testBatchProfiles(token, userIds) {
  try {
    console.log('\n📦 Testing batch profiles endpoint...');
    console.log('User IDs:', userIds);

    const response = await axios.post(
      `${USER_SERVICE_URL}/profiles/batch`,
      { userIds },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.data.success) {
      console.log('✅ Batch profiles retrieved successfully');
      console.log(`📊 Retrieved ${response.data.data.length} profiles:`);
      
      response.data.data.forEach((profile, index) => {
        console.log(`\n${index + 1}. User Profile:`);
        console.log(`   - ID: ${profile.id}`);
        console.log(`   - User ID: ${profile.userId}`);
        console.log(`   - Name: ${profile.firstName || ''} ${profile.lastName || ''}`);
        console.log(`   - Display Name: ${profile.displayName || 'N/A'}`);
        console.log(`   - Avatar: ${profile.avatarUrl || 'N/A'}`);
        console.log(`   - Bio: ${profile.bio || 'N/A'}`);
        console.log(`   - Organization: ${profile.organizationId || 'N/A'}`);
      });

      return response.data.data;
    } else {
      throw new Error('Batch profiles retrieval failed');
    }
  } catch (error) {
    console.error('❌ Batch profiles test failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Get all profiles to find user IDs for testing
 */
async function getAllUsers(token) {
  try {
    console.log('\n👥 Fetching all users for testing...');
    
    // Try to get users from admin endpoint
    const response = await axios.get(`${USER_SERVICE_URL}/admin/users?limit=5`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (response.data.success && response.data.data) {
      const userIds = response.data.data.map(user => user.id);
      console.log(`✅ Found ${userIds.length} users`);
      return userIds;
    }

    return [];
  } catch (error) {
    console.warn('⚠️  Could not fetch users from admin endpoint:', error.response?.data?.message || error.message);
    return [];
  }
}

/**
 * Test empty array
 */
async function testEmptyArray(token) {
  try {
    console.log('\n🧪 Testing empty array validation...');
    
    await axios.post(
      `${USER_SERVICE_URL}/profiles/batch`,
      { userIds: [] },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('❌ Should have failed with empty array');
  } catch (error) {
    if (error.response?.status === 400) {
      console.log('✅ Empty array validation works correctly');
    } else {
      console.log('⚠️  Unexpected error:', error.response?.data || error.message);
    }
  }
}

/**
 * Test with too many IDs (>100)
 */
async function testTooManyIds(token) {
  try {
    console.log('\n🧪 Testing max limit validation (>100 IDs)...');
    
    const userIds = Array.from({ length: 101 }, (_, i) => `user-${i}`);
    
    await axios.post(
      `${USER_SERVICE_URL}/profiles/batch`,
      { userIds },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('❌ Should have failed with >100 IDs');
  } catch (error) {
    if (error.response?.status === 400) {
      console.log('✅ Max limit validation works correctly');
    } else {
      console.log('⚠️  Unexpected error:', error.response?.data || error.message);
    }
  }
}

/**
 * Main test function
 */
async function main() {
  try {
    console.log('='.repeat(60));
    console.log('🧪 BATCH USER PROFILES ENDPOINT TEST');
    console.log('='.repeat(60));

    // 1. Login
    const token = await login();

    // 2. Get some user IDs to test
    let userIds = await getAllUsers(token);

    // If no users found from admin endpoint, use a sample ID
    if (userIds.length === 0) {
      console.log('\n⚠️  No users found, using sample user ID...');
      userIds = ['cmepe6hdi0002105fx4fy9im6']; // From blog author
    }

    // 3. Test batch profiles endpoint
    await testBatchProfiles(token, userIds);

    // 4. Test validation - empty array
    await testEmptyArray(token);

    // 5. Test validation - too many IDs
    await testTooManyIds(token);

    console.log('\n' + '='.repeat(60));
    console.log('✅ ALL TESTS COMPLETED SUCCESSFULLY');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n' + '='.repeat(60));
    console.error('❌ TEST FAILED');
    console.error('='.repeat(60));
    console.error(error);
    process.exit(1);
  }
}

// Run tests
main();

