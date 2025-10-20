/**
 * Script để setup test data trực tiếp vào database
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function setupTestData() {
  try {
    console.log('🔧 Setting up test data for comment/like testing...\n');

    // Create test user (simulate from auth service)
    console.log('👤 Creating test user...');
    const testUserId = 'test-user-' + Date.now();

    // Create test challenge
    console.log('📝 Creating test challenge...');
    const challenge = await prisma.challenge.create({
      data: {
        id: 'test-challenge-' + Date.now(),
        title: 'Test Challenge - Comment & Like Demo',
        description: 'A test challenge to demonstrate comment and like functionality',
        shortDescription: 'Test challenge for comment/like features',
        categoryId: 'test-category',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        maxParticipants: 100,
        isPublic: true,
        status: 'ACTIVE',
        createdBy: testUserId
      }
    });
    console.log(`✅ Created challenge: ${challenge.id}`);

    // Create test round
    console.log('🎯 Creating test round...');
    const round = await prisma.round.create({
      data: {
        id: 'test-round-' + Date.now(),
        challengeId: challenge.id,
        name: 'Round 1 - Main Competition',
        roundNumber: 1,
        description: 'First round for testing submissions',
        startDate: new Date(),
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        maxSubmissions: 5,
        judgingCriteria: {
          create: [
            { name: 'Creativity', maxScore: 25, description: 'How creative is the solution' },
            { name: 'Technical Skills', maxScore: 25, description: 'Technical implementation quality' },
            { name: 'Presentation', maxScore: 25, description: 'How well presented' },
            { name: 'Innovation', maxScore: 25, description: 'Level of innovation' }
          ]
        },
        status: 'ACTIVE'
      }
    });
    console.log(`✅ Created round: ${round.id}`);

    // Create test participant
    console.log('🎭 Creating test participant...');
    const participant = await prisma.participant.create({
      data: {
        id: 'test-participant-' + Date.now(),
        challengeId: challenge.id,
        userId: testUserId,
        registrationDate: new Date(),
        submissionStatus: 'QUALIFIED',
        status: 'ACTIVE'
      }
    });
    console.log(`✅ Created participant: ${participant.id}`);

    // Create test submission
    console.log('📄 Creating test submission...');
    const submission = await prisma.submission.create({
      data: {
        id: 'test-submission-' + Date.now(),
        challengeId: challenge.id,
        participantId: participant.id,
        roundId: round.id,
        title: 'Amazing Design Solution - Test Submission',
        description: 'This is a test submission to demonstrate the comment and like functionality. Users can interact with this submission by adding comments and liking it.',
        submissionData: {
          content: 'A revolutionary design that combines modern aesthetics with functional excellence. Built using cutting-edge technologies and user-centered design principles.',
          tools: ['Figma', 'Adobe XD', 'React', 'TypeScript'],
          approach: 'User-centered design with iterative prototyping',
          challenges: 'Overcoming technical constraints while maintaining design integrity'
        },
        status: 'APPROVED', // Make it approved so it's public
        isPublic: true, // This is key for interactions
        submittedAt: new Date(),
        likeCount: 0,
        commentCount: 0
      }
    });
    console.log(`✅ Created submission: ${submission.id}`);

    // Create a few test comments
    console.log('💬 Creating test comments...');
    const comments = [
      {
        id: 'test-comment-1-' + Date.now(),
        submissionId: submission.id,
        userId: testUserId,
        content: 'This is an amazing submission! The design is really creative and well thought out.',
        moderationStatus: 'APPROVED'
      },
      {
        id: 'test-comment-2-' + Date.now(),
        submissionId: submission.id,
        userId: testUserId,
        content: 'Great work on the technical implementation. The code quality looks excellent!',
        moderationStatus: 'APPROVED'
      },
      {
        id: 'test-comment-3-' + Date.now(),
        submissionId: submission.id,
        userId: testUserId,
        content: 'Love the innovative approach. This could really make a difference in the industry.',
        moderationStatus: 'APPROVED'
      }
    ];

    for (const commentData of comments) {
      await prisma.submissionComment.create({
        data: {
          ...commentData,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      });
    }
    console.log(`✅ Created ${comments.length} test comments`);

    // Update comment count on submission
    await prisma.submission.update({
      where: { id: submission.id },
      data: { commentCount: comments.length }
    });

    // Create some test likes on submission
    console.log('👍 Creating test likes...');
    const likeUsers = ['user-1', 'user-2', 'user-3', 'user-4', 'user-5'];
    for (const userId of likeUsers) {
      await prisma.submissionReaction.create({
        data: {
          id: 'like-' + userId + '-' + Date.now(),
          submissionId: submission.id,
          userId: userId,
          reactionType: 'LIKE',
          createdAt: new Date()
        }
      });
    }
    console.log(`✅ Created ${likeUsers.length} test likes`);

    // Update like count
    await prisma.submission.update({
      where: { id: submission.id },
      data: { likeCount: likeUsers.length }
    });

    // Create some likes on comments
    console.log('❤️ Creating comment likes...');
    for (let i = 0; i < comments.length; i++) {
      const commentLikes = Math.floor(Math.random() * 5) + 1; // 1-5 likes per comment
      for (let j = 0; j < commentLikes; j++) {
        await prisma.commentLike.create({
          data: {
            id: `comment-like-${i}-${j}-${Date.now()}`,
            commentId: comments[i].id,
            userId: `comment-liker-${j}`,
            createdAt: new Date()
          }
        });
      }
    }
    console.log('✅ Created comment likes');

    console.log('\n🎉 Test data setup completed!');
    console.log('\n📋 Test Data Summary:');
    console.log(`Challenge ID: ${challenge.id}`);
    console.log(`Round ID: ${round.id}`);
    console.log(`Submission ID: ${submission.id}`);
    console.log(`Likes: ${likeUsers.length}`);
    console.log(`Comments: ${comments.length}`);

    console.log('\n🚀 Next steps:');
    console.log('1. Go to http://localhost:3001');
    console.log('2. Login with any account');
    console.log('3. Navigate to challenges page');
    console.log('4. Find the test challenge and view submissions');
    console.log('5. Click on the test submission to open detail modal');
    console.log('6. Try commenting and liking!');

  } catch (error) {
    console.error('❌ Error setting up test data:', error);
    console.error('Error details:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the setup
setupTestData().catch(console.error);
