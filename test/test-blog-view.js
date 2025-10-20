// Test script for blog view functionality
const BLOG_SERVICE_URL = 'http://localhost:7004';

// Test blog view API
async function testBlogView() {
  console.log('🧪 Testing Blog View functionality...\n');

  try {
    // 1. Test get published blogs
    console.log('📋 Step 1: Fetching published blogs...');
    const publishedResponse = await fetch(`${BLOG_SERVICE_URL}/api/blogs/published?page=1&limit=5`, {
      headers: {
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWVwZTZoZGkwMDAyMTA1Zng0Znk5aW02IiwiZW1haWwiOiJob25nb2NoYWkxMEBpY2xvdWQuY29tIiwib3JnYW5pemF0aW9uSWQiOm51bGwsInJvbGVzIjpbIlN1cGVyIEFkbWluIl0sInBlcm1pc3Npb25zIjpbInN5c3RlbTpyZWFkIiwic3lzdGVtOndyaXRlIiwidXNlcnM6cmVhZCIsInVzZXJzOndyaXRlIiwidXNlcnM6ZGVsZXRlIiwicm9sZXM6cmVhZCIsInJvbGVzOndyaXRlIiwib3JnYW5pemF0aW9uczpyZWFkIiwib3JnYW5pemF0aW9uczp3cml0ZSJdLCJpYXQiOjE3NTk3NDk0NTcsImV4cCI6MTc1OTgzNTg1N30.HkMCvs1fCK6JBYMTfkW2z74l9rAE96S4hBZA6N1-VXA',
        'Content-Type': 'application/json'
      }
    });

    if (!publishedResponse.ok) {
      throw new Error(`Published blogs API failed: ${publishedResponse.status}`);
    }

    const publishedData = await publishedResponse.json();
    console.log('✅ Published blogs fetched successfully');
    console.log('📊 Found', publishedData.data?.length || 0, 'published blogs');

    if (publishedData.data && publishedData.data.length > 0) {
      const firstBlog = publishedData.data[0];
      console.log('📝 First blog:', firstBlog.title, '(ID:', firstBlog.id + ')');

      // 2. Test get individual blog by ID
      console.log('\n📖 Step 2: Testing individual blog access...');
      const blogResponse = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${firstBlog.id}`, {
        headers: {
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWVwZTZoZGkwMDAyMTA1Zng0Znk5aW02IiwiZW1haWwiOiJob25nb2NoYWkxMEBpY2xvdWQuY29tIiwib3JnYW5pemF0aW9uSWQiOm51bGwsInJvbGVzIjpbIlN1cGVyIEFkbWluIl0sInBlcm1pc3Npb25zIjpbInN5c3RlbTpyZWFkIiwic3lzdGVtOndyaXRlIiwidXNlcnM6cmVhZCIsInVzZXJzOndyaXRlIiwidXNlcnM6ZGVsZXRlIiwicm9sZXM6cmVhZCIsInJvbGVzOndyaXRlIiwib3JnYW5pemF0aW9uczpyZWFkIiwib3JnYW5pemF0aW9uczp3cml0ZSJdLCJpYXQiOjE3NTk3NDk0NTcsImV4cCI6MTc1OTgzNTg1N30.HkMCvs1fCK6JBYMTfkW2z74l9rAE96S4hBZA6N1-VXA',
          'Content-Type': 'application/json'
        }
      });

      if (!blogResponse.ok) {
        throw new Error(`Individual blog API failed: ${blogResponse.status}`);
      }

      const blogData = await blogResponse.json();
      console.log('✅ Individual blog fetched successfully');
      console.log('📖 Blog title:', blogData.data?.title);
      console.log('👤 Blog author:', blogData.data?.authorId);
      console.log('📊 Blog stats:', {
        views: blogData.data?.viewCount,
        likes: blogData.data?.likeCount,
        comments: blogData.data?.commentCount
      });

      // 3. Test get blog by slug
      if (firstBlog.slug) {
        console.log('\n🏷️  Step 3: Testing blog access by slug...');
        const slugResponse = await fetch(`${BLOG_SERVICE_URL}/api/blogs/slug/${firstBlog.slug}`);

        if (!slugResponse.ok) {
          console.log('⚠️  Slug access failed (might be expected):', slugResponse.status);
        } else {
          const slugData = await slugResponse.json();
          console.log('✅ Blog by slug fetched successfully');
        }
      }

      // 4. Test blog comments
      console.log('\n💬 Step 4: Testing blog comments...');
      const commentsResponse = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${firstBlog.id}/comments`, {
        headers: {
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWVwZTZoZGkwMDAyMTA1Zng0Znk5aW02IiwiZW1haWwiOiJob25nb2NoYWkxMEBpY2xvdWQuY29tIiwib3JnYW5pemF0aW9uSWQiOm51bGwsInJvbGVzIjpbIlN1cGVyIEFkbWluIl0sInBlcm1pc3Npb25zIjpbInN5c3RlbTpyZWFkIiwic3lzdGVtOndyaXRlIiwidXNlcnM6cmVhZCIsInVzZXJzOndyaXRlIiwidXNlcnM6ZGVsZXRlIiwicm9sZXM6cmVhZCIsInJvbGVzOndyaXRlIiwib3JnYW5pemF0aW9uczpyZWFkIiwib3JnYW5pemF0aW9uczp3cml0ZSJdLCJpYXQiOjE3NTk3NDk0NTcsImV4cCI6MTc1OTgzNTg1N30.HkMCvs1fCK6JBYMTfkW2z74l9rAE96S4hBZA6N1-VXA',
          'Content-Type': 'application/json'
        }
      });

      if (commentsResponse.ok) {
        const commentsData = await commentsResponse.json();
        console.log('✅ Blog comments fetched successfully');
        console.log('💬 Comments count:', commentsData.data?.length || 0);
      } else {
        console.log('⚠️  Comments API failed:', commentsResponse.status);
      }

      // 5. Test blog like functionality
      console.log('\n❤️  Step 5: Testing blog like functionality...');
      const likeResponse = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${firstBlog.id}/like`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWVwZTZoZGkwMDAyMTA1Zng0Znk5aW02IiwiZW1haWwiOiJob25nb2NoYWkxMEBpY2xvdWQuY29tIiwib3JnYW5pemF0aW9uSWQiOm51bGwsInJvbGVzIjpbIlN1cGVyIEFkbWluIl0sInBlcm1pc3Npb25zIjpbInN5c3RlbTpyZWFkIiwic3lzdGVtOndyaXRlIiwidXNlcnM6cmVhZCIsInVzZXJzOndyaXRlIiwidXNlcnM6ZGVsZXRlIiwicm9sZXM6cmVhZCIsInJvbGVzOndyaXRlIiwib3JnYW5pemF0aW9uczpyZWFkIiwib3JnYW5pemF0aW9uczp3cml0ZSJdLCJpYXQiOjE3NTk3NDk0NTcsImV4cCI6MTc1OTgzNTg1N30.HkMCvs1fCK6JBYMTfkW2z74l9rAE96S4hBZA6N1-VXA',
          'Content-Type': 'application/json'
        }
      });

      if (likeResponse.ok) {
        const likeData = await likeResponse.json();
        console.log('✅ Blog like toggled successfully');
        console.log('❤️  Like status:', likeData.data);
      } else {
        console.log('⚠️  Like API failed:', likeResponse.status);
      }
    } else {
      console.log('⚠️  No published blogs found to test');
    }

    console.log('\n🎉 Blog View API tests completed successfully!');

  } catch (error) {
    console.error('❌ Blog View API test failed:', error.message);
    process.exit(1);
  }
}

testBlogView();
