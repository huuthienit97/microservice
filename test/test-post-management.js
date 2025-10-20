const axios = require('axios');

const AUTH_SERVICE_URL = 'http://localhost:7001';
const BLOG_SERVICE_URL = 'http://localhost:7004';
let authToken = '';
let testPostId = '';

console.log('🚀 Testing Post Management CRUD Operations\n');

// Helper function to make API calls
async function apiCall(baseUrl, method, endpoint, data = null) {
  try {
    const config = {
      method,
      url: `${baseUrl}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
        ...(authToken && { 'Authorization': `Bearer ${authToken}` })
      },
      ...(data && { data })
    };

    const response = await axios(config);
    return { success: true, data: response.data };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
      status: error.response?.status
    };
  }
}

// Test authentication
async function testAuth() {
  console.log('🔐 Testing Authentication...');

  // Login to get token from auth service
  const loginResult = await apiCall(AUTH_SERVICE_URL, 'POST', '/api/auth/login', {
    email: 'hongochai10@icloud.com',
    password: 'Hai@2025'
  });

  if (!loginResult.success) {
    console.error('❌ Authentication failed:', loginResult.error);
    return false;
  }

  console.log('🔍 Auth response structure:');
  console.log(JSON.stringify(loginResult.data, null, 2));

  authToken = loginResult.data.data?.tokens?.accessToken;
  console.log('✅ Authentication successful, token length:', authToken ? authToken.length : 'undefined');
  console.log('🔑 Token preview:', authToken ? authToken.substring(0, 50) + '...' : 'NO TOKEN');

  // Debug: Verify token can be decoded
  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.decode(authToken);
    console.log('🔍 Token decoded successfully, user ID:', decoded?.id || decoded?.userId);
  } catch (error) {
    console.log('⚠️  Token decode failed, but continuing...');
  }

  return true;
}

// Test CREATE operation
async function testCreatePost() {
  console.log('\n📝 Testing CREATE Post...');

  const postData = {
    title: 'Test Post - ' + new Date().toISOString(),
    content: '<p>This is a test post created by automated testing.</p><p>It contains some basic HTML content.</p>',
    excerpt: 'This is a test post excerpt',
    status: 'DRAFT',
    visibility: 'PRIVATE'
  };

  const result = await apiCall(BLOG_SERVICE_URL, 'POST', '/api/blogs', postData);

  if (!result.success) {
    console.error('❌ CREATE failed:', result.error);
    return false;
  }

  console.log('🔍 CREATE response:', JSON.stringify(result.data, null, 2));
  testPostId = result.data?.data?.id || result.data?.id;
  console.log('✅ CREATE successful - Post ID:', testPostId);
  return !!testPostId;
}

// Test READ operation
async function testReadPost() {
  console.log('\n📖 Testing READ Post...');

  const result = await apiCall(BLOG_SERVICE_URL, 'GET', `/api/blogs/${testPostId}`);

  if (!result.success) {
    console.error('❌ READ failed:', result.error);
    return false;
  }

  console.log('✅ READ successful - Title:', result.data.title);
  return true;
}

// Test UPDATE operation
async function testUpdatePost() {
  console.log('\n✏️  Testing UPDATE Post...');

  const updateData = {
    title: 'Updated Test Post - ' + new Date().toISOString(),
    content: '<p>This is an updated test post.</p><p>Content has been modified.</p>',
    excerpt: 'Updated excerpt',
    status: 'PUBLISHED'
  };

  const result = await apiCall(BLOG_SERVICE_URL, 'PUT', `/api/blogs/${testPostId}`, updateData);

  if (!result.success) {
    console.error('❌ UPDATE failed:', result.error);
    return false;
  }

  console.log('✅ UPDATE successful');
  return true;
}

// Test LIST operation with filters
async function testListPosts() {
  console.log('\n📋 Testing LIST Posts...');
  console.log('🔑 Using token:', authToken ? authToken.substring(0, 20) + '...' : 'NO TOKEN');

  // Test authenticated list
  const listResult = await apiCall(BLOG_SERVICE_URL, 'GET', '/api/blogs?page=1&limit=5');

  if (!listResult.success) {
    console.error('❌ Authenticated LIST failed:', listResult.error);
    console.log('🔍 Checking token presence...');
    console.log('Token exists:', !!authToken);
    console.log('Token starts with Bearer:', authToken?.startsWith('Bearer '));
    return false;
  }

  console.log('✅ Authenticated LIST successful - Total posts:', listResult.data.data?.length || 0);

  // Test filtering
  const filterResult = await apiCall(BLOG_SERVICE_URL, 'GET', '/api/blogs?status=PUBLISHED&page=1&limit=5');

  if (!filterResult.success) {
    console.error('❌ FILTER failed:', filterResult.error);
    return false;
  }

  console.log('✅ FILTER successful - Published posts:', filterResult.data.data?.length || 0);
  return true;
}

// Test DELETE operation
async function testDeletePost() {
  console.log('\n🗑️  Testing DELETE Post...');

  const result = await apiCall(BLOG_SERVICE_URL, 'DELETE', `/api/blogs/${testPostId}`);

  if (!result.success) {
    console.error('❌ DELETE failed:', result.error);
    return false;
  }

  console.log('✅ DELETE successful');
  return true;
}

// Test bulk operations
async function testBulkOperations() {
  console.log('\n📦 Testing BULK Operations...');

  // Create multiple test posts
  const testPosts = [];
  for (let i = 0; i < 3; i++) {
    const postData = {
      title: `Bulk Test Post ${i + 1} - ${new Date().toISOString()}`,
      content: `<p>Bulk test post ${i + 1}</p>`,
      excerpt: `Excerpt ${i + 1}`,
      status: 'DRAFT',
      visibility: 'PRIVATE'
    };

    const result = await apiCall(BLOG_SERVICE_URL, 'POST', '/api/blogs', postData);
    if (result.success) {
      testPosts.push(result.data.id);
    }
  }

  if (testPosts.length === 0) {
    console.error('❌ Could not create test posts for bulk operations');
    return false;
  }

  console.log('✅ Created', testPosts.length, 'test posts for bulk testing');

  // Test bulk publish
  const bulkPublishResult = await apiCall(BLOG_SERVICE_URL, 'POST', '/api/blogs/bulk/publish', {
    ids: testPosts
  });

  if (!bulkPublishResult.success) {
    console.error('❌ Bulk publish failed:', bulkPublishResult.error);
  } else {
    console.log('✅ Bulk publish successful');
  }

  // Clean up - delete test posts
  for (const postId of testPosts) {
    await apiCall(BLOG_SERVICE_URL, 'DELETE', `/api/blogs/${postId}`);
  }

  console.log('✅ Cleaned up test posts');
  return true;
}

// Test individual blog access
async function testGetBlogById() {
  console.log('\n📖 Testing GET Blog by ID...');

  // Get first blog ID from list
  const listResponse = await apiCall(BLOG_SERVICE_URL, 'GET', '/api/blogs?page=1&limit=1');
  if (!listResponse.success || !listResponse.data?.data?.[0]) {
    console.error('❌ Cannot get blog list for testing individual blog access');
    return false;
  }

  const blogId = listResponse.data.data[0].id;
  console.log('📋 Testing with blog ID:', blogId);

  const result = await apiCall(BLOG_SERVICE_URL, 'GET', `/api/blogs/${blogId}`);

  if (!result.success) {
    console.error('❌ GET Blog by ID failed:', result.error);
    return false;
  }

  console.log('✅ GET Blog by ID successful - Title:', result.data?.title || 'Unknown');
  return true;
}

// Main test function
async function runTests() {
  console.log('🧪 Starting Post Management CRUD Tests...\n');

  const results = {
    auth: await testAuth(),
    list: false,
    getById: false,
    create: false,
    read: false,
    update: false,
    delete: false,
    bulk: false
  };

  if (results.auth) {
    results.list = await testListPosts();
    results.getById = await testGetBlogById();

    // Only test CRUD if we have blogs
    if (results.list) {
      results.create = await testCreatePost();
      if (results.create) {
        results.read = await testReadPost();
        results.update = await testUpdatePost();
        results.delete = await testDeletePost();
      }
      results.bulk = await testBulkOperations();
    }
  }

  // Summary
  console.log('\n📊 Test Results Summary:');
  console.log('='.repeat(50));

  const passed = Object.values(results).filter(Boolean).length;
  const total = Object.keys(results).length;

  Object.entries(results).forEach(([test, passed]) => {
    const status = passed ? '✅' : '❌';
    console.log(`${status} ${test.charAt(0).toUpperCase() + test.slice(1)}: ${passed ? 'PASSED' : 'FAILED'}`);
  });

  console.log('='.repeat(50));
  console.log(`🎯 Overall: ${passed}/${total} tests passed`);

  if (passed === total) {
    console.log('🎉 All tests passed! Post Management CRUD is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Please check the implementation.');
    process.exit(1);
  }
}

// Run tests
runTests().catch(error => {
  console.error('💥 Test runner error:', error);
  process.exit(1);
});
