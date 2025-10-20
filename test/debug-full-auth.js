// Full authentication debug script
// Copy paste vào browser console tại http://localhost:3001/en/admin/blogs/create

console.log('🔍 FULL AUTHENTICATION DEBUG...\n');

// 1. Check localStorage
console.log('1️⃣ Checking localStorage...');
const authToken = localStorage.getItem('auth_token');
const refreshToken = localStorage.getItem('refresh_token');
console.log('Auth token exists:', !!authToken);
console.log('Refresh token exists:', !!refreshToken);

if (authToken) {
  console.log('Token preview:', authToken.substring(0, 50) + '...');
  // Parse token to check expiry
  try {
    const payload = JSON.parse(atob(authToken.split('.')[1]));
    const expiry = new Date(payload.exp * 1000);
    const now = new Date();
    console.log('Token expires:', expiry.toLocaleString());
    console.log('Token expired:', expiry < now);
    console.log('Time until expiry:', Math.floor((expiry - now) / 1000 / 60), 'minutes');
  } catch (e) {
    console.log('❌ Cannot parse token');
  }
}

// 2. Check if running in browser
console.log('\n2️⃣ Browser environment check...');
console.log('Window object:', typeof window);
console.log('Document object:', typeof document);
console.log('localStorage available:', typeof localStorage !== 'undefined');

// 3. Test API directly
async function testAPIAuth() {
  console.log('\n3️⃣ Testing API authentication...');

  if (!authToken) {
    console.log('❌ No auth token to test');
    return;
  }

  try {
    // Test auth/me endpoint
    console.log('Testing /auth/me...');
    const authResponse = await fetch('http://localhost:7001/api/auth/me', {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (authResponse.ok) {
      const authData = await authResponse.json();
      console.log('✅ Auth valid, user:', authData.data?.user?.email);
    } else {
      const errorData = await authResponse.json();
      console.log('❌ Auth invalid:', errorData.error?.message);
    }

    // Test blog creation with minimal data
    console.log('Testing blog creation...');
    const blogData = {
      title: "Debug Test Blog",
      content: "<p>Debug test</p>",
      categoryId: "cmgeqra6g0001h6d814lseukb",
      status: "DRAFT",
      visibility: "PRIVATE"
    };

    const blogResponse = await fetch('http://localhost:7004/api/blogs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(blogData)
    });

    console.log('Blog creation status:', blogResponse.status);

    if (blogResponse.ok) {
      const blogResult = await blogResponse.json();
      console.log('✅ Blog creation successful!');
      console.log('Blog ID:', blogResult.data?.id);

      // Clean up - delete test blog
      if (blogResult.data?.id) {
        await fetch(`http://localhost:7004/api/blogs/${blogResult.data.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${authToken}`
          }
        });
        console.log('🧹 Test blog deleted');
      }
    } else {
      const errorData = await blogResponse.json();
      console.log('❌ Blog creation failed:', errorData.error?.message);
    }

  } catch (error) {
    console.log('❌ API test failed:', error.message);
  }
}

// 4. Check React context
console.log('\n4️⃣ Checking React context...');
console.log('Note: Check browser React DevTools for AuthContext state');

// Run tests
testAPIAuth();

// 5. Instructions
console.log('\n📋 INSTRUCTIONS:');
console.log('1. If no token: Go to /login and login with hongochai10@icloud.com / Hai@2025');
console.log('2. If token expired: Logout and login again');
console.log('3. If API fails: Check network tab for CORS or other issues');
console.log('4. If context issues: Check React DevTools AuthContext');
