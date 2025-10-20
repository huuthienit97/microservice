// Test script to check submission API with token
async function testSubmissionAPI() {
  // Get token from localStorage (simulate browser)
  const token = localStorage.getItem('auth_token') ||
                localStorage.getItem('auth_token') ||
                sessionStorage.getItem('auth_token');

  console.log('Token found:', token ? 'YES' : 'NO');

  if (!token) {
    console.log('No token found - user not logged in');
    return;
  }

  // Test API call
  try {
    const response = await fetch('http://localhost:7011/api/v1/challenges/test-challenge-id/submissions', {
      method: 'GET', // Use GET first to test auth
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));

    if (response.status === 401) {
      console.log('401 Unauthorized - token is invalid or expired');
    } else {
      const data = await response.json();
      console.log('Response data:', data);
    }
  } catch (error) {
    console.log('Error:', error.message);
  }
}

// Run test
testSubmissionAPI();
