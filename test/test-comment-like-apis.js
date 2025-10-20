/**
 * Test script cho comment và like APIs trong Eggymon Challenge Service
 */

const CHALLENGE_SERVICE_URL = 'http://localhost:7011';

// Test JWT token (cần thay bằng token thật)
const TEST_TOKEN = process.env.JWT_TOKEN || 'your-jwt-token-here';

// Test data
const TEST_CHALLENGE_ID = 'test-challenge-id';
const TEST_SUBMISSION_ID = 'test-submission-id';
const TEST_USER_ID = 'test-user-id';

async function testAPIs() {
  console.log('🚀 Testing Comment & Like APIs...\n');

  try {
    // Test 1: Toggle Like Submission
    console.log('📝 Test 1: Toggle Like Submission');
    const likeResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/${TEST_SUBMISSION_ID}/like`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Status:', likeResponse.status);
    const likeResult = await likeResponse.json();
    console.log('Response:', JSON.stringify(likeResult, null, 2));
    console.log('');

    // Test 2: Add Comment
    console.log('💬 Test 2: Add Comment');
    const commentResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/${TEST_SUBMISSION_ID}/comments`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${TEST_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content: 'This is a test comment from API test script!'
      })
    });

    console.log('Status:', commentResponse.status);
    const commentResult = await commentResponse.json();
    console.log('Response:', JSON.stringify(commentResult, null, 2));
    console.log('');

    // Test 3: Get Comments
    console.log('📖 Test 3: Get Comments');
    const getCommentsResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/${TEST_SUBMISSION_ID}/comments`);

    console.log('Status:', getCommentsResponse.status);
    const commentsResult = await getCommentsResponse.json();
    console.log('Response:', JSON.stringify(commentsResult, null, 2));
    console.log('');

    // Test 4: Toggle Like Comment (nếu có comment ID)
    if (commentsResult.success && commentsResult.data.comments.length > 0) {
      const commentId = commentsResult.data.comments[0].id;
      console.log('👍 Test 4: Toggle Like Comment');

      const likeCommentResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/comments/${commentId}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${TEST_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Status:', likeCommentResponse.status);
      const likeCommentResult = await likeCommentResponse.json();
      console.log('Response:', JSON.stringify(likeCommentResult, null, 2));
      console.log('');
    }

    // Test 5: Get Public Submissions để kiểm tra likeCount và commentCount
    console.log('📊 Test 5: Check Public Submissions (like/comment counts)');
    const submissionsResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/${TEST_CHALLENGE_ID}/submissions?isPublic=true`);

    console.log('Status:', submissionsResponse.status);
    const submissionsResult = await submissionsResponse.json();
    console.log('Response:', JSON.stringify(submissionsResult, null, 2));

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run tests
testAPIs().then(() => {
  console.log('✅ API Tests completed');
}).catch(console.error);
