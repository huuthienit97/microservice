// Script để debug frontend authentication
// Copy paste vào browser console tại http://localhost:3001/en/admin/blogs/create

console.log('🔍 Debug Frontend Authentication...\n');

// Check if localStorage has auth_token
const authToken = localStorage.getItem('auth_token');
console.log('Auth token in localStorage:', authToken ? authToken.substring(0, 20) + '...' : 'NOT FOUND');

// Check if user is authenticated via context
// This would need to be run in browser console

// Test API call with current token
async function testAuth() {
  if (!authToken) {
    console.log('❌ No auth token found in localStorage');
    return;
  }

  console.log('🔍 Testing API call with current token...');

  try {
    const response = await fetch('http://localhost:7001/api/auth/me', {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Token is valid, user:', data.data?.user?.email);
    } else {
      const error = await response.json();
      console.log('❌ Token is invalid:', error.error?.message);
    }
  } catch (error) {
    console.log('❌ API call failed:', error.message);
  }
}

testAuth();
