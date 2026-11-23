/**
 * Verification Script for Retailer Portal Login Light Theme Screen
 */
const puppeteer = require('puppeteer-core');
const http = require('http');
const path = require('path');
const fs = require('fs');
const app = require('../server/app');

async function run() {
  console.log('Testing Retailer Portal Login Light Theme UI...');
  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    const screenshotDir = path.join(__dirname, '../docs/screenshots/redesign');
    if (!fs.existsSync(screenshotDir)) {
      fs.mkdirSync(screenshotDir, { recursive: true });
    }

    // 1. Desktop 1440x900
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
    await page.goto(`${baseUrl}/portal/login`, { waitUntil: 'networkidle0' });

    // Check overflow
    const overflowDesktop = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    console.log(`  Desktop horizontal overflow: ${overflowDesktop ? 'FAIL' : 'PASS (0px)'}`);

    const desktopPath = path.join(screenshotDir, 'portal-login-light-1440px.png');
    await page.screenshot({ path: desktopPath, fullPage: true });
    console.log(`  Saved screenshot: ${desktopPath}`);

    // Also update docs/screenshots/portal-login-1440px.png
    await page.screenshot({ path: path.join(__dirname, '../docs/screenshots/portal-login-1440px.png'), fullPage: true });

    // 2. Mobile 360x800
    await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2 });
    await page.goto(`${baseUrl}/portal/login`, { waitUntil: 'networkidle0' });

    const overflowMobile = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    console.log(`  Mobile horizontal overflow: ${overflowMobile ? 'FAIL' : 'PASS (0px)'}`);

    const mobilePath = path.join(screenshotDir, 'portal-login-light-360px.png');
    await page.screenshot({ path: mobilePath, fullPage: true });
    console.log(`  Saved screenshot: ${mobilePath}`);

    console.log('Retailer Portal Login verification completed successfully!');
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
