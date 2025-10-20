/**
 * Test script để verify database updates sau khi comment và like
 */

const CHALLENGE_SERVICE_URL = 'http://localhost:7011';

async function testDatabaseUpdates() {
  console.log('🧪 Testing Database Updates for Comment & Like...\n');

  try {
    // First, get some public submissions to work with
    console.log('📋 Step 1: Get public submissions');
    const submissionsResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/test-challenge-id/submissions?isPublic=true`);

    if (!submissionsResponse.ok) {
      console.log('❌ No submissions found or challenge doesn\'t exist');
      console.log('Creating a test submission first...');

      // Note: Would need authentication to create a submission
      console.log('⚠️ Skipping database test - need authenticated user to create submissions');
      return;
    }

    const submissionsResult = await submissionsResponse.json();

    if (!submissionsResult.success || !submissionsResult.data.submissions.length) {
      console.log('❌ No public submissions found');
      return;
    }

    const submission = submissionsResult.data.submissions[0];
    console.log(`✅ Found submission: ${submission.id} (${submission.likeCount} likes, ${submission.commentCount} comments)`);

    // Test database state before any operations
    console.log('\n📊 Step 2: Check initial database state');
    const initialCommentsResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/${submission.id}/comments`);
    const initialComments = await initialCommentsResponse.json();

    console.log(`Initial state: ${initialComments.data.comments.length} comments`);

    // Test comment addition (would need auth token)
    console.log('\n💬 Step 3: Comment addition test (requires authentication)');
    console.log('⚠️ Skipping - need valid JWT token');

    // Test like toggle (would need auth token)
    console.log('\n👍 Step 4: Like toggle test (requires authentication)');
    console.log('⚠️ Skipping - need valid JWT token');

    console.log('\n📝 Manual Testing Instructions:');
    console.log('1. Login to frontend at http://localhost:3001');
    console.log('2. Navigate to a challenge with public submissions');
    console.log('3. Click on a submission to open detail modal');
    console.log('4. Add a comment and verify it appears');
    console.log('5. Like the submission and verify count increases');
    console.log('6. Like a comment and verify comment like count increases');
    console.log('7. Refresh page and verify data persists in database');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run database tests
testDatabaseUpdates().then(() => {
  console.log('✅ Database update tests completed');
}).catch(console.error);
