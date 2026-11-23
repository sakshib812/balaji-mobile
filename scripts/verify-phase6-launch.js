/**
 * Balaji Mobile - Phase 6 Final Launch Verification Suite
 * Cross-page audit across all customer, retailer, and admin surfaces
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');
const app = require('../server/app');

async function runLaunchAudit() {
  console.log('=== Balaji Mobile: Phase 6 Final Launch Verification Suite ===');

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
    // Ignore intentional 404 status on 404 error testing page
    if (msg.type() === 'error' && !msg.text().includes('status of 404')) {
      consoleErrors.push({ url: page.url(), error: msg.text() });
    }
  });

  async function auditUrl(urlPath, viewport, screenshotName = null) {
    await page.setViewport({ width: viewport.width, height: viewport.height, deviceScaleFactor: 2 });
    await page.goto(`${baseUrl}${urlPath}`, { waitUntil: 'networkidle0' });

    // Check overflow
    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });

    if (overflow) {
      throw new Error(`[OVERFLOW ERROR] ${urlPath} at ${viewport.width}px exceeds viewport width!`);
    }

    if (screenshotName) {
      const outPath = path.join(screenshotDir, screenshotName);
      await page.screenshot({ path: outPath, fullPage: true });
      console.log(`  ✓ Checked ${urlPath} (${viewport.width}px) - Screenshot: ${screenshotName}`);
    } else {
      console.log(`  ✓ Checked ${urlPath} (${viewport.width}px) - 0 overflow`);
    }
  }

  console.log('\n--- 1. Auditing Public Customer Website ---');
  const publicPages = [
    { path: '/', name: 'home' },
    { path: '/mobile', name: 'mobile' },
    { path: '/utilities', name: 'utilities' },
    { path: '/gift-cards', name: 'gift-cards' },
    { path: '/contact', name: 'contact' },
    { path: '/tools/gift-card-balance', name: 'tool-giftcard-balance' },
    { path: '/privacy-policy', name: 'privacy-policy' },
    { path: '/refund-policy', name: 'refund-policy' },
    { path: '/terms', name: 'terms' },
    { path: '/non-existent-page-test', name: '404-error' }
  ];

  for (const p of publicPages) {
    // 1440px desktop
    await auditUrl(p.path, { width: 1440, height: 900 }, `launch-${p.name}-1440px.png`);
    // 360px mobile
    await auditUrl(p.path, { width: 360, height: 800 }, `launch-${p.name}-360px.png`);
  }

  console.log('\n--- 2. Auditing Retailer & Merchant B2B Portal ---');
  await auditUrl('/portal/login', { width: 1440, height: 900 }, 'launch-portal-login-1440px.png');
  // Log in as retailer
  await page.type('#portal-user', 'retailer1');
  await page.type('#portal-pass', 'Retailer@Balaji2026');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0' }),
    page.click('button[type="submit"]')
  ]);

  const portalPages = [
    { path: '/portal/dashboard', name: 'portal-dashboard' },
    { path: '/portal/bill-pay', name: 'portal-billpay' },
    { path: '/portal/transactions', name: 'portal-transactions' },
    { path: '/portal/wallet', name: 'portal-wallet' }
  ];

  for (const p of portalPages) {
    await auditUrl(p.path, { width: 1440, height: 900 }, `launch-${p.name}-1440px.png`);
    await auditUrl(p.path, { width: 360, height: 800 }, `launch-${p.name}-360px.png`);
  }

  console.log('\n--- 3. Auditing Admin Back-Office Console ---');
  await auditUrl('/admin/login', { width: 1440, height: 900 }, 'launch-admin-login-1440px.png');
  // Log in as admin
  await page.type('#admin-user', 'admin');
  await page.type('#admin-pass', 'Admin@Balaji2026');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0' }),
    page.click('button[type="submit"]')
  ]);

  const adminPages = [
    { path: '/admin/enquiries', name: 'admin-enquiries' },
    { path: '/admin/retailers', name: 'admin-retailers' },
    { path: '/admin/transactions', name: 'admin-transactions' },
    { path: '/admin/commissions', name: 'admin-commissions' },
    { path: '/admin/gift-cards', name: 'admin-giftcards' }
  ];

  for (const p of adminPages) {
    await auditUrl(p.path, { width: 1440, height: 900 }, `launch-${p.name}-1440px.png`);
    await auditUrl(p.path, { width: 360, height: 800 }, `launch-${p.name}-360px.png`);
  }

  console.log('\n--- 4. Browser Console Errors Check ---');
  console.log(`  Total console errors across all audited pages: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) {
    console.error('Console errors:', consoleErrors);
    throw new Error('Console errors encountered during launch audit.');
  } else {
    console.log('  ✓ ZERO console errors across entire site and portal suite!');
  }

  await browser.close();
  server.close();

  console.log('\n=== All Phase 6 Launch Audits PASSED 100%! ===\n');
}

runLaunchAudit().catch(err => {
  console.error('Launch audit failed:', err);
  process.exit(1);
});
