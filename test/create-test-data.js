/**
 * Script để tạo test data cho comment/like testing
 */

const CHALLENGE_SERVICE_URL = 'http://localhost:7011';

async function createTestData() {
  console.log('🔧 Creating test data for comment/like testing...\n');

  // Test JWT token - bạn cần thay bằng token thật từ frontend
  const TEST_TOKEN = process.env.JWT_TOKEN || 'your-jwt-token-here';

  if (TEST_TOKEN === 'your-jwt-token-here') {
    console.log('❌ Please set JWT_TOKEN environment variable with a valid token');
    console.log('💡 Get token from browser dev tools after logging in to http://localhost:3001');
    return;
  }

  try {
    // Step 1: Create a test challenge if not exists
    console.log('📝 Step 1: Checking/creating test challenge...');
    const challengeData = {
      title: "Test Challenge for Comment/Like",
      description: "A test challenge to verify comment and like functionality",
      shortDescription: "Test challenge",
      categoryId: "test-category",
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days from now
      maxParticipants: 100,
      isPublic: true,
      status: "ACTIVE"
    };

    const challengeResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(challengeData)
    });

    let challengeId;
    if (challengeResponse.ok) {
      const challengeResult = await challengeResponse.json();
      if (challengeResult.success) {
        challengeId = challengeResult.data.id;
        console.log(`✅ Created challenge: ${challengeId}`);
      }
    } else {
      // Try to find existing challenge
      const listResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges`);
      if (listResponse.ok) {
        const listResult = await listResponse.json();
        if (listResult.success && listResult.data.challenges.length > 0) {
          challengeId = listResult.data.challenges[0].id;
          console.log(`📋 Using existing challenge: ${challengeId}`);
        }
      }
    }

    if (!challengeId) {
      console.log('❌ Could not create or find challenge');
      return;
    }

    // Step 2: Create a round for the challenge
    console.log('\n🎯 Step 2: Creating test round...');
    const roundData = {
      name: "Test Round 1",
      roundNumber: 1,
      description: "First round for testing",
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
      maxSubmissions: 10,
      judgingCriteria: [
        { name: "Creativity", maxScore: 25 },
        { name: "Technical", maxScore: 25 },
        { name: "Presentation", maxScore: 25 },
        { name: "Innovation", maxScore: 25 }
      ],
      status: "ACTIVE"
    };

    const roundResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/rounds`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(roundData)
    });

    let roundId;
    if (roundResponse.ok) {
      const roundResult = await roundResponse.json();
      if (roundResult.success) {
        roundId = roundResult.data.id;
        console.log(`✅ Created round: ${roundId}`);
      }
    }

    // Step 3: Create a test submission
    console.log('\n📄 Step 3: Creating test submission...');
    const submissionData = {
      participantId: "test-participant-id", // You'll need a real participant ID
      title: "Test Submission for Comment/Like",
      description: "This is a test submission to verify comment and like functionality works correctly.",
      submissionData: {
        content: "Amazing design solution with innovative approach!",
        tools: ["Figma", "React", "TypeScript"],
        files: [] // Add file URLs if needed
      }
    };

    if (roundId) {
      submissionData.roundId = roundId;
    }

    const submissionResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/submissions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(submissionData)
    });

    let submissionId;
    if (submissionResponse.ok) {
      const submissionResult = await submissionResponse.json();
      if (submissionResult.success) {
        submissionId = submissionResult.data.id;
        console.log(`✅ Created submission: ${submissionId}`);
      }
    } else {
      console.log('❌ Failed to create submission:', await submissionResponse.text());
    }

    // Step 4: Approve the submission (admin only)
    if (submissionId) {
      console.log('\n✅ Step 4: Approving submission for public access...');
      const approveResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/${submissionId}/review`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${TEST_TOKEN}`, // Need admin token
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: 'APPROVED',
          moderationNotes: 'Approved for testing comment/like features'
        })
      });

      if (approveResponse.ok) {
        console.log('✅ Submission approved and made public');
      } else {
        console.log('❌ Failed to approve submission (need admin token):', await approveResponse.text());
      }
    }

    console.log('\n🎉 Test data creation completed!');
    console.log('\n📋 Next steps:');
    console.log('1. Go to http://localhost:3001');
    console.log('2. Navigate to the challenge page');
    console.log('3. You should now see the test submission');
    console.log('4. Click on submission to open detail modal');
    console.log('5. Try commenting and liking!');

  } catch (error) {
    console.error('❌ Error creating test data:', error.message);
  }
}

// Run the script
createTestData().catch(console.error);
