/**
 * Test đầy đủ cho tính năng Comment và Like trong Eggymon Challenge Service
 * Sử dụng existing challenge và submission để test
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

// Global variables
let authToken = '';
const challengeId = 'cmgd8tjsi0001vsc6c5233qwp'; // Existing challenge
const participantId = 'cmgd8uhli0003vsc6zd19h9qi'; // Existing participant
let submissionId = ''; // Will be created during test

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

  // Test like submission
  console.log('   📊 Testing submission like...');
  const likeResult = await makeRequest('POST', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/submission/${submissionId}/like`);
  await logStep('Like Submission', likeResult);

  // Wait a bit
  await sleep(500);

  // Test unlike submission
  console.log('   📊 Testing submission unlike...');
  const unlikeResult = await makeRequest('POST', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/submission/${submissionId}/like`);
  await logStep('Unlike Submission', unlikeResult);

  return likeResult.success && unlikeResult.success;
}

async function testCommentFunctionality() {
  console.log('\n💬 BƯỚC 3: Test Comment Functionality');

  // Test add comment
  console.log('   📝 Testing add comment...');
  const addCommentResult = await makeRequest('POST', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/submission/${submissionId}/comments`, {
    content: 'This is a test comment from automated test!'
  });

  let commentId = null;
  if (addCommentResult.success) {
    commentId = addCommentResult.data.data.id;
  }

  await logStep('Add Comment', addCommentResult);

  // Wait a bit
  await sleep(500);

  // Test get comments
  console.log('   📋 Testing get comments...');
  const getCommentsResult = await makeRequest('GET', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/submission/${submissionId}/comments`);
  await logStep('Get Comments', getCommentsResult);

  // Test like comment if comment was created
  if (commentId) {
    await sleep(500);
    console.log('   ❤️ Testing comment like...');
    const likeCommentResult = await makeRequest('POST', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/comments/${commentId}/like`);
    await logStep('Like Comment', likeCommentResult);

    await sleep(500);
    console.log('   💔 Testing comment unlike...');
    const unlikeCommentResult = await makeRequest('POST', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/comments/${commentId}/like`);
    await logStep('Unlike Comment', unlikeCommentResult);
  }

  return addCommentResult.success;
}

async function testDataVerification() {
  console.log('\n🔍 BƯỚC 4: Data Verification');

  // Get submission details
  const submissionResult = await makeRequest('GET', `${CONFIG.CHALLENGE_BASE_URL}/api/v1/challenges/${challengeId}/submissions?isPublic=true`);

  if (submissionResult.success) {
    const submissions = submissionResult.data.data.submissions;
    const testSubmission = submissions.find(s => s.id === submissionId);

    if (testSubmission) {
      console.log(`📊 Submission Stats:`, {
        likeCount: testSubmission.likeCount,
        commentCount: testSubmission.commentCount,
        isPublic: testSubmission.isPublic
      });
    }
  }

  await logStep('Data Verification', submissionResult);
  return submissionResult.success;
}

async function createTestSubmission() {
  console.log('\n📝 Creating test submission...');

  const { PrismaClient } = require('./node_modules/@prisma/client');
  const prisma = new PrismaClient();

  try {
    const submission = await prisma.submission.create({
      data: {
        id: generateCuid(),
        challengeId: challengeId,
        participantId: participantId,
        roundId: null, // No round needed for testing
        title: 'Test Submission for Comment & Like',
        description: 'This is a test submission to verify comment and like functionality.',
        submissionData: {
          designConcept: 'Test design',
          toolsUsed: ['Test Tool']
        },
        status: 'APPROVED',
        submittedAt: new Date(),
        isPublic: true,
        likeCount: 0,
        commentCount: 0
      }
    });

    submissionId = submission.id;
    console.log(`✅ Created submission: ${submissionId}`);

    const result = {
      success: true,
      data: { data: submission, message: 'Submission created successfully' }
    };

    await logStep('Create Submission', result);
    return result.success;
  } catch (error) {
    const result = {
      success: false,
      error: error.message
    };
    console.log('❌ Failed to create submission:', error.message);
    await logStep('Create Submission', result);
    return false;
  } finally {
    await prisma.$disconnect();
  }
}

async function runFullTest() {
  console.log('🎯 EGGYMON CHALLENGE SERVICE - COMMENT & LIKE TEST');
  console.log('='.repeat(60));
  console.log('Using existing test data:');
  console.log(`Challenge ID: ${challengeId}`);
  console.log(`Participant ID: ${participantId}`);
  console.log('='.repeat(60));

  const results = [];

  // Run test steps
  results.push(await testAuthentication());
  results.push(await createTestSubmission());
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
  } else {
    console.log('\n⚠️ SOME TESTS FAILED. Please check the logs above.');
  }

  // Print test URLs
  console.log('\n📋 TEST URLs:');
  console.log(`Challenge: http://localhost:3001/challenges/${challengeId}`);
  console.log(`Submissions: http://localhost:3001/challenges/${challengeId}/submissions`);
  console.log(`Submission Detail: http://localhost:3001/challenges/${challengeId}/submissions/${submissionId}`);

  return passed === total;
}

// Run the test
if (require.main === module) {
  runFullTest()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('💥 Test execution failed:', error);
      process.exit(1);
    });
}

module.exports = { runFullTest };
