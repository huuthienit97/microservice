/**
 * Simple test cho comment functionality
 */

const CHALLENGE_SERVICE_URL = 'http://localhost:7011';

async function testComment() {
  console.log('🧪 Testing Comment Functionality...\n');

  // Test data - user đã login
  const token = process.env.TEST_TOKEN || 'your-token-here';
  const submissionId = 'cmgbyerar0001r7k38r3adqet'; // Existing submission

  if (token === 'your-token-here') {
    console.log('❌ Set TEST_TOKEN environment variable first');
    console.log('💡 Run: export TEST_TOKEN="your-jwt-token"');
    return;
  }

  try {
    // Test comment creation
    console.log('💬 Creating comment...');
    const response = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/${submissionId}/comments`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content: 'Test comment from simple script - please work!'
      })
    });

    console.log('Status:', response.status);
    const result = await response.json();
    console.log('Response:', JSON.stringify(result, null, 2));

    if (response.ok) {
      console.log('✅ Comment created successfully!');

      // Test getting comments
      console.log('\n📖 Getting comments...');
      const getResponse = await fetch(`${CHALLENGE_SERVICE_URL}/api/v1/challenges/submission/${submissionId}/comments`);
      const getResult = await getResponse.json();
      console.log('Comments found:', getResult.data?.comments?.length || 0);
    } else {
      console.log('❌ Comment creation failed');
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run test
testComment().catch(console.error);
