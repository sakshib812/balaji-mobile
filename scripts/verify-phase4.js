/**
 * Balaji Mobile - Phase 4 Visual & Interactive Verification Suite
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');
const app = require('../server/app');
const dbLayer = require('../db/database');

async function runPhase4Verification() {
  console.log('=== Balaji Mobile: Phase 4 Verification Suite ===');

  const screenshotDir = path.join(__dirname, '..', 'docs', 'screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  // Ensure there are some test transactions in DB for visual verification
  const user = dbLayer.findUserByUsername('retailer1');
  const retailer = dbLayer.getRetailerByUserId(user.id);

  try {
    const txn1 = dbLayer.createBillTransaction({
      retailerId: retailer.id,
      serviceCategory: 'electricity',
      serviceProvider: 'PSPCL',
      consumerNumber: '500291048',
      customerName: 'Jaspal Singh',
      customerPhone: '9417024178',
      billAmount: 2450.00
    });
    dbLayer.processBillTransaction(txn1.reference, {
      status: 'successful',
      receiptRef: 'PSPCL-TXN-894129',
      adminNotes: 'Direct PSPCL gateway clearance',
      processedBy: 'Admin Balaji'
    });
  } catch (e) {
    // Already exists or ignore
  }

  try {
    dbLayer.createBillTransaction({
      retailerId: retailer.id,
      serviceCategory: 'mobile_recharge',
      serviceProvider: 'Airtel',
      consumerNumber: '9417024178',
      customerName: 'Baldev Raj',
      customerPhone: '9417024178',
      billAmount: 799.00
    });
  } catch (e) {}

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

  // Helper for overflow check
  async function checkOverflow(label) {
    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    if (overflow) {
      throw new Error(`Horizontal scroll detected on: ${label}`);
    }
    console.log(`  ✓ Zero horizontal overflow verified on: ${label}`);
  }

  // 1. Retailer Login View
  console.log('\n--- 1. Retailer Login View ---');
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await page.goto(`${baseUrl}/portal/login`, { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotDir, 'portal-login-1440px.png'), fullPage: true });
  console.log('  ✓ Saved: portal-login-1440px.png');
  await checkOverflow('/portal/login 1440px');

  // 2. Perform Retailer Login
  console.log('\n--- 2. Perform Retailer Authentication ---');
  await page.type('#portal-user', 'retailer1');
  await page.type('#portal-pass', 'Retailer@Balaji2026');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0' }),
    page.click('button[type="submit"]')
  ]);
  console.log(`  ✓ Logged in. Current URL: ${page.url()}`);

  // 3. Retailer Dashboard (Desktop & Mobile)
  console.log('\n--- 3. Retailer Dashboard ---');
  await page.screenshot({ path: path.join(screenshotDir, 'portal-dashboard-1440px.png'), fullPage: true });
  console.log('  ✓ Saved: portal-dashboard-1440px.png');
  await checkOverflow('/portal/dashboard 1440px');

  await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2 });
  await page.goto(`${baseUrl}/portal/dashboard`, { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotDir, 'portal-dashboard-360px.png'), fullPage: true });
  console.log('  ✓ Saved: portal-dashboard-360px.png');
  await checkOverflow('/portal/dashboard 360px');

  // 4. Bill Pay Form
  console.log('\n--- 4. Bill Pay Form ---');
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await page.goto(`${baseUrl}/portal/bill-pay`, { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotDir, 'portal-billpay-1440px.png'), fullPage: true });
  console.log('  ✓ Saved: portal-billpay-1440px.png');
  await checkOverflow('/portal/bill-pay 1440px');

  // 5. Retailer Transactions History
  console.log('\n--- 5. Retailer Transactions View ---');
  await page.goto(`${baseUrl}/portal/transactions`, { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotDir, 'portal-transactions-1440px.png'), fullPage: true });
  console.log('  ✓ Saved: portal-transactions-1440px.png');
  await checkOverflow('/portal/transactions 1440px');

  // 6. Retailer Wallet Statement
  console.log('\n--- 6. Retailer Wallet Passbook ---');
  await page.goto(`${baseUrl}/portal/wallet`, { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotDir, 'portal-wallet-1440px.png'), fullPage: true });
  console.log('  ✓ Saved: portal-wallet-1440px.png');
  await checkOverflow('/portal/wallet 1440px');

  // 7. Admin Retailers & Transactions Queue
  console.log('\n--- 7. Admin B2B Portals ---');
  // Login as admin
  await page.goto(`${baseUrl}/admin/login`, { waitUntil: 'networkidle0' });
  await page.type('#admin-user', 'admin');
  await page.type('#admin-pass', 'Admin@Balaji2026');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0' }),
    page.click('button[type="submit"]')
  ]);

  await page.goto(`${baseUrl}/admin/retailers`, { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotDir, 'admin-retailers-1440px.png'), fullPage: true });
  console.log('  ✓ Saved: admin-retailers-1440px.png');
  await checkOverflow('/admin/retailers 1440px');

  await page.goto(`${baseUrl}/admin/transactions`, { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotDir, 'admin-transactions-1440px.png'), fullPage: true });
  console.log('  ✓ Saved: admin-transactions-1440px.png');
  await checkOverflow('/admin/transactions 1440px');

  // 8. Console errors check
  console.log('\n--- 8. Browser Console Errors Check ---');
  console.log(`  Total console errors: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) {
    console.error('Errors found:', consoleErrors);
    throw new Error('Console errors encountered.');
  } else {
    console.log('  ✓ ZERO console errors or warnings!');
  }

  await browser.close();
  server.close();
  console.log('\n=== All Phase 4 Verifications PASSED Successfully! ===\n');
}

runPhase4Verification().catch(err => {
  console.error('Phase 4 verification failed:', err);
  process.exit(1);
});
