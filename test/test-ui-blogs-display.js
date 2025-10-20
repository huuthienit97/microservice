// Test UI blogs display issue
const fetch = require('node-fetch');

async function testUIBlogsDisplay() {
  console.log('🚀 Testing UI Blogs Display...\n');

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

  // Test blog service getBlogs call (simulating UI)
  console.log('📋 Testing blogService.getBlogs() call (simulating UI)...');

  const blogsResponse = await fetch('http://localhost:7004/api/blogs?page=1&limit=10', {
    headers: {
      'Authorization': `Bearer ${authToken}`
    }
  });

  console.log(`API status: ${blogsResponse.status}`);

  if (blogsResponse.ok) {
    const apiResponse = await blogsResponse.json();
    console.log('API response structure:', Object.keys(apiResponse));
    console.log('API success:', apiResponse.success);
    console.log('API data type:', typeof apiResponse.data);
    console.log('API data length:', Array.isArray(apiResponse.data) ? apiResponse.data.length : 'not array');
    console.log('API meta:', apiResponse.meta);

    if (apiResponse.success && Array.isArray(apiResponse.data)) {
      console.log('✅ API returns valid blog array');

      // Simulate UI state update
      const blogs = apiResponse.data || [];
      const pagination = {
        page: apiResponse.meta?.page || 1,
        limit: apiResponse.meta?.limit || 10,
        total: apiResponse.meta?.total || 0,
        totalPages: apiResponse.meta?.totalPages || 0,
        hasNext: apiResponse.meta?.hasNext || false,
        hasPrev: apiResponse.meta?.hasPrev || false,
      };

      console.log('\n🎯 Simulated UI State:');
      console.log('blogs.length:', blogs.length);
      console.log('blogs[0]:', blogs[0] ? {
        id: blogs[0].id,
        title: blogs[0].title,
        status: blogs[0].status
      } : 'No blogs');
      console.log('pagination:', pagination);
      console.log('Should show blogs:', blogs.length > 0);

      if (blogs.length === 0) {
        console.log('❌ UI would show "No data available"');
        console.log('Possible causes:');
        console.log('1. API returns empty array');
        console.log('2. Response parsing error');
        console.log('3. State update timing issue');
        console.log('4. Authentication issue');
      } else {
        console.log('✅ UI should display blog list');
      }
    } else {
      console.log('❌ API response invalid');
    }
  } else {
    const errorText = await blogsResponse.text();
    console.log('❌ API call failed:', errorText);
  }

  console.log('\n📋 UI Debug Instructions:');
  console.log('1. Open http://localhost:3001/en/admin/blogs');
  console.log('2. Go to Blog List tab');
  console.log('3. Open browser console (F12)');
  console.log('4. Look for "Setting blogs state:" log');
  console.log('5. Check if blogs.length > 0');
  console.log('6. If empty, click "Refresh Blogs" button');
}

testUIBlogsDisplay().catch(console.error);
