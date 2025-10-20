/**
 * Script để kiểm tra submissions trong database
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || 'postgresql://neondb_owner:your-password@your-host/neondb'
    }
  }
});

async function checkSubmissions() {
  try {
    console.log('🔍 Checking submissions in database...\n');

    // Count total submissions
    const totalSubmissions = await prisma.submission.count();
    console.log(`📊 Total submissions: ${totalSubmissions}`);

    if (totalSubmissions > 0) {
      // Get first few submissions
      const submissions = await prisma.submission.findMany({
        take: 5,
        include: {
          participant: {
            select: {
              id: true,
              userId: true
            }
          },
          round: {
            select: {
              id: true,
              name: true,
              status: true
            }
          }
        }
      });

      console.log('\n📋 Recent submissions:');
      submissions.forEach((sub, index) => {
        console.log(`${index + 1}. ID: ${sub.id}`);
        console.log(`   Title: ${sub.title}`);
        console.log(`   Status: ${sub.status}`);
        console.log(`   Is Public: ${sub.isPublic}`);
        console.log(`   Likes: ${sub.likeCount}, Comments: ${sub.commentCount}`);
        console.log(`   Round: ${sub.round?.name || 'N/A'} (${sub.round?.status || 'N/A'})`);
        console.log('');
      });
    } else {
      console.log('❌ No submissions found in database');
      console.log('\n💡 You need to create some submissions first to test the comment/like features');
    }

    // Check comments table
    const totalComments = await prisma.submissionComment?.count?.() || 0;
    console.log(`💬 Total comments: ${totalComments}`);

    // Check reactions table
    const totalReactions = await prisma.submissionReaction?.count?.() || 0;
    console.log(`👍 Total reactions: ${totalReactions}`);

  } catch (error) {
    console.error('❌ Error checking database:', error.message);
    console.log('\n💡 Make sure:');
    console.log('1. Database is running');
    console.log('2. DATABASE_URL environment variable is set');
    console.log('3. Prisma schema is up to date');
  } finally {
    await prisma.$disconnect();
  }
}

checkSubmissions().catch(console.error);
