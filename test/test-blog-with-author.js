#!/usr/bin/env node

/**
 * Test Blog API with Author Information
 * Verifies that published blogs now include author details from user-service
 */

const axios = require('axios');

const BLOG_SERVICE_URL = 'http://localhost:7004';

/**
 * Test published blogs endpoint
 */
async function testPublishedBlogs() {
  try {
    console.log('📰 Testing published blogs with author info...');
    
    const response = await axios.get(`${BLOG_SERVICE_URL}/api/blogs/published`, {
      params: {
        page: 1,
        limit: 12
      }
    });

    if (!response.data.success) {
      throw new Error('API returned unsuccessful response');
    }

    console.log(`✅ Retrieved ${response.data.data.length} published blogs`);
    console.log(`📊 Total: ${response.data.meta.total}, Page: ${response.data.meta.page}/${response.data.meta.totalPages}`);

    // Check each blog for author information
    response.data.data.forEach((blog, index) => {
      console.log(`\n${index + 1}. Blog: "${blog.title}"`);
      console.log(`   - Slug: ${blog.slug}`);
      console.log(`   - Author ID: ${blog.authorId}`);
      console.log(`   - Category: ${blog.category?.name || 'N/A'}`);
      console.log(`   - Published: ${blog.publishedAt}`);
      console.log(`   - Views: ${blog.viewCount}, Likes: ${blog.likeCount}, Comments: ${blog.commentCount}`);
      
      // Check author information
      if (blog.author) {
        console.log(`   - 👤 Author Info:`);
        console.log(`      • Name: ${blog.author.firstName || ''} ${blog.author.lastName || ''}`);
        console.log(`      • Display Name: ${blog.author.displayName || 'N/A'}`);
        console.log(`      • Avatar: ${blog.author.avatarUrl || 'N/A'}`);
        console.log(`      • Bio: ${blog.author.bio ? blog.author.bio.substring(0, 50) + '...' : 'N/A'}`);
        console.log(`      • Organization: ${blog.author.organizationId || 'N/A'}`);
        console.log(`   ✅ Author information is present!`);
      } else {
        console.log(`   ⚠️  WARNING: Author information is missing!`);
      }
    });

    return response.data;
  } catch (error) {
    console.error('❌ Published blogs test failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Test featured blogs endpoint
 */
async function testFeaturedBlogs() {
  try {
    console.log('\n⭐ Testing featured blogs with author info...');
    
    const response = await axios.get(`${BLOG_SERVICE_URL}/api/blogs/featured`, {
      params: {
        page: 1,
        limit: 6
      }
    });

    if (!response.data.success) {
      throw new Error('API returned unsuccessful response');
    }

    console.log(`✅ Retrieved ${response.data.data.length} featured blogs`);

    // Check if author info is present
    const blogsWithAuthor = response.data.data.filter(blog => blog.author);
    const blogsWithoutAuthor = response.data.data.filter(blog => !blog.author);

    console.log(`   - With author info: ${blogsWithAuthor.length}`);
    console.log(`   - Without author info: ${blogsWithoutAuthor.length}`);

    if (blogsWithoutAuthor.length > 0) {
      console.log(`   ⚠️  Some blogs are missing author info`);
    } else {
      console.log(`   ✅ All blogs have author information!`);
    }

    return response.data;
  } catch (error) {
    console.error('❌ Featured blogs test failed:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Test blog by slug endpoint
 */
async function testBlogBySlug(slug) {
  try {
    console.log(`\n📄 Testing blog by slug: ${slug}...`);
    
    const response = await axios.get(`${BLOG_SERVICE_URL}/api/blogs/slug/${slug}`);

    if (!response.data.success) {
      throw new Error('API returned unsuccessful response');
    }

    const blog = response.data.data;
    console.log(`✅ Retrieved blog: "${blog.title}"`);
    console.log(`   - Author ID: ${blog.authorId}`);
    
    if (blog.author) {
      console.log(`   - 👤 Author: ${blog.author.displayName || `${blog.author.firstName} ${blog.author.lastName}`}`);
      console.log(`   ✅ Author information is present!`);
    } else {
      console.log(`   ⚠️  WARNING: Author information is missing!`);
    }

    return response.data;
  } catch (error) {
    if (error.response?.status === 404) {
      console.log(`   ⚠️  Blog not found (this is OK if blog doesn't exist)`);
    } else {
      console.error('❌ Blog by slug test failed:', error.response?.data || error.message);
      throw error;
    }
  }
}

/**
 * Compare old vs new response structure
 */
function compareResponses(oldBlog, newBlog) {
  console.log('\n🔍 Comparing Response Structures:');
  console.log('─'.repeat(60));
  
  console.log('OLD RESPONSE (without author):');
  console.log('  {');
  console.log('    "id": "...",');
  console.log('    "title": "...",');
  console.log('    "authorId": "cmepe6hdi0002105fx4fy9im6",');
  console.log('    "category": { ... },');
  console.log('    "tags": [],');
  console.log('    "... other fields"');
  console.log('  }');
  
  console.log('\nNEW RESPONSE (with author):');
  console.log('  {');
  console.log('    "id": "...",');
  console.log('    "title": "...",');
  console.log('    "authorId": "cmepe6hdi0002105fx4fy9im6",');
  console.log('    "author": {');
  console.log('      "id": "...",');
  console.log('      "userId": "cmepe6hdi0002105fx4fy9im6",');
  console.log('      "firstName": "Hai",');
  console.log('      "lastName": "Ho",');
  console.log('      "displayName": "Hai Ho",');
  console.log('      "avatarUrl": "https://...",');
  console.log('      "bio": "...",');
  console.log('      "organizationId": "..."');
  console.log('    },');
  console.log('    "category": { ... },');
  console.log('    "tags": [],');
  console.log('    "... other fields"');
  console.log('  }');
  console.log('─'.repeat(60));
}

/**
 * Main test function
 */
async function main() {
  try {
    console.log('='.repeat(60));
    console.log('🧪 BLOG API WITH AUTHOR INFORMATION TEST');
    console.log('='.repeat(60));

    // 1. Test published blogs
    const publishedResult = await testPublishedBlogs();

    // 2. Test featured blogs
    await testFeaturedBlogs();

    // 3. Test blog by slug if we have a slug
    if (publishedResult.data.length > 0) {
      const firstBlog = publishedResult.data[0];
      await testBlogBySlug(firstBlog.slug);
    }

    // 4. Show comparison
    compareResponses();

    // 5. Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(60));
    
    const totalBlogs = publishedResult.data.length;
    const blogsWithAuthor = publishedResult.data.filter(b => b.author).length;
    const successRate = totalBlogs > 0 ? ((blogsWithAuthor / totalBlogs) * 100).toFixed(2) : 0;

    console.log(`Total blogs tested: ${totalBlogs}`);
    console.log(`Blogs with author info: ${blogsWithAuthor}`);
    console.log(`Success rate: ${successRate}%`);

    if (successRate === '100.00') {
      console.log('\n✅ ALL TESTS PASSED - Author enrichment is working perfectly!');
    } else if (successRate > 0) {
      console.log('\n⚠️  PARTIAL SUCCESS - Some blogs have author info, some don\'t');
    } else {
      console.log('\n❌ TESTS FAILED - No author information found in blogs');
    }

    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n' + '='.repeat(60));
    console.error('❌ TEST FAILED');
    console.error('='.repeat(60));
    console.error(error);
    process.exit(1);
  }
}

// Run tests
main();

