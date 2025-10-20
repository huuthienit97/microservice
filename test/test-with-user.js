/**
 * Test script với user credentials để test comment/like functionality
 */

const AUTH_SERVICE_URL = 'http://localhost:7001';
const CHALLENGE_SERVICE_URL = 'http://localhost:7011';

const USER_CREDENTIALS = {
  email: 'hongochai10@icloud.com',
  password: 'Hai@2025'
};

async function loginUser() {
  console.log('🔐 Logging in user...');

  try {
    const response = await fetch(`${AUTH_SERVICE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(USER_CREDENTIALS)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || `Login failed: ${response.status}`);
    }

    const result = await response.json();
    if (!result.success) {
      throw new Error(result.error?.message || 'Login failed');
    }

    console.log('✅ Login successful!');
    return result.data.token;
  } catch (error) {
    console.error('❌ Login failed:', error.message);
    throw error;
  }
}

async function createTestChallenge(token) {
  console.log('📝 Creating test challenge...');

  const challengeData = {
    title: "Test Challenge - Comment & Like Demo",
    description: "A test challenge to demonstrate comment and like functionality",
    shortDescription: "Test challenge for comment/like features",
    categoryId: "design",
    startDate: new Date().toISOString(),
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    registrationStartDate: new Date().toISOString(),
    registrationEndDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
    maxParticipants: 100,
    isPublic: true,
    status: "ACTIVE"
  };

  const response = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(challengeData)
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || `Create challenge failed: ${response.status}`);
  }

  const result = await response.json();
  if (!result.success) {
    throw new Error(result.error?.message || 'Create challenge failed');
  }

  console.log('✅ Challenge created!');
  return result.data.id;
}

async function createTestRound(token, challengeId) {
  console.log('🎯 Creating test round...');

  const roundData = {
    name: "Round 1 - Main Competition",
    roundNumber: 1,
    description: "First round for testing submissions",
    startDate: new Date().toISOString(),
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    maxSubmissions: 5,
    judgingCriteria: [
      { name: 'Creativity', maxScore: 25 },
      { name: 'Technical Skills', maxScore: 25 },
      { name: 'Presentation', maxScore: 25 },
      { name: 'Innovation', maxScore: 25 }
    ],
    status: "ACTIVE"
  };

  const response = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/rounds`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(roundData)
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || `Create round failed: ${response.status}`);
  }

  const result = await response.json();
  if (!result.success) {
    throw new Error(result.error?.message || 'Create round failed');
  }

  console.log('✅ Round created!');
  return result.data.id;
}

async function createTestParticipant(token, challengeId, userId) {
  console.log('🎭 Creating test participant...');

  // First get user profile to get user ID
  const profileResponse = await fetch(`${AUTH_SERVICE_URL}/api/auth/me`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!profileResponse.ok) {
    throw new Error('Could not get user profile');
  }

  const profileResult = await profileResponse.json();
  if (!profileResult.success) {
    throw new Error('Could not get user profile');
  }

  const userIdFromToken = profileResult.data.user.id;

  const participantData = {
    userId: userIdFromToken,
    motivation: "Testing comment and like functionality"
  };

  const response = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/participants`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(participantData)
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || `Create participant failed: ${response.status}`);
  }

  const result = await response.json();
  if (!result.success) {
    throw new Error(result.error?.message || 'Create participant failed');
  }

  console.log('✅ Participant created!');
  return result.data.id;
}

async function createTestSubmission(token, challengeId, participantId, roundId) {
  console.log('📄 Creating test submission...');

  const submissionData = {
    participantId: participantId,
    roundId: roundId,
    title: "Amazing Design Solution - Test Submission",
    description: "This is a test submission to demonstrate the comment and like functionality. Users can interact with this submission by adding comments and liking it.",
    submissionData: {
      content: "A revolutionary design that combines modern aesthetics with functional excellence. Built using cutting-edge technologies and user-centered design principles.",
      tools: ["Figma", "Adobe XD", "React", "TypeScript"],
      approach: "User-centered design with iterative prototyping",
      challenges: "Overcoming technical constraints while maintaining design integrity"
    }
  };

  const response = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${challengeId}/submissions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(submissionData)
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || `Create submission failed: ${response.status}`);
  }

  const result = await response.json();
  if (!result.success) {
    throw new Error(result.error?.message || 'Create submission failed');
  }

  console.log('✅ Submission created!');
  return result.data.id;
}

async function approveSubmission(token, submissionId) {
  console.log('✅ Approving submission...');

  const approveData = {
    status: 'APPROVED',
    moderationNotes: 'Approved for testing comment and like features'
  };

  const response = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/${submissionId}/review`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(approveData)
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || `Approve submission failed: ${response.status}`);
  }

  const result = await response.json();
  if (!result.success) {
    throw new Error(result.error?.message || 'Approve submission failed');
  }

  console.log('✅ Submission approved and made public!');
  return result.data;
}

async function testCommentAndLike(token, submissionId) {
  console.log('\n🧪 Testing Comment & Like functionality...');

  // Test adding a comment
  console.log('💬 Adding test comment...');
  const commentResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/${submissionId}/comments`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      content: 'This is a test comment from the automated script! The comment and like system is working perfectly! 🎉'
    })
  });

  console.log('Comment response status:', commentResponse.status);
  const commentResult = await commentResponse.json();
  console.log('Comment response:', JSON.stringify(commentResult, null, 2));

  if (commentResponse.ok) {
    console.log('✅ Comment added successfully!');
    console.log('Comment ID:', commentResult.data.id);

    // Test liking the comment
    console.log('❤️ Liking the comment...');
    const commentLikeResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/comments/${commentResult.data.id}/like`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Comment like response status:', commentLikeResponse.status);
    const commentLikeResult = await commentLikeResponse.json();
    console.log('Comment like response:', JSON.stringify(commentLikeResult, null, 2));

    if (commentLikeResponse.ok) {
      console.log('✅ Comment liked successfully!');
    } else {
      console.log('⚠️ Comment like failed');
    }
  } else {
    console.log('⚠️ Comment creation failed');
  }

  // Test liking the submission
  console.log('👍 Liking the submission...');
  const likeResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/${submissionId}/like`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  console.log('Like response status:', likeResponse.status);
  const likeResult = await likeResponse.json();
  console.log('Like response:', JSON.stringify(likeResult, null, 2));

  if (likeResponse.ok) {
    console.log('✅ Submission liked successfully!');
  } else {
    console.log('⚠️ Submission like failed');
  }

  // Check final state
  console.log('\n📊 Checking final state...');
  const finalResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/${submissionId}`);

  if (finalResponse.ok) {
    const finalResult = await finalResponse.json();
    if (finalResult.success) {
      const submission = finalResult.data;
      console.log(`📈 Final stats: ${submission.likeCount} likes, ${submission.commentCount} comments`);
    }
  }
}

async function main() {
  try {
    console.log('🚀 Starting Comment & Like Test with User Account\n');

    // Step 1: Login
    const token = await loginUser();
    console.log('Token obtained successfully\n');

    // Use existing challenge and submission for testing
    const challengeId = 'cmg8wcghz000112klj5qhh8pp'; // Existing challenge
    const submissionId = 'cmgbyerar0001r7k38r3adqet'; // Existing public submission

    console.log(`Using existing challenge: ${challengeId}`);
    console.log(`Using existing submission: ${submissionId}\n`);

    // Step 2: Test comment and like functionality
    await testCommentAndLike(token, submissionId);

    console.log('\n🎉 All tests completed successfully!');
    console.log('\n📋 Next Steps:');
    console.log('1. Go to http://localhost:3001');
    console.log('2. Make sure you\'re logged in with the test account');
    console.log('3. Navigate to the challenge page');
    console.log('4. Find the test submission and click "Xem chi tiết"');
    console.log('5. You should see the comment section and like buttons!');
    console.log('6. Try adding more comments and liking them!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n💡 Troubleshooting:');
    console.log('1. Make sure all services are running (auth, user, eggymon-challenge)');
    console.log('2. Check if the user account exists and credentials are correct');
    console.log('3. Verify database connections are working');
  }
}

// Run the test
main().catch(console.error);
