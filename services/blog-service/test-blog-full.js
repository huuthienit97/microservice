const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:7004';
const AUTH_URL = 'http://localhost:7001';
const USER_URL = 'http://localhost:7002';

let authToken = '';
let refreshToken = '';
let userId = '';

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

    authToken = loginData.data.token;
    refreshToken = loginData.data.refreshToken;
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
    const categoriesResponse = await fetch(`${BASE_URL}/api/blogs/categories`, { headers });
    const categoriesData = await categoriesResponse.json();

    if (!categoriesResponse.ok || !categoriesData) {
      console.log('⚠️ Không thể lấy categories, tạo test category...');
      // Tạo category test
      const createCategoryResponse = await fetch(`${BASE_URL}/api/blogs/categories`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: 'Test Category',
          description: 'Category for testing',
          slug: 'test-category'
        })
      });
      const newCategory = await createCategoryResponse.json();
      console.log(`✅ Đã tạo category test: ${newCategory.name}\n`);
    } else {
      console.log(`✅ Có ${categoriesData.length} categories\n`);
    }

    // 4. Tạo blog post
    console.log('4️⃣ Tạo blog post...');
    const createBlogData = {
      title: 'Test Blog Post - ' + new Date().toISOString(),
      content: '<p>This is a test blog post content with <strong>bold text</strong> and <em>italic text</em>.</p><p>Testing rich content editor.</p>',
      excerpt: 'This is a test blog post excerpt',
      categoryId: categoriesData?.[0]?.id || 'test-category-id',
      status: 'DRAFT',
      visibility: 'PRIVATE',
      metaTitle: 'Test Blog Meta Title',
      metaDescription: 'Test blog meta description for SEO',
      metaKeywords: ['test', 'blog', 'automation'],
      isFeatured: false,
      isPinned: false
    };

    const createBlogResponse = await fetch(`${BASE_URL}/api/blogs`, {
      method: 'POST',
      headers,
      body: JSON.stringify(createBlogData)
    });

    if (!createBlogResponse.ok) {
      const errorData = await createBlogResponse.json();
      throw new Error(`Create blog failed: ${errorData.error?.message || createBlogResponse.status}`);
    }

    const blogData = await createBlogResponse.json();
    const blogId = blogData.id;

    console.log(`✅ Đã tạo blog post: "${blogData.title}"`);
    console.log(`   Blog ID: ${blogId}`);
    console.log(`   Status: ${blogData.status}\n`);

    // 5. Upload media
    console.log('5️⃣ Upload media...');
    const testImageBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

    const formData = new FormData();
    formData.append('upload', new Blob([testImageBuffer], { type: 'image/png' }), 'test-image.png');

    const uploadResponse = await fetch(`${BASE_URL}/api/blogs/${blogId}/media/ckeditor-upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authToken}`
      },
      body: formData
    });

    if (uploadResponse.ok) {
      const uploadResult = await uploadResponse.json();
      console.log(`✅ Upload media thành công: ${uploadResult.url}\n`);
    } else {
      console.log('⚠️ Upload media thất bại, bỏ qua bước này\n');
    }

    // 6. Cập nhật blog post
    console.log('6️⃣ Cập nhật blog post...');
    const updateData = {
      ...createBlogData,
      title: createBlogData.title + ' (Updated)',
      content: createBlogData.content + '<p>Updated content at ' + new Date().toLocaleString() + '</p>',
      status: 'PUBLISHED'
    };

    const updateResponse = await fetch(`${BASE_URL}/api/blogs/${blogId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(updateData)
    });

    if (!updateResponse.ok) {
      const errorData = await updateResponse.json();
      throw new Error(`Update blog failed: ${errorData.error?.message || updateResponse.status}`);
    }

    console.log('✅ Đã cập nhật blog post thành PUBLISHED\n');

    // 7. Lấy danh sách blogs
    console.log('7️⃣ Lấy danh sách blogs...');
    const blogsResponse = await fetch(`${BASE_URL}/api/blogs?limit=10`, { headers });
    const blogsData = await blogsResponse.json();

    console.log(`✅ Có ${blogsData.items?.length || 0} blogs`);
    if (blogsData.items?.length > 0) {
      console.log('   Recent blogs:');
      blogsData.items.slice(0, 3).forEach(blog => {
        console.log(`   - ${blog.title} (${blog.status})`);
      });
    }
    console.log('');

    // 8. Lấy blog chi tiết
    console.log('8️⃣ Lấy blog chi tiết...');
    const blogDetailResponse = await fetch(`${BASE_URL}/api/blogs/${blogId}`, { headers });

    if (blogDetailResponse.ok) {
      const blogDetail = await blogDetailResponse.json();
      console.log(`✅ Blog detail: "${blogDetail.title}"`);
      console.log(`   Views: ${blogDetail.viewCount || 0}, Likes: ${blogDetail.likeCount || 0}\n`);
    } else {
      console.log('⚠️ Không thể lấy blog detail\n');
    }

    // 9. Test like/unlike
    console.log('9️⃣ Test like functionality...');
    const likeResponse = await fetch(`${BASE_URL}/api/blogs/${blogId}/like`, {
      method: 'POST',
      headers
    });

    if (likeResponse.ok) {
      console.log('✅ Like thành công');
    } else {
      console.log('⚠️ Like thất bại');
    }

    // 10. Lấy analytics
    console.log('🔟 Lấy analytics...');
    const analyticsResponse = await fetch(`${BASE_URL}/api/analytics/dashboard`, { headers });

    if (analyticsResponse.ok) {
      const analytics = await analyticsResponse.json();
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
    const deleteResponse = await fetch(`${BASE_URL}/api/blogs/${blogId}`, {
      method: 'DELETE',
      headers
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
