/**
 * Debug script để kiểm tra authentication và permissions
 */

const AUTH_SERVICE_URL = 'http://localhost:7001';
const CHALLENGE_SERVICE_URL = 'http://localhost:7011';

const USER_CREDENTIALS = {
  email: 'hongochai10@icloud.com',
  password: 'Hai@2025'
};

async function debugAuthentication() {
  console.log('🔍 Debugging authentication and permissions...\n');

  try {
    // Step 1: Login to auth service
    console.log('1️⃣ Logging in to auth service...');
    const authResponse = await fetch(`${AUTH_SERVICE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(USER_CREDENTIALS)
    });

    if (!authResponse.ok) {
      const error = await authResponse.json();
      throw new Error(`Auth login failed: ${error.message}`);
    }

    const authResult = await authResponse.json();
    console.log('Auth response:', JSON.stringify(authResult, null, 2));

    if (!authResult.success || !authResult.data || !authResult.data.tokens || !authResult.data.tokens.accessToken) {
      throw new Error('Invalid auth response structure');
    }

    const token = authResult.data.tokens.accessToken;

    console.log('✅ Auth login successful');
    console.log('Token preview:', token.substring(0, 50) + '...');

    // Step 2: Get user profile from auth service
    console.log('\n2️⃣ Getting user profile from auth service...');
    const profileResponse = await fetch(`${AUTH_SERVICE_URL}/api/auth/me`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!profileResponse.ok) {
      console.log('❌ Failed to get user profile from auth service');
      const error = await profileResponse.json();
      console.log('Error:', error);
    } else {
      const profileResult = await profileResponse.json();
      console.log('✅ User profile from auth service:');
      console.log(JSON.stringify(profileResult.data, null, 2));
    }

    // Step 3: Try to access eggymon-challenge service
    console.log('\n3️⃣ Testing eggymon-challenge service access...');

    // First try a public endpoint
    console.log('Testing public endpoint (no auth required)...');
    const publicResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/cmg8wcghz000112klj5qhh8pp/submissions?isPublic=true`);

    if (publicResponse.ok) {
      const publicResult = await publicResponse.json();
      console.log('✅ Public endpoint works');
      console.log(`Found ${publicResult.data.submissions.length} public submissions`);
    } else {
      console.log('❌ Public endpoint failed:', publicResult);
    }

    // Now try authenticated endpoints
    console.log('\nTesting authenticated endpoints...');

    // Test like endpoint
    console.log('Testing like endpoint...');
    const likeResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/cmgbyerar0001r7k38r3adqet/like`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Like response status:', likeResponse.status);
    const likeResult = await likeResponse.json();
    console.log('Like response:', JSON.stringify(likeResult, null, 2));

    // Test comment endpoint
    console.log('\nTesting comment endpoint...');

    // First check if user can comment (debug the validation)
    console.log('Checking if user can interact with submission...');
    const canInteractResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/cmgbyerar0001r7k38r3adqet`);
    if (canInteractResponse.ok) {
      const submissionData = await canInteractResponse.json();
      console.log('Submission isPublic:', submissionData.data.isPublic);
      console.log('Round status:', submissionData.data.round?.status);
      console.log('Round dates:', submissionData.data.round?.startDate, submissionData.data.round?.endDate);
    }

    // Try different content to debug
    const testComments = [
      'Short comment',
      'This is a longer comment to test the comment system functionality',
      'Comment with special chars: @#$%^&*()',
      'Unicode test: 你好世界 🌍'
    ];

    for (let i = 0; i < testComments.length; i++) {
      console.log(`\nTesting comment ${i + 1}: "${testComments[i]}"`);
      const commentResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/cmgbyerar0001r7k38r3adqet/comments`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: testComments[i]
        })
      });

      console.log('Comment response status:', commentResponse.status);
      const commentResult = await commentResponse.json();
      console.log('Comment response:', JSON.stringify(commentResult, null, 2));

      if (commentResponse.ok) {
        console.log('✅ Comment creation succeeded!');
        break; // Exit loop if successful
      }
    }

    // Step 4: Check user permissions
    console.log('\n4️⃣ Checking user permissions...');

    // Check if user is participant of the challenge
    const participantResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/cmg8wcghz000112klj5qhh8pp/participants/me`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    console.log('Participant check status:', participantResponse.status);
    if (participantResponse.ok) {
      const participantResult = await participantResponse.json();
      console.log('✅ User is participant:', JSON.stringify(participantResult, null, 2));
    } else {
      const participantError = await participantResponse.json();
      console.log('❌ User is not participant or check failed:', JSON.stringify(participantError, null, 2));
    }

    // Step 5: Check submission details
    console.log('\n5️⃣ Checking submission details...');
    const submissionResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/cmgbyerar0001r7k38r3adqet`);

    if (submissionResponse.ok) {
      const submissionResult = await submissionResponse.json();
      console.log('✅ Submission details:');
      console.log(JSON.stringify({
        id: submissionResult.data.id,
        isPublic: submissionResult.data.isPublic,
        status: submissionResult.data.status,
        participantId: submissionResult.data.participantId,
        round: submissionResult.data.round ? {
          id: submissionResult.data.round.id,
          name: submissionResult.data.round.name,
          status: submissionResult.data.round.status,
          startDate: submissionResult.data.round.startDate,
          endDate: submissionResult.data.round.endDate
        } : null
      }, null, 2));
    } else {
      console.log('❌ Failed to get submission details');
    }

  } catch (error) {
    console.error('❌ Debug failed:', error.message);
  }
}

// Run debug
debugAuthentication().catch(console.error);
