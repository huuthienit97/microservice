const { PrismaClient } = require('../services/blog-service/prisma/generated/client');

async function checkBlogs() {
  const prisma = new PrismaClient();

  try {
    console.log('🔍 Checking blogs in database...\n');

    // Count all blogs
    const totalBlogs = await prisma.blog.count();
    console.log(`📊 Total blogs in database: ${totalBlogs}`);

    if (totalBlogs > 0) {
      // Get all blogs
      const blogs = await prisma.blog.findMany({
        select: {
          id: true,
          title: true,
          status: true,
          visibility: true,
          authorId: true,
          createdAt: true
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: 5
      });

      console.log('\n📝 Recent blogs:');
      blogs.forEach(blog => {
        console.log(`  - ${blog.title}`);
        console.log(`    ID: ${blog.id}`);
        console.log(`    Status: ${blog.status}`);
        console.log(`    Visibility: ${blog.visibility}`);
        console.log(`    Author: ${blog.authorId}`);
        console.log(`    Created: ${blog.createdAt}`);
        console.log('');
      });
    } else {
      console.log('❌ No blogs found in database');
    }

    // Check specific blog ID from test
    const testBlogId = 'cmgerjyoz0003qplc92sg90i6';
    const specificBlog = await prisma.blog.findUnique({
      where: { id: testBlogId },
      select: {
        id: true,
        title: true,
        status: true,
        visibility: true,
        authorId: true,
        createdAt: true
      }
    });

    if (specificBlog) {
      console.log(`🔍 Specific blog (${testBlogId}):`);
      console.log(`  - Title: ${specificBlog.title}`);
      console.log(`  - Status: ${specificBlog.status}`);
      console.log(`  - Visibility: ${specificBlog.visibility}`);
      console.log(`  - Author: ${specificBlog.authorId}`);
    } else {
      console.log(`❌ Blog with ID ${testBlogId} not found`);
    }

  } catch (error) {
    console.error('❌ Error checking database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkBlogs();
