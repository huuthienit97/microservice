const fetch = require('node-fetch');
const FormData = require('form-data');

// Test upload to storage service
async function testUpload() {
  console.log('🚀 Testing upload to Storage Service...\n');

  // Login first to get token
  const loginResponse = await fetch('http://localhost:7001/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: 'hongochai10@icloud.com',
      password: 'Hai@2025'
    })
  });

  if (!loginResponse.ok) {
    console.log('❌ Login failed');
    return;
  }

  const loginData = await loginResponse.json();
  const authToken = loginData.data?.token || loginData.token;
  const userId = loginData.data?.user?.id || loginData.user?.id;

  console.log(`✅ Logged in as: ${userId}`);

  // Create a simple PNG file (1x1 transparent PNG)
  const testImageBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

  // Try different FormData approaches
  console.log('📤 Testing FormData upload...');

  const formData = new FormData();
  formData.append('file', testImageBuffer, {
    filename: 'test-image.png',
    contentType: 'image/png'
  });
  formData.append('folderPath', 'test-uploads');
  formData.append('metadata', JSON.stringify({
    uploadedBy: userId,
    service: 'test-script',
    uploadedAt: new Date().toISOString()
  }));

  console.log('FormData headers:', formData.getHeaders());

  const uploadResponse = await fetch('http://localhost:7003/api/files/upload', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${authToken}`,
      ...formData.getHeaders()
    },
    body: formData
  });

  console.log(`Upload response status: ${uploadResponse.status}`);

  const responseText = await uploadResponse.text();
  console.log('Upload response:', responseText);

  if (uploadResponse.ok) {
    const uploadResult = JSON.parse(responseText);
    if (uploadResult.success) {
      console.log('✅ Upload successful!');
      console.log(`File ID: ${uploadResult.data.id}`);
      console.log(`File URL: ${uploadResult.data.originalUrl}`);
    } else {
      console.log('❌ Upload failed with success=false');
    }
  } else {
    console.log('❌ Upload failed with HTTP error');
  }
}

testUpload().catch(console.error);
