const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false }); // false = you SEE the window
  const page = await browser.newPage();
  await page.goto('https://example.com');
  console.log('Page title:', await page.title());
  await page.waitForTimeout(5000); // stay open 5 seconds so you can look at it
  await browser.close();
})();