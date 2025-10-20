const fetch = require('node-fetch');
const FormData = require('form-data');

// Test featured image upload functionality
async function testFeaturedImageUpload() {
  console.log('🚀 Testing Featured Image Upload...\n');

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
  console.log('Login response structure:', Object.keys(loginData));
  console.log('Login data.data:', loginData.data ? Object.keys(loginData.data) : 'no data');
  console.log('Login tokens:', loginData.data?.tokens ? Object.keys(loginData.data.tokens) : 'no tokens');

  const authToken = loginData.data?.tokens?.accessToken || loginData.data?.token || loginData.token;
  const userId = loginData.data?.user?.id || loginData.user?.id;

  console.log('Using token:', authToken?.substring(0, 20) + '...');

  console.log(`✅ Logged in as: ${userId}`);

  // Use hardcoded category ID from database check
  const firstCategoryId = 'cmgeqra6g0001h6d814lseukb';
  console.log(`📂 Using category ID: ${firstCategoryId}`);

  // Create a simple blog first to test featured image upload
  console.log('\n📝 Creating a test blog...');

  const blogData = {
    title: 'Test Blog for Featured Image - ' + new Date().toISOString(),
    content: '<p>This is a test blog for featured image upload.</p>',
    excerpt: 'Testing featured image upload functionality',
    categoryId: firstCategoryId || '',
    status: 'DRAFT',
    visibility: 'PRIVATE',
    metaTitle: '',
    metaDescription: '',
    metaKeywords: [],
    isFeatured: false,
    isPinned: false,
    scheduledAt: '',
  };

  const createBlogResponse = await fetch('http://localhost:7004/api/blogs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    },
    body: JSON.stringify(blogData)
  });

  if (!createBlogResponse.ok) {
    console.log('❌ Failed to create blog');
    return;
  }

  const blogResult = await createBlogResponse.json();
  const blogId = blogResult.data?.id;

  console.log(`✅ Blog created: ${blogId}`);

  // Now test featured image upload
  console.log('\n🖼️ Testing Featured Image Upload...');

  // Create a simple PNG file buffer
  const testImageBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

  const formData = new FormData();
  formData.append('file', testImageBuffer, 'featured-test-image.png');
  formData.append('folderPath', 'blog-featured-images');
  formData.append('metadata', JSON.stringify({
    uploadedBy: userId,
    service: 'blog-admin-create',
    blogId: blogId,
    uploadedAt: new Date().toISOString(),
    type: 'featured-image'
  }));
  formData.append('generateThumbnails', 'true');

  const uploadResponse = await fetch('http://localhost:7003/api/files/upload', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${authToken}`,
      ...formData.getHeaders()
    },
    body: formData
  });

  console.log(`Upload response status: ${uploadResponse.status}`);

  const responseText = await uploadResponse.text();
  console.log('Upload response:', responseText);

  if (uploadResponse.ok) {
    const uploadResult = JSON.parse(responseText);
    if (uploadResult.success) {
      console.log('✅ Featured image upload successful!');
      console.log(`File ID: ${uploadResult.data.id}`);
      console.log(`File URL: ${uploadResult.data.url || uploadResult.data.originalUrl}`);
    } else {
      console.log('❌ Upload failed with success=false');
    }
  } else {
    console.log('❌ Upload failed with HTTP error');
  }

  // Clean up - delete the test blog
  console.log('\n🧹 Cleaning up test blog...');
  const deleteResponse = await fetch(`http://localhost:7004/api/blogs/${blogId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${authToken}`
    }
  });

  if (deleteResponse.ok) {
    console.log('✅ Test blog deleted');
  } else {
    console.log('⚠️ Failed to delete test blog');
  }
}

testFeaturedImageUpload().catch(console.error);
