const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Generate a CUID-like string (25 characters, alphanumeric, lowercase)
function generateCuid() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 25; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

async function createSubmission() {
  console.log('📝 Creating submission...');

  try {
    const submission = await prisma.submission.create({
      data: {
        id: generateCuid(),
        challengeId: 'cmgd8tjsi0001vsc6c5233qwp',
        participantId: 'cmgd8uhli0003vsc6zd19h9qi',
        roundId: 'cmgd8w75t0005vsc6x22lee7g',
        title: 'Amazing Design Solution - Test Submission',
        description: 'This is my amazing design solution for the challenge. It showcases innovative thinking and creative problem solving.',
        submissionData: {
          designConcept: 'Innovative mobile app interface',
          toolsUsed: ['Figma', 'Adobe XD'],
          inspiration: 'Clean and minimal design trends'
        },
        status: 'APPROVED',
        submittedAt: new Date(),
        isPublic: true,
        likeCount: 0,
        commentCount: 0
      }
    });

    console.log('✅ Submission created:', submission.id);

    // Create some test comments
    console.log('\n💬 Creating test comments...');
    const comment1 = await prisma.submissionComment.create({
      data: {
        id: generateCuid(),
        submissionId: submission.id,
        userId: 'cmepe6hdi0002105fx4fy9im6',
        content: 'This is an amazing submission! The design is really creative and well thought out.',
        moderationStatus: 'APPROVED'
      }
    });

    const comment2 = await prisma.submissionComment.create({
      data: {
        id: generateCuid(),
        submissionId: submission.id,
        userId: 'cmepe6hdi0002105fx4fy9im6',
        content: 'Great work on the technical implementation. The code quality looks excellent!',
        moderationStatus: 'APPROVED'
      }
    });

    console.log('✅ Comments created');

    // Create some test likes
    console.log('\n👍 Creating test likes...');
    await prisma.submissionReaction.create({
      data: {
        id: generateCuid(),
        submissionId: submission.id,
        userId: 'user-like-1',
        reactionType: 'LIKE'
      }
    });

    await prisma.submissionReaction.create({
      data: {
        id: generateCuid(),
        submissionId: submission.id,
        userId: 'user-like-2',
        reactionType: 'LIKE'
      }
    });

    console.log('✅ Likes created');

    // Update like and comment counts
    await prisma.submission.update({
      where: { id: submission.id },
      data: {
        likeCount: 2,
        commentCount: 2
      }
    });

    console.log('✅ Counts updated');

    console.log('\n🎉 Test submission created successfully!');
    console.log('Submission ID:', submission.id);
    console.log('Comment IDs:', comment1.id, comment2.id);

    console.log('\n🚀 Test URLs:');
    console.log(`Submission: http://localhost:3001/challenges/cmgd8tjsi0001vsc6c5233qwp/submissions/${submission.id}`);

  } catch (error) {
    console.error('❌ Error creating submission:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createSubmission();
