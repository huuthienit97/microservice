// Test script to verify participant info loading in SubmissionPreviewModal
const puppeteer = require('playwright');

async function testParticipantInfo() {
  console.log('🧪 Testing Participant Info Loading...');

  const browser = await puppeteer.chromium.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();

    // Listen for console logs
    page.on('console', msg => {
      if (msg.text().includes('Participant') || msg.text().includes('Round')) {
        console.log('🔍 Console:', msg.text());
      }
    });

    // Navigate to login page
    console.log('📝 Navigating to login page...');
    await page.goto('http://localhost:3001/en/login');

    // Wait for login form
    await page.waitForSelector('input[type="email"]');

    // Login with admin credentials
    console.log('🔐 Logging in with admin credentials...');
    await page.fill('input[type="email"]', 'hongochai10@icloud.com');
    await page.fill('input[type="password"]', 'Hai@2025');
    await page.click('button[type="submit"]');

    // Wait for redirect to dashboard
    await page.waitForURL('**/dashboard**', { timeout: 10000 });
    console.log('✅ Successfully logged in');

    // Navigate to admin challenges
    console.log('🏗️ Navigating to admin challenges...');
    await page.goto('http://localhost:3001/en/admin/challenges');

    // Wait for challenges list to load
    await page.waitForSelector('.challenge-card, .challenge-item, [data-testid="challenge-list"]', { timeout: 5000 });

    // Get first challenge link
    const challengeLink = await page.locator('a[href*="/admin/challenges/"]').first();
    if (await challengeLink.count() > 0) {
      const challengeUrl = await challengeLink.getAttribute('href');
      console.log('📋 Found challenge, navigating to:', challengeUrl);

      // Navigate to challenge detail
      await page.goto(`http://localhost:3001${challengeUrl}`);

      // Wait for submissions tab
      await page.waitForSelector('button:has-text("Submissions")', { timeout: 5000 });

      // Click submissions tab
      await page.click('button:has-text("Submissions")');
      console.log('📄 Switched to submissions tab');

      // Wait for submissions to load
      await page.waitForSelector('[data-testid="submission-item"], .submission-item, [class*="submission"]', { timeout: 5000 });

      // Look for view/preview button
      const previewButton = await page.locator('button:has-text("Xem chi tiết"), button:has-text("Preview"), [title*="chi tiết"]').first();
      if (await previewButton.count() > 0) {
        console.log('👁️ Found preview button, clicking...');
        await previewButton.click();

        // Wait for modal to appear
        await page.waitForSelector('[class*="modal"], .fixed.inset-0', { timeout: 3000 });
        console.log('📱 Modal opened successfully');

        // Wait a bit for API calls to complete
        await page.waitForTimeout(3000);

        // Check for participant info section
        const participantSection = await page.locator('text=Thông tin thí sinh').first();
        if (await participantSection.count() > 0) {
          console.log('✅ Participant information section found');

          // Check if detailed info is loaded
          const fullName = await page.locator('text=Hồ Ngọc Hải').count();
          const email = await page.locator('text=hongochai10@icloud.com').count();
          const phone = await page.locator('text=0876677771').count();

          if (fullName > 0) {
            console.log('🎉 Participant full name loaded correctly!');
          } else {
            console.log('❌ Participant full name not found');
          }

          if (email > 0) {
            console.log('🎉 Participant email loaded correctly!');
          } else {
            console.log('❌ Participant email not found');
          }

          if (phone > 0) {
            console.log('🎉 Participant phone loaded correctly!');
          } else {
            console.log('❌ Participant phone not found');
          }

          // Check for loading state
          const loadingText = await page.locator('text=Đang tải...').count();
          if (loadingText > 0) {
            console.log('⚠️ Still loading participant info...');
          }

        } else {
          console.log('❌ Participant information section not found');
        }

        // Close modal
        const closeButton = await page.locator('button:has-text("✕"), button:has-text("Đóng")').first();
        if (await closeButton.count() > 0) {
          await closeButton.click();
          console.log('🔒 Modal closed');
        }

        console.log('🎊 Test completed!');
        return true;

      } else {
        console.log('❌ No preview button found');
        return false;
      }

    } else {
      console.log('❌ No challenges found');
      return false;
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    return false;
  } finally {
    await browser.close();
  }
}

// Run the test
testParticipantInfo().then(success => {
  process.exit(success ? 0 : 1);
});
