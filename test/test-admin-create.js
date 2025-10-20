const fetch = require('node-fetch');

// Test admin create page data loading
async function testAdminCreate() {
  console.log('🚀 Testing Admin Create Page Data Loading...\n');

  // Test categories loading (should work without auth)
  console.log('📂 Testing categories loading...');
  const categoriesResponse = await fetch('http://localhost:7004/api/categories/public/tree');

  if (categoriesResponse.ok) {
    const categoriesData = await categoriesResponse.json();
    console.log('✅ Categories loaded successfully!');
    console.log(`Total categories: ${categoriesData.data?.length || 0}`);
  } else {
    console.log('❌ Categories loading failed');
  }

  // Test tags loading (should work without auth)
  console.log('\n🏷️ Testing tags loading...');
  const tagsResponse = await fetch('http://localhost:7004/api/tags/public/trending');

  if (tagsResponse.ok) {
    const tagsData = await tagsResponse.json();
    console.log('✅ Tags loaded successfully!');
    console.log(`Total tags: ${tagsData.data?.length || 0}`);
  } else {
    console.log('❌ Tags loading failed');
  }

  console.log('\n📝 Admin create page should now work without authentication issues!');
}

testAdminCreate().catch(console.error);
