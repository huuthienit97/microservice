const fetch = require('node-fetch');

// Test blog creation with authentication
async function testCreateBlogAuth() {
  console.log('🚀 Testing Blog Creation with Authentication...\n');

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
  console.log(`Token: ${authToken?.substring(0, 20)}...\n`);

  // Get categories for blog creation
  console.log('📂 Getting categories...');
  const categoriesResponse = await fetch('http://localhost:7004/api/categories/public/tree');
  const categoriesData = await categoriesResponse.json();
  const firstCategoryId = categoriesData.data?.[0]?.id;

  console.log(`Using category: ${firstCategoryId}\n`);

  // Create blog data
  const blogData = {
    title: 'Test Blog from Admin Create - ' + new Date().toISOString(),
    content: '<p>This is a test blog created from admin create page.</p>',
    excerpt: 'Testing blog creation from admin interface',
    categoryId: firstCategoryId,
    status: 'DRAFT',
    visibility: 'PRIVATE',
    metaTitle: '',
    metaDescription: '',
    metaKeywords: [],
    isFeatured: false,
    isPinned: false,
    scheduledAt: '',
  };

  console.log('📝 Creating blog...');
  const createResponse = await fetch('http://localhost:7004/api/blogs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    },
    body: JSON.stringify(blogData)
  });

  console.log(`Create response status: ${createResponse.status}`);

  if (createResponse.ok) {
    const result = await createResponse.json();
    console.log('✅ Blog created successfully!');
    console.log(`Blog ID: ${result.data?.id}`);

    // Clean up - delete the test blog
    const deleteResponse = await fetch(`http://localhost:7004/api/blogs/${result.data?.id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (deleteResponse.ok) {
      console.log('✅ Test blog deleted');
    }
  } else {
    const errorText = await createResponse.text();
    console.log('❌ Blog creation failed:', errorText);
  }
}

testCreateBlogAuth().catch(console.error);
