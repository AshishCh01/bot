const { chromium } = require('playwright');
const path = require('path');

async function joinMeeting(meetingUrl, botName = 'My Bot') {
  // Persistent profile — saves your Google login so future runs reuse it
  const context = await chromium.launchPersistentContext(
    path.join(__dirname, 'chrome-bot-profile'), // creates this folder inside your bot folder
    {
      headless: false,
      channel: 'chrome',
      permissions: ['camera', 'microphone'],
      args: [
        '--use-fake-ui-for-media-stream',
        '--disable-blink-features=AutomationControlled',
      ],
    }
  );

  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
  });

  const page = await context.newPage();

  try {
    await page.goto(meetingUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(8000);

    const nameInput = page.locator('input[aria-label="Your name"]');
    await nameInput.waitFor({ state: 'visible', timeout: 120000 });
    await nameInput.click();
    await nameInput.fill(botName);
    console.log('Name filled — now clicking join button');

    await page.click(
      'button:has-text("Ask to join"), button:has-text("Join now")',
      { timeout: 30000 }
    );
    console.log('Clicked join — now waiting to be admitted');

    let tick = 0;
    const checkInterval = setInterval(async () => {
      tick++;
      console.log(`[${tick * 5}s] Current URL:`, page.url());
      await page.screenshot({ path: `waiting_${tick}.png` });
    }, 5000);

    try {
      await page.waitForSelector(
        '[aria-label="Leave call"], [aria-label="Leave meeting"], [aria-label="End call"], [aria-label*="microphone" i], [aria-label*="camera" i]',
        { timeout: 120000 }
      );
    } finally {
      clearInterval(checkInterval);
    }

    console.log('Bot is in the meeting');
    return { context, page };

  } catch (err) {
    console.log('FAILED at some step — error below:');
    console.log(err.message);
    console.log('URL at time of failure:', page.url());
    await page.screenshot({ path: 'debug.png', fullPage: true });
    throw err;
  }
}

async function waitForMeetingEnd(page) {
  await page.waitForSelector(
    'text=/You left the call|removed from the meeting|Return to home screen/i',
    { timeout: 0 }
  );
  console.log('Meeting has ended');
}

(async () => {
  const meetingUrl = 'https://meet.google.com/uoz-nbbb-qhq';
  const { context, page } = await joinMeeting(meetingUrl);

  await waitForMeetingEnd(page);
  await context.close();
})();