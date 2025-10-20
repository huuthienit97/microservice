/**
 * Script tạo test data trực tiếp vào database
 */

const { PrismaClient } = require('./services/eggymon-challenge-service/node_modules/@prisma/client');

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

async function createTestDataInDB() {
  console.log('🔧 Creating test data directly in database...\n');

  try {
    // Create category first
    console.log('📂 Creating category...');
    const category = await prisma.challengeCategory.create({
      data: {
        id: generateCuid(),
        name: 'Design',
        description: 'Design challenges',
        sortOrder: 1,
        isActive: true
      }
    });
    console.log('✅ Category created:', category.id);

    // Create challenge
    console.log('📝 Creating challenge...');
    const challenge = await prisma.challenge.create({
      data: {
        id: generateCuid(),
        title: 'Test Challenge - Comment & Like Demo',
        description: 'Test challenge for comment and like functionality',
        shortDescription: 'Test challenge for comment/like features',
        categoryId: category.id,
        difficultyLevel: 3,
        maxParticipants: 100,
        minParticipants: 1,
        entryFee: 0.00,
        isFreeContest: true,
        registrationStartDate: new Date(),
        registrationEndDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        submissionStartDate: new Date(),
        submissionEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        evaluationEndDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        announcementDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
        submissionRequirements: {
          maxFileSize: 10,
          allowedFormats: ['pdf', 'jpg', 'png'],
          description: 'Submit your design files'
        },
        judgingCriteria: [
          { name: 'Creativity', weight: 25, description: 'How creative is the solution' },
          { name: 'Technical Skills', weight: 25, description: 'Technical implementation quality' },
          { name: 'Presentation', weight: 25, description: 'How well presented' },
          { name: 'Innovation', weight: 25, description: 'Level of innovation' }
        ],
        rulesAndGuidelines: 'Follow all submission guidelines. No plagiarism allowed.',
        totalPrizePool: 1000.00,
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        createdBy: 'cmepe6hdi0002105fx4fy9im6'
      }
    });
    console.log('✅ Challenge created:', challenge.id);

    // Skip round creation for simplicity - create submission without round

    // Create participant
    console.log('\n🎭 Creating participant...');
    const participant = await prisma.participant.create({
      data: {
        id: generateCuid(),
        challengeId: challenge.id,
        userId: 'cmepe6hdi0002105fx4fy9im6', // User ID from token
        registrationDate: new Date()
        // submissionStatus: 'QUALIFIED', // Skip for simplicity
        // status: 'ACTIVE' // Field doesn't exist
      }
    });
    console.log('✅ Participant created:', participant.id);

    // Create submission
    console.log('\n📄 Creating submission...');
    const submission = await prisma.submission.create({
      data: {
        id: generateCuid(),
        challengeId: challenge.id,
        participantId: participant.id,
        // roundId: round.id, // Skip round for simplicity
        title: 'Amazing Design Solution - Test Submission',
        description: 'This is a test submission to demonstrate the comment and like functionality. Users can interact with this submission by adding comments and liking it.',
        submissionData: {
          content: 'A revolutionary design that combines modern aesthetics with functional excellence. Built using cutting-edge technologies and user-centered design principles.',
          tools: ['Figma', 'Adobe XD', 'React', 'TypeScript'],
          approach: 'User-centered design with iterative prototyping',
          challenges: 'Overcoming technical constraints while maintaining design integrity'
        },
        status: 'APPROVED',
        isPublic: true,
        submittedAt: new Date(),
        likeCount: 0,
        commentCount: 0
      }
    });
    console.log('✅ Submission created:', submission.id);

    // Create test comments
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

    // Update comment count
    await prisma.submission.update({
      where: { id: submission.id },
      data: { commentCount: 2 }
    });

    // Create test likes
    console.log('\n👍 Creating test likes...');
    const like1 = await prisma.submissionReaction.create({
      data: {
        id: generateCuid(),
        submissionId: submission.id,
        userId: 'user-like-1',
        reactionType: 'LIKE'
      }
    });

    const like2 = await prisma.submissionReaction.create({
      data: {
        id: generateCuid(),
        submissionId: submission.id,
        userId: 'user-like-2',
        reactionType: 'LIKE'
      }
    });

    console.log('✅ Likes created');

    // Update like count
    await prisma.submission.update({
      where: { id: submission.id },
      data: { likeCount: 2 }
    });

    console.log('\n🎉 Test data created successfully!');
    console.log('\n📋 Test Data Summary:');
    console.log(`Challenge ID: ${challenge.id}`);
    console.log(`Participant ID: ${participant.id}`);
    console.log(`Submission ID: ${submission.id}`);
    console.log(`Likes: 2`);
    console.log(`Comments: 2`);
    console.log(`\n🚀 Test URLs:`);
    console.log(`Challenge: http://localhost:3001/challenges/${challenge.id}`);
    console.log(`Submissions: http://localhost:3001/challenges/${challenge.id}/submissions`);

    console.log('\n🚀 Now you can test comment and like functionality!');
    console.log('Go to http://localhost:3001 and find the test challenge.');

    // Verify data was created
    console.log('\n🔍 Verifying created data...');

    const comments = await prisma.submissionComment.findMany({
      where: { submissionId: submission.id }
    });
    console.log(`Comments found: ${comments.length}`);

    const likes = await prisma.submissionReaction.findMany({
      where: { submissionId: submission.id }
    });
    console.log(`Likes found: ${likes.length}`);

    const submissionData = await prisma.submission.findUnique({
      where: { id: submission.id },
      select: { likeCount: true, commentCount: true }
    });
    console.log(`Submission likeCount: ${submissionData?.likeCount}, commentCount: ${submissionData?.commentCount}`);

  } catch (error) {
    console.error('❌ Error creating test data:', error);
    console.error('Error details:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
createTestDataInDB().catch(console.error);
