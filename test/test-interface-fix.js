// Test interface fix for PaginatedResponse
const fetch = require('node-fetch');

// Simulate the interface usage
async function testInterfaceFix() {
  console.log('🔧 Testing PaginatedResponse Interface Fix...\n');

  // Login first
  const loginResponse = await fetch('http://localhost:7001/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: 'hongochai10@icloud.com',
      password: 'Hai@2025'
    })
  });

  if (!loginResponse.ok) {
    console.log('❌ Login failed');
    return;
  }

  const loginData = await loginResponse.json();
  const authToken = loginData.data?.tokens?.accessToken || loginData.data?.token || loginData.token;

  // Test blogs API
  const blogsResponse = await fetch('http://localhost:7004/api/blogs?page=1&limit=5', {
    headers: {
      'Authorization': `Bearer ${authToken}`
    }
  });

  if (blogsResponse.ok) {
    const blogsData = await blogsResponse.json();

    // Simulate AdminBlogsClient logic
    const response = blogsData; // This is what blogService returns
    console.log('API Response keys:', Object.keys(response));

    // Test the interface structure that AdminBlogsClient expects
    const blogs = response.data || [];
    const pagination = {
      page: response.meta?.page || 1,
      limit: response.meta?.limit || 10,
      total: response.meta?.total || 0,
      totalPages: response.meta?.totalPages || 0,
      hasNext: response.meta?.hasNext || false,
      hasPrev: response.meta?.hasPrev || false,
    };

    console.log('\n✅ Interface Test Results:');
    console.log('blogs.length:', blogs.length);
    console.log('blogs[0]?.title:', blogs[0]?.title);
    console.log('pagination:', pagination);
    console.log('Should show blogs:', blogs.length > 0);

    if (blogs.length > 0) {
      console.log('\n🎯 SUCCESS: Interface fix working correctly!');
      console.log('UI should now display blogs instead of "No data available"');
    } else {
      console.log('\n❌ FAILED: Still no blogs data');
    }
  } else {
    console.log('❌ API call failed');
  }
}

testInterfaceFix().catch(console.error);
