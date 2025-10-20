const fetch = require('node-fetch');

// Test categories API call
async function testCategoriesAPI() {
  console.log('🚀 Testing Categories API Call...\n');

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
  const userId = loginData.data?.user?.id || loginData.user?.id;

  console.log(`✅ Logged in as: ${userId}`);
  console.log(`Using token: ${authToken?.substring(0, 20)}...\n`);

  // Test categories API
  console.log('📂 Testing categories API...');
  const categoriesResponse = await fetch('http://localhost:7004/api/categories', {
    headers: {
      'Authorization': `Bearer ${authToken}`
    }
  });

  console.log(`Categories response status: ${categoriesResponse.status}`);

  if (categoriesResponse.ok) {
    const categoriesData = await categoriesResponse.json();
    console.log('✅ Categories API working!');
    console.log(`Total categories: ${categoriesData.data?.length || 0}`);
  } else {
    const errorText = await categoriesResponse.text();
    console.log('❌ Categories API failed:', errorText);
  }

  // Test with blog service API
  console.log('\n📝 Testing blog service API...');
  const blogResponse = await fetch('http://localhost:7004/api/blogs/categories', {
    headers: {
      'Authorization': `Bearer ${authToken}`
    }
  });

  console.log(`Blog categories response status: ${blogResponse.status}`);

  if (blogResponse.ok) {
    const blogData = await blogResponse.json();
    console.log('✅ Blog categories API working!');
    console.log(`Total categories: ${blogData.data?.length || 0}`);
  } else {
    const errorText = await blogResponse.text();
    console.log('❌ Blog categories API failed:', errorText);
  }
}

testCategoriesAPI().catch(console.error);
