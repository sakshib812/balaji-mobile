const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');
const app = require('../server/app');

async function testModal() {
  console.log('Testing Enquiry Modal Card UI...');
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

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/utilities`, { waitUntil: 'networkidle0' });

  // Click on the first enquiry trigger (e.g. Electricity Bill Payment)
  const trigger = await page.$('[data-enquiry-trigger]');
  if (trigger) {
    await trigger.click();
    await new Promise(r => setTimeout(r, 400)); // wait for dialog open animation
  }

  const screenshotDir = path.join(__dirname, '..', 'docs', 'screenshots', 'redesign');
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });
  const modalPath = path.join(screenshotDir, 'enquiry-modal-card.png');
  await page.screenshot({ path: modalPath });
  console.log('Saved screenshot of updated modal card:', modalPath);

  await browser.close();
  server.close();
  console.log('Modal Card test complete!');
}

testModal().catch(err => {
  console.error(err);
  process.exit(1);
});
