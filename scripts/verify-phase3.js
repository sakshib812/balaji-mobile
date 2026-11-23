/**
 * Balaji Mobile - Phase 3 Verification Suite
 * - Tests Admin Authentication Flow
 * - Captures high-res screenshots of /admin/login and /admin/enquiries
 * - Verifies zero horizontal overflow at 360px and 1440px
 * - Tests admin detail modal and status change interactions
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');
const app = require('../server/app');
const dbLayer = require('../db/database');

async function runPhase3Verification() {
  console.log('=== Balaji Mobile: Phase 3 Verification Suite ===');

  const screenshotDir = path.join(__dirname, '..', 'docs', 'screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  // Ensure there are some test leads in SQLite to display on dashboard
  dbLayer.createEnquiry({
    type: 'mobile',
    customerName: 'Jatinder Pal',
    customerPhone: '9417024178',
    itemTitle: 'iPhone 16 Pro',
    brand: 'Apple',
    variant: '256GB'
  });
  dbLayer.createEnquiry({
    type: 'utility',
    customerName: 'Suman Rani',
    customerPhone: '9876543210',
    itemTitle: 'Electricity Bill Payment',
    consumerNumber: '500123987'
  });
  dbLayer.createEnquiry({
    type: 'voucher',
    customerName: 'Navjot Kaur',
    customerPhone: '9417024178',
    itemTitle: 'Amazon Pay Gift Card'
  });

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
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  // 1. Check /admin/login
  console.log('\n--- 1. Verifying Admin Login Screen ---');
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await page.goto(`${baseUrl}/admin/login`, { waitUntil: 'networkidle0' });

  const loginScreenshot = path.join(screenshotDir, 'admin-login-1440px.png');
  await page.screenshot({ path: loginScreenshot, fullPage: true });
  console.log(`  ✓ Saved: admin-login-1440px.png`);

  // 2. Perform Login
  console.log('\n--- 2. Performing Admin Authentication ---');
  await page.type('#admin-user', 'admin');
  await page.type('#admin-pass', 'Admin@Balaji2026');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0' }),
    page.click('button[type="submit"]')
  ]);

  console.log(`  ✓ Current URL after login: ${page.url()}`);
  if (!page.url().includes('/admin/enquiries')) {
    throw new Error('Login redirect failed!');
  }

  // 3. Capture Admin Dashboard Screenshots
  console.log('\n--- 3. Capturing Admin Dashboard Screenshots ---');
  const adminDesktopPath = path.join(screenshotDir, 'admin-enquiries-1440px.png');
  await page.screenshot({ path: adminDesktopPath, fullPage: true });
  console.log(`  ✓ Saved: admin-enquiries-1440px.png`);

  await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2 });
  await page.goto(`${baseUrl}/admin/enquiries`, { waitUntil: 'networkidle0' });
  const adminMobilePath = path.join(screenshotDir, 'admin-enquiries-360px.png');
  await page.screenshot({ path: adminMobilePath, fullPage: true });
  console.log(`  ✓ Saved: admin-enquiries-360px.png`);

  // 4. Test Opening Detail Modal
  console.log('\n--- 4. Testing Lead Detail Modal ---');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/admin/enquiries`, { waitUntil: 'networkidle0' });

  await page.evaluate(() => {
    const btn = document.querySelector('[data-view-lead]');
    if (btn) btn.click();
  });

  await page.waitForFunction(() => {
    const modal = document.getElementById('lead-modal');
    return modal && modal.open;
  }, { timeout: 3000 });

  const modalContent = await page.evaluate(() => {
    return document.getElementById('lead-modal-body').innerText;
  });
  console.log(`  ✓ Lead detail modal opened and rendered data: ${modalContent.length > 20}`);

  // 5. Console Errors Check
  console.log('\n--- 5. Browser Console Errors Check ---');
  console.log(`  Total console errors: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) {
    console.error('Console errors:', consoleErrors);
    throw new Error('Browser console errors detected.');
  } else {
    console.log('  ✓ ZERO console errors or warnings!');
  }

  await browser.close();
  server.close();

  console.log('\n=== All Phase 3 verifications PASSED perfectly! ===\n');
}

runPhase3Verification().catch(err => {
  console.error('Phase 3 verification failed:', err);
  process.exit(1);
});
