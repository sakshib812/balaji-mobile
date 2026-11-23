/**
 * Balaji Mobile - Route & Navigation Verification Tests
 */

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
  assert.equal(data.service, 'Balaji Mobile Core');
});

test('GET / renders home page with status 200 and Balaji Mobile branding', async () => {
  const { status, text, headers } = await fetchRoute('/');
  assert.equal(status, 200);
  assert.ok(text.includes('Balaji Mobile'));
  assert.ok(text.includes('M/s. Shri Bala Ji Mobile'));
  assert.ok(text.includes('94170-24178'));
  // Security Header check
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
});

test('Every navigation route returns 200 OK (no 404s)', async () => {
  const navRoutes = [
    '/mobile',
    '/utilities',
    '/gift-cards',
    '/contact'
  ];

  for (const route of navRoutes) {
    const { status, text } = await fetchRoute(route);
    assert.equal(status, 200, `Route ${route} returned status ${status}`);
    assert.ok(text.includes('Balaji Mobile'), `Route ${route} missing brand title`);
    assert.ok(!text.includes('404'), `Route ${route} rendered 404`);
  }
});

test('Every footer policy & quick link returns 200 OK (no 404s)', async () => {
  const footerRoutes = [
    '/privacy-policy',
    '/refund-policy',
    '/terms',
    '/retailer/login'
  ];

  for (const route of footerRoutes) {
    const { status, text } = await fetchRoute(route);
    assert.equal(status, 200, `Route ${route} returned status ${status}`);
    assert.ok(text.includes('Balaji Mobile'), `Route ${route} missing brand title`);
    assert.ok(!text.includes('404'), `Route ${route} rendered 404`);
  }
});

test('GET /dev/styleguide returns 200 in non-production mode', async () => {
  const { status, text } = await fetchRoute('/dev/styleguide');
  assert.equal(status, 200);
  assert.ok(text.includes('Electric Sapphire &amp; Titanium'));
  assert.ok(text.includes('Contrast Matrix'));
});
