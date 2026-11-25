/**
 * Balaji Mobile - Route & Navigation Verification Tests
 */

process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../server/app');

let server;
let baseUrl;

test.before((t, done) => {
  server = http.createServer(app);
  server.listen(0, () => {
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    done();
  });
});

test.after((t, done) => {
  server.close(done);
});

async function fetchRoute(routePath) {
  const res = await fetch(`${baseUrl}${routePath}`);
  const text = await res.text();
  return { status: res.status, headers: res.headers, text };
}

test('GET /api/health returns 200 OK and valid JSON', async () => {
  const { status, text } = await fetchRoute('/api/health');
  assert.equal(status, 200);
  const data = JSON.parse(text);
  assert.equal(data.status, 'ok');
  assert.equal(data.service, 'श्री Bala Ji Mobile Core');
});

test('GET / renders home page with status 200 and Balaji Mobile branding', async () => {
  const { status, text, headers } = await fetchRoute('/');
  assert.equal(status, 200);
  assert.ok(text.includes('श्री Bala Ji Mobile'));
  assert.ok(text.includes('M/s. श्री Bala Ji Mobile'));
  assert.ok(text.includes('94170-24178'));
  // Security Header check
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
});

test('Every navigation route returns 200 OK (no 404s)', async () => {
  const navRoutes = [
    '/',
    '/brands',
    '/services',
    '/mobile',
    '/utilities',
    '/gift-cards',
    '/contact',
    '/faq'
  ];

  for (const route of navRoutes) {
    const { status, text } = await fetchRoute(route);
    assert.equal(status, 200, `Route ${route} returned status ${status}`);
    assert.ok(text.includes('श्री Bala Ji Mobile'), `Route ${route} missing brand title`);
    assert.ok(!text.includes('404'), `Route ${route} rendered 404`);
  }
});

test('Every footer policy & quick link returns 200 OK (no 404s)', async () => {
  const footerRoutes = [
    '/privacy-policy',
    '/refund-policy',
    '/terms'
  ];

  for (const route of footerRoutes) {
    const { status, text } = await fetchRoute(route);
    assert.equal(status, 200, `Route ${route} returned status ${status}`);
    assert.ok(text.includes('श्री Bala Ji Mobile'), `Route ${route} missing brand title`);
    assert.ok(!text.includes('404'), `Route ${route} rendered 404`);
  }
});

test('Non-existent route renders branded 404 page with status 404', async () => {
  const { status, text } = await fetchRoute('/non-existent-page-test');
  assert.equal(status, 404);
  assert.ok(text.includes('404'));
  assert.ok(text.includes('Page Not Found'));
  assert.ok(text.includes('श्री Bala Ji Mobile'));
});

test('GET /mobile renders mobile handsets catalog with brand filters', async () => {
  const { status, text } = await fetchRoute('/mobile');
  assert.equal(status, 200);
  assert.ok(text.includes('iPhone 16 Pro'));
  assert.ok(text.includes('Galaxy S24 Ultra'));
  assert.ok(text.includes('OnePlus 12 5G'));
  assert.ok(text.includes('data-brand-filter="Apple"'));
  assert.ok(text.includes('data-brand-filter="Samsung"'));
});

test('GET /enquiry renders B2B handset enquiry page', async () => {
  const { status, text } = await fetchRoute('/enquiry');
  assert.equal(status, 200);
  assert.ok(text.includes('Product &amp; Handset Enquiry'));
  assert.ok(text.includes('Required Contact Details'));
});

test('GET /utilities renders utility services directory', async () => {
  const { status, text } = await fetchRoute('/utilities');
  assert.equal(status, 200);
  assert.ok(text.includes('Electricity Bill Payment'));
  assert.ok(text.includes('PSPCL'));
  assert.ok(text.includes('Mobile Recharge'));
  assert.ok(text.includes('Piped Gas &amp; LPG Cylinder Booking'));
});

test('GET /gift-cards renders gift voucher catalog with categories', async () => {
  const { status, text } = await fetchRoute('/gift-cards');
  assert.equal(status, 200);
  assert.ok(text.includes('Amazon Pay Gift Card'));
  assert.ok(text.includes('Flipkart Digital Voucher'));
  assert.ok(text.includes('data-voucher-tab="E-Commerce"'));
});

test('GET /gift-cards/:slug renders gift card detail page with amounts', async () => {
  const { status, text } = await fetchRoute('/gift-cards/amazon-pay');
  assert.equal(status, 200);
  assert.ok(text.includes('Amazon Pay'));
  assert.ok(text.includes('Gift card value'));
  assert.ok(text.includes('amount-chips-group'));
  assert.ok(text.includes('How gift cards work'));
});

test('POST /api/enquiries validates input and creates tracking reference', async () => {
  // Test 1: Missing Name
  const res1 = await fetch(`${baseUrl}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: '', customerPhone: '9417024178' })
  });
  assert.equal(res1.status, 400);

  // Test 2: Invalid Phone
  const res2 = await fetch(`${baseUrl}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: 'Manpreet', customerPhone: '123' })
  });
  assert.equal(res2.status, 400);

  // Test 3: Valid Mobile Booking
  const res3 = await fetch(`${baseUrl}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'mobile',
      customerName: 'Harpreet Singh',
      customerPhone: '9417024178',
      itemTitle: 'iPhone 16 Pro',
      brand: 'Apple',
      variant: '128GB'
    })
  });
  assert.equal(res3.status, 201);
  const data3 = await res3.json();
  assert.equal(data3.success, true);
  assert.ok(data3.reference.startsWith('BM-MOB-'));

  // Test 4: Valid Utility Bill Enquiry
  const res4 = await fetch(`${baseUrl}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'utility',
      customerName: 'Kulwinder Kaur',
      customerPhone: '9876543210',
      itemTitle: 'Electricity Bill Payment',
      consumerNumber: '3001234567'
    })
  });
  assert.equal(res4.status, 201);
  const data4 = await res4.json();
  assert.equal(data4.success, true);
  assert.ok(data4.reference.startsWith('BM-UTL-'));
});
