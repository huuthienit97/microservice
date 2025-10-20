/**
 * Script đơn giản để tạo test data sau khi database reset
 */

const CHALLENGE_SERVICE_URL = 'http://localhost:7011';

async function createTestData() {
  console.log('🔧 Creating test data after database reset...\n');

  // Token từ user login
  const token = process.env.TEST_TOKEN || 'your-token-here';

  if (token === 'your-token-here') {
    console.log('❌ Set TEST_TOKEN environment variable');
    return;
  }

  try {
    // Step 1: Create challenge
    console.log('📝 Creating challenge...');
    const now = new Date();
    const challengeData = {
      title: "Test Challenge - Comment & Like Demo",
      description: "Test challenge for comment and like functionality",
      shortDescription: "Test challenge for comment/like features",
      categoryId: "design",
      difficultyLevel: 3,
      maxParticipants: 100,
      minParticipants: 1,
      entryFee: 0.00,
      isFreeContest: true,
      registrationStartDate: now.toISOString(),
      registrationEndDate: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString(),
      submissionStartDate: now.toISOString(),
      submissionEndDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      evaluationEndDate: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      announcementDate: new Date(now.getTime() + 21 * 24 * 60 * 60 * 1000).toISOString(),
      submissionRequirements: {
        maxFileSize: 10,
        allowedFormats: ["pdf", "jpg", "png"],
        description: "Submit your design files"
      },
      judgingCriteria: [
        { name: "Creativity", weight: 25, description: "How creative is the solution" },
        { name: "Technical Skills", weight: 25, description: "Technical implementation quality" },
        { name: "Presentation", weight: 25, description: "How well presented" },
        { name: "Innovation", weight: 25, description: "Level of innovation" }
      ],
      rulesAndGuidelines: "Follow all submission guidelines. No plagiarism allowed.",
      totalPrizePool: 1000.00,
      status: "ACTIVE",
      visibility: "PUBLIC"
    };

    const challengeResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(challengeData)
    });

    if (!challengeResponse.ok) {
      const error = await challengeResponse.json();
      console.log('❌ Challenge creation failed:', error);
      return;
    }

    const challengeResult = await challengeResponse.json();
    const challengeId = challengeResult.data.id;
    console.log('✅ Challenge created:', challengeId);

    // Step 2: Create round
    console.log('\n🎯 Creating round...');
    const roundData = {
      name: "Round 1",
      roundNumber: 1,
      description: "Main competition round",
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      maxSubmissions: 5,
      judgingCriteria: [
        { name: 'Creativity', maxScore: 25 },
        { name: 'Technical', maxScore: 25 },
        { name: 'Presentation', maxScore: 25 },
        { name: 'Innovation', maxScore: 25 }
      ],
      status: "ACTIVE"
    };

    const roundResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/rounds`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(roundData)
    });

    if (!roundResponse.ok) {
      const error = await roundResponse.json();
      console.log('❌ Round creation failed:', error);
      return;
    }

    const roundResult = await roundResponse.json();
    const roundId = roundResult.data.id;
    console.log('✅ Round created:', roundId);

    // Step 3: Register as participant
    console.log('\n🎭 Registering as participant...');
    const participantData = {
      userId: "cmepe6hdi0002105fx4fy9im6", // From token
      motivation: "Testing comment and like functionality"
    };

    const participantResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/participants`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(participantData)
    });

    let participantId;
    if (participantResponse.ok) {
      const participantResult = await participantResponse.json();
      participantId = participantResult.data.id;
      console.log('✅ Participant registered:', participantId);
    } else {
      const error = await participantResponse.json();
      console.log('❌ Participant registration failed:', error);
      // Try to get existing participant
      const listResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/participants`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (listResponse.ok) {
        const listResult = await listResponse.json();
        if (listResult.data.participants && listResult.data.participants.length > 0) {
          participantId = listResult.data.participants[0].id;
          console.log('📋 Using existing participant:', participantId);
        }
      }
    }

    if (!participantId) {
      console.log('❌ Could not get participant ID');
      return;
    }

    // Step 4: Create submission
    console.log('\n📄 Creating submission...');
    const submissionData = {
      participantId: participantId,
      roundId: roundId,
      title: "Test Submission - Comment & Like Demo",
      description: "This is a test submission to demonstrate comment and like functionality",
      submissionData: {
        content: "Amazing design solution with innovative features!",
        tools: ["Figma", "React"],
        approach: "User-centered design"
      }
    };

    const submissionResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/submissions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(submissionData)
    });

    if (!submissionResponse.ok) {
      const error = await submissionResponse.json();
      console.log('❌ Submission creation failed:', error);
      return;
    }

    const submissionResult = await submissionResponse.json();
    const submissionId = submissionResult.data.id;
    console.log('✅ Submission created:', submissionId);

    // Step 5: Approve submission
    console.log('\n✅ Approving submission...');
    const approveResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/${submissionId}/review`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        status: 'APPROVED',
        moderationNotes: 'Approved for testing'
      })
    });

    if (approveResponse.ok) {
      console.log('✅ Submission approved and made public');
    } else {
      const error = await approveResponse.json();
      console.log('❌ Submission approval failed:', error);
    }

    console.log('\n🎉 Test data created successfully!');
    console.log('\n📋 Test Data:');
    console.log(`Challenge ID: ${challengeId}`);
    console.log(`Round ID: ${roundId}`);
    console.log(`Participant ID: ${participantId}`);
    console.log(`Submission ID: ${submissionId}`);

    console.log('\n🚀 Now you can test comment and like functionality!');
    console.log('Go to http://localhost:3001 and navigate to the challenge submissions.');

  } catch (error) {
    console.error('❌ Error creating test data:', error.message);
  }
}

// Run the script
createTestData().catch(console.error);
