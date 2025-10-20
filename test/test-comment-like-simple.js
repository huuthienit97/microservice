/**
 * Test đơn giản cho tính năng Comment và Like
 * Sử dụng existing submission để test
 */

const axios = require('axios');

// Configuration
const CONFIG = {
  AUTH_BASE_URL: 'http://localhost:7001',
  CHALLENGE_BASE_URL: 'http://localhost:7011',
  TEST_USER: {
    email: 'hongochai10@icloud.com',
    password: 'Hai@2025'
  }
};

// Test data - using existing submission
const TEST_DATA = {
  challengeId: 'cmgd8tjsi0001vsc6c5233qwp',
  submissionId: 'b785tvq3hp27r8877uojwtzzj' // Existing submission from previous tests
};

let authToken = '';

// Helper functions
async function makeRequest(method, url, data = null, useAuth = true) {
  const config = {
    method,
    url,
    headers: {
      'Content-Type': 'application/json'
    }
  };

  if (useAuth && authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }

  if (data) {
    config.data = data;
  }

  try {
    const response = await axios(config);
    return {
      success: true,
      data: response.data,
      status: response.status
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
      status: error.response?.status
    };
  }
}

async function logStep(stepName, result) {
  console.log(`\n🔍 ${stepName}:`);
  if (result.success) {
    console.log(`✅ SUCCESS: ${result.data?.message || 'OK'}`);
    if (result.data?.data) {
      console.log(`📊 Data:`, JSON.stringify(result.data.data, null, 2));
    }
  } else {
    console.log(`❌ FAILED:`, result.error);
  }
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Test functions
async function testAuthentication() {
  console.log('\n🚀 BƯỚC 1: Authentication');
  const result = await makeRequest('POST', `${CONFIG.AUTH_BASE_URL}/api/auth/login`, {
    email: CONFIG.TEST_USER.email,
    password: CONFIG.TEST_USER.password
  }, false);

  if (result.success) {
    authToken = result.data.data.tokens.accessToken;
    console.log(`🔑 Token acquired successfully`);
  }

  await logStep('Authentication', result);
  return result.success;
}

async function testLikeFunctionality() {
  console.log('\n❤️ BƯỚC 2: Test Like Functionality');

  console.log(`   📊 Testing like submission: ${TEST_DATA.submissionId}`);
  const likeResult = await makeRequest('POST', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/submission/${TEST_DATA.submissionId}/like`);
  await logStep('Like Submission', likeResult);

  await sleep(1000);

  console.log(`   📊 Testing unlike submission: ${TEST_DATA.submissionId}`);
  const unlikeResult = await makeRequest('POST', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/submission/${TEST_DATA.submissionId}/like`);
  await logStep('Unlike Submission', unlikeResult);

  return likeResult.success && unlikeResult.success;
}

async function testCommentFunctionality() {
  console.log('\n💬 BƯỚC 3: Test Comment Functionality');

  console.log(`   📝 Testing add comment to submission: ${TEST_DATA.submissionId}`);
  const addCommentResult = await makeRequest('POST', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/submission/${TEST_DATA.submissionId}/comments`, {
    content: `Test comment from automated test at ${new Date().toISOString()}`
  });

  let commentId = null;
  if (addCommentResult.success) {
    commentId = addCommentResult.data.data.id;
    console.log(`   📝 Comment created with ID: ${commentId}`);
  }

  await logStep('Add Comment', addCommentResult);

  await sleep(1000);

  console.log(`   📋 Testing get comments for submission: ${TEST_DATA.submissionId}`);
  const getCommentsResult = await makeRequest('GET', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/submission/${TEST_DATA.submissionId}/comments`);
  await logStep('Get Comments', getCommentsResult);

  // Test like/unlike comment if comment was created
  if (commentId) {
    await sleep(1000);
    console.log(`   ❤️ Testing like comment: ${commentId}`);
    const likeCommentResult = await makeRequest('POST', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/comments/${commentId}/like`);
    await logStep('Like Comment', likeCommentResult);

    await sleep(1000);
    console.log(`   💔 Testing unlike comment: ${commentId}`);
    const unlikeCommentResult = await makeRequest('POST', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/comments/${commentId}/like`);
    await logStep('Unlike Comment', unlikeCommentResult);
  }

  return addCommentResult.success;
}

async function testDataVerification() {
  console.log('\n🔍 BƯỚC 4: Data Verification');

  console.log(`   📊 Getting submission details: ${TEST_DATA.submissionId}`);
  const submissionResult = await makeRequest('GET', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/${TEST_DATA.challengeId}/submissions?isPublic=true`);

  if (submissionResult.success) {
    const submissions = submissionResult.data.data.submissions || [];
    const testSubmission = submissions.find(s => s.id === TEST_DATA.submissionId);

    if (testSubmission) {
      console.log(`📊 Final Submission Stats:`, {
        id: testSubmission.id,
        title: testSubmission.title,
        likeCount: testSubmission.likeCount,
        commentCount: testSubmission.commentCount,
        isPublic: testSubmission.isPublic
      });
    } else {
      console.log('⚠️ Test submission not found in results');
    }
  }

  await logStep('Data Verification', submissionResult);
  return submissionResult.success;
}

async function runTest() {
  console.log('🎯 EGGYMON CHALLENGE SERVICE - COMMENT & LIKE TEST');
  console.log('='.repeat(60));
  console.log('Test Data:');
  console.log(`Challenge ID: ${TEST_DATA.challengeId}`);
  console.log(`Submission ID: ${TEST_DATA.submissionId}`);
  console.log('='.repeat(60));

  const results = [];

  // Run test steps
  results.push(await testAuthentication());
  results.push(await testLikeFunctionality());
  results.push(await testCommentFunctionality());
  results.push(await testDataVerification());

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 TEST SUMMARY');
  console.log('='.repeat(60));

  const passed = results.filter(r => r).length;
  const total = results.length;

  console.log(`✅ Passed: ${passed}/${total}`);
  console.log(`❌ Failed: ${total - passed}/${total}`);

  if (passed === total) {
    console.log('\n🎉 ALL TESTS PASSED! Comment và Like functionality hoạt động hoàn hảo.');
    console.log('\n📋 Test URLs:');
    console.log(`Challenge: http://localhost:3001/challenges/${TEST_DATA.challengeId}`);
    console.log(`Submissions: http://localhost:3001/challenges/${TEST_DATA.challengeId}/submissions`);
    console.log(`Test Submission: http://localhost:3001/challenges/${TEST_DATA.challengeId}/submissions/${TEST_DATA.submissionId}`);
  } else {
    console.log('\n⚠️ SOME TESTS FAILED. Please check the logs above.');
  }

  return passed === total;
}

// Run the test
if (require.main === module) {
  runTest()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('💥 Test execution failed:', error);
      process.exit(1);
    });
}

module.exports = { runTest };
