// Debug token trong localStorage
console.log('🔍 Checking localStorage token...\n');

// Simulate browser environment for testing
global.localStorage = {
  getItem: (key) => {
    console.log(`Getting ${key} from localStorage...`);
    return null; // Simulate no token
  },
  setItem: (key, value) => {
    console.log(`Setting ${key} in localStorage:`, value.substring(0, 20) + '...');
  }
};

// Test blog service getAuthHeaders
const { blogService } = require('../client/src/lib/blog.service.ts');

// Note: This won't work directly due to TypeScript imports
// But we can test the logic

console.log('Token check completed.');
