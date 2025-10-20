// Debug script to test frontend API calls
const BLOG_SERVICE_URL = 'http://localhost:7004';
const AUTH_SERVICE_URL = 'http://localhost:7001';

// Mock browser localStorage
global.localStorage = {
  getItem: (key) => {
    if (key === 'auth_token') {
      return 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWVwZTZoZGkwMDAyMTA1Zng0Znk5aW02IiwiZW1haWwiOiJob25nb2NoYWkxMEBpY2xvdWQuY29tIiwib3JnYW5pemF0aW9uSWQiOm51bGwsInJvbGVzIjpbIlN1cGVyIEFkbWluIl0sInBlcm1pc3Npb25zIjpbInN5c3RlbTpyZWFkIiwic3lzdGVtOndyaXRlIiwidXNlcnM6cmVhZCIsInVzZXJzOndyaXRlIiwidXNlcnM6ZGVsZXRlIiwicm9sZXM6cmVhZCIsInJvbGVzOndyaXRlIiwib3JnYW5pemF0aW9uczpyZWFkIiwib3JnYW5pemF0aW9uczp3cml0ZSJdLCJpYXQiOjE3NTk3NDk0NTcsImV4cCI6MTc1OTgzNTg1N30.HkMCvs1fCK6JBYMTfkW2z74l9rAE96S4hBZA6N1-VXA';
    }
    return null;
  },
  setItem: () => {},
  removeItem: () => {}
};

const axios = require('axios');

// Test getBlogs like frontend does
async function testFrontendGetBlogs() {
  console.log('🧪 Testing Frontend getBlogs call...');

  try {
    // Simulate blogService.getBlogs() call
    const params = new URLSearchParams();
    params.append('page', '1');
    params.append('limit', '10');

    const token = global.localStorage.getItem('auth_token');

    const response = await axios.get(`${BLOG_SERVICE_URL}/api/blogs?${params}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ Frontend getBlogs success');
    console.log('Response status:', response.status);
    console.log('Response data keys:', Object.keys(response.data));
    console.log('Data array length:', Array.isArray(response.data.data) ? response.data.data.length : 'N/A');

    return response.data;
  } catch (error) {
    console.error('❌ Frontend getBlogs failed');
    console.error('Error status:', error.response?.status);
    console.error('Error data:', error.response?.data);
    console.error('Error message:', error.message);
    throw error;
  }
}

// Test publish like frontend does
async function testFrontendPublish() {
  console.log('\n📤 Testing Frontend publish call...');

  try {
    const token = global.localStorage.getItem('auth_token');
    const blogId = 'cmgf1c2wc000xsl52cgad122u';

    const response = await axios.post(`${BLOG_SERVICE_URL}/api/blogs/${blogId}/publish`, {}, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ Frontend publish success');
    console.log('Response status:', response.status);
    console.log('Published blog ID:', response.data?.data?.id);

    return response.data;
  } catch (error) {
    console.error('❌ Frontend publish failed');
    console.error('Error status:', error.response?.status);
    console.error('Error data:', error.response?.data);
    console.error('Error message:', error.message);
    throw error;
  }
}

// Run tests
async function runTests() {
  try {
    console.log('🚀 Starting Frontend Debug Tests...\n');

    await testFrontendGetBlogs();
    await testFrontendPublish();

    console.log('\n✅ All frontend tests passed');
  } catch (error) {
    console.error('\n💥 Frontend tests failed:', error.message);
    process.exit(1);
  }
}

runTests();
