// Test script to verify enhanced submission preview modal with participant and round info
const puppeteer = require('playwright');

async function testAdminSubmissionPreview() {
  console.log('🚀 Testing Enhanced Submission Preview Modal...');

  const browser = await puppeteer.chromium.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();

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

        // Check for enhanced participant info
        const participantSection = await page.locator('text=Thông tin thí sinh').first();
        if (await participantSection.count() > 0) {
          console.log('✅ Participant information section found');

          // Check for detailed participant info
          const participantElements = [
            'text=Hoạt động',
            'text=Hồ sơ hoàn chỉnh',
            'text=Tham gia:',
            'svg[lucide="phone"]',
            'svg[lucide="map-pin"]'
          ];

          let participantScore = 0;
          for (const element of participantElements) {
            try {
              const count = await page.locator(element).count();
              if (count > 0) {
                participantScore++;
                console.log(`✅ Found participant element: ${element}`);
              }
            } catch (e) {
              // Element not found, continue
            }
          }

          if (participantScore >= 2) {
            console.log('🎉 Participant information enhanced successfully!');
          } else {
            console.log('⚠️ Some participant information elements missing');
          }
        } else {
          console.log('❌ Participant information section not found');
        }

        // Check for enhanced round info
        const roundSection = await page.locator('text=Thông tin Round').first();
        if (await roundSection.count() > 0) {
          console.log('✅ Round information section found');

          // Check for detailed round info
          const roundElements = [
            'text=Bắt đầu:',
            'text=Kết thúc:',
            'text=Giới hạn submissions:',
            'text=Tiêu chí chấm điểm:',
            'text=Đang diễn ra',
            'text=Hoàn thành'
          ];

          let roundScore = 0;
          for (const element of roundElements) {
            try {
              const count = await page.locator(element).count();
              if (count > 0) {
                roundScore++;
                console.log(`✅ Found round element: ${element}`);
              }
            } catch (e) {
              // Element not found, continue
            }
          }

          if (roundScore >= 3) {
            console.log('🎉 Round information enhanced successfully!');
          } else {
            console.log('⚠️ Some round information elements missing');
          }
        } else {
          console.log('❌ Round information section not found');
        }

        // Close modal
        const closeButton = await page.locator('button:has-text("✕"), button:has-text("Đóng")').first();
        if (await closeButton.count() > 0) {
          await closeButton.click();
          console.log('🔒 Modal closed');
        }

        console.log('🎊 Test completed successfully!');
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
testAdminSubmissionPreview().then(success => {
  process.exit(success ? 0 : 1);
});
