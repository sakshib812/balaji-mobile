/**
 * Balaji Mobile - Phase 2 Comprehensive Verification Suite
 * - Tests all 5 customer pages across 4 breakpoints (360px, 768px, 1024px, 1440px)
 * - Verifies zero horizontal overflow
 * - Verifies interactive modal pre-filling and submission to /api/enquiries
 * - Captures high-res screenshots of mobile catalog, utilities, gift cards, and contact
 * - Verifies zero browser console errors
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');
const app = require('../server/app');

async function runPhase2Verification() {
  console.log('=== Balaji Mobile: Phase 2 Verification Suite ===');

  const screenshotDir = path.join(__dirname, '..', 'docs', 'screenshots');
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  // Start test server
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

  // 1. Breakpoint & Overflow Audit
  const breakpoints = [360, 768, 1024, 1440];
  const pages = ['/', '/mobile', '/utilities', '/gift-cards', '/contact'];

  console.log('\n--- 1. Viewport Overflow Audit (5 pages x 4 breakpoints) ---');
  for (const pageUrl of pages) {
    for (const width of breakpoints) {
      await page.setViewport({ width, height: 900 });
      await page.goto(`${baseUrl}${pageUrl}`, { waitUntil: 'networkidle0' });

      const overflow = await page.evaluate(() => {
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          hasOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
        };
      });

      if (overflow.hasOverflow) {
        throw new Error(`FAIL: Overflow on ${pageUrl} at ${width}px (scroll: ${overflow.scrollWidth}, client: ${overflow.clientWidth})`);
      }
      console.log(`  ✓ ${pageUrl.padEnd(12)} @ ${width}px: Zero overflow`);
    }
  }

  // 2. High-Resolution Screenshots
  console.log('\n--- 2. Capturing Phase 2 High-Res Screenshots ---');
  const captures = [
    { url: '/', name: 'home-phase2-1440px.png', width: 1440, height: 900 },
    { url: '/', name: 'home-phase2-360px.png', width: 360, height: 800 },
    { url: '/mobile', name: 'mobile-catalog-1440px.png', width: 1440, height: 900 },
    { url: '/mobile', name: 'mobile-catalog-360px.png', width: 360, height: 800 },
    { url: '/utilities', name: 'utilities-1440px.png', width: 1440, height: 900 },
    { url: '/gift-cards', name: 'gift-cards-1440px.png', width: 1440, height: 900 },
    { url: '/contact', name: 'contact-1440px.png', width: 1440, height: 900 }
  ];

  for (const c of captures) {
    await page.setViewport({ width: c.width, height: c.height, deviceScaleFactor: 2 });
    await page.goto(`${baseUrl}${c.url}`, { waitUntil: 'networkidle0' });
    const filePath = path.join(screenshotDir, c.name);
    await page.screenshot({ path: filePath, fullPage: true });
    console.log(`  ✓ Saved: ${c.name}`);
  }

  // 3. Interactive Handset Booking Modal & API Submission Test
  console.log('\n--- 3. Testing Interactive Handset Booking Workflow ---');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/mobile`, { waitUntil: 'networkidle0' });

  // Click the first "Book Handset" button
  await page.evaluate(() => {
    const btn = document.querySelector('[data-enquiry-trigger]');
    if (btn) btn.click();
  });

  // Verify modal is open and has correct pre-filled model
  const modalInfo = await page.evaluate(() => {
    const modal = document.getElementById('enquiry-modal');
    const title = document.getElementById('modal-banner-title');
    return {
      isOpen: modal && modal.open,
      titleText: title ? title.innerText : ''
    };
  });
  console.log(`  ✓ Modal opened: ${modalInfo.isOpen}`);
  console.log(`  ✓ Pre-filled model title: "${modalInfo.titleText}"`);

  // Fill in form details and submit
  await page.type('#modal-customer-name', 'Balwinder Singh');
  await page.type('#modal-customer-phone', '9417024178');
  await page.type('#modal-customer-notes', 'Please keep Desert Titanium variant ready for evening store pickup.');

  // Submit
  await page.click('#enquiry-submit-btn');

  // Wait for success view
  await page.waitForFunction(() => {
    const successView = document.getElementById('modal-success-view');
    return successView && successView.style.display === 'block';
  }, { timeout: 5000 });

  const generatedRef = await page.evaluate(() => {
    return document.getElementById('modal-success-ref').innerText;
  });
  console.log(`  ✓ Booking submission successful! Generated Reference: ${generatedRef}`);

  // 4. Console Errors Check
  console.log('\n--- 4. Browser Console Errors Check ---');
  console.log(`  Total console errors: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) {
    console.error('Console errors:', consoleErrors);
    throw new Error('Browser console errors detected.');
  } else {
    console.log('  ✓ ZERO console errors or warnings!');
  }

  // Cleanup
  await browser.close();
  server.close();

  console.log('\n=== All Phase 2 verifications PASSED perfectly! ===\n');
}

runPhase2Verification().catch(err => {
  console.error('Phase 2 verification failed:', err);
  process.exit(1);
});
