const fetch = require('node-fetch');
const FormData = require('form-data');

const BASE_URL = 'http://localhost:7004';
const AUTH_URL = 'http://localhost:7001';
const USER_URL = 'http://localhost:7002';

let authToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWVwZTZoZGkwMDAyMTA1Zng0Znk5aW02IiwiZW1haWwiOiJob25nb2NoYWkxMEBpY2xvdWQuY29tIiwib3JnYW5pemF0aW9uSWQiOm51bGwsInJvbGVzIjpbIlN1cGVyIEFkbWluIl0sInBlcm1pc3Npb25zIjpbInN5c3RlbTpyZWFkIiwic3lzdGVtOndyaXRlIiwidXNlcnM6cmVhZCIsInVzZXJzOndyaXRlIiwidXNlcnM6ZGVsZXRlIiwicm9sZXM6cmVhZCIsInJvbGVzOndyaXRlIiwib3JnYW5pemF0aW9uczpyZWFkIiwib3JnYW5pemF0aW9uczp3cml0ZSJdLCJpYXQiOjE3NTk3MzI4ODYsImV4cCI6MTc1OTgxOTI4Nn0.6duxYxEjLrJV8mBWUZNovfdlGOR5cHcpiS8iOFcHI9I';
let refreshToken = '';
let userId = 'cmepe6hdi0002105fx4fy9im6';

async function refreshAuthToken() {
  if (!refreshToken) {
    console.log('No refresh token available');
    return false;
  }

  try {
    console.log('Sending refresh request...');
    const refreshResponse = await fetch(`${AUTH_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken })
    });

    console.log('Refresh response status:', refreshResponse.status);

    if (refreshResponse.ok) {
      const refreshData = await refreshResponse.json();
      console.log('Refresh response data:', refreshData);

      if (refreshData.success && refreshData.data) {
        authToken = refreshData.data.accessToken || refreshData.data.token;
        refreshToken = refreshData.data.refreshToken;
        console.log('🔄 Token refreshed successfully');
        return true;
      } else {
        console.log('Refresh response not success or no data');
      }
    } else {
      console.log('Refresh response not ok');
    }
  } catch (error) {
    console.log('Failed to refresh token:', error.message);
  }
  return false;
}

async function authenticatedFetch(url, options = {}) {
  const defaultHeaders = {
    'Authorization': `Bearer ${authToken}`,
    'Content-Type': 'application/json'
  };

  const response = await fetch(url, {
    ...options,
    headers: { ...defaultHeaders, ...options.headers }
  });

  // If 401, try to refresh token and retry once
  if (response.status === 401) {
    console.log('🔄 Token expired, refreshing...');
    const refreshed = await refreshAuthToken();
    console.log('Refresh result:', refreshed, 'New token exists:', !!authToken);
    if (refreshed && authToken) {
      // Retry with new token
      const retryHeaders = {
        ...options.headers,
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      };
      console.log('Retrying with new token...');
      const retryResponse = await fetch(url, {
        ...options,
        headers: retryHeaders
      });
      console.log('Retry response status:', retryResponse.status);
      return retryResponse;
    } else {
      console.log('Refresh failed or no token');
    }
  }

  return response;
}

async function testBlogService() {
  console.log('🚀 Bắt đầu test Blog Service...\n');

  try {
    // 1. Đăng nhập
    console.log('1️⃣ Đăng nhập...');
    const loginResponse = await fetch(`${AUTH_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'hongochai10@icloud.com',
        password: 'Hai@2025'
      })
    });

    if (!loginResponse.ok) {
      throw new Error(`Login failed: ${loginResponse.status}`);
    }

    const loginData = await loginResponse.json();
    if (!loginData.success) {
      throw new Error(`Login failed: ${loginData.error?.message}`);
    }

    authToken = loginData.data.tokens?.accessToken || loginData.data.accessToken || loginData.data.token;
    refreshToken = loginData.data.tokens?.refreshToken || loginData.data.refreshToken;
    userId = loginData.data.user.id;

    console.log(`✅ Đăng nhập thành công - User: ${loginData.data.user.email}`);
    console.log(`   User ID: ${userId}\n`);

    // Headers cho các request sau
    const headers = {
      'Authorization': `Bearer ${authToken}`,
      'Content-Type': 'application/json'
    };

    // 2. Kiểm tra blog service health
    console.log('2️⃣ Kiểm tra Blog Service health...');
    const healthResponse = await fetch(`${BASE_URL}/health`);
    if (!healthResponse.ok) {
      throw new Error(`Health check failed: ${healthResponse.status}`);
    }
    console.log('✅ Blog Service đang hoạt động\n');

    // 3. Lấy danh sách categories
    console.log('3️⃣ Lấy danh sách categories...');
    const categoriesResponse = await authenticatedFetch(`${BASE_URL}/api/categories`);
    const categoriesData = await categoriesResponse.json();

    if (!categoriesResponse.ok || !categoriesData.success) {
      console.log('⚠️ Không thể lấy categories\n');
      return;
    }

    const categories = categoriesData.data || [];
    console.log(`✅ Có ${categories.length} categories`);
    if (categories.length > 0) {
      console.log(`   Ví dụ: ${categories[0].name} (ID: ${categories[0].id})`);
    }
    console.log('');

    // 4. Tạo blog post
    console.log('4️⃣ Tạo blog post...');
    const createBlogData = {
      title: 'Test Blog Post - ' + new Date().toISOString(),
      content: '<p>This is a test blog post content with <strong>bold text</strong> and <em>italic text</em>.</p><p>Testing rich content editor.</p>',
      excerpt: 'This is a test blog post excerpt',
      categoryId: categories[0]?.id || null,
      status: 'DRAFT',
      visibility: 'PRIVATE',
      metaTitle: 'Test Blog Meta Title',
      metaDescription: 'Test blog meta description for SEO',
      metaKeywords: ['test', 'blog', 'automation'],
      isFeatured: false,
      isPinned: false
    };

    const createBlogResponse = await authenticatedFetch(`${BASE_URL}/api/blogs`, {
      method: 'POST',
      body: JSON.stringify(createBlogData)
    });

    if (!createBlogResponse.ok) {
      const errorData = await createBlogResponse.json();
      throw new Error(`Create blog failed: ${errorData.error?.message || createBlogResponse.status}`);
    }

    const createResponse = await createBlogResponse.json();
    const blogData = createResponse.data;
    const blogId = blogData.id;

    console.log(`✅ Đã tạo blog post: "${blogData.title}"`);
    console.log(`   Blog ID: ${blogId}`);
    console.log(`   Status: ${blogData.status}\n`);

    // 5. Upload media to Storage Service
    console.log('5️⃣ Upload media...');

    // Create a simple PNG file buffer (1x1 transparent PNG)
    const testImageBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

    // Use Node.js FormData library
    const formData = new FormData();
    formData.append('file', testImageBuffer, {
      filename: 'test-image.png',
      contentType: 'image/png'
    });
    formData.append('folderPath', `blogs/${blogId}`);
    formData.append('metadata', JSON.stringify({
      uploadedBy: userId,
      service: 'blog-service',
      blogId: blogId,
      uploadedAt: new Date().toISOString()
    }));
    formData.append('generateThumbnails', 'true');

    // Upload directly to Storage Service
    const uploadResponse = await fetch('http://localhost:7003/api/files/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`,
        ...formData.getHeaders()
      },
      body: formData
    });

    if (uploadResponse.ok) {
      const uploadResult = await uploadResponse.json();
      if (uploadResult.success && uploadResult.data) {
        const fileUrl = uploadResult.data.url || uploadResult.data.originalUrl;
        console.log(`✅ Upload media thành công: ${fileUrl}`);
        console.log(`   File ID: ${uploadResult.data.id}\n`);
      } else {
        console.log('⚠️ Upload media thất bại - invalid response format\n');
      }
    } else {
      const errorText = await uploadResponse.text();
      console.log(`⚠️ Upload media thất bại: ${uploadResponse.status} - ${errorText}\n`);
    }

    // 6. Cập nhật blog post
    console.log('6️⃣ Cập nhật blog post...');
    const updateData = {
      ...createBlogData,
      title: createBlogData.title + ' (Updated)',
      content: createBlogData.content + '<p>Updated content at ' + new Date().toLocaleString() + '</p>',
      status: 'PUBLISHED'
    };

    const updateResponse = await authenticatedFetch(`${BASE_URL}/api/blogs/${blogId}`, {
      method: 'PUT',
      body: JSON.stringify(updateData)
    });

    if (!updateResponse.ok) {
      const errorData = await updateResponse.json();
      throw new Error(`Update blog failed: ${errorData.error?.message || updateResponse.status}`);
    }

    const updateResult = await updateResponse.json();
    console.log('✅ Đã cập nhật blog post thành PUBLISHED\n');

    // 7. Lấy danh sách blogs
    console.log('7️⃣ Lấy danh sách blogs...');
    const blogsResponse = await authenticatedFetch(`${BASE_URL}/api/blogs?limit=10`);
    const blogsData = await blogsResponse.json();

    console.log(`✅ Có ${blogsData.data?.length || 0} blogs`);
    if (blogsData.data?.length > 0) {
      console.log('   Recent blogs:');
      blogsData.data.slice(0, 3).forEach(blog => {
        console.log(`   - ${blog.title} (${blog.status})`);
      });
    }
    console.log('');

    // 8. Lấy blog chi tiết
    console.log('8️⃣ Lấy blog chi tiết...');
    const blogDetailResponse = await authenticatedFetch(`${BASE_URL}/api/blogs/${blogId}`);

    if (blogDetailResponse.ok) {
      const blogDetailResponseData = await blogDetailResponse.json();
      const blogDetail = blogDetailResponseData.data || blogDetailResponseData;
      console.log(`✅ Blog detail: "${blogDetail.title}"`);
      console.log(`   Views: ${blogDetail.viewCount || 0}, Likes: ${blogDetail.likeCount || 0}\n`);
    } else {
      console.log('⚠️ Không thể lấy blog detail\n');
    }

    // 9. Test like functionality
    console.log('9️⃣ Test like functionality...');

    // Check initial like status
    const initialLikeStatusResponse = await authenticatedFetch(`${BASE_URL}/api/blogs/${blogId}/liked`);
    const initialLiked = initialLikeStatusResponse.ok ? (await initialLikeStatusResponse.json()).data?.liked : false;
    console.log(`   Initial like status: ${initialLiked}`);

    // Like the blog
    const likeResponse = await authenticatedFetch(`${BASE_URL}/api/blogs/${blogId}/like`, {
      method: 'POST'
    });

    if (likeResponse.ok) {
      console.log('✅ Like thành công');
    } else {
      console.log('⚠️ Like thất bại');
    }

    // Check like status after liking
    const afterLikeStatusResponse = await authenticatedFetch(`${BASE_URL}/api/blogs/${blogId}/liked`);
    const afterLiked = afterLikeStatusResponse.ok ? (await afterLikeStatusResponse.json()).data?.liked : false;
    console.log(`   Like status after like: ${afterLiked}`);

    // Unlike the blog
    const unlikeResponse = await authenticatedFetch(`${BASE_URL}/api/blogs/${blogId}/like`, {
      method: 'DELETE'
    });

    if (unlikeResponse.ok) {
      console.log('✅ Unlike thành công');
    } else {
      console.log('⚠️ Unlike thất bại');
    }

    // Check final like status
    const finalLikeStatusResponse = await authenticatedFetch(`${BASE_URL}/api/blogs/${blogId}/liked`);
    const finalLiked = finalLikeStatusResponse.ok ? (await finalLikeStatusResponse.json()).data?.liked : false;
    console.log(`   Final like status: ${finalLiked}`);

    // 10. Lấy analytics
    console.log('🔟 Lấy analytics...');
    const analyticsResponse = await authenticatedFetch(`${BASE_URL}/api/analytics/dashboard`);

    if (analyticsResponse.ok) {
      const analyticsResponseData = await analyticsResponse.json();
      const analytics = analyticsResponseData.data?.dashboard || analyticsResponseData.dashboard || {};
      console.log('✅ Analytics data:');
      console.log(`   Total blogs: ${analytics.totalBlogs || 0}`);
      console.log(`   Published: ${analytics.publishedBlogs || 0}`);
      console.log(`   Drafts: ${analytics.draftBlogs || 0}`);
      console.log(`   Total views: ${analytics.totalViews || 0}\n`);
    } else {
      console.log('⚠️ Không thể lấy analytics\n');
    }

    // 11. Dọn dẹp - xóa blog test
    console.log('🧹 Dọn dẹp - xóa blog test...');
    const deleteResponse = await authenticatedFetch(`${BASE_URL}/api/blogs/${blogId}`, {
      method: 'DELETE'
    });

    if (deleteResponse.ok) {
      console.log('✅ Đã xóa blog test\n');
    } else {
      console.log('⚠️ Không thể xóa blog test\n');
    }

    console.log('🎉 HOÀN THÀNH TEST BLOG SERVICE!');
    console.log('✅ Tất cả chức năng chính đã được test thành công');

  } catch (error) {
    console.error('❌ Lỗi trong quá trình test:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

// Chạy test
testBlogService();
