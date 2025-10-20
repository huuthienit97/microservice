# Alibaba Cloud OSS Troubleshooting Guide

## 🚨 Current Issue: Connection Failed

The storage service is reporting: `getaddrinfo ENOTFOUND oss-nextvisions.ap-southeast-1.aliyuncs.com`

This indicates that the OSS credentials or configuration are invalid.

## 🔧 Quick Fix Options

### Option 1: Disable OSS (Use Local Fallback)
If you don't have Alibaba Cloud OSS setup yet:

```bash
# In .env file, change:
STORAGE_PROVIDER=local
OSS_TEST_CONNECTION=false
```

This will use local file storage temporarily.

### Option 2: Setup Alibaba Cloud OSS (Recommended)

## 📋 Alibaba Cloud OSS Setup Instructions

### Step 1: Create Alibaba Cloud Account
1. Go to [Alibaba Cloud](https://www.alibabacloud.com/)
2. Sign up for an account
3. Complete real-name verification

### Step 2: Enable OSS Service
1. Login to Alibaba Cloud Console
2. Search for "OSS" in products
3. Click "Object Storage Service"
4. Click "Buy Now" or "Try Now"

### Step 3: Create Access Keys
1. Go to [RAM Access Control](https://ram.console.aliyun.com/)
2. Click "Users" → "Create User"
3. Set username (e.g., `storage-service-user`)
4. Check "Programmatic Access"
5. Click "OK"
6. **Important**: Save the AccessKey ID and AccessKey Secret immediately!

### Step 4: Create OSS Bucket
1. Go to [OSS Console](https://oss.console.aliyun.com/)
2. Click "Create Bucket"
3. Set bucket name (e.g., `your-project-storage`)
4. Choose region closest to you (e.g., `Asia Pacific (Singapore)`)
5. Set storage class to "Standard"
6. Set access control to "Private"
7. Click "OK"

### Step 5: Grant Permissions
1. In RAM Console, find your user
2. Click "Add Permissions"
3. Search for "AliyunOSSFullAccess"
4. Select it and click "OK"

### Step 6: Update Configuration

Edit `services/storage-service/.env`:

```bash
# Replace with your actual values:
OSS_REGION=ap-southeast-1  # Use the region you selected
OSS_ACCESS_KEY_ID=LTAI5t...  # Your AccessKey ID
OSS_ACCESS_KEY_SECRET=your-secret-here  # Your AccessKey Secret
OSS_BUCKET=your-project-storage  # Your bucket name
OSS_ENDPOINT=https://oss-ap-southeast-1.aliyuncs.com  # Auto-generated
OSS_TEST_CONNECTION=true  # Enable connection test
```

### Step 7: Verify Setup

```bash
# Restart storage service
npm run dev:storage

# Check logs for success message:
# ✅ OSS connection test successful for bucket: your-bucket-name
```

## 🔍 Common Issues & Solutions

### Issue: `getaddrinfo ENOTFOUND`
**Cause**: Bucket doesn't exist or wrong region
**Solution**:
- Check bucket name in OSS Console
- Verify region matches your bucket
- Ensure bucket is not deleted

### Issue: `AccessDenied`
**Cause**: Insufficient permissions
**Solution**:
- Grant `AliyunOSSFullAccess` policy to RAM user
- Check if AccessKey is active (not expired)

### Issue: `SignatureDoesNotMatch`
**Cause**: Wrong AccessKey Secret
**Solution**:
- Regenerate AccessKey in RAM Console
- Update both ID and Secret in .env

### Issue: `InvalidBucketName`
**Cause**: Bucket name format invalid
**Solution**:
- Bucket names must be globally unique
- Use lowercase letters, numbers, hyphens
- 3-63 characters long

## 🧪 Testing OSS Connection

### Manual Test Script

Create `test-oss.js`:

```javascript
const OSS = require('ali-oss');

const client = new OSS({
  region: 'your-region',
  accessKeyId: 'your-access-key-id',
  accessKeySecret: 'your-access-key-secret',
  bucket: 'your-bucket-name'
});

async function testConnection() {
  try {
    await client.head();
    console.log('✅ OSS connection successful!');
  } catch (error) {
    console.error('❌ OSS connection failed:', error.message);
  }
}

testConnection();
```

Run with: `node test-oss.js`

## 📊 OSS Pricing Information

- **Free Tier**: 5GB storage, 5GB download, 1GB upload/month
- **Standard Storage**: ~$0.023/GB/month
- **Data Transfer**: ~$0.12/GB (first 1GB free)

## 🚀 Production Considerations

1. **Enable CDN**: Use Alibaba Cloud CDN for faster global access
2. **Backup Strategy**: Implement cross-region replication
3. **Monitoring**: Set up CloudMonitor for OSS metrics
4. **Security**: Use RAM roles instead of long-term access keys
5. **Cost Optimization**: Use lifecycle policies for old files

## 📞 Support

- [OSS Documentation](https://www.alibabacloud.com/help/en/object-storage-service/)
- [OSS Console](https://oss.console.aliyun.com/)
- [RAM Console](https://ram.console.aliyun.com/)

## ✅ Quick Verification Checklist

- [ ] Alibaba Cloud account created and verified
- [ ] OSS service enabled
- [ ] RAM user created with programmatic access
- [ ] AccessKey ID and Secret saved securely
- [ ] OSS bucket created in correct region
- [ ] RAM user has AliyunOSSFullAccess policy
- [ ] .env file updated with correct values
- [ ] OSS_TEST_CONNECTION=true in .env
- [ ] Service restarted and shows success message

---

**Need Help?** Check the [OSS Troubleshooting FAQ](https://www.alibabacloud.com/help/en/object-storage-service/latest/troubleshooting) or contact Alibaba Cloud support.
