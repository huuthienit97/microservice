#!/usr/bin/env node

/**
 * OSS Connection Test Script
 * Run this to verify your Alibaba Cloud OSS configuration
 */

require('dotenv').config();
const OSS = require('ali-oss');

const rawRegion = process.env.OSS_REGION || '';
const normalizedRegion = rawRegion && rawRegion.startsWith('oss-') ? rawRegion : (rawRegion ? `oss-${rawRegion}` : '');

if (rawRegion && rawRegion !== normalizedRegion) {
  console.log(`ℹ️  Normalizing region '${rawRegion}' to '${normalizedRegion}' (expected by ali-oss SDK)`);
}

const config = {
  region: normalizedRegion || undefined,
  accessKeyId: process.env.OSS_ACCESS_KEY_ID,
  accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET,
  bucket: process.env.OSS_BUCKET,
  endpoint: process.env.OSS_ENDPOINT,
  internal: process.env.OSS_INTERNAL === 'true',
  timeout: process.env.OSS_TIMEOUT ? parseInt(process.env.OSS_TIMEOUT) : 60000,
  secure: process.env.OSS_SECURE !== 'false'
};

console.log('🔍 Testing Alibaba Cloud OSS Connection...\n');

console.log('Configuration:');
console.log(`  Region: ${config.region}`);
console.log(`  Bucket: ${config.bucket}`);
console.log(`  Endpoint: ${config.endpoint || 'Default'}`);
console.log(`  Internal: ${config.internal}`);
console.log(`  Timeout: ${config.timeout}ms`);
console.log(`  Secure: ${config.secure}`);
console.log(`  Access Key: ${config.accessKeyId ? config.accessKeyId.substring(0, 8) + '...' : 'NOT SET'}`);
console.log(`  Secret: ${config.accessKeySecret ? '***SET***' : 'NOT SET'}\n`);

if (!config.accessKeyId || !config.accessKeySecret || !config.bucket) {
  console.error('❌ ERROR: Missing required OSS configuration!');
  console.log('Please check your .env file and ensure these variables are set:');
  console.log('  OSS_ACCESS_KEY_ID');
  console.log('  OSS_ACCESS_KEY_SECRET');
  console.log('  OSS_BUCKET');
  console.log('  OSS_REGION');
  process.exit(1);
}

const client = new OSS(config);

async function runTests() {
  const tests = [
    { name: 'Basic Connection', test: testBasicConnection },
    { name: 'Bucket Access', test: testBucketAccess },
    { name: 'List Objects', test: testListObjects },
    { name: 'Upload Test', test: testUpload },
    { name: 'Download Test', test: testDownload }
  ];

  for (const { name, test } of tests) {
    console.log(`🧪 Testing ${name}...`);
    try {
      await test();
      console.log(`✅ ${name}: PASSED\n`);
    } catch (error) {
      console.log(`❌ ${name}: FAILED`);
      console.log(`   Error: ${error.message}\n`);

      if (error.code) {
        console.log(`   Code: ${error.code}`);
      }
      if (error.statusCode) {
        console.log(`   Status: ${error.statusCode}`);
      }

      console.log('\n🔧 Troubleshooting Tips:');
      switch (error.code) {
        case 'AccessDenied':
          console.log('   - Check if RAM user has AliyunOSSFullAccess policy');
          console.log('   - Verify AccessKey is active and not expired');
          break;
        case 'InvalidBucketName':
        case 'NoSuchBucket':
          console.log('   - Verify bucket name is correct');
          console.log('   - Check if bucket exists in the specified region');
          break;
        case 'SignatureDoesNotMatch':
          console.log('   - Verify AccessKey Secret is correct');
          console.log('   - Regenerate keys if necessary');
          break;
        default:
          console.log('   - Check network connectivity');
          console.log('   - Verify region endpoint is correct');
      }
      console.log('');
    }
  }

  console.log('📋 Next Steps:');
  console.log('1. Fix any FAILED tests above');
  console.log('2. Set OSS_TEST_CONNECTION=true in .env');
  console.log('3. Restart storage service');
  console.log('4. Test file upload functionality');
}

async function testBasicConnection() {
  // Test basic OSS client initialization
  if (!client) {
    throw new Error('OSS client not initialized');
  }
}

async function testBucketAccess() {
  // Test if we can access the bucket
  try {
    await client.head();
  } catch (error) {
    // Try alternative bucket access method
    console.log('   Trying alternative bucket access method...');
    const result = await client.listBuckets();
    const bucketExists = result.buckets.some(function(bucket) { return bucket.name === config.bucket; });
    if (!bucketExists) {
      throw new Error(`Bucket '${config.bucket}' not found in your account`);
    }
  }
}

async function testListObjects() {
  // Test if we can list objects (even if empty)
  await client.list({
    'max-keys': 1
  });
}

async function testUpload() {
  // Test upload a small test file
  const testKey = 'test-connection-file.txt';
  const testContent = `Test file created at ${new Date().toISOString()}`;

  await client.put(testKey, Buffer.from(testContent), {
    headers: {
      'x-oss-meta-test': 'connection-test'
    }
  });

  // Clean up
  await client.delete(testKey);

  return true;
}

async function testDownload() {
  // Test download capability
  const testKey = 'test-download-file.txt';
  const testContent = 'Download test content';

  // Upload first
  await client.put(testKey, Buffer.from(testContent));

  // Try to download
  const result = await client.get(testKey);

  if (!result.content) {
    throw new Error('Download returned no content');
  }

  // Clean up
  await client.delete(testKey);

  return true;
}

runTests().catch(error => {
  console.error('💥 Unexpected error during testing:', error);
  process.exit(1);
});
