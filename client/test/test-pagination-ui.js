/**
 * Test Pagination UI in Storage Dashboard
 * This script adds mock data to verify pagination works
 */

const axios = require('axios');

const STORAGE_API = 'http://localhost:7003/api';
const AUTH_API = 'http://localhost:7001/api';

// Admin credentials
const ADMIN_EMAIL = 'hongochai10@icloud.com';
const ADMIN_PASSWORD = 'Hai@2025';

async function login() {
  try {
    const response = await axios.post(`${AUTH_API}/auth/login`, {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD
    });

    if (response.data.success) {
      console.log('✅ Login successful');
      return response.data.data.token;
    } else {
      throw new Error('Login failed');
    }
  } catch (error) {
    console.error('❌ Login error:', error.message);
    throw error;
  }
}

async function getFileCount(token) {
  try {
    const response = await axios.get(`${STORAGE_API}/files`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (response.data.success) {
      const fileCount = response.data.data.files.length;
      console.log(`\n📊 Current file count: ${fileCount} files`);
      
      if (fileCount > 24) {
        console.log(`✅ PAGINATION SHOULD BE VISIBLE (${Math.ceil(fileCount / 24)} pages)`);
        console.log(`   • Page 1: Files 1-24`);
        console.log(`   • Page 2: Files 25-48`);
        if (fileCount > 48) {
          console.log(`   • Page 3: Files 49-72`);
        }
        console.log(`   • ... total ${Math.ceil(fileCount / 24)} pages`);
      } else {
        console.log(`❌ NOT ENOUGH FILES for pagination (need > 24)`);
        console.log(`   Current: ${fileCount} files`);
        console.log(`   Need: ${25 - fileCount} more files to see pagination`);
      }
      
      return fileCount;
    }
  } catch (error) {
    console.error('❌ Failed to get files:', error.message);
    return 0;
  }
}

async function uploadTestFile(token, fileName) {
  try {
    // Create a simple text file
    const FormData = require('form-data');
    const fs = require('fs');
    const path = require('path');
    
    // Create temporary file
    const tempFile = path.join('/tmp', fileName);
    fs.writeFileSync(tempFile, `Test file content for ${fileName}\nCreated at: ${new Date().toISOString()}`);
    
    const form = new FormData();
    form.append('files', fs.createReadStream(tempFile));
    
    const response = await axios.post(`${STORAGE_API}/files/upload`, form, {
      headers: {
        ...form.getHeaders(),
        Authorization: `Bearer ${token}`
      }
    });
    
    // Clean up temp file
    fs.unlinkSync(tempFile);
    
    if (response.data.success) {
      console.log(`   ✅ Uploaded: ${fileName}`);
      return true;
    }
    return false;
  } catch (error) {
    console.error(`   ❌ Upload failed for ${fileName}:`, error.message);
    return false;
  }
}

async function uploadMultipleTestFiles(token, count) {
  console.log(`\n📤 Uploading ${count} test files...`);
  
  const promises = [];
  for (let i = 1; i <= count; i++) {
    const fileName = `pagination-test-${i}.txt`;
    promises.push(uploadTestFile(token, fileName));
  }
  
  const results = await Promise.all(promises);
  const successCount = results.filter(r => r).length;
  
  console.log(`\n✅ Uploaded ${successCount} / ${count} files`);
  return successCount;
}

async function main() {
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║       TEST PAGINATION UI - STORAGE DASHBOARD             ║');
  console.log('╚══════════════════════════════════════════════════════════╝\n');

  try {
    // Login
    const token = await login();
    
    // Check current file count
    const currentCount = await getFileCount(token);
    
    // If less than 25 files, upload more to test pagination
    if (currentCount < 25) {
      const needFiles = 30 - currentCount; // Upload to have 30 total files
      console.log(`\n💡 Uploading ${needFiles} files to enable pagination...`);
      
      await uploadMultipleTestFiles(token, needFiles);
      
      // Check again
      console.log('\n📊 Checking file count after upload...');
      await getFileCount(token);
    }
    
    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║                    TEST COMPLETE                         ║');
    console.log('╚══════════════════════════════════════════════════════════╝');
    console.log('\n🎯 Next Steps:');
    console.log('   1. Open browser: http://localhost:3001/en/dashboard/storage');
    console.log('   2. Login với admin account');
    console.log('   3. Pagination sẽ hiển thị ở cuối file grid');
    console.log('   4. Test navigation: click page numbers, prev/next buttons');
    console.log('\n✨ Expected UI:');
    console.log('   ┌────────────────────────────────────────────┐');
    console.log('   │  [File Grid - 24 files per page]          │');
    console.log('   │                                             │');
    console.log('   │  Hiển thị 1-24 trong tổng số X files      │');
    console.log('   │         [←] 1 [2] 3 [→]                   │');
    console.log('   └────────────────────────────────────────────┘');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  }
}

main();

