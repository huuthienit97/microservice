// Test Admin Blogs List fix
const fetch = require('node-fetch');

async function testAdminBlogsFix() {
  console.log('🚀 Testing Admin Blogs List Fix...\n');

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

  console.log(`✅ Logged in, token: ${authToken?.substring(0, 20)}...\n`);

  // Test getBlogs API (simulating admin blogs list)
  console.log('📋 Testing getBlogs API (admin list)...');

  const blogsResponse = await fetch('http://localhost:7004/api/blogs?page=1&limit=10', {
    headers: {
      'Authorization': `Bearer ${authToken}`
    }
  });

  console.log(`Blogs API status: ${blogsResponse.status}`);

  if (blogsResponse.ok) {
    const blogsData = await blogsResponse.json();
    console.log('✅ Blogs API working!');
    console.log(`Response structure:`, Object.keys(blogsData));

    if (blogsData.success && blogsData.data) {
      console.log(`Total blogs: ${blogsData.data.length || 'unknown'}`);
      console.log(`Sample blog:`, blogsData.data[0] ? {
        id: blogsData.data[0].id,
        title: blogsData.data[0].title,
        status: blogsData.data[0].status
      } : 'No blogs');

      // Check pagination meta
      if (blogsData.meta) {
        console.log(`Pagination:`, {
          page: blogsData.meta.page,
          limit: blogsData.meta.limit,
          total: blogsData.meta.total,
          totalPages: blogsData.meta.totalPages
        });
      } else {
        console.log('❌ Missing pagination meta');
      }
    } else {
      console.log('❌ Invalid API response structure');
      console.log('Raw response:', blogsData);
    }
  } else {
    const errorText = await blogsResponse.text();
    console.log('❌ Blogs API failed:', errorText);
  }

  console.log('\n📋 Admin Blogs Fix Summary:');
  console.log('✅ Fixed response structure handling in AdminBlogsClient');
  console.log('✅ Changed from data.items to response.data');
  console.log('✅ Changed from data.pagination to response.meta');
  console.log('✅ Added debug logging to verify response structure');

  console.log('\n🎯 Expected UI Behavior:');
  console.log('1. Admin blogs list should now show blogs instead of "No data available"');
  console.log('2. Pagination should work correctly');
  console.log('3. Filtering and search should function properly');
}

testAdminBlogsFix().catch(console.error);
