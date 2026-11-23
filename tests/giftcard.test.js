/**
 * Balaji Mobile - Phase 5: Gift Card Balance Software & Tool Automated Tests
 */

const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const app = require('../server/app');
const dbLayer = require('../db/database');

test('Phase 5: Gift Card Balance Software Test Suite', async (t) => {
  let server;
  let baseUrl;

  await t.test('Server boot and port binding', async () => {
    server = http.createServer(app);
    await new Promise(resolve => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    assert.ok(port > 0);
  });

  await t.test('1. GET /tools/gift-card-balance returns 200 OK and renders software view', async () => {
    const res = await fetch(`${baseUrl}/tools/gift-card-balance`);
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Gift Card Balance & Validity Check Software'));
    assert.ok(html.includes('Single Card Check'));
    assert.ok(html.includes('Bulk Excel / CSV Batch Verification'));
  });

  await t.test('2. GET /tools/gift-card-balance/sample-template.csv returns valid downloadable CSV', async () => {
    const res = await fetch(`${baseUrl}/tools/gift-card-balance/sample-template.csv`);
    assert.strictEqual(res.status, 200);
    assert.ok(res.headers.get('content-type').includes('text/csv'));
    const content = await res.text();
    assert.ok(content.includes('Brand,CardNumber,PIN'));
    assert.ok(content.includes('AMZN-8832-1094-7721'));
  });

  await t.test('3. Single Card Verification: valid card with correct PIN returns valid status and balance', async () => {
    const res = await fetch(`${baseUrl}/api/gift-cards/verify-balance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand: 'Amazon',
        cardNumber: 'AMZN-8832-1094-7721',
        pinCode: '4821'
      })
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.result.status, 'valid');
    assert.strictEqual(data.result.balance, 2500);
    assert.ok(data.result.reference.startsWith('BM-GCB-'));
    assert.ok(data.result.cardNumberMasked.includes('••••'));
  });

  await t.test('4. Single Card Verification: wrong PIN returns invalid_pin status', async () => {
    const res = await fetch(`${baseUrl}/api/gift-cards/verify-balance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand: 'Amazon',
        cardNumber: 'AMZN-8832-1094-7721',
        pinCode: '0000'
      })
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.result.status, 'invalid_pin');
  });

  await t.test('5. Single Card Verification: expired card returns expired status', async () => {
    const res = await fetch(`${baseUrl}/api/gift-cards/verify-balance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand: 'Zomato',
        cardNumber: 'ZMTO-9988-1122-3344',
        pinCode: '1122'
      })
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.result.status, 'expired');
  });

  await t.test('6. Single Card Verification: zero balance redeemed card returns zero_balance status', async () => {
    const res = await fetch(`${baseUrl}/api/gift-cards/verify-balance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand: 'Swiggy',
        cardNumber: 'SWGY-3321-7788-9944',
        pinCode: '7788'
      })
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.result.status, 'zero_balance');
    assert.strictEqual(data.result.balance, 0);
  });

  let bulkBatchId;
  await t.test('7. Bulk Batch Verification: process multi-card batch via JSON items', async () => {
    const items = [
      { brand: 'Amazon', cardNumber: 'AMZN-8832-1094-7721', pinCode: '4821' }, // 2500 (valid)
      { brand: 'Flipkart', cardNumber: 'FLPK-4421-9982-1049', pinCode: '9921' }, // 1000 (valid)
      { brand: 'Swiggy', cardNumber: 'SWGY-3321-7788-9944', pinCode: '7788' }, // 0 (redeemed)
      { brand: 'FakeBrand', cardNumber: 'FAKE-0000-0000-0000', pinCode: '1234' } // not found
    ];

    const res = await fetch(`${baseUrl}/api/gift-cards/bulk-verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, fileName: 'test_batch.csv' })
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.batch);
    bulkBatchId = data.batch.batchId;

    assert.strictEqual(data.batch.totalCards, 4);
    assert.strictEqual(data.batch.validCards, 2);
    assert.strictEqual(data.batch.invalidCards, 2);
    assert.strictEqual(data.batch.totalValue, 3500.00);
    assert.strictEqual(data.batch.results.length, 4);
  });

  await t.test('8. Export Batch CSV: download batch report returns valid CSV', async () => {
    assert.ok(bulkBatchId);
    const res = await fetch(`${baseUrl}/api/gift-cards/export-batch/${bulkBatchId}`);
    assert.strictEqual(res.status, 200);
    assert.ok(res.headers.get('content-type').includes('text/csv'));
    const csv = await res.text();
    assert.ok(csv.includes('Masked Card Number'));
    assert.ok(csv.includes('3500') || csv.includes('2500'));
  });

  await t.test('9. Admin Desk: unauthenticated /admin/gift-cards redirects to /admin/login', async () => {
    const res = await fetch(`${baseUrl}/admin/gift-cards`, { redirect: 'manual' });
    assert.strictEqual(res.status, 302);
    assert.ok(res.headers.get('location').includes('/admin/login'));
  });

  t.after(async () => {
    if (server) {
      await new Promise(resolve => server.close(resolve));
    }
  });
});
