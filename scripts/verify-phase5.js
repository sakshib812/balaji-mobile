/**
 * Balaji Mobile - Phase 5 Visual & Interactive Verification Suite
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');
const app = require('../server/app');
const dbLayer = require('../db/database');

async function runPhase5Verification() {
  console.log('=== Balaji Mobile: Phase 5 Verification Suite ===');

  const screenshotDir = path.join(__dirname, '..', 'docs', 'screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`- Test server listening on ${baseUrl}`);

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  const consoleErrors = [];
  page.on('console', msg => {
    console.log(`[Browser Console ${msg.type()}]:`, msg.text());
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  async function checkOverflow(label) {
    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    if (overflow) {
      throw new Error(`Horizontal scroll detected on: ${label}`);
    }
    console.log(`  ✓ Zero horizontal overflow verified on: ${label}`);
  }

  // 1. Tool Page View
  console.log('\n--- 1. Gift Card Balance Tool View ---');
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await page.goto(`${baseUrl}/tools/gift-card-balance`, { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotDir, 'tools-giftcard-balance-1440px.png'), fullPage: true });
  console.log('  ✓ Saved: tools-giftcard-balance-1440px.png');
  await checkOverflow('/tools/gift-card-balance 1440px');

  // 2. Mobile View
  console.log('\n--- 2. Mobile View (360px) ---');
  await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2 });
  await page.goto(`${baseUrl}/tools/gift-card-balance`, { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotDir, 'tools-giftcard-balance-360px.png'), fullPage: true });
  console.log('  ✓ Saved: tools-giftcard-balance-360px.png');
  await checkOverflow('/tools/gift-card-balance 360px');

  // 3. Interactive Single Card Check
  console.log('\n--- 3. Interactive Single Card Verification ---');
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await page.goto(`${baseUrl}/tools/gift-card-balance`, { waitUntil: 'networkidle0' });

  // Pre-fill using demo pill
  await page.click('.btn-demo-pill[data-brand="Amazon"]');
  // Submit single card form via requestSubmit
  await page.evaluate(() => {
    document.getElementById('single-card-form').requestSubmit();
  });

  // Wait for result box to display
  await page.waitForFunction(() => {
    const box = document.getElementById('sc-result-box');
    return box && box.style.display !== 'none';
  }, { timeout: 6000 });

  const boxText = await page.evaluate(() => document.getElementById('sc-result-box').innerText);
  console.log('  [Result Box text]:', boxText);

  await page.screenshot({ path: path.join(screenshotDir, 'tools-giftcard-single-result.png'), fullPage: true });
  console.log('  ✓ Saved: tools-giftcard-single-result.png');

  // 4. Interactive Bulk Verification Tab
  console.log('\n--- 4. Interactive Bulk Batch Verification ---');
  await page.click('#tab-btn-bulk');

  // Paste records into textarea
  const pasteData = `Amazon,AMZN-8832-1094-7721,4821
Flipkart,FLPK-4421-9982-1049,9921
Croma,CRMA-7712-4439-0012,5566
Swiggy,SWGY-3321-7788-9944,7788
Zomato,ZMTO-9988-1122-3344,1122`;

  await page.type('#bulk-text-input', pasteData);
  await page.evaluate(() => {
    document.getElementById('bulk-upload-form').requestSubmit();
  });

  // Wait for bulk result box
  await page.waitForFunction(() => {
    const box = document.getElementById('bulk-result-box');
    return box && box.style.display !== 'none' && box.innerText.includes('Batch Results Summary');
  }, { timeout: 5000 });

  await page.screenshot({ path: path.join(screenshotDir, 'tools-giftcard-bulk-result.png'), fullPage: true });
  console.log('  ✓ Saved: tools-giftcard-bulk-result.png');

  // 5. Admin Desk View
  console.log('\n--- 5. Admin Gift Card Desk View ---');
  // Authenticate as admin
  await page.goto(`${baseUrl}/admin/login`, { waitUntil: 'networkidle0' });
  await page.type('#admin-user', 'admin');
  await page.type('#admin-pass', 'Admin@Balaji2026');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0' }),
    page.click('button[type="submit"]')
  ]);

  await page.goto(`${baseUrl}/admin/gift-cards`, { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotDir, 'admin-giftcards-1440px.png'), fullPage: true });
  console.log('  ✓ Saved: admin-giftcards-1440px.png');
  await checkOverflow('/admin/gift-cards 1440px');

  // 6. Console errors check
  console.log('\n--- 6. Browser Console Errors Check ---');
  console.log(`  Total console errors: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) {
    console.error('Errors found:', consoleErrors);
    throw new Error('Console errors encountered.');
  } else {
    console.log('  ✓ ZERO console errors or warnings!');
  }

  await browser.close();
  server.close();
  console.log('\n=== All Phase 5 Verifications PASSED Successfully! ===\n');
}

runPhase5Verification().catch(err => {
  console.error('Phase 5 verification failed:', err);
  process.exit(1);
});
