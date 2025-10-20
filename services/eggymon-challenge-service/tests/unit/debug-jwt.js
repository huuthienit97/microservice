// Debug JWT verification for challenge service
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'demo-microservice-nextvision-project-2025';
const testToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWVwZTZoZGkwMDAyMTA1Zng0Znk5aW02IiwiZW1haWwiOiJob25nb2NoYWkxMEBpY2xvdWQuY29tIiwib3JnYW5pemF0aW9uSWQiOm51bGwsInJvbGVzIjpbIlN1cGVyIEFkbWluIl0sInBlcm1pc3Npb25zIjpbInN5c3RlbTpyZWFkIiwic3lzdGVtOndyaXRlIiwidXNlcnM6cmVhZCIsInVzZXJzOndyaXRlIiwidXNlcnM6ZGVsZXRlIiwicm9sZXM6cmVhZCIsInJvbGVzOndyaXRlIiwib3JnYW5pemF0aW9uczpyZWFkIiwib3JnYW5pemF0aW9uczp3cml0ZSJdLCJpYXQiOjE3NTkyMDEzNjQsImV4cCI6MTc1OTI4Nzc2NH0.Xv3MXTT_rbCYcleja2YaBbiMvmOJewdQDJ17ngnaCSw';

console.log('Testing JWT verification...\n');

try {
  const decoded = jwt.verify(testToken, JWT_SECRET);
  console.log('✅ JWT verified successfully!');
  console.log('Decoded payload:', JSON.stringify(decoded, null, 2));

  // Simulate middleware logic
  const user = {
    id: decoded.userId || decoded.id,
    userId: decoded.userId || decoded.id,
    role: Array.isArray(decoded.roles) ? decoded.roles[0] : (decoded.role || 'user'),
    permissions: decoded.permissions || []
  };

  console.log('\nSimulated req.user:', JSON.stringify(user, null, 2));

} catch (error) {
  console.log('❌ JWT verification failed:', error.message);
}
