const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const app = require('../server/app');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SCREENSHOT_DIR = path.join(__dirname, '..', 'docs', 'screenshots', 'light-theme');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const VIEWPORTS = [
  { name: 'desktop-1920x1080', width: 1920, height: 1080 },
  { name: 'desktop-1440x900',  width: 1440, height: 900 },
  { name: 'desktop-1366x768',  width: 1366, height: 768 },
  { name: 'desktop-1280x720',  width: 1280, height: 720 },
  { name: 'desktop-1280x600',  width: 1280, height: 600 },
  { name: 'mobile-390x844',    width: 390,  height: 844, isMobile: true },
  { name: 'mobile-360x740',    width: 360,  height: 740, isMobile: true }
];

async function run() {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;
  console.log(`Test server running at ${baseUrl}`);

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  const results = [];

  for (const vp of VIEWPORTS) {
    console.log(`\nTesting viewport: ${vp.name} (${vp.width}x${vp.height})...`);
    await page.setViewport({
      width: vp.width,
      height: vp.height,
      isMobile: !!vp.isMobile
    });

    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle0' });

    // Check horizontal overflow
    const overflowCheck = await page.evaluate(() => {
      const docW = document.documentElement.scrollWidth;
      const winW = window.innerWidth;
      return {
        hasHorizontalOverflow: docW > winW,
        scrollWidth: docW,
        innerWidth: winW,
        overflowDelta: Math.max(0, docW - winW)
      };
    });

    // Check section heights
    const sectionHeights = await page.evaluate(() => {
      const header = document.querySelector('.site-header');
      const headerH = header ? header.offsetHeight : 68;
      const sections = Array.from(document.querySelectorAll('.section-viewport-fit'));
      return sections.map((sec, idx) => {
        const id = sec.id || `section-${idx + 1}`;
        const rect = sec.getBoundingClientRect();
        return {
          id,
          height: Math.round(rect.height),
          viewportHeight: window.innerHeight,
          availableHeight: window.innerHeight - headerH,
          fitsInWindow: rect.height <= (window.innerHeight - headerH + 20) // 20px tolerance
        };
      });
    });

    console.log(`  Overflow check: ${overflowCheck.hasHorizontalOverflow ? 'FAILED (' + overflowCheck.overflowDelta + 'px)' : 'PASSED (0px overflow)'}`);
    console.log(`  Sections measured (${sectionHeights.length} viewport-fit sections):`);
    for (const sh of sectionHeights) {
      console.log(`    ${sh.id}: ${sh.height}px (Available: ${sh.availableHeight}px) -> ${sh.fitsInWindow ? 'FITS' : 'OVERFLOW'}`);
    }

    // Capture screenshot
    const shotPath = path.join(SCREENSHOT_DIR, `${vp.name}-home.png`);
    await page.screenshot({ path: shotPath, fullPage: false });
    console.log(`  Saved screenshot: ${shotPath}`);

    results.push({
      viewport: vp.name,
      dimensions: `${vp.width}x${vp.height}`,
      overflowCheck,
      sectionHeights
    });
  }

  // Also capture modal dialog test on desktop-1440x900
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/utilities`, { waitUntil: 'networkidle0' });
  // Click first enquiry button to trigger modal
  await page.click('[data-enquiry-trigger]');
  await new Promise(r => setTimeout(r, 600));
  const modalShotPath = path.join(SCREENSHOT_DIR, 'modal-utility-light.png');
  await page.screenshot({ path: modalShotPath, fullPage: false });
  console.log(`\nSaved modal screenshot: ${modalShotPath}`);

  // Also capture retailer login page on desktop-1440x900
  await page.goto(`${baseUrl}/retailer/login`, { waitUntil: 'networkidle0' });
  const loginShotPath = path.join(SCREENSHOT_DIR, 'retailer-login-light.png');
  await page.screenshot({ path: loginShotPath, fullPage: false });
  console.log(`Saved retailer login screenshot: ${loginShotPath}`);

  // Also capture tools/gift-card-balance on desktop-1440x900
  await page.goto(`${baseUrl}/tools/gift-card-balance`, { waitUntil: 'networkidle0' });
  const balanceShotPath = path.join(SCREENSHOT_DIR, 'balance-tool-light.png');
  await page.screenshot({ path: balanceShotPath, fullPage: false });
  console.log(`Saved balance tool screenshot: ${balanceShotPath}`);

  await browser.close();
  server.close();

  // Save summary JSON
  const summaryFile = path.join(SCREENSHOT_DIR, 'viewport-test-results.json');
  fs.writeFileSync(summaryFile, JSON.stringify(results, null, 2), 'utf8');
  console.log(`\nSaved test results summary to ${summaryFile}`);
}

run().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
