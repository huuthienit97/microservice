const { PrismaClient } = require('./services/eggymon-challenge-service/node_modules/@prisma/client');

const prisma = new PrismaClient();

async function checkData() {
  try {
    const comments = await prisma.submissionComment.findMany();
    console.log(`Total comments: ${comments.length}`);

    const likes = await prisma.submissionReaction.findMany();
    console.log(`Total likes: ${likes.length}`);

    const submissions = await prisma.submission.findMany({
      select: { id: true, likeCount: true, commentCount: true, title: true }
    });
    console.log('Submissions:', submissions);

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkData();
